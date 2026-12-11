#!/usr/bin/env python3
# Opens a "Mault-Setup-XXXX" Wi-Fi network when the board starts without a
# network, so a phone can give it Wi-Fi details (and optionally a setup code
# from Mault) without editing mault-config.txt. mault-setup-hotspot.service runs
# it as root on every boot, with python3 -I from /usr/local/lib/mault, never from
# a release. The page is served on 127.0.0.1 and reached through nginx only for
# requests that arrive on the hotspot address; dnsmasq answers every name with
# that address so phones open the page as a sign-in page.
# While the hotspot is idle the board retries its saved Wi-Fi now and then, so
# a router that was slow to start never leaves it stuck in setup mode.
import html
import importlib.util
import re
import shutil
import subprocess
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs

HOTSPOT_CONNECTION_NAME = "mault-setup"
HOTSPOT_SSID_PREFIX = "Mault-Setup-"
HOTSPOT_ADDRESS = "10.42.0.1"
PAGE_PORT = 8766
WAIT_FOR_NETWORK_SECONDS = 90
SAVED_WIFI_RETRY_SECONDS = 300
IDLE_BEFORE_RETRY_SECONDS = 120
JOIN_WAIT_SECONDS = 45
MAX_FORM_BYTES = 4096
DEFAULT_COUNTRY = "US"
SERVICE_USER = "mault-service"

BOOT_CONFIG_SPEC = importlib.util.spec_from_file_location(
    "mault_boot_config", Path(__file__).resolve().with_name("boot-config.py"))
BOOT_CONFIG = importlib.util.module_from_spec(BOOT_CONFIG_SPEC)
BOOT_CONFIG_SPEC.loader.exec_module(BOOT_CONFIG)


def system_run(arguments, input=None, check=False):
    return subprocess.run(arguments, input=input, text=True, check=check,
                          stdout=subprocess.PIPE, stderr=subprocess.PIPE)


def hotspot_ssid(mac_address):
    suffix = re.sub(r"[^0-9a-fA-F]", "", mac_address)[-4:].upper()
    return HOTSPOT_SSID_PREFIX + (suffix or "0000")


def split_terse(line):
    return [field.replace("\\:", ":") for field in re.split(r"(?<!\\):", line)]


def is_online(device_status_output):
    for line in device_status_output.splitlines():
        fields = split_terse(line)
        if len(fields) < 4:
            continue
        _device, kind, state, connection = fields[:4]
        if kind in ("ethernet", "wifi") and state == "connected" and connection != HOTSPOT_CONNECTION_NAME:
            return True
    return False


def wifi_device(device_status_output):
    for line in device_status_output.splitlines():
        fields = split_terse(line)
        if len(fields) >= 2 and fields[1] == "wifi":
            return fields[0]
    return None


def parse_networks(scan_output):
    strongest = {}
    for line in scan_output.splitlines():
        fields = split_terse(line)
        if len(fields) < 3 or not fields[0]:
            continue
        ssid, signal, security = fields[0], fields[1], fields[2]
        if ssid.startswith(HOTSPOT_SSID_PREFIX):
            continue
        strength = int(signal) if signal.isdigit() else 0
        if ssid not in strongest or strength > strongest[ssid]["signal"]:
            strongest[ssid] = {"ssid": ssid, "signal": strength, "open": security in ("", "--")}
    return sorted(strongest.values(), key=lambda network: -network["signal"])


def saved_wifi_connections(connection_output):
    names = []
    for line in connection_output.splitlines():
        fields = split_terse(line)
        if len(fields) >= 2 and fields[1] == "802-11-wireless" and fields[0] != HOTSPOT_CONNECTION_NAME:
            names.append(fields[0])
    return names


def read_submission(body):
    values = {key: items[0] for key, items in parse_qs(body, keep_blank_values=True).items()}
    ssid = values.get("other_network", "").strip() or values.get("network", "").strip()
    submission = {
        "wifi_name": ssid,
        "wifi_password": values.get("password", ""),
        "wifi_country": values.get("country", "").strip().upper() or DEFAULT_COUNTRY,
        "setup_code": values.get("setup_code", "").strip(),
    }
    errors = [] if ssid else ["Choose your Wi-Fi network."]
    if len(ssid.encode("utf-8")) > 32:
        errors.append("Wi-Fi network names are at most 32 bytes.")
    errors.extend(BOOT_CONFIG.wifi_errors(ssid, submission["wifi_password"], submission["wifi_country"],
                                          allows_open_network=True))
    code = submission["setup_code"]
    if code and not BOOT_CONFIG.SETUP_CODE_PATTERN.fullmatch(BOOT_CONFIG.normalize_setup_code(code)):
        errors.append("The setup code is the 12-character code from Mault, like ABCD-EFGH-JKLM.")
    return submission, errors


