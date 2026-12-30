import asyncio
import copy
import json
import os
import time
from pathlib import Path


VERSION = "pi-0.6.0"
SENSOR_TIMEOUT_MS = 3000
FLAP_CLEAR_GRACE_MS = 120
PUSH_CLEAR_WAIT_MS = 300
FLAP_CLOSE_MS = 200
BOTTOM_DROP_MS = 600
SERVO_STAGGER_MS = 25
UNSEEN_CARD_ARRIVAL_WAIT_MS = 1000
PUSHER_NUDGE_MAX_PULSE = 20
PUSHER_NUDGE_MAX_TRAVEL_PERCENT = 50
MODULE_DEFAULTS = dict(bottomClosed=300, bottomOpen=310, paddleClosed=300,
                       paddleOpen=310, pusherLeft=295, pusherNeutral=300,
                       pusherRight=305, pusherHoldDuration=150,
                       paddleCloseDelay=150, paddleOpenDelay=300,
                       cardSettleDelay=300)
FEEDER_DEFAULTS = dict(speed=315, duration=1000, pulseDuration=40,
                       pauseDuration=100, settleDuration=100,
                       reverseSpeed=295, reverseDuration=0)
PARTS = ("bottom", "paddle", "pusher")
CHANNELS_PER_DRIVER = 16
SECOND_DRIVER_MODULES = 5
MAX_MODULES = 10
LEGACY_STORED_MODULES = 5
STORED_LAYOUT = 2
MOTION_COMMAND_KEYS = ("route", "feederValue", "channel", "servo", "pushTest")
MOTION_COMMAND_FLAGS = ("feeder", "clearDevice", "test", "retractCard")


def integer(value, minimum, maximum):
    if type(value) is not int or not minimum <= value <= maximum:
        raise ValueError(f"expected integer from {minimum} to {maximum}")
    return value


def merge_config(current, incoming):
    if not isinstance(incoming, dict):
        raise ValueError("configuration must be an object")
    updated = dict(current)
    for key in current:
        if key in incoming:
            is_pulse = key in MODULE_DEFAULTS and not key.endswith(("Duration", "Delay"))
            is_pulse = is_pulse or key in ("speed", "reverseSpeed")
            updated[key] = integer(incoming[key], 120 if is_pulse else 0,
                                   490 if is_pulse else 5000)
    return updated


