#!/usr/bin/env python3
"""Simulator smoke + navigation test for Onchain Wire for G2.

Drives the official Even Hub simulator through its automation HTTP API
(--automation-port) and checks the three day-1 smoke criteria plus the
full day-2/3 navigation:

  1. Text renders in the 576x288 glasses frame (frame is not blank).
  2. A tap registers as an event and the page changes (digest -> story).
  3. Navigation completes the loop: story -> send (pairing code issued)
     -> back -> back to digest.

Requires: backend on :8787, Vite dev server on :5173, simulator running
with --automation-port 9898 under a display (Xvfb is fine).

Usage: python3 scripts/smoke-test.py
Writes screenshots to docs/simulator/.
"""
import io
import json
import sys
import time
import urllib.request

from PIL import Image

SIM = "http://127.0.0.1:9898"
OUT = "docs/simulator"


def get(path):
    with urllib.request.urlopen(SIM + path, timeout=15) as r:
        return r.read()


def post_input(action):
    req = urllib.request.Request(
        SIM + "/api/input",
        data=json.dumps({"action": action}).encode(),
        headers={"content-type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as r:
        return r.read()


def console_entries():
    raw = get("/api/console").decode("utf-8", "replace")
    try:
        entries = json.loads(raw)
        if isinstance(entries, dict):
            entries = entries.get("entries", [])
        return entries
    except json.JSONDecodeError:
        return []


def console_text():
    return "\n".join(str(e.get("message", e)) for e in console_entries())


def last_console_id():
    entries = console_entries()
    return entries[-1].get("id", 0) if entries else 0


def wait_console_since(needle, since_id, timeout=20):
    deadline = time.time() + timeout
    while time.time() < deadline:
        raw = get(f"/api/console?since_id={since_id}").decode("utf-8", "replace")
        try:
            entries = json.loads(raw)
            if isinstance(entries, dict):
                entries = entries.get("entries", [])
            text = "\n".join(str(e.get("message", e)) for e in entries)
        except json.JSONDecodeError:
            text = raw
        if needle in text:
            return True
        time.sleep(0.5)
    return False


def screenshot(name):
    # NOTE: /api/screenshot/glasses returns a solid-green frame in this
    # headless Xvfb environment (framebuffer readback quirk) even though
    # the simulator window renders correctly. So capture the X display
    # with ffmpeg and crop the glasses region of the simulator window.
    import subprocess

    raw = "/tmp/ow-xgrab.png"
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "x11grab",
         "-video_size", "1280x800", "-i", ":99", "-frames:v", "1", raw],
        check=True,
    )
    full = Image.open(raw).convert("RGB")
    # Locate the glasses frame by the bounding box of its green pixels
    # (the simulator window does not open at a fixed position).
    px = full.load()
    w, h = full.size
    xs, ys = [], []
    for y in range(0, 340):
        for x in range(400, w):
            r, g, b = px[x, y]
            if g > 70 and g >= r + 30 and g >= b + 30:
                xs.append(x)
                ys.append(y)
    if xs:
        box = (max(0, min(xs) - 8), max(0, min(ys) - 8),
               min(w, max(xs) + 9), min(h, max(ys) + 9))
        img = full.crop(box)
    else:
        img = full.crop((505, 0, 1115, 305))
    path = f"{OUT}/{name}"
    img.save(path)
    return img


def bright_pixels(img):
    # Glasses UI is green text on black: count green-dominant lit pixels.
    # A uniform frame (no render) yields ~0.
    px = img.convert("RGB").load()
    w, h = img.size
    n = 0
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            if g > 70 and g >= r + 30 and g >= b + 30:
                n += 1
    return n


def wait_console(needle, timeout=20):
    deadline = time.time() + timeout
    while time.time() < deadline:
        if needle in console_text():
            return True
        time.sleep(0.5)
    return False


results = []


def check(name, ok, detail=""):
    results.append((name, ok))
    print(f"{'PASS' if ok else 'FAIL'} - {name} {detail}")


def main():
    assert get("/api/ping").strip() == b"pong", "simulator automation API not up"

    # --- Smoke 1: text renders in the 576x288 frame -------------------
    ok = wait_console("OW: screen=digest stories=6")
    check("digest screen reached (console)", ok)
    api_frame = Image.open(io.BytesIO(get("/api/screenshot/glasses")))
    check("glasses framebuffer is 576x288", api_frame.size == (576, 288), str(api_frame.size))
    img_digest = screenshot("01-digest.png")
    bp = bright_pixels(img_digest)
    check("text renders in frame (non-blank)", bp > 1500, f"green px={bp}")

    # --- Smoke 2: a tap registers and changes the page ----------------
    post_input("click")
    ok = wait_console("OW: screen=story")
    check("tap on list opens the story screen", ok)
    logs = console_text()
    check("tap read as a list event", "OW: event list" in logs)
    img_story = screenshot("02-story.png")
    diff = sum(
        1
        for a, b in zip(img_digest.convert("L").tobytes(), img_story.convert("L").tobytes())
        if abs(a - b) > 12
    )
    check("page content changed after tap", diff > 3000, f"diff px={diff}")

    # --- Navigation: story -> send (pairing) --------------------------
    mark = last_console_id()
    post_input("click")
    ok = wait_console_since("OW: screen=send", mark)
    check("tap on story opens the Send to my Telegram screen", ok)
    img_send = screenshot("03-send-pairing.png")
    check("send screen renders", bright_pixels(img_send) > 800)

    # --- Back navigation: send -> story -> digest ----------------------
    mark = last_console_id()
    post_input("double_click")
    ok = wait_console_since("OW: screen=story", mark, timeout=10)
    check("double-tap goes back to the story", ok)
    mark = last_console_id()
    post_input("double_click")
    ok = wait_console_since("OW: screen=digest", mark, timeout=10)
    check("double-tap returns to the digest screen (console)", ok)
    time.sleep(1.0)
    img_back = screenshot("04-back-to-digest.png")
    diff_back = sum(
        1
        for a, b in zip(img_digest.convert("L").tobytes(), img_back.convert("L").tobytes())
        if abs(a - b) > 12
    )
    check("digest list is shown again (frame matches)", diff_back < 3000, f"diff px={diff_back}")

    failed = [n for n, ok in results if not ok]
    print(f"\n{len(results) - len(failed)}/{len(results)} simulator checks passed")
    if failed:
        print("FAILED:", ", ".join(failed))
        sys.exit(1)


if __name__ == "__main__":
    main()