def render_page(ssid, networks, message=None, submitted=None):
    escape = html.escape
    if submitted:
        body = f"""<h1>Connecting to {escape(submitted)}</h1>
<p>The board is leaving this setup network to join your Wi-Fi. Reconnect your phone to your usual network.</p>
<p>In a minute or two the board shows up in Mault under Settings, Raspberry Pis. Without a setup code, open
<b>http://mault.local</b> on your network to link it.</p>
<p>If the board can't join, the {escape(ssid)} network comes back. Connect to it again to see what went wrong.</p>"""
    else:
        options = "".join(
            f'<option value="{escape(network["ssid"], quote=True)}">{escape(network["ssid"])}'
            f'{" (open)" if network["open"] else ""}</option>'
            for network in networks)
        alert = f'<p class="error" role="alert">{escape(message)}</p>' if message else ""
        body = f"""<h1>Set up your Mault sorter</h1>
<p>Choose the Wi-Fi network the board should use. It connects to Mault through it.</p>
{alert}
<form method="post" action="/connect">
<label for="network">Wi-Fi network</label>
<select id="network" name="network">{options}<option value="">Another network</option></select>
<label for="other_network">Another network's name</label>
<input id="other_network" name="other_network" autocomplete="off" autocapitalize="none">
<label for="password">Wi-Fi password</label>
<input id="password" name="password" type="password" autocomplete="off">
<label for="country">Country (two letters, for example US, GB, DE or FR)</label>
<input id="country" name="country" value="{DEFAULT_COUNTRY}" maxlength="2" autocapitalize="characters">
<label for="setup_code">Setup code from Mault (optional)</label>
<input id="setup_code" name="setup_code" autocomplete="off" autocapitalize="characters" placeholder="ABCD-EFGH-JKLM">
<p class="hint">Make one in Mault under Settings, Raspberry Pis, Set up a Raspberry Pi. With it, the board links to
your organization on its own.</p>
<button type="submit">Connect</button>
</form>"""
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mault setup</title>
<style>
body {{ font-family: system-ui, sans-serif; max-width: 32rem; margin: 0 auto; padding: 1.5rem; line-height: 1.5;
  color: #1a1a1a; background: #fff; }}
label {{ display: block; margin-top: 1rem; font-weight: 600; }}
input, select, button {{ font: inherit; width: 100%; box-sizing: border-box; padding: .6rem; margin-top: .25rem;
  border: 1px solid #6b6b6b; border-radius: .5rem; }}
button {{ margin-top: 1.5rem; background: #5b21b6; color: #fff; border: 0; font-weight: 600; }}
.hint {{ font-size: .9rem; color: #444; }}
.error {{ color: #9f1239; font-weight: 600; }}
</style></head><body><main>{body}</main></body></html>"""


class SetupHotspot:
    def __init__(self, run=system_run, now=time.monotonic):
        self.run = run
        self.now = now
        self.message = None
        self.networks = []
        self.ssid = HOTSPOT_SSID_PREFIX + "0000"
        self.submission = None
        self.last_request_at = 0.0
        self.submitted = threading.Event()

    def device_status(self):
        return self.run(["nmcli", "-t", "-f", "DEVICE,TYPE,STATE,CONNECTION", "device", "status"]).stdout or ""

    def online(self):
        return is_online(self.device_status())

    def wait_for_network(self, seconds):
        deadline = self.now() + seconds
        while self.now() < deadline:
            if self.online():
                return True
            time.sleep(5)
        return self.online()

    def scan(self, device):
        self.run(["rfkill", "unblock", "wifi"])
        output = self.run(["nmcli", "-t", "-f", "SSID,SIGNAL,SECURITY", "device", "wifi", "list",
                           "ifname", device, "--rescan", "yes"]).stdout or ""
        self.networks = parse_networks(output)

    def ensure_wifi_country(self):
        if not shutil.which("raspi-config"):
            return
        current = self.run(["raspi-config", "nonint", "get_wifi_country"]).stdout or ""
        if not re.fullmatch(r"[A-Z]{2}", current.strip()):
            self.run(["raspi-config", "nonint", "do_wifi_country", DEFAULT_COUNTRY])

    def start(self, device):
        self.run(["nmcli", "connection", "delete", HOTSPOT_CONNECTION_NAME])
        self.run(["nmcli", "connection", "add", "type", "wifi", "con-name", HOTSPOT_CONNECTION_NAME,
                  "ifname", device, "ssid", self.ssid, "autoconnect", "no",
                  "802-11-wireless.mode", "ap", "802-11-wireless.band", "bg",
                  "ipv4.method", "shared", "ipv4.addresses", f"{HOTSPOT_ADDRESS}/24", "ipv6.method", "disabled"])
        return self.run(["nmcli", "--wait", "20", "connection", "up", HOTSPOT_CONNECTION_NAME]).returncode == 0

    def stop(self):
        self.run(["nmcli", "connection", "down", HOTSPOT_CONNECTION_NAME])
        self.run(["nmcli", "connection", "delete", HOTSPOT_CONNECTION_NAME])

    def try_saved_wifi(self):
        output = self.run(["nmcli", "-t", "-f", "NAME,TYPE", "connection", "show"]).stdout or ""
        for name in saved_wifi_connections(output):
            if self.run(["nmcli", "--wait", "30", "connection", "up", name]).returncode == 0:
                return True
        return False

    def join(self, submission):
        BOOT_CONFIG.apply_wifi(submission["wifi_name"], submission["wifi_password"], submission["wifi_country"],
                               self.run, JOIN_WAIT_SECONDS)
        return self.wait_for_network(JOIN_WAIT_SECONDS)

    def restart_mault(self):
        uid = self.run(["id", "-u", SERVICE_USER]).stdout.strip()
        if uid.isdigit():
            self.run(["systemctl", "--user", f"--machine={SERVICE_USER}@.host", "restart", "mault-api.service"])

    def handler(self):
        hotspot = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, format, *args):
                pass

            def send_page(self, page, status=200):
                data = page.encode("utf-8")
                self.send_response(status)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Cache-Control", "no-store")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

            def do_GET(self):
                hotspot.last_request_at = hotspot.now()
                self.send_page(render_page(hotspot.ssid, hotspot.networks, hotspot.message))

            def do_POST(self):
                hotspot.last_request_at = hotspot.now()
                length = int(self.headers.get("Content-Length") or 0)
                if self.path != "/connect" or not 0 < length <= MAX_FORM_BYTES:
                    self.send_page(render_page(hotspot.ssid, hotspot.networks, "Send the form again."), 400)
                    return
                submission, errors = read_submission(self.rfile.read(length).decode("utf-8", "replace"))
                if errors:
                    self.send_page(render_page(hotspot.ssid, hotspot.networks, " ".join(errors)), 400)
                    return
                self.send_page(render_page(hotspot.ssid, hotspot.networks, submitted=submission["wifi_name"]))
                hotspot.submission = submission
                hotspot.submitted.set()

        return Handler

    def serve_until_submitted(self):
        next_saved_retry = self.now() + SAVED_WIFI_RETRY_SECONDS
        while not self.submitted.wait(10):
            if self.online():
                return "online"
            idle = self.now() - self.last_request_at > IDLE_BEFORE_RETRY_SECONDS
            if self.now() >= next_saved_retry and idle:
                next_saved_retry = self.now() + SAVED_WIFI_RETRY_SECONDS
                self.stop()
                if self.try_saved_wifi():
                    return "online"
                return "restart"
        return "submitted"

    def run_setup(self):
        status = self.device_status()
        device = wifi_device(status)
        if not device:
            return 0
        if self.wait_for_network(WAIT_FOR_NETWORK_SECONDS):
            return 0
        mac = Path(f"/sys/class/net/{device}/address")
        self.ssid = hotspot_ssid(mac.read_text() if mac.exists() else "")
        server = ThreadingHTTPServer(("127.0.0.1", PAGE_PORT), self.handler())
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            while True:
                self.ensure_wifi_country()
                self.scan(device)
                if not self.start(device):
                    print("[setup-hotspot] Could not start the setup network.", file=sys.stderr)
                    return 1
                print(f"[setup-hotspot] No network: join {self.ssid} to set up Wi-Fi.")
                self.submitted.clear()
                outcome = self.serve_until_submitted()
                if outcome == "online":
                    self.stop()
                    return 0
                if outcome == "restart":
                    continue
                time.sleep(2)
                self.stop()
                submission = self.submission
                if self.join(submission):
                    if submission["setup_code"]:
                        BOOT_CONFIG.write_setup_code(submission["setup_code"])
                        self.restart_mault()
                    print(f"[setup-hotspot] Joined {submission['wifi_name']}.")
                    return 0
                self.run(["nmcli", "connection", "delete", BOOT_CONFIG.WIFI_CONNECTION_NAME])
                self.message = (f"The board couldn't join {submission['wifi_name']}. "
                                "Check the network and password, then try again.")
        finally:
            server.shutdown()


if __name__ == "__main__":
    sys.exit(SetupHotspot().run_setup())
