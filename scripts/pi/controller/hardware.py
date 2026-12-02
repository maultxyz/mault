import contextlib
import glob
import time
from pathlib import Path


BOARDS = ("raspberry-pi", "orange-pi-zero4")
CHANNELS_PER_DRIVER = 16
IR_PINS = (17, 27, 22, 24, 25, 5, 6, 13, 19, 26)
HOPPER_PIN = 23
ZERO4_IR_PINS = (32, 33, 139, 131, 129)
ZERO4_HOPPER_PIN = 130
ZERO4_GPIO_PARENT = "2000000.pinctrl"
ZERO4_TWI0 = "2510000.twi"


def require_zero4():
    for filename in ("/etc/orangepi-release", "/etc/armbian-release"):
        path = Path(filename)
        if path.exists() and "BOARD=orangepizero4" in path.read_text().splitlines():
            return
    raise RuntimeError("Orange Pi Zero 4 profile requires a Zero 4 system image")


def zero4_device_number(device_class, prefix, parent):
    for entry in Path(device_class).glob(f"{prefix}*"):
        if parent in entry.resolve().parts:
            return int(entry.name.removeprefix(prefix))
    raise RuntimeError(f"Linux device for {parent} is unavailable")


class Hardware:
    def __init__(self, chip=None, bus=None, address=0x40, board="raspberry-pi"):
        from smbus import SMBus

        self.close_gpio = None
        self.bus = None
        self.address = address
        self.second_address = address + 1
        self.driver_ready = False
        self.second_driver_ready = False
        try:
            if board == "orange-pi-zero4":
                require_zero4()
                if bus is None:
                    try:
                        bus = zero4_device_number("/sys/class/i2c-dev", "i2c-", ZERO4_TWI0)
                    except RuntimeError as error:
                        raise RuntimeError("Enable the Zero 4 header TWI0 (i2c0 overlay) and reboot") from error
                self.open_zero4_gpio(chip)
            elif board == "raspberry-pi":
                self.open_raspberry_pi_gpio(chip)
                if bus is None:
                    bus = 1
            else:
                raise ValueError(f"Unsupported sorter board: {board}")
            try:
                self.bus = SMBus(bus)
            except OSError as error:
                print(f"I2C bus {bus} is unavailable ({error}); enable I2C and reboot", flush=True)
            if not self.present_driver():
                print(f"PCA9685 servo driver is not answering at 0x{address:02x}; "
                      "check its SDA/SCL and VCC/GND wiring and power", flush=True)
        except BaseException:
            self.close()
            raise

    @property
    def sensor_count(self):
        return len(self.ir_pins)

    def configure_driver(self, address):
        if self.bus is None:
            raise OSError("I2C bus is unavailable")
        self.release_channels(address)
        self.bus.write_byte_data(address, 0x00, 0x10)
        self.bus.write_byte_data(address, 0xFE, 121)
        self.bus.write_byte_data(address, 0x01, 0x04)
        self.bus.write_byte_data(address, 0x00, 0x20)
        time.sleep(0.005)
        self.bus.write_byte_data(address, 0x00, 0xA0)

    def initialize_driver(self):
        self.driver_ready = False
        self.configure_driver(self.address)
        self.driver_ready = True

    def initialize_second_driver(self):
        self.second_driver_ready = False
        self.configure_driver(self.second_address)
        self.second_driver_ready = True

    def release_channels(self, address=None):
        for channel in range(CHANNELS_PER_DRIVER):
            self.bus.write_byte_data(self.address if address is None else address,
                                     0x09 + channel * 4, 0x10)

    def open_raspberry_pi_gpio(self, chip):
        import lgpio

        def gpio_call(function, *args):
            try:
                return function(*args)
            except lgpio.error as error:
                raise OSError(str(error)) from error

        if chip is None:
            for path in sorted(glob.glob("/dev/gpiochip*")):
                candidate = gpio_call(lgpio.gpiochip_open, int(path.split("gpiochip")[-1]))
                if gpio_call(lgpio.gpio_get_chip_info, candidate)[3] == "pinctrl-rp1":
                    handle = candidate
                    break
                gpio_call(lgpio.gpiochip_close, candidate)
            else:
                raise RuntimeError("Pi 5 RP1 GPIO chip not found; use --gpio-chip after checking gpioinfo")
        else:
            handle = gpio_call(lgpio.gpiochip_open, chip)
        self.close_gpio = lambda: gpio_call(lgpio.gpiochip_close, handle)
        self.ir_pins, self.hopper_pin = IR_PINS, HOPPER_PIN
        claimed_pins = set()

        def set_bias(pin, pull_up):
            if pin in claimed_pins:
                gpio_call(lgpio.gpio_free, handle, pin)
                claimed_pins.remove(pin)
            gpio_call(lgpio.gpio_claim_input, handle, pin,
                      lgpio.SET_PULL_UP if pull_up else lgpio.SET_PULL_DOWN)
            claimed_pins.add(pin)

        for pin in (*self.ir_pins, self.hopper_pin):
            set_bias(pin, True)
        self.set_input_bias = set_bias
        self.active = lambda pin: gpio_call(lgpio.gpio_read, handle, pin) == 0

    def open_zero4_gpio(self, chip):
        import gpiod
        from gpiod.line import Bias, Direction, Value

        if chip is None:
            chip = zero4_device_number("/sys/bus/gpio/devices", "gpiochip", ZERO4_GPIO_PARENT)
        self.ir_pins, self.hopper_pin = ZERO4_IR_PINS, ZERO4_HOPPER_PIN
        inputs = gpiod.LineSettings(direction=Direction.INPUT, bias=Bias.PULL_UP, active_low=True)
        request = gpiod.request_lines(
            f"/dev/gpiochip{chip}", consumer="mault-sorter",
            config={(*self.ir_pins, self.hopper_pin): inputs},
        )
        self.close_gpio = request.release
        self.active = lambda pin: request.get_value(pin) == Value.ACTIVE

        def set_bias(pin, pull_up):
            request.reconfigure_lines(config={
                input_pin: gpiod.LineSettings(
                    direction=Direction.INPUT, active_low=True,
                    bias=Bias.PULL_DOWN if input_pin == pin and not pull_up else Bias.PULL_UP,
                )
                for input_pin in (*self.ir_pins, self.hopper_pin)
            })

        self.set_input_bias = set_bias

    def pwm(self, channel, pulse):
        if channel >= CHANNELS_PER_DRIVER:
            self.second_driver_pwm(channel - CHANNELS_PER_DRIVER, pulse)
            return
        if not self.driver_ready:
            if not pulse:
                return
            self.initialize_driver()
        try:
            self.bus.write_i2c_block_data(self.address, 0x06 + channel * 4,
                                         [0, 0, pulse & 255, pulse >> 8 if pulse else 0x10])
        except OSError:
            self.driver_ready = False
            if pulse:
                raise

    def second_driver_pwm(self, channel, pulse):
        if not self.second_driver_ready:
            if not pulse:
                return
            self.initialize_second_driver()
        try:
            self.bus.write_i2c_block_data(self.second_address, 0x06 + channel * 4,
                                         [0, 0, pulse & 255, pulse >> 8 if pulse else 0x10])
        except OSError:
            self.second_driver_ready = False
            if pulse:
                raise

    def release(self):
        if self.driver_ready:
            try:
                self.release_channels()
            except OSError:
                self.driver_ready = False
        if self.second_driver_ready:
            try:
                self.release_channels(self.second_address)
            except OSError:
                self.second_driver_ready = False

    def present(self, module):
        return self.active(self.ir_pins[module - 1])

    def sensor_connected(self, module):
        pin = self.ir_pins[module - 1]
        if self.active(pin):
            return True
        try:
            self.set_input_bias(pin, False)
            time.sleep(0.002)
            return not self.active(pin)
        finally:
            self.set_input_bias(pin, True)
            time.sleep(0.002)

    def hopper(self):
        return self.active(self.hopper_pin)

    def present_driver(self):
        if self.bus is None:
            return False
        try:
            mode = self.bus.read_byte_data(self.address, 0x00)
            if not self.driver_ready or mode & 0x10:
                self.initialize_driver()
            return True
        except OSError:
            self.driver_ready = False
            return False

    def present_second_driver(self):
        if self.bus is None:
            return False
        try:
            mode = self.bus.read_byte_data(self.second_address, 0x00)
            if not self.second_driver_ready or mode & 0x10:
                self.initialize_second_driver()
            return True
        except OSError:
            self.second_driver_ready = False
            return False

    def close(self):
        try:
            if self.bus is not None:
                try:
                    with contextlib.suppress(OSError):
                        self.release()
                finally:
                    self.bus.close()
                    self.bus = None
        finally:
            if self.close_gpio is not None:
                self.close_gpio()
                self.close_gpio = None
