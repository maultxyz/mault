#!/usr/bin/env python3
# Applies the login, SSH and Wi-Fi settings from mault-config.txt on the SD
# card's boot partition (mault-boot-config.service, every boot, as root, with
# python3 -I from /usr/local/lib/mault, never from a release).
# Raspberry Pi Imager doesn't offer OS customisation for custom images, so this
# file is how an image owner gets a login. Applied passwords are erased from
# the file and a Status line records the result, readable from any computer.
# hosting= is read once by setup.sh on first boot (--print-hosting). A
# setup_code= from Mault is handed to the service in /var/lib/mault-system,
# where the linked runtime redeems it to link the board without a link code.
# setup-hotspot.py imports this file to apply what the setup hotspot collects.
import datetime
import os
import re
import subprocess
import sys
from pathlib import Path

DEFAULT_PATH = Path("/boot/firmware/mault-config.txt")
SETUP_CODE_PATH = Path("/var/lib/mault-system/setup-code")
SECRET_KEYS = ("password", "wifi_password", "setup_code")
SETUP_CODE_PATTERN = re.compile(r"[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{12}")
WIFI_PASSWORD_MIN_LENGTH = 8
WIFI_PASSWORD_MAX_LENGTH = 64
USERNAME_PATTERN = re.compile(r"[a-z][a-z0-9_-]{0,31}")
COUNTRY_PATTERN = re.compile(r"[A-Z]{2}")
RESERVED_USERNAMES = {"root", "mault-service"}
FIRST_REGULAR_UID = 1000
LOGIN_GROUPS = ("sudo", "adm", "video", "dialout", "gpio", "i2c", "plugdev", "netdev", "bluetooth")
WIFI_CONNECTION_NAME = "mault-wifi"
STATUS_PREFIX = "# Status:"
SETTING = re.compile(r"\s*([a-z_]+)\s*=(.*)")
HOSTING_CHOICES = {"mault.xyz": "hosted", "hosted": "hosted", "self": "self", "self-hosted": "self"}


def read_settings(text):
    settings = {}
    for line in text.splitlines():
        match = SETTING.fullmatch(line)
        if match:
            settings[match[1]] = match[2].strip()
    return settings


def normalize_setup_code(value):
    return re.sub(r"[\s-]", "", value.upper())


def hosting_choice(settings):
    value = settings.get("hosting", "").strip().lower()
    return HOSTING_CHOICES.get(value) if value else None


def rewrite(text, status):
    lines = []
    for line in text.splitlines():
        match = SETTING.fullmatch(line)
        if match and match[1] in SECRET_KEYS:
            line = f"{match[1]}="
        elif line.startswith(STATUS_PREFIX):
            line = f"{STATUS_PREFIX} {status}"
        lines.append(line)
    if not any(line.startswith(STATUS_PREFIX) for line in lines):
        lines.insert(0, f"{STATUS_PREFIX} {status}")
    return "\n".join(lines) + "\n"


def user_uid(username):
    import pwd

    try:
        return pwd.getpwnam(username).pw_uid
    except KeyError:
        return None


def existing_groups(names):
    import grp

    found = []
    for name in names:
        try:
            grp.getgrnam(name)
            found.append(name)
        except KeyError:
            pass
    return found


def validate(settings, uid_of=user_uid):
    errors = []
    username = settings.get("username", "")
    password = settings.get("password", "")
    if password and not username:
        errors.append("password is set but username is empty")
    if username and password:
        if not USERNAME_PATTERN.fullmatch(username) or username in RESERVED_USERNAMES:
            errors.append(f"username {username!r} isn't allowed")
        else:
            uid = uid_of(username)
            if uid is not None and uid < FIRST_REGULAR_UID:
                errors.append(f"username {username!r} is a system account")
    if settings.get("hosting", "").strip() and hosting_choice(settings) is None:
        errors.append("hosting must be mault.xyz or self")
    if settings.get("ssh", "no").lower() not in ("yes", "no", ""):
        errors.append("ssh must be yes or no")
    errors.extend(wifi_errors(settings.get("wifi_name", ""), settings.get("wifi_password", ""),
                              settings.get("wifi_country", "")))
    setup_code = settings.get("setup_code", "")
    if setup_code and not SETUP_CODE_PATTERN.fullmatch(normalize_setup_code(setup_code)):
        errors.append("setup_code must be the 12-character code from Mault")
    return errors


