import importlib.util
from pathlib import Path
import unittest
from urllib.parse import urlencode


SCRIPTS = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("setup_hotspot", SCRIPTS / "setup-hotspot.py")
HOTSPOT = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(HOTSPOT)


class Completed:
    def __init__(self, stdout="", returncode=0):
        self.stdout = stdout
        self.returncode = returncode


class ScriptedRunner:
    def __init__(self, replies):
        self.replies = replies
        self.calls = []

    def __call__(self, arguments, input=None, check=False):
        self.calls.append(arguments)
        for prefix, reply in self.replies:
            if arguments[:len(prefix)] == prefix:
                return reply(arguments) if callable(reply) else reply
        return Completed()


class SetupHotspotTests(unittest.TestCase):
    def test_ssid_uses_the_end_of_the_wifi_address(self):
        self.assertEqual(HOTSPOT.hotspot_ssid("dc:a6:32:1a:b2:c3\n"), "Mault-Setup-B2C3")
        self.assertEqual(HOTSPOT.hotspot_ssid(""), "Mault-Setup-0000")

    def test_online_ignores_the_hotspot_and_disconnected_devices(self):
        self.assertFalse(HOTSPOT.is_online("wlan0:wifi:connected:mault-setup\neth0:ethernet:unavailable:\n"))
        self.assertFalse(HOTSPOT.is_online("wlan0:wifi:disconnected:\nlo:loopback:connected (externally):lo\n"))
        self.assertTrue(HOTSPOT.is_online("eth0:ethernet:connected:Wired connection 1\n"))
        self.assertTrue(HOTSPOT.is_online("wlan0:wifi:connected:mault-wifi\n"))

    def test_wifi_device_is_found_from_device_status(self):
        self.assertEqual(HOTSPOT.wifi_device("eth0:ethernet:unavailable:\nwlan0:wifi:disconnected:\n"), "wlan0")
        self.assertIsNone(HOTSPOT.wifi_device("eth0:ethernet:connected:Wired\n"))

    def test_scan_keeps_the_strongest_entry_and_hides_setup_networks(self):
        networks = HOTSPOT.parse_networks(
            "Home:40:WPA2\nHome:80:WPA2\nCafe\\:Bar:60:\n:90:WPA2\nMault-Setup-1234:99:\nGuest:20:--\n")
        self.assertEqual([network["ssid"] for network in networks], ["Home", "Cafe:Bar", "Guest"])
        self.assertTrue(networks[1]["open"])
        self.assertFalse(networks[0]["open"])

    def test_saved_wifi_connections_skip_the_hotspot(self):
        output = "mault-wifi:802-11-wireless\nmault-setup:802-11-wireless\nWired connection 1:802-3-ethernet\n"
        self.assertEqual(HOTSPOT.saved_wifi_connections(output), ["mault-wifi"])

    def test_submission_accepts_open_networks_and_a_setup_code(self):
        submission, errors = HOTSPOT.read_submission(urlencode(
            {"network": "Cafe", "other_network": "", "password": "", "country": "gb", "setup_code": "abcd-efgh-jklm"}))
        self.assertEqual(errors, [])
        self.assertEqual(submission["wifi_name"], "Cafe")
        self.assertEqual(submission["wifi_country"], "GB")

    def test_another_network_name_wins_over_the_list(self):
        submission, errors = HOTSPOT.read_submission(urlencode(
            {"network": "Cafe", "other_network": " Hidden ", "password": "secret123", "country": "US"}))
        self.assertEqual(errors, [])
        self.assertEqual(submission["wifi_name"], "Hidden")

    def test_submission_errors(self):
        cases = [
            {"network": "", "password": "", "country": "US"},
            {"network": "Home", "password": "short", "country": "US"},
            {"network": "Home", "password": "secret123", "country": "USA"},
            {"network": "Home", "password": "secret123", "country": "US", "setup_code": "ABCD"},
            {"network": "x" * 33, "password": "secret123", "country": "US"},
        ]
        for values in cases:
            _, errors = HOTSPOT.read_submission(urlencode(values))
            self.assertTrue(errors, values)

    def test_page_escapes_network_names_and_messages(self):
        page = HOTSPOT.render_page("Mault-Setup-1234", [{"ssid": "<b>evil</b>", "signal": 50, "open": False}],
                                   message="<script>")
        self.assertNotIn("<b>evil</b>", page)
        self.assertNotIn("<script>", page)
        self.assertIn("&lt;b&gt;evil&lt;/b&gt;", page)
        self.assertIn('role="alert"', page)
        self.assertIn('for="setup_code"', page)
        done = HOTSPOT.render_page("Mault-Setup-1234", [], submitted="<Home>")
        self.assertIn("Connecting to &lt;Home&gt;", done)

    def test_join_applies_wifi_and_waits_for_the_network(self):
        runner = ScriptedRunner([
            (["nmcli", "-t", "-f", "DEVICE,TYPE,STATE,CONNECTION"], Completed("wlan0:wifi:connected:mault-wifi\n")),
        ])
        hotspot = HOTSPOT.SetupHotspot(runner)
        self.assertTrue(hotspot.join({"wifi_name": "Home", "wifi_password": "secret123", "wifi_country": "US"}))
        add = next(call for call in runner.calls if call[:3] == ["nmcli", "connection", "add"])
        self.assertIn("Home", add)
        self.assertIn("secret123", add)

    def test_hotspot_is_an_open_access_point_on_the_fixed_address(self):
        runner = ScriptedRunner([])
        hotspot = HOTSPOT.SetupHotspot(runner)
        hotspot.ssid = "Mault-Setup-1234"
        self.assertTrue(hotspot.start("wlan0"))
        add = next(call for call in runner.calls if call[:3] == ["nmcli", "connection", "add"])
        self.assertIn("ap", add)
        self.assertIn("shared", add)
        self.assertIn("10.42.0.1/24", add)
        self.assertNotIn("wifi-sec.psk", add)

    def test_board_with_a_network_never_starts_the_hotspot(self):
        runner = ScriptedRunner([
            (["nmcli", "-t", "-f", "DEVICE,TYPE,STATE,CONNECTION"],
             Completed("eth0:ethernet:connected:Wired\nwlan0:wifi:disconnected:\n")),
        ])
        self.assertEqual(HOTSPOT.SetupHotspot(runner).run_setup(), 0)
        self.assertFalse(any(call[:3] == ["nmcli", "connection", "add"] for call in runner.calls))

    def test_nginx_sends_hotspot_requests_to_the_setup_page(self):
        config = (SCRIPTS / "nginx-mault.conf").read_text(encoding="utf-8")
        self.assertIn(f"{HOTSPOT.HOTSPOT_ADDRESS} 1;", config)
        self.assertIn(f"proxy_pass http://127.0.0.1:{HOTSPOT.PAGE_PORT};", config)
        dns = (SCRIPTS / "dnsmasq-mault-setup.conf").read_text(encoding="utf-8")
        self.assertIn(f"address=/#/{HOTSPOT.HOTSPOT_ADDRESS}", dns)


if __name__ == "__main__":
    unittest.main()
