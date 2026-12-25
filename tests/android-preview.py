"""Smoke-test the release APK on a fresh CI emulator with sample data only."""

from pathlib import Path
import re
import subprocess
import time
import xml.etree.ElementTree as ET


screens = Path("android-screens")
screens.mkdir(exist_ok=True)


def adb(*args):
    return subprocess.check_output(["adb", *args], timeout=30)


def capture(name):
    image = adb("exec-out", "screencap", "-p")
    assert image.startswith(b"\x89PNG")
    (screens / f"{name}.png").write_bytes(image)


def find(label, scroll=False):
    for attempt in range(16 if scroll else 10):
        time.sleep(1)
        adb("shell", "uiautomator", "dump", "/sdcard/screen.xml")
        tree = ET.fromstring(adb("exec-out", "cat", "/sdcard/screen.xml"))
        matches = []
        for node in tree.iter("node"):
            if any(label in map(str.strip, node.get(attr, "").split(","))
                   for attr in ("text", "content-desc")):
                x, y, right, bottom = map(int, re.findall(r"\d+", node.get("bounds")))
                matches.append(((x + right) // 2, (y + bottom) // 2))
        if matches:
            return max(matches, key=lambda center: center[1])
        if scroll and attempt % 2 == 1:
            adb("shell", "input", "swipe", "500", "1650", "500", "500", "400")
    raise AssertionError(f"Missing {label}")


def tap(label, scroll=False):
    x, y = find(label, scroll)
    adb("shell", "input", "tap", str(x), str(y))
    time.sleep(1)


try:
    adb("shell", "am", "start", "-W", "-n", "app.mirva/.MainActivity")
    tap("Try it with sample data", scroll=True)
    find("Try a purchase")
    capture("01-today")
    tap("Calendar")
    find("Periods")
    capture("02-calendar")
    tap("Plan")
    capture("03-plan")
    tap("Goals")
    capture("04-goals")
    tap("Settings")
    find("Privacy policy", scroll=True)
except Exception:
    capture("failure")
    print(adb("logcat", "-b", "crash", "-d").decode(errors="replace")[:12000])
    raise