def wifi_errors(name, password, country, allows_open_network=False):
    errors = []
    if password and not name:
        errors.append("wifi_password is set but wifi_name is empty")
    if name and (password or allows_open_network):
        if password and not WIFI_PASSWORD_MIN_LENGTH <= len(password) <= WIFI_PASSWORD_MAX_LENGTH:
            errors.append(f"wifi_password must be {WIFI_PASSWORD_MIN_LENGTH} to {WIFI_PASSWORD_MAX_LENGTH} characters")
        if not COUNTRY_PATTERN.fullmatch(country.upper()):
            errors.append("wifi_country must be a two-letter country code")
    return errors


def apply_login(username, password, run, uid_of=user_uid, groups_of=existing_groups):
    groups = ",".join(groups_of(LOGIN_GROUPS))
    if uid_of(username) is None:
        run(["useradd", "--create-home", "--shell", "/bin/bash", "--groups", groups, username])
    else:
        run(["usermod", "--append", "--groups", groups, username])
    run(["chpasswd"], input=f"{username}:{password}\n")


def apply_ssh(run):
    run(["systemctl", "enable", "ssh"])
    run(["systemctl", "start", "--no-block", "ssh"])


def apply_wifi(name, password, country, run, wait_seconds=20):
    run(["raspi-config", "nonint", "do_wifi_country", country], check=False)
    run(["rfkill", "unblock", "wifi"], check=False)
    run(["nmcli", "connection", "delete", WIFI_CONNECTION_NAME], check=False)
    security = ["wifi-sec.key-mgmt", "wpa-psk", "wifi-sec.psk", password] if password else []
    run(["nmcli", "connection", "add", "type", "wifi", "con-name", WIFI_CONNECTION_NAME,
         "ifname", "wlan0", "ssid", name, *security, "connection.autoconnect", "yes"])
    return run(["nmcli", "--wait", str(wait_seconds), "connection", "up", WIFI_CONNECTION_NAME], check=False)


def write_setup_code(code, path=SETUP_CODE_PATH):
    temporary = path.with_name(path.name + ".tmp")
    previous_umask = os.umask(0o027)
    try:
        temporary.write_text(normalize_setup_code(code) + "\n", encoding="utf-8")
        os.chmod(temporary, 0o640)
        os.replace(temporary, path)
    finally:
        os.umask(previous_umask)


def system_run(arguments, input=None, check=True):
    return subprocess.run(arguments, input=input, text=True, check=check,
                          stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def apply(settings, run=system_run, uid_of=user_uid, groups_of=existing_groups, save_setup_code=write_setup_code):
    errors = validate(settings, uid_of)
    if errors:
        return "error: " + "; ".join(errors)
    applied = []
    username = settings.get("username", "")
    password = settings.get("password", "")
    if username and password:
        apply_login(username, password, run, uid_of, groups_of)
        applied.append(f"login {username}")
    if settings.get("ssh", "no").lower() == "yes":
        apply_ssh(run)
        applied.append("SSH on")
    setup_code = settings.get("setup_code", "")
    if setup_code:
        save_setup_code(setup_code)
        applied.append("setup code saved")
    wifi_name = settings.get("wifi_name", "")
    wifi_password = settings.get("wifi_password", "")
    if wifi_name and wifi_password:
        apply_wifi(wifi_name, wifi_password, settings["wifi_country"].upper(), run)
        applied.append(f"Wi-Fi {wifi_name}")
    return "applied " + ", ".join(applied) if applied else None


def main(path, run=system_run, uid_of=user_uid, groups_of=existing_groups, save_setup_code=write_setup_code):
    if not path.is_file():
        return 0
    text = path.read_text(encoding="utf-8-sig")
    try:
        result = apply(read_settings(text), run, uid_of, groups_of, save_setup_code)
    except OSError as error:
        result = f"error: {error.strerror or error}"
    except subprocess.CalledProcessError as error:
        result = f"error: {' '.join(error.cmd[:2])} failed ({(error.stderr or '').strip()[:200]})"
    if result is None:
        return 0
    stamp = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
    path.write_text(rewrite(text, f"{result} ({stamp})"), encoding="utf-8")
    print(f"[boot-config] {result}")
    return 1 if result.startswith("error") else 0


def print_hosting(path):
    if path.is_file():
        print(hosting_choice(read_settings(path.read_text(encoding="utf-8-sig"))) or "")
    return 0


if __name__ == "__main__":
    if sys.argv[1:2] == ["--print-hosting"]:
        sys.exit(print_hosting(Path(sys.argv[2]) if len(sys.argv) > 2 else DEFAULT_PATH))
    sys.exit(main(Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_PATH))