class Controller:
    def __init__(self, hardware, config_path, device_id, clock=time.monotonic,
                 sleep=asyncio.sleep):
        self.hardware = hardware
        self.path = Path(config_path)
        self.device_id = device_id
        self.clock = clock
        self.sleep = sleep
        self.started = clock()
        self.config = dict(channelOffset=0,
                           modules=[dict(MODULE_DEFAULTS) for _ in range(MAX_MODULES)],
                           feeder=dict(FEEDER_DEFAULTS))
        self.second_driver = False
        self.stored = None
        self.paddle_opened = {}
        self.last_move = clock()
        self.preview_started = None
        self.jams = {}
        self.emergency_stopped = False
        self.load()
        self.refresh_second_driver()

    @property
    def first_driver_count(self):
        return (15 - self.config["channelOffset"]) // 3

    @property
    def count(self):
        total = self.first_driver_count + (SECOND_DRIVER_MODULES if self.second_driver else 0)
        return min(total, MAX_MODULES, self.hardware.sensor_count)

    @property
    def highest_channel(self):
        return CHANNELS_PER_DRIVER * (2 if self.second_driver else 1) - 1

    @property
    def feeder_channel(self):
        return self.config["channelOffset"] + self.first_driver_count * 3

    def refresh_second_driver(self):
        self.second_driver = self.hardware.present_second_driver()

    def channel(self, module, part):
        if module <= self.first_driver_count:
            return self.config["channelOffset"] + (module - 1) * 3 + PARTS.index(part)
        return CHANNELS_PER_DRIVER + (module - self.first_driver_count - 1) * 3 + PARTS.index(part)

    def module_part(self, channel):
        if channel >= CHANNELS_PER_DRIVER:
            relative = channel - CHANNELS_PER_DRIVER
            module = self.first_driver_count + relative // 3 + 1
        else:
            relative = channel - self.config["channelOffset"]
            if relative < 0 or relative >= self.first_driver_count * 3:
                return None
            module = relative // 3 + 1
        return (module, relative % 3) if module <= self.count else None

    def module(self, value):
        return integer(value, 1, self.count)

    def load(self):
        if not self.path.exists():
            return
        data = json.loads(self.path.read_text())
        if data.get("layout") not in (1, STORED_LAYOUT) or data.get("channelOffset") not in (0, 4):
            raise ValueError("invalid stored controller configuration")
        expected_modules = LEGACY_STORED_MODULES if data["layout"] == 1 else MAX_MODULES
        if not isinstance(data.get("modules"), list) or len(data["modules"]) != expected_modules:
            raise ValueError(f"stored configuration must contain {expected_modules} modules")
        modules = [merge_config(MODULE_DEFAULTS, item) for item in data["modules"]]
        modules += [dict(MODULE_DEFAULTS) for _ in range(MAX_MODULES - len(modules))]
        self.config = dict(channelOffset=data["channelOffset"], modules=modules,
                           feeder=merge_config(FEEDER_DEFAULTS, data["feeder"]))
        self.stored = copy.deepcopy(self.config)

    def store(self):
        if self.stored == self.config:
            return False
        self.path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        temporary = self.path.with_suffix(".tmp")
        with temporary.open("w") as output:
            os.chmod(temporary, 0o600)
            json.dump(dict(layout=STORED_LAYOUT, **self.config), output)
            output.flush()
            os.fsync(output.fileno())
        os.replace(temporary, self.path)
        self.stored = copy.deepcopy(self.config)
        return True

    def stop(self):
        self.hardware.pwm(self.feeder_channel, 0)
        self.preview_started = None

    def release(self):
        self.hardware.release()
        self.paddle_opened.clear()
        self.preview_started = None

    def emergency_stop(self):
        self.emergency_stopped = True
        self.release()

    @staticmethod
    def is_motion_command(data):
        return (any(key in data for key in MOTION_COMMAND_KEYS) or
                any(data.get(flag) is True for flag in MOTION_COMMAND_FLAGS))

    async def wait(self, milliseconds):
        await self.sleep(max(0, milliseconds) / 1000)

    def is_pusher_nudge(self, config, pulse):
        neutral = max(120, min(490, config["pusherNeutral"]))
        left = max(120, min(490, config["pusherLeft"]))
        right = max(120, min(490, config["pusherRight"]))
        side = left if (pulse - neutral) * (left - neutral) > 0 else right
        offset = abs(pulse - neutral)
        return (offset <= PUSHER_NUDGE_MAX_PULSE and
                offset * 100 <= abs(side - neutral) * PUSHER_NUDGE_MAX_TRAVEL_PERCENT)

    async def move(self, channel, pulse):
        if self.emergency_stopped:
            return
        integer(channel, 0, self.highest_channel)
        pulse = max(120, min(490, pulse))
        module_part = self.module_part(channel)
        if module_part:
            module, part = module_part
            config = self.config["modules"][module - 1]
            if (part == 2 and pulse != config["pusherNeutral"] and
                    not self.is_pusher_nudge(config, pulse)):
                if module not in self.paddle_opened:
                    await self.move(self.channel(module, "paddle"), config["paddleOpen"])
                await self.wait(config["paddleOpenDelay"] -
                                (self.clock() - self.paddle_opened[module]) * 1000)
            if part == 1:
                if pulse == config["paddleOpen"]:
                    self.paddle_opened[module] = self.clock()
                else:
                    self.paddle_opened.pop(module, None)
        self.hardware.pwm(channel, pulse)
        self.last_move = self.clock()

    async def neutral_module(self, module, stagger=0):
        config = self.config["modules"][module - 1]
        for part, field in zip(PARTS, ("bottomClosed", "paddleClosed", "pusherNeutral")):
            await self.move(self.channel(module, part), config[field])
            await self.wait(stagger)

    async def neutral(self):
        self.stop()
        for module in range(1, self.count + 1):
            await self.neutral_module(module, 25)
        await self.wait(200)

    async def wait_sensor(self, module, present=True, timeout=SENSOR_TIMEOUT_MS):
        deadline = self.clock() + timeout / 1000
        while self.clock() < deadline:
            if self.hardware.present(module) == present:
                return True
            await self.wait(2)
        return False

    async def feed(self):
        config = self.config["feeder"]
        if self.hardware.present(1):
            return dict(status="ok", detected=True, empty=False)
        deadline = self.clock() + config["duration"] / 1000
        try:
            if not self.hardware.hopper():
                await self.move(self.feeder_channel, config["speed"])
                await self.wait(config["pulseDuration"] or 200)
                self.stop()
                if self.hardware.present(1):
                    return dict(status="ok", detected=True, empty=False)
                if not self.hardware.hopper():
                    return dict(error="empty: feeder hopper is out of cards", empty=True)
            while self.clock() < deadline:
                await self.move(self.feeder_channel, config["speed"])
                if config["pulseDuration"]:
                    window = min(config["pulseDuration"], max(0, (deadline - self.clock()) * 1000))
                else:
                    window = max(0, (deadline - self.clock()) * 1000)
                detected = await self.wait_sensor(1, timeout=window)
                if detected and not self.hardware.hopper():
                    await self.wait(config["settleDuration"])
                self.stop()
                if detected or self.hardware.present(1):
                    if self.hardware.hopper() and config["reverseDuration"]:
                        await self.move(self.feeder_channel, config["reverseSpeed"])
                        await self.wait(config["reverseDuration"])
                    return dict(status="ok", detected=True, empty=False)
                await self.wait(config["pauseDuration"])
            return dict(error="timeout: feeder did not deliver card to module 1", empty=False)
        finally:
            self.stop()

    async def push(self, module, direction, settings, reset=False):
        config = self.config["modules"][module - 1]
        timings = merge_config(config, settings)
        await self.move(self.channel(module, "paddle"), config["paddleOpen"])
        await self.wait(timings["paddleOpenDelay"])
        await self.move(self.channel(module, "pusher"), config["pusherLeft" if direction == "left" else "pusherRight"])
        fired = self.clock()
        await self.wait(timings["pusherHoldDuration"])
        await self.move(self.channel(module, "pusher"), config["pusherNeutral"])
        if reset:
            for preceding in range(1, module):
                await self.neutral_module(preceding)
        await self.wait(timings["paddleCloseDelay"] - (self.clock() - fired) * 1000)
        await self.move(self.channel(module, "bottom"), config["bottomClosed"])
        await self.move(self.channel(module, "paddle"), config["paddleClosed"])
        await self.wait(200)

    async def pushed_out(self, module):
        return await self.wait_sensor(module, False, PUSH_CLEAR_WAIT_MS)

    @staticmethod
    def push_failed_reply(module):
        return dict(error="push_failed", module=module,
                    reason=f"module {module} still holds the card after two pushes - remove it before continuing")

    async def servo_gap(self):
        while (self.clock() - self.last_move) * 1000 < SERVO_STAGGER_MS:
            await self.wait(2)

    async def staggered_move(self, module, part, field):
        await self.servo_gap()
        await self.move(self.channel(module, part), self.config["modules"][module - 1][field])

    async def wait_until_left(self, module, timeout):
        deadline = self.clock() + timeout / 1000
        clear_since = None
        while self.clock() < deadline:
            if self.hardware.present(module):
                clear_since = None
            elif clear_since is None:
                clear_since = self.clock()
            elif (self.clock() - clear_since) * 1000 >= FLAP_CLEAR_GRACE_MS:
                return True
            await self.wait(2)
        return False

    async def wait_until_seen_below_module_one(self, module):
        deadline = self.clock() + SENSOR_TIMEOUT_MS / 1000
        while self.clock() < deadline:
            if any(self.hardware.present(lower) for lower in range(2, module + 1)):
                return True
            await self.wait(2)
        return False

    async def route_overlapped(self, module, direction, feed_next, emit):
        """Feeds the next card while this one is still on its way out.

        Unlike the Arduino firmware the command still ends with the card's own
        reply, so a client sends the next route only after it.
        """
        for lower in range(2, module + 1):
            if self.hardware.present(lower):
                return dict(error=f"module {lower} still holds a card - remove it before continuing")
        for preceding in range(1, module):
            await self.staggered_move(preceding, "bottom", "bottomOpen")
        if module == 1:
            if not await self.finish_overlapped(module, direction):
                return self.push_failed_reply(module)
            return self.routed_reply(module, direction, feed_next)
        seen = await self.wait_until_seen_below_module_one(module)
        stuck_module = 0 if seen else await self.recover_falling(module)
        if stuck_module:
            await self.neutral()
            return dict(error=f"timeout: no card detected at module {stuck_module + 1}")
        await self.wait_until_left(1, SENSOR_TIMEOUT_MS)
        await self.staggered_move(1, "bottom", "bottomClosed")

        async def land_and_finish():
            stuck = await self.drop_through_to_module(module, first=2)
            if stuck:
                return stuck
            await self.wait(self.config["modules"][module - 1]["cardSettleDelay"])
            for preceding in range(2, module):
                await self.staggered_move(preceding, "bottom", "bottomClosed")
            return 0 if await self.finish_overlapped(module, direction) else -1

        finishing = asyncio.ensure_future(land_and_finish())
        try:
            if feed_next:
                await self.wait(FLAP_CLOSE_MS)
                await emit(dict(event="fed", **await self.feed()))
            stuck_module = await finishing
        finally:
            if not finishing.done():
                finishing.cancel()
                await asyncio.gather(finishing, return_exceptions=True)
        if stuck_module == -1:
            return self.push_failed_reply(module)
        if stuck_module:
            await self.neutral()
            return dict(error=f"timeout: no card detected at module {stuck_module + 1}")
        return self.routed_reply(module, direction, feed_next)

    async def finish_overlapped(self, module, direction):
        """Returns False when a side push left the card in the module twice."""
        config = self.config["modules"][module - 1]
        if direction == "bottom":
            await self.staggered_move(module, "bottom", "bottomOpen")
            await self.wait_until_left(module, BOTTOM_DROP_MS)
            await self.staggered_move(module, "bottom", "bottomClosed")
            await self.wait(FLAP_CLOSE_MS)
            return True
        for _ in range(2):
            await self.staggered_move(module, "paddle", "paddleOpen")
            await self.wait(config["paddleOpenDelay"])
            await self.staggered_move(module, "pusher", "pusherLeft" if direction == "left" else "pusherRight")
            fired = self.clock()
            await self.wait(config["pusherHoldDuration"])
            await self.staggered_move(module, "pusher", "pusherNeutral")
            await self.wait(config["paddleCloseDelay"] - (self.clock() - fired) * 1000)
            await self.staggered_move(module, "paddle", "paddleClosed")
            await self.wait(FLAP_CLOSE_MS)
            if await self.pushed_out(module):
                return True
        return False

    @staticmethod
    def routed_reply(module, direction, feed_next):
        return dict(status="routed", module=module, direction=direction,
                    **({"fedNext": True} if feed_next else {}))

    async def recover(self, module, arrival_module=None):
        config = self.config["modules"][module - 1]
        for attempt in range(3):
            await self.move(self.channel(module, "paddle"), config["paddleOpen"])
            await self.move(self.channel(module, "bottom"), (config["bottomOpen"] + config["bottomClosed"]) // 2)
            await self.wait(150)
            await self.move(self.channel(module, "paddle"), config["paddleClosed"])
            await self.move(self.channel(module, "bottom"), config["bottomOpen"])
            await self.wait(150)
            if arrival_module is None and not self.hardware.present(module):
                break
            if arrival_module is not None and self.hardware.present(arrival_module):
                break

    async def route(self, route, emit):
        module = self.module(route.get("module"))
        direction = route.get("direction")
        if direction not in ("left", "right", "bottom"):
            raise ValueError("direction must be left, right, or bottom")
        if route.get("requireLoaded") is True and not self.hardware.present(1):
            return dict(error="no card loaded at module 1", noLoadedCard=True)
        loaded = await self.feed()
        if "error" in loaded:
            return loaded
        feed_next = route.get("feedNext") is True
        if route.get("overlap") is True and not (module == 1 and feed_next):
            return await self.route_overlapped(module, direction, feed_next, emit)
        fed = False
        for preceding in range(1, module):
            if preceding > 1:
                await self.wait(25)
            config = self.config["modules"][preceding - 1]
            await self.move(self.channel(preceding, "bottom"), config["bottomOpen"])
        if module > 1:
            stuck_module = await self.drop_through_to_module(module)
            arrived_at = self.clock()
            if stuck_module:
                await self.neutral()
                return dict(error=f"timeout: no card detected at module {stuck_module + 1}")
            if feed_next and await self.wait_sensor(1, False):
                await self.neutral_module(1)
                await self.wait(200)
                await emit(dict(event="fed", **await self.feed()))
                fed = True
            await self.wait(self.config["modules"][module - 1]["cardSettleDelay"] -
                            (self.clock() - arrived_at) * 1000)
        if direction == "bottom":
            await self.move(self.channel(module, "bottom"), self.config["modules"][module - 1]["bottomOpen"])
            await self.wait_until_left(module, BOTTOM_DROP_MS)
            await self.neutral()
            await self.wait(200)
        else:
            await self.push(module, direction, {}, reset=True)
            if not await self.pushed_out(module):
                await self.push(module, direction, {})
                if not await self.pushed_out(module):
                    return self.push_failed_reply(module)
        if feed_next and not fed:
            await emit(dict(event="fed", **await self.feed()))
        return self.routed_reply(module, direction, feed_next)

    def find_card_before_module(self, module, first=1):
        return next((candidate for candidate in range(module - 1, first - 1, -1)
                     if self.hardware.present(candidate)), 0)

    async def drop_through_to_module(self, module, first=1):
        if await self.wait_sensor(module):
            return 0
        return await self.recover_falling(module, first)

    async def recover_falling(self, module, first=1):
        flapped_for_unseen_card = False
        for _ in range(1, module):
            stuck = self.find_card_before_module(module, first)
            if stuck:
                await self.recover(stuck)
            elif not flapped_for_unseen_card:
                flapped_for_unseen_card = True
                for preceding in range(first, module):
                    await self.recover(preceding, module)
                    if self.hardware.present(module):
                        return 0
                if await self.wait_sensor(module, timeout=UNSEEN_CARD_ARRIVAL_WAIT_MS):
                    return 0
                continue
            else:
                break
            if await self.wait_sensor(module):
                return 0
        return self.find_card_before_module(module, first) or module - 1

    async def maintenance(self, emit):
        now = self.clock()
        if self.preview_started is not None and now - self.preview_started >= 5:
            self.stop()
        if now - self.last_move >= 1.5:
            for module in range(1, self.count + 1):
                for part in PARTS:
                    self.hardware.pwm(self.channel(module, part), 0)
            self.paddle_opened.clear()
        for module in range(1, self.count + 1):
            if not self.hardware.present(module):
                self.jams.pop(module, None)
                continue
            since, alerted = self.jams.get(module, (now, False))
            if not alerted and now - max(since, self.last_move) >= 20:
                await emit(dict(error="jam", module=module))
                alerted = True
            self.jams[module] = (since, alerted)

    async def command(self, data, emit):
        if not isinstance(data, dict):
            raise ValueError("command must be an object")
        if "detectModules" in data:
            if data["detectModules"] is not True or set(data) - {"detectModules", "seq"}:
                raise ValueError("detectModules requires a standalone true command")
            if self.preview_started is not None:
                return dict(error="busy", reason="stop the feeder preview before detection")
            sensors = [self.hardware.sensor_connected(module)
                       for module in range(1, self.count + 1)]
            detected = next((index for index, connected in enumerate(sensors)
                             if not connected), len(sensors))
            return dict(status="ok", modules=detected, sensors=sensors)
        if data.get("getStatus") is True:
            self.refresh_second_driver()
            return dict(status="ready", version=VERSION, board="raspberry_pi",
                        id=self.device_id, ble="none", resetReason="software",
                        servoDriver="ok" if self.hardware.present_driver() else "missing",
                        uptimeMs=int((self.clock() - self.started) * 1000),
                        pusherNudgeMaxPulse=PUSHER_NUDGE_MAX_PULSE,
                        pusherNudgeMaxTravelPercent=PUSHER_NUDGE_MAX_TRAVEL_PERCENT,
                        servoDrivers=2 if self.second_driver else 1,
                        maxModules=self.count,
                        **({"stopped": True} if self.emergency_stopped else {}))
        if data.get("readIR") is True:
            return dict(status="ok", ir=[self.hardware.present(module) for module in range(1, self.count + 1)],
                        hopper=self.hardware.hopper())
        if "setConfig" in data:
            config = data["setConfig"]
            module = self.module(config.get("module"))
            self.config["modules"][module - 1] = merge_config(self.config["modules"][module - 1], config)
            return dict(status="ok", module=module)
        if "setFeederConfig" in data:
            self.config["feeder"] = merge_config(self.config["feeder"], data["setFeederConfig"])
            self.stop()
            return dict(status="ok")
        if data.get("storeConfig") is True:
            return dict(status="ok", written=self.store())
        if "getStoredConfig" in data:
            section = data["getStoredConfig"]
            if section is True:
                return dict(status="ok", stored=self.stored is not None,
                            dirty=self.stored != self.config, channelOffset=self.config["channelOffset"], modules=MAX_MODULES)
            if self.stored is None:
                return dict(error="no stored config")
            if section == "feeder":
                return dict(status="ok", feeder=self.stored["feeder"])
            module = integer(section, 1, MAX_MODULES)
            return dict(status="ok", module=module, **self.stored["modules"][module - 1])
        if self.emergency_stopped and self.is_motion_command(data):
            return dict(error="stopped")
        if not self.hardware.present_driver():
            return dict(error="servo driver not detected - check PCA9685 I2C wiring and power", servoDriver="missing")
        if "setChannelOffset" in data:
            offset = integer(data["setChannelOffset"], 0, 4)
            if offset not in (0, 4):
                raise ValueError("channel offset must be 0 or 4")
            if offset != self.config["channelOffset"]:
                self.release()
                self.config["channelOffset"] = offset
                await self.neutral()
        elif "route" in data:
            return await self.route(data["route"], emit)
        elif data.get("feeder") is True:
            if data.get("requireEmptyModuleOne") is True and self.hardware.present(1):
                return dict(error="module 1 still holds a card", moduleOneLoaded=True)
            return await self.feed()
        elif "feederValue" in data:
            await self.move(self.feeder_channel, integer(data["feederValue"], 120, 490))
            self.preview_started = self.clock()
        elif data.get("feederStop") is True:
            self.stop()
        elif "channelStop" in data:
            channel = integer(data["channelStop"], 0, self.highest_channel)
            self.hardware.pwm(channel, 0)
            module_part = self.module_part(channel)
            if module_part and module_part[1] == 1:
                self.paddle_opened.pop(module_part[0], None)
        elif "channel" in data:
            channel = integer(data["channel"], 0, self.highest_channel)
            await self.move(channel, integer(data.get("value"), 120, 490))
            if channel == self.feeder_channel:
                self.preview_started = self.clock()
            return dict(status="ok", channel=channel)
        elif "servo" in data:
            module = self.module(data.get("module"))
            part = data["servo"]
            if part not in PARTS:
                raise ValueError("servo must be bottom, paddle, or pusher")
            if "value" in data:
                pulse = integer(data["value"], 120, 490)
            else:
                positions = ("left", "neutral", "right") if part == "pusher" else ("open", "closed")
                position = data.get("position")
                if position not in positions:
                    raise ValueError("invalid position")
                pulse = self.config["modules"][module - 1][part + position.capitalize()]
            await self.move(self.channel(module, part), pulse)
            await self.wait(200)
            return dict(status="ok", module=module, servo=part)
        elif "pushTest" in data:
            settings = data["pushTest"]
            module = self.module(settings.get("module"))
            direction = settings.get("direction")
            if direction not in ("left", "right"):
                raise ValueError("direction must be left or right")
            await self.push(module, direction, settings)
            return dict(status="pushed", module=module, direction=direction)
        elif data.get("neutral") is True:
            self.emergency_stopped = False
            await self.neutral()
        elif data.get("clearDevice") is True:
            for module in range(1, self.count + 1):
                await self.move(self.channel(module, "bottom"), self.config["modules"][module - 1]["bottomOpen"])
                await self.wait(25)
            await self.wait(600)
            await self.neutral()
            return dict(status="cleared")
        elif data.get("test") is True:
            self.refresh_second_driver()
            for module in range(1, self.count + 1):
                if self.hardware.present(module):
                    return dict(error=f"module {module} sensor is blocked - clear the device before testing", module=module)
            await self.neutral()
            for module in range(1, self.count + 1):
                config = self.config["modules"][module - 1]
                await self.move(self.channel(module, "bottom"), config["bottomOpen"])
                await self.wait(25)
                await self.move(self.channel(module, "paddle"), config["paddleOpen"])
                await self.wait(600)
                await self.move(self.channel(module, "pusher"), config["pusherLeft"])
                await self.wait(600)
                await self.move(self.channel(module, "pusher"), config["pusherRight"])
                await self.wait(600)
                await self.move(self.channel(module, "pusher"), config["pusherNeutral"])
                await self.wait(25)
                await self.move(self.channel(module, "paddle"), config["paddleClosed"])
                await self.wait(25)
                await self.move(self.channel(module, "bottom"), config["bottomClosed"])
                await self.wait(250)
            await self.move(self.feeder_channel, self.config["feeder"]["speed"])
            await self.wait(500)
            self.stop()
            await self.wait(200)
            return dict(status="test_complete")
        else:
            return dict(error="unknown command")
        return dict(status="ok")
