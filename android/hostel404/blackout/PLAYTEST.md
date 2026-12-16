# First escape | v0.13.0
### Give the player this part only
1. Use a phone you normally play on. Keep its security settings. No install is needed for browser solo.
2. Start a **new** game. Choose the difficulty you want. Use only the hints inside the game. Escape the fourth floor.
3. Play normally. If stuck, say what you are trying to do. Stop any time. Tell the observer if you want a hint.
4. At the end: What happened to the missing student? What felt tense? Where were you lost rather than challenged? Would you play another round?

### Observer: no hints unless asked
- Screen for prior play or exposure to answer-bearing screenshots. Separate first-timers from repeats; record mode, device, screen orientation, sound on/off and difficulty. For co-op also note party size and host vs guest.
- Start time at first controllable frame. Stop at the night report. Log unfinished runs, voluntary stops, external hints and interruptions separately. Collect only game observations, no names or network identifiers. Do not prime the player with a target duration.
- Mark first map use, key, each fuse, note, first and last slot, latch, generator, outage, backup, register, relay and exit. Record mistaken searches, trips, captures, latch retries and unreadable prompts. If stuck, first ask "What do you think the next step is?" Mark any outside guidance.
- Record first-time completion rate and median plus range per mode and difficulty. Aiming for 15–20 minutes for a first solo escape is a **hypothesis**. A practiced script, visual rendering delay, idling and retries after hints are not first-play evidence. Do not add waits merely to inflate the clock.
- Separately on two devices, check joining, backgrounding/rejoining, and releasing the switch by lifting the finger, changing tasks or losing the connection. Check whether the remaining player can still escape. Never share a host URL or QR code in screenshots.

### Repeatable QA (contains spoilers)
From this directory set CHROMIUM to a Playwright-compatible executable. Install Playwright in a test environment, serve only on loopback. For the current committed static build:
- `python tests/practiced_route.py hard`, then omit `hard` for easy. The program already knows the geometry, walks using W, calls the normal look function and taps controls. No position writes or time jumps. Normal browser clock, draw calls suppressed. Not a GPU or phone benchmark.
- `node tests/web_skips.js` checks 512 random logic fixtures, not network security. `python tests/overlay.py` checks dialog bounds. `python tests/circuit.py web visual` uses actual WebGL but synthetic player positions. Use CAPTURE_DIR to save screenshots. Never show the puzzle screenshots to a first-time player.
- To test Android's web client use a fresh host preview and HOST_URL as specified in HANDOVER.md. `python tests/circuit.py multi hard` uses two Chromium clients. Real hotspot behavior, backgrounding and performance still need physical phones.
