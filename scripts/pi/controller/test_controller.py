import asyncio
import json
import tempfile
import types
import unittest
from pathlib import Path
from unittest.mock import patch

from .core import FEEDER_DEFAULTS, MODULE_DEFAULTS, VERSION, Controller
from .hardware import Hardware
from .server import ControllerServer


class FakeHardware:
    def __init__(self):
        self.sensors = [False] * 10
        self.connected_sensors = [True] * 10
        self.sensor_count = 10
        self.second_driver_present = False
        self.probes = []
        self.hopper_present = True
        self.driver_present = True
        self.writes = []
        self.releases = 0
        self.on_write = None
        self.stuck_modules = set()

    def pwm(self, channel, pulse):
        self.writes.append((channel, pulse))
        if self.on_write:
            self.on_write(channel, pulse)
        module = channel // 3 + 1
        is_side_push = channel < 30 and channel % 3 == 2 and pulse not in (0, MODULE_DEFAULTS["pusherNeutral"])
        if is_side_push and module not in self.stuck_modules:
            self.sensors[module - 1] = False

    def release(self):
        self.releases += 1

    def present(self, module):
        return self.sensors[module - 1]

    def sensor_connected(self, module):
        self.probes.append(module)
        return self.connected_sensors[module - 1]

    def hopper(self):
        return self.hopper_present

    def present_driver(self):
        return self.driver_present

    def present_second_driver(self):
        return self.second_driver_present


class HardwareTests(unittest.TestCase):
    def test_rp1_discovery_and_pwm_startup_release_without_motion(self):
        writes = []
        claims = []
        closed = []
        active_inputs = set()

        class Bus:
            def __init__(self, number):
                self.number = number

            def read_byte_data(self, address, register):
                return 0x11

            def write_byte_data(self, address, register, value):
                writes.append((register, value))

            def write_i2c_block_data(self, address, register, values):
                writes.append((register, values))

            def close(self):
                pass

        gpio = types.SimpleNamespace(
            SET_PULL_UP=32, gpiochip_open=lambda chip: chip,
            gpio_get_chip_info=lambda chip: [0, 54, "gpiochip", "pinctrl-rp1" if chip == 4 else "other"],
            gpiochip_close=closed.append,
            gpio_claim_input=lambda handle, pin, flags: claims.append((handle, pin, flags)),
            gpio_read=lambda handle, pin: 0 if pin in active_inputs else 1,
        )
        with patch.dict("sys.modules", {"lgpio": gpio, "smbus": types.SimpleNamespace(SMBus=Bus)}), \
                patch("scripts.pi.controller.hardware.glob.glob", return_value=["/dev/gpiochip0", "/dev/gpiochip4"]):
            hardware = Hardware()
            self.assertEqual(closed, [0])
            self.assertEqual([item[1] for item in claims], [17, 27, 22, 24, 25, 5, 6, 13, 19, 26, 23])
            for expected_module, pin in enumerate((17, 27, 22, 24, 25), 1):
                active_inputs.clear()
                active_inputs.add(pin)
                self.assertEqual([hardware.present(module) for module in range(1, 6)],
                                 [module == expected_module for module in range(1, 6)])
                self.assertFalse(hardware.hopper())
            active_inputs.clear()
            active_inputs.add(23)
            self.assertTrue(hardware.hopper())
            self.assertFalse(any(hardware.present(module) for module in range(1, 6)))
            self.assertEqual(writes[:16], [(0x09 + channel * 4, 0x10) for channel in range(16)])
            self.assertIn((0xFE, 121), writes)
            hardware.pwm(15, 315)
            self.assertEqual(writes[-1], (0x42, [0, 0, 59, 1]))
            hardware.pwm(15, 0)
            self.assertEqual(writes[-1], (0x42, [0, 0, 0, 16]))
            hardware.close()
            self.assertEqual(closed, [0, 4])

    def raspberry_hardware(self, bus_factory):
        gpio = types.SimpleNamespace(
            SET_PULL_UP=32, gpiochip_open=lambda chip: chip,
            gpio_get_chip_info=lambda chip: [0, 54, "gpiochip", "pinctrl-rp1"],
            gpiochip_close=lambda handle: None,
            gpio_claim_input=lambda handle, pin, flags: None,
            gpio_read=lambda handle, pin: 1,
        )
        with patch.dict("sys.modules", {"lgpio": gpio, "smbus": types.SimpleNamespace(SMBus=bus_factory)}), \
                patch("scripts.pi.controller.hardware.glob.glob", return_value=["/dev/gpiochip4"]), \
                patch("builtins.print"):
            return Hardware()

    def test_starts_without_servo_driver_and_initializes_it_once_it_answers(self):
        writes = []
        answering = [False]

        class Bus:
            def __init__(self, number):
                pass

            def read_byte_data(self, address, register):
                if not answering[0]:
                    raise OSError(121, "Remote I/O error")
                return 0x11

            def write_byte_data(self, address, register, value):
                if not answering[0]:
                    raise OSError(121, "Remote I/O error")
                writes.append((register, value))

            def write_i2c_block_data(self, address, register, values):
                if not answering[0]:
                    raise OSError(121, "Remote I/O error")
                writes.append((register, values))

            def close(self):
                pass

        hardware = self.raspberry_hardware(Bus)
        self.assertFalse(hardware.present_driver())
        hardware.pwm(15, 0)
        hardware.release()
        with self.assertRaises(OSError):
            hardware.pwm(15, 315)
        self.assertEqual(writes, [])
        answering[0] = True
        self.assertTrue(hardware.present_driver())
        self.assertIn((0xFE, 121), writes)
        hardware.pwm(15, 315)
        self.assertEqual(writes[-1], (0x42, [0, 0, 59, 1]))
        answering[0] = False
        hardware.pwm(15, 0)
        self.assertFalse(hardware.driver_ready)
        hardware.close()

    def test_starts_without_i2c_bus(self):
        def missing_bus(number):
            raise FileNotFoundError(2, "No such file or directory", "/dev/i2c-1")

        hardware = self.raspberry_hardware(missing_bus)
        self.assertFalse(hardware.present_driver())
        hardware.pwm(15, 0)
        with self.assertRaises(OSError):
            hardware.pwm(15, 315)
        hardware.close()


class ControllerTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.hardware = FakeHardware()
        self.now = 0.0

        async def sleep(seconds):
            self.now += seconds

        self.controller = Controller(self.hardware, Path(self.directory.name) / "config.json",
                                     "test-pi", clock=lambda: self.now, sleep=sleep)
        self.events = []

    async def emit(self, event):
        self.events.append(event)

    async def command(self, command):
        return await self.controller.command(command, self.emit)

    async def test_detects_connected_ir_sensors_without_motion_or_config_changes(self):
        for sensors, expected in (([True] * 5, 5),
                                  ([True, True, True, False, False], 3),
                                  ([True, False, True, True, False], 1),
                                  ([False] * 5, 0)):
            self.hardware.connected_sensors = sensors
            self.assertEqual(await self.command(dict(detectModules=True)),
                             dict(status="ok", modules=expected, sensors=sensors))
        self.assertEqual(self.hardware.writes, [])
        self.assertEqual(self.hardware.releases, 0)
        self.assertEqual(self.controller.feeder_channel, 15)
        self.assertFalse(self.controller.path.exists())

    async def test_detection_respects_layout_capacity_without_changing_feeder_channel(self):
        self.controller.config["channelOffset"] = 4
        self.assertEqual(await self.command(dict(detectModules=True)),
                         dict(status="ok", modules=3, sensors=[True, True, True]))
        self.assertEqual(self.hardware.probes, [1, 2, 3])
        self.assertEqual(self.controller.feeder_channel, 13)
        self.assertEqual(self.hardware.writes, [])

    async def test_detection_does_not_depend_on_servo_driver_or_accept_motion_fields(self):
        self.hardware.driver_present = False
        self.assertEqual((await self.command(dict(detectModules=True)))["modules"], 5)
        for extra in (dict(feeder=True), dict(route=dict(module=1, direction="left")),
                      dict(getStatus=True)):
            with self.assertRaises(ValueError):
                await self.command(dict(detectModules=True, **extra))
        with self.assertRaises(ValueError):
            await self.command(dict(detectModules=False))
        self.assertEqual(self.hardware.writes, [])

    async def test_detection_rejects_active_feeder_preview(self):
        self.controller.preview_started = self.now
        self.assertEqual((await self.command(dict(detectModules=True)))["error"], "busy")
        self.assertEqual(self.hardware.probes, [])
        self.assertEqual(self.hardware.writes, [])

    async def test_loaded_last_card_is_not_reported_empty(self):
        self.hardware.sensors[0] = True
        self.hardware.hopper_present = False
        self.assertTrue((await self.command(dict(feeder=True)))["detected"])
        self.assertEqual(self.hardware.writes, [])

    async def test_feed_timeout_and_empty_stop_the_motor(self):
        response = await self.command(dict(feeder=True))
        self.assertIn("timeout", response["error"])
        self.assertEqual(self.hardware.writes[-1], (15, 0))
        self.hardware.hopper_present = False
        self.assertTrue((await self.command(dict(feeder=True)))["empty"])
        self.assertEqual(self.hardware.writes[-1], (15, 0))

    async def test_raw_pusher_opens_paddle_and_waits_before_motion(self):
        await self.command(dict(channel=2, value=295))
        self.assertEqual(self.hardware.writes[:2], [(1, 310), (2, 295)])
        self.assertGreaterEqual(self.now, 0.3)
        await self.command(dict(channelStop=1))
        self.assertNotIn(1, self.controller.paddle_opened)

    async def test_bounded_foil_nudges_keep_paddle_closed(self):
        await self.command(dict(setConfig=dict(module=1, pusherLeft=250,
                                               pusherNeutral=300, pusherRight=350)))
        self.hardware.writes.clear()
        started = self.now
        for pulse in (280, 320, 300):
            await self.command(dict(servo="pusher", module=1, value=pulse))
        self.assertEqual(self.hardware.writes, [(2, 280), (2, 320), (2, 300)])
        self.assertAlmostEqual(self.now - started, 0.6)
        status = await self.command(dict(getStatus=True))
        self.assertEqual(status["pusherNudgeMaxPulse"], 20)
        self.assertEqual(status["pusherNudgeMaxTravelPercent"], 50)

    async def test_nudge_limits_require_both_pulse_and_directional_travel_bounds(self):
        for left, right, pulse in ((250, 350, 279), (295, 305, 297),
                                   (350, 295, 297), (350, 295, 310)):
            await self.command(dict(setConfig=dict(module=1, pusherLeft=left,
                                                   pusherNeutral=300, pusherRight=right)))
            self.hardware.writes.clear()
            self.controller.paddle_opened.clear()
            await self.command(dict(servo="pusher", module=1, value=pulse))
            if (left, right, pulse) == (350, 295, 310):
                self.assertEqual(self.hardware.writes, [(2, pulse)])
            else:
                self.assertEqual(self.hardware.writes[:2], [(1, 310), (2, pulse)])

    async def test_routes_through_modules_and_preserves_mirrored_direction(self):
        self.hardware.sensors[0] = True

        def advance(channel, pulse):
            if channel in (0, 3) and pulse == 310:
                self.hardware.sensors[channel // 3] = False
                self.hardware.sensors[channel // 3 + 1] = True

        self.hardware.on_write = advance
        response = await self.command(dict(route=dict(module=3, direction="left")))
        self.assertEqual(response, dict(status="routed", module=3, direction="left"))
        self.assertIn((8, 295), self.hardware.writes)
        self.assertLess(self.hardware.writes.index((0, 310)), self.hardware.writes.index((3, 310)))

    async def test_pipeline_reports_next_card_after_arrival_at_target(self):
        self.hardware.sensors[0] = True

        def advance(channel, pulse):
            if channel == 0 and pulse == 310:
                self.hardware.sensors[0] = False
                self.hardware.sensors[1] = True
            elif channel == 15 and pulse == 315:
                self.hardware.sensors[0] = True
            elif channel == 3 and pulse == 310:
                self.hardware.sensors[1] = False
                self.hardware.sensors[2] = True

        async def emit(event):
            self.assertTrue(self.hardware.sensors[0])
            self.assertTrue(self.hardware.sensors[2])
            self.events.append(event)

        self.hardware.on_write = advance
        response = await self.controller.command(
            dict(route=dict(module=3, direction="left", feedNext=True)), emit)
        self.assertEqual(self.events, [dict(event="fed", status="ok", detected=True, empty=False)])
        self.assertTrue(response["fedNext"])
        self.assertEqual(response["status"], "routed")
        self.assertTrue(self.hardware.sensors[0])

    async def test_drop_through_does_not_require_intermediate_sensor_arrivals(self):
        self.hardware.sensors[0] = True

        def arrive(channel, pulse):
            if (channel, pulse) == (6, 310):
                self.hardware.sensors[0] = False
                self.hardware.sensors[3] = True

        self.hardware.on_write = arrive
        response = await self.command(dict(route=dict(module=4, direction="right")))
        self.assertEqual(response["status"], "routed")
        self.assertLess(self.hardware.writes.index((0, 310)), self.hardware.writes.index((3, 310)))
        self.assertLess(self.hardware.writes.index((3, 310)), self.hardware.writes.index((6, 310)))
        self.assertFalse(any(self.hardware.sensors[1:3]))

    async def test_drop_through_recovers_the_last_module_with_a_card(self):
        self.hardware.sensors[0] = True

        def arrive(channel, pulse):
            if (channel, pulse) == (3, 310):
                self.hardware.sensors[0] = False
                self.hardware.sensors[1] = True
            elif (channel, pulse) == (4, 310):
                self.hardware.sensors[1] = False
                self.hardware.sensors[3] = True

        self.hardware.on_write = arrive
        response = await self.command(dict(route=dict(module=4, direction="left")))
        self.assertEqual(response["status"], "routed")
        self.assertIn((4, 310), self.hardware.writes)
        self.assertNotIn((1, 310), self.hardware.writes)

    async def test_card_no_sensor_sees_is_shaken_loose_by_flapping_each_module_on_the_way(self):
        self.hardware.sensors[0] = True
        flaps = []

        def advance(channel, pulse):
            if (channel, pulse) == (0, 310) and not flaps:
                self.hardware.sensors[0] = False
            if (channel, pulse) == (0, 305):
                flaps.append(self.now)
                self.hardware.sensors[2] = True

        self.hardware.on_write = advance
        response = await self.command(dict(route=dict(module=3, direction="left")))
        self.assertEqual(response["status"], "routed")
        self.assertEqual(len(flaps), 1)
        self.assertNotIn((4, 305), self.hardware.writes)

    async def test_card_no_sensor_sees_flaps_every_module_once_then_reports_the_target(self):
        self.hardware.sensors[0] = True

        def advance(channel, pulse):
            if (channel, pulse) == (0, 310):
                self.hardware.sensors[0] = False

        self.hardware.on_write = advance
        response = await self.command(dict(route=dict(module=3, direction="left")))
        self.assertIn("module 3", response["error"])
        self.assertEqual(self.hardware.writes.count((0, 305)), 3)
        self.assertEqual(self.hardware.writes.count((3, 305)), 3)
        self.assertLess(self.now, 7)

    async def test_route_jam_retries_then_reports_destination(self):
        self.hardware.sensors[0] = True
        response = await self.command(dict(route=dict(module=2, direction="bottom")))
        self.assertIn("module 2", response["error"])
        self.assertGreaterEqual(self.now, 6)
        self.assertGreaterEqual(self.hardware.writes.count((1, 310)), 3)

    async def test_feed_next_emits_event_before_route_reply(self):
        self.hardware.sensors[0] = True
        response = await self.command(dict(route=dict(module=1, direction="right", feedNext=True)))
        self.assertTrue(response["fedNext"])
        self.assertEqual(self.events[0]["event"], "fed")

    async def test_pipeline_feeds_after_arrival_and_counts_the_enter_delay_from_arrival(self):
        self.hardware.sensors[0] = True
        written_at = {}
        fed_at = []

        def advance(channel, pulse):
            written_at.setdefault((channel, pulse), self.now)
            if (channel, pulse) == (3, 310):
                self.hardware.sensors[0] = False
                self.hardware.sensors[2] = True
            elif (channel, pulse) == (15, 315):
                self.hardware.sensors[0] = True

        async def emit(event):
            self.assertTrue(self.hardware.sensors[2])
            fed_at.append(self.now)
            self.events.append(event)

        self.hardware.on_write = advance
        response = await self.controller.command(
            dict(route=dict(module=3, direction="left", feedNext=True)), emit)
        self.assertEqual(self.events, [dict(event="fed", status="ok", detected=True, empty=False)])
        self.assertEqual(response["status"], "routed")
        self.assertTrue(response["fedNext"])
        self.assertAlmostEqual(fed_at[0] - written_at[(0, 300)], 0.2)
        self.assertGreaterEqual(written_at[(7, 310)] - written_at[(3, 310)], 0.3)
        self.assertLess(written_at[(7, 310)] - fed_at[0], 0.3)

    async def test_route_without_pipeline_keeps_the_full_card_enter_delay(self):
        self.hardware.sensors[0] = True
        written_at = {}

        def advance(channel, pulse):
            written_at.setdefault((channel, pulse), self.now)
            if channel in (0, 3) and pulse == 310:
                self.hardware.sensors[channel // 3] = False
                self.hardware.sensors[channel // 3 + 1] = True

        self.hardware.on_write = advance
        response = await self.command(dict(route=dict(module=3, direction="left")))
        self.assertEqual(response["status"], "routed")
        self.assertAlmostEqual(written_at[(7, 310)] - written_at[(3, 310)], 0.3)

    async def test_card_settle_delay_comes_from_the_target_module(self):
        await self.command(dict(setConfig=dict(module=3, cardSettleDelay=100)))
        self.hardware.sensors[0] = True
        written_at = {}

        def advance(channel, pulse):
            written_at.setdefault((channel, pulse), self.now)
            if channel in (0, 3) and pulse == 310:
                self.hardware.sensors[channel // 3] = False
                self.hardware.sensors[channel // 3 + 1] = True

        self.hardware.on_write = advance
        response = await self.command(dict(route=dict(module=3, direction="left")))
        self.assertEqual(response["status"], "routed")
        self.assertAlmostEqual(written_at[(7, 310)] - written_at[(3, 310)], 0.1)

    async def test_a_card_still_in_the_module_is_pushed_again_then_reported(self):
        self.hardware.sensors[0] = True
        self.hardware.stuck_modules.add(1)
        response = await self.command(dict(route=dict(module=1, direction="left")))
        self.assertEqual((response["error"], response["module"]), ("push_failed", 1))
        self.assertEqual(self.hardware.writes.count((2, 295)), 2)

    async def test_a_card_that_leaves_on_the_second_push_is_routed(self):
        self.hardware.sensors[0] = True
        self.hardware.stuck_modules.add(1)

        def free_on_second_push(channel, pulse):
            if (channel, pulse) == (2, 295) and self.hardware.writes.count((2, 295)) == 2:
                self.hardware.stuck_modules.discard(1)

        self.hardware.on_write = free_on_second_push
        response = await self.command(dict(route=dict(module=1, direction="left")))
        self.assertEqual(response, dict(status="routed", module=1, direction="left"))

    async def test_bottom_drop_closes_once_the_card_has_left(self):
        self.hardware.sensors[0] = True
        opened_at = []
        closed_at = []

        def drop(channel, pulse):
            if (channel, pulse) == (0, 310):
                opened_at.append(self.now)
                self.hardware.sensors[0] = False
            if (channel, pulse) == (0, 300) and opened_at:
                closed_at.append(self.now)

        self.hardware.on_write = drop
        response = await self.command(dict(route=dict(module=1, direction="bottom")))
        self.assertEqual(response["status"], "routed")
        self.assertLess(closed_at[0] - opened_at[0], 0.3)

    async def test_unchanged_channel_offset_moves_nothing(self):
        await self.command(dict(setChannelOffset=0))
        self.assertEqual(self.hardware.writes, [])
        self.assertEqual(self.hardware.releases, 0)

    async def test_pipeline_never_feeds_over_a_card_lost_between_modules(self):
        self.hardware.sensors[0] = True

        def advance(channel, pulse):
            if (channel, pulse) == (0, 310):
                self.hardware.sensors[0] = False

        self.hardware.on_write = advance
        response = await self.command(dict(route=dict(module=3, direction="left", feedNext=True)))
        self.assertEqual(self.events, [])
        self.assertIn("module 3", response["error"])
        self.assertNotIn((15, 315), self.hardware.writes)

    async def overlapped_route(self, route, on_write, on_tick=lambda now: None):
        async def sleep(seconds):
            deadline = self.now + seconds
            while self.now < deadline:
                await asyncio.sleep(0)

        async def tick():
            while True:
                self.now += 0.0005
                on_tick(self.now)
                await asyncio.sleep(0)

        self.controller.sleep = sleep
        self.hardware.sensors[0] = True
        self.hardware.on_write = on_write
        ticker = asyncio.ensure_future(tick())
        try:
            return await self.command(dict(route=dict(overlap=True, **route)))
        finally:
            ticker.cancel()

    async def test_overlapping_route_feeds_while_the_card_is_still_falling(self):
        written_at = {}
        landed = []

        def advance(channel, pulse):
            written_at.setdefault((channel, pulse), self.now)
            if (channel, pulse) == (3, 310):
                self.hardware.sensors[0] = False
                self.hardware.sensors[1] = True
            elif (channel, pulse) == (15, 315):
                self.hardware.sensors[0] = True

        def fall(now):
            opened = written_at.get((3, 310))
            if opened is not None and not landed and now - opened > 0.6:
                landed.append(now)
                self.hardware.sensors[1] = False
                self.hardware.sensors[2] = True

        response = await self.overlapped_route(
            dict(module=3, direction="left", feedNext=True), advance, fall)
        self.assertEqual(response, dict(status="routed", module=3, direction="left", fedNext=True))
        self.assertEqual(self.events, [dict(event="fed", status="ok", detected=True, empty=False)])
        self.assertGreaterEqual(written_at[(0, 300)] - written_at[(3, 310)], 0.12)
        self.assertGreaterEqual(written_at[(15, 315)] - written_at[(0, 300)], 0.2)
        self.assertLess(written_at[(15, 315)], landed[0])
        self.assertGreaterEqual(written_at[(7, 310)] - landed[0], 0.3)

    async def test_overlapping_route_never_feeds_over_a_card_no_lower_sensor_saw(self):
        def advance(channel, pulse):
            if (channel, pulse) == (0, 310):
                self.hardware.sensors[0] = False

        response = await self.overlapped_route(
            dict(module=3, direction="left", feedNext=True), advance)
        self.assertEqual(self.events, [])
        self.assertIn("module 3", response["error"])
        self.assertNotIn((15, 315), self.hardware.writes)

    async def test_overlapping_jam_recovery_leaves_the_next_card_in_module_one(self):
        fed = []

        def advance(channel, pulse):
            if (channel, pulse) == (3, 310) and not fed:
                self.hardware.sensors[0] = False
                self.hardware.sensors[1] = True
            elif (channel, pulse) == (15, 315):
                self.hardware.sensors[0] = True
                fed.append(len(self.hardware.writes))

        response = await self.overlapped_route(
            dict(module=3, direction="left", feedNext=True), advance)
        self.assertEqual(len(self.events), 1)
        self.assertIn("module 3", response["error"])
        self.assertNotIn((0, 310), self.hardware.writes[fed[0]:])
        self.assertTrue(self.hardware.sensors[0])

    async def test_overlapping_route_refuses_when_a_module_on_the_way_holds_a_card(self):
        self.hardware.sensors[1] = True
        response = await self.overlapped_route(dict(module=3, direction="left"), None)
        self.assertIn("module 2 still holds a card", response["error"])
        self.assertEqual(self.hardware.writes, [])

    async def test_scan_route_refuses_without_motion_when_module_one_is_empty(self):
        response = await self.command(
            dict(route=dict(module=2, direction="left", requireLoaded=True)))
        self.assertEqual(response, dict(error="no card loaded at module 1", noLoadedCard=True))
        self.assertEqual(self.hardware.writes, [])
        self.hardware.sensors[0] = True
        response = await self.command(
            dict(route=dict(module=1, direction="left", requireLoaded=True)))
        self.assertEqual(response["status"], "routed")

    async def test_checked_feed_refuses_without_motion_when_module_one_is_loaded(self):
        self.hardware.sensors[0] = True
        response = await self.command(dict(feeder=True, requireEmptyModuleOne=True))
        self.assertEqual(response, dict(error="module 1 still holds a card", moduleOneLoaded=True))
        self.assertEqual(self.hardware.writes, [])
        self.hardware.sensors[0] = False

        def arrive(channel, pulse):
            if (channel, pulse) == (15, 315):
                self.hardware.sensors[0] = True

        self.hardware.on_write = arrive
        response = await self.command(dict(feeder=True, requireEmptyModuleOne=True))
        self.assertEqual(response, dict(status="ok", detected=True, empty=False))

    async def test_partial_calibration_persists_atomically_and_validates(self):
        await self.command(dict(setConfig=dict(module=2, paddleOpenDelay=450)))
        self.assertTrue((await self.command(dict(storeConfig=True)))["written"])
        self.assertFalse((await self.command(dict(storeConfig=True)))["written"])
        replacement = Controller(self.hardware, self.controller.path, "test-pi")
        self.assertEqual(replacement.config["modules"][1]["paddleOpenDelay"], 450)
        with self.assertRaises(ValueError):
            await self.command(dict(setFeederConfig=dict(reverseDuration=-1)))
        self.controller.path.write_text('{"layout": 99}')
        with self.assertRaises(ValueError):
            Controller(self.hardware, self.controller.path, "test-pi")

    async def test_self_test_refuses_blocked_sensor_and_missing_driver(self):
        self.hardware.sensors[2] = True
        self.assertEqual((await self.command(dict(test=True)))["module"], 3)
        self.assertEqual(self.hardware.writes, [])
        self.hardware.driver_present = False
        self.assertEqual((await self.command(dict(test=True)))["servoDriver"], "missing")

    async def test_layout_switch_releases_previous_feeder_channel(self):
        await self.command(dict(feederValue=315))
        await self.command(dict(setChannelOffset=4))
        self.assertEqual(self.hardware.releases, 1)
        self.assertEqual(self.controller.feeder_channel, 13)
        self.assertEqual(self.controller.count, 3)
        with self.assertRaises(ValueError):
            await self.command(dict(setChannelOffset=2))

    async def test_second_servo_driver_adds_five_modules_on_its_own_channels(self):
        self.assertEqual(self.controller.count, 5)
        with self.assertRaises(ValueError):
            await self.command(dict(servo="bottom", module=6, position="open"))
        self.hardware.second_driver_present = True
        status = await self.command(dict(getStatus=True))
        self.assertEqual((status["servoDrivers"], status["maxModules"]), (2, 10))
        self.assertEqual(self.controller.feeder_channel, 15)
        self.assertEqual(self.controller.channel(6, "bottom"), 16)
        self.assertEqual(self.controller.channel(10, "pusher"), 30)
        await self.command(dict(servo="pusher", module=7, position="left"))
        self.assertEqual(self.hardware.writes[-2:], [(20, 310), (21, 295)])
        await self.command(dict(setChannelOffset=4))
        self.assertEqual((self.controller.count, self.controller.channel(4, "bottom")), (8, 16))

    async def test_sensor_pins_cap_the_module_count(self):
        self.hardware.second_driver_present = True
        self.hardware.sensor_count = 5
        self.assertEqual((await self.command(dict(getStatus=True)))["maxModules"], 5)

    async def test_five_module_stored_layout_loads_with_defaults_for_new_modules(self):
        legacy = dict(layout=1, channelOffset=0, feeder=dict(FEEDER_DEFAULTS),
                      modules=[dict(MODULE_DEFAULTS, paddleOpenDelay=450) for _ in range(5)])
        self.controller.path.write_text(json.dumps(legacy))
        replacement = Controller(self.hardware, self.controller.path, "test-pi")
        self.assertEqual(len(replacement.config["modules"]), 10)
        self.assertEqual(replacement.config["modules"][4]["paddleOpenDelay"], 450)
        self.assertEqual(replacement.config["modules"][5], MODULE_DEFAULTS)
        await replacement.command(dict(setConfig=dict(module=1, paddleOpenDelay=500)), self.emit)
        self.assertTrue((await replacement.command(dict(storeConfig=True), self.emit))["written"])
        self.assertEqual(json.loads(self.controller.path.read_text())["layout"], 2)

    async def test_self_test_keeps_gates_open_through_both_pusher_directions(self):
        await self.command(dict(setConfig=dict(module=1, bottomOpen=183, bottomClosed=453,
                                               paddleOpen=209, paddleClosed=453,
                                               pusherLeft=268, pusherNeutral=305, pusherRight=342)))
        response = await self.command(dict(test=True))
        self.assertEqual(response["status"], "test_complete")
        opened = self.hardware.writes.index((0, 183))
        self.assertEqual(self.hardware.writes[opened:opened + 7],
                         [(0, 183), (1, 209), (2, 268), (2, 342), (2, 305), (1, 453), (0, 453)])
        self.assertEqual(self.hardware.writes[-2:], [(15, 315), (15, 0)])

    async def test_emergency_stop_blocks_moves_and_reads_still_answer(self):
        self.controller.emergency_stop()
        self.assertEqual(await self.command(dict(feeder=True)), dict(error="stopped"))
        self.assertEqual(await self.command(dict(servo="pusher", module=1, position="left")),
                         dict(error="stopped"))
        self.assertIn("ir", await self.command(dict(readIR=True)))
        await self.controller.move(0, 310)
        self.assertEqual(self.hardware.writes, [])

    async def test_preview_has_deadman_timeout_and_idle_releases_paddle_state(self):
        await self.command(dict(feederValue=315))
        await self.command(dict(channel=1, value=310))
        self.now += 5.1
        await self.controller.maintenance(self.emit)
        self.assertIsNone(self.controller.preview_started)
        self.assertEqual(self.controller.paddle_opened, {})
        self.assertIn((15, 0), self.hardware.writes)


class SocketTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.hardware = FakeHardware()
        self.controller = Controller(self.hardware, Path(self.directory.name) / "config.json", "test-pi")
        self.service = ControllerServer(self.controller)
        self.path = str(Path(self.directory.name) / "controller.sock")
        self.server = await asyncio.start_unix_server(self.service.connect, path=self.path, limit=4096)
        self.addAsyncCleanup(self.shutdown)

    async def shutdown(self):
        self.server.close()
        await self.server.wait_closed()

    async def test_seq_busy_exclusive_owner_and_disconnect_cancels_motion(self):
        reader, writer = await asyncio.open_unix_connection(self.path)
        writer.write(b'{"seq":7,"getStatus":true}\n')
        reply = json.loads(await asyncio.wait_for(reader.readline(), 1))
        self.assertEqual(reply["seq"], 7)
        self.assertEqual(reply["version"], VERSION)
        other_reader, other_writer = await asyncio.open_unix_connection(self.path)
        self.assertEqual(json.loads(await other_reader.readline())["error"], "busy")
        other_writer.close()
        await other_writer.wait_closed()
        writer.write(b'{"seq":8,"feeder":true}\n')
        await asyncio.sleep(0.02)
        writer.write(b'{"seq":9,"neutral":true}\n')
        reply = json.loads(await asyncio.wait_for(reader.readline(), 1))
        self.assertEqual(reply, dict(error="busy", reason="another command is in progress", seq=9))
        writer.close()
        await writer.wait_closed()
        for attempt in range(100):
            if self.service.owner is None:
                break
            await asyncio.sleep(0.01)
        self.assertIsNone(self.service.owner)
        self.assertGreater(self.hardware.releases, 0)
        self.assertEqual(self.hardware.writes[-1], (15, 0))

    async def test_stop_interrupts_a_running_command_and_latches_until_neutral(self):
        reader, writer = await asyncio.open_unix_connection(self.path)
        writer.write(b'{"seq":1,"feeder":true}\n')
        await asyncio.sleep(0.02)
        writer.write(b'{"seq":2,"stop":true}\n')
        stopped = json.loads(await asyncio.wait_for(reader.readline(), 1))
        interrupted = json.loads(await asyncio.wait_for(reader.readline(), 1))
        self.assertEqual(stopped, dict(status="stopped", seq=2))
        self.assertEqual(interrupted, dict(error="stopped", seq=1))
        self.assertGreater(self.hardware.releases, 0)
        writes_after_stop = len(self.hardware.writes)
        writer.write(b'{"seq":3,"route":{"module":1,"direction":"left"}}\n')
        self.assertEqual(json.loads(await asyncio.wait_for(reader.readline(), 1)),
                         dict(error="stopped", seq=3))
        writer.write(b'{"seq":4,"getStatus":true}\n')
        self.assertTrue(json.loads(await asyncio.wait_for(reader.readline(), 1))["stopped"])
        self.assertEqual(len(self.hardware.writes), writes_after_stop)
        writer.write(b'{"seq":5,"neutral":true}\n')
        self.assertEqual(json.loads(await asyncio.wait_for(reader.readline(), 3)),
                         dict(status="ok", seq=5))
        self.assertFalse(self.controller.emergency_stopped)
        writer.close()
        await writer.wait_closed()


if __name__ == "__main__":
    unittest.main()
