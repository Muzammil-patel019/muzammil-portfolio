# Hostel 404: Blackout | development handover
Branch: `dev/blackout-night`. Last working checkpoint: `9114bcf11c1ca6221270015b30263d5e676987e9` (v0.12.2); Android parent `0552cca41f6dcce2a6d683bff117d72872a40868`, web solo source `ea762c521aaf55b7926fe641692c3a19de763e3a`.
Never merge this branch into production. Publish only new, versioned files under `web/public/game/dev/` from a clean main-based branch. Leave all old URLs and the games page unchanged.

## v0.12.2
- [Signed playtest APK](web/public/game/dev/blackout/0.12.2/Hostel404-Blackout-0.12.2.apk) · [Browser files](web/public/game/dev/blackout/0.12.2/index.html). Website published as `ffae59f` through [additive PR #55](https://github.com/Muzammil-patel019/muzammil-portfolio/pull/55): [APK](https://www.muzammilpatel.com/game/dev/blackout/0.12.2/Hostel404-Blackout-0.12.2.apk), [browser solo](https://www.muzammilpatel.com/game/dev/blackout/0.12.2/index.html).
- SHA-256 `73ffb00e823eb1e0a3f77cfa38bf703f63565d7227ad74afe62e7073cf3be892`; v2/v3 signed, code 122, SDK 26–35. Independent `com.nightshift.hostel404.blackout.playtest` avoids replacing older signed builds. No signing material in git. Keep Android protections on. No Roll Call scratch files used.
- Done: version labels on host, guest and web HUD. No gameplay changes. Confirmed 32 APK assets and exact students.jpg, portrait.js, world.js and game.js parity. Eight portraits rendered in host lobby. The public browser starts in solo; no lobby picker there.
- Passed: 80 randomized Java matches, Chromium desktop simulation of phone sizes 844×390 and 390×844, browser solo routes, gate, replay and radio ending. Two loopback clients verified cast selection, scatter, movement, light, shared fuses, reload, endings and replay with drawing stubbed for that test only. Separate screen captures used real WebGL software rendering. No physical install, phone FPS, hotspot or microphone test.
- Known issues: current live gameplay is multi-floor and reveals all fuse room numbers; placement is predictable. Previous Android debug APK lacks current art. No duration claim. Failed setup: system Chromium wrapper lacked a binary; use a working Playwright browser. Direct ECJ compilation needs SDK core-lambda-stubs.jar on bootclasspath.

## Build and run
1. Checkout this branch. From repo root: `python -m http.server 8060 --bind 127.0.0.1 --directory web/public`; open `http://127.0.0.1:8060/game/dev/blackout/0.12.2/index.html`. Solo state runs locally; do not serve on public interfaces.
2. Android project: `cd android/hostel404/blackout`. JDK 17, Gradle 8.9, SDK/build tools 35, AGP 8.7.3: `gradle :app:assembleDebug` for a separate debug app; release: `gradle :app:assembleRelease`, zipalign, sign externally with apksigner, verify with `apksigner verify --verbose --print-certs` and `aapt dump badging`. This build used ECJ 8 bytecode, D8, AAPT2 and those SDK signing tools, not Gradle. Never expose a key. Preserve each version folder.
3. Set JSON_JAR to an absolute org.json 20240303 jar path. `sh tests/run.sh` then `sh tests/run.sh preview`. Keep the printed loopback host URL private. In another terminal set HOST_URL to it, install Playwright and Chromium, set CHROMIUM to the browser executable. Run `CAST=1 SCATTER=1 SKIP_DRAW=1 python tests/browser.py` against a fresh preview; run `python tests/solo.py` independently. Use full rendering for visual QA.

Research completed: five fourth-floor options, review and developer links, no code or assets copied.

### Power model checkpoint (after 93a98b3)
Isolated Java logic only, not enabled in a playable build yet. `PowerChain.java` plus `PowerChainTest.java` are included by `sh tests/run.sh`. PASS: 512 deterministic circuits (488 layouts, all six mappings), hard/easy, no early note, key/fuse/board order, wrong-fit cooldown and noise event, short/same-player/stale holds, expired solo latch, single outage and stable backup. Existing 80 matches still pass. Tests use simulated coordinates, not visibility or walkability. Next wire Match and WebView, mirror browser adapter, test paths and reconnects. The public v0.12.2 is unchanged. Production URL hashes independently verified; standalone Chromium rejected the environment proxy certificate, so screenshots used locally rendered matching files.

### Host checkpoint (after a87fd5a)
The Java host now enforces the fourth-floor circuit by default; the legacy campaign is reachable only from its archived regression constructor. `CircuitMatchTest` passes 60 request sequences through the exit and replay, including guest leaving, stale legacy items and easy/hard. 512 isolated circuits and 80 legacy matches still pass. One test first attempted a multiplayer rematch without a second player; corrected it to return to lobby and rejoin. **Not a playable release:** wire the WebView controls and browser adapter before building. Continue testing collision paths and holds; these tests use synthetic poses and clocks. Last playable commit 9114bcf.

### Fourth-floor client checkpoint (after 326422a)
Version 0.13.0 under test; not published. WebView now has easy/hard, ordinary bags, drawers, bedding, lockers, map clues, a wiring puzzle, audible generator, hold/release interactions, backup desk and fourth-floor ending. PASS: simulated solo easy and two-client hard through escape including real touch down at switch; BFS found approaches to all 12 hiding spots and no route through the locked office or stairs. Test taps use synthetic positioning and stubbed drawing (28.60 s and 27.20 s respectively; **not** first-play times). Added door rendering guard for the outage; full-render run and browser adaptation pending. For fresh host URL run `python tests/circuit.py` then restart preview and run `python tests/circuit.py multi hard`; append `visual` for full rendering. Old browser.py tests the previous campaign; use it only on 9114bcf.

### Browser adaptation (after 3fef158)
Web solo adapter mirrors the fourth-floor host progression. `python tools/build_solo.py /tmp/blackout-new` creates a fresh browser build; refuses overwrite. Browser `CHROMIUM=… python tests/circuit.py web hard` passed through the ending (22.81 seconds with position injection, not a walk). Fixed the synchronous successful PIN dismissing its dialog before the final text update. Full-render host easy solo also reached the ending using synthetic poses. Last rendered-client checkpoint 3fef158; only 0.12.2 is public. Next: measure an input-driven route, audit mobile overlays, build and verify isolated v0.13.0.

### Short-phone accessibility (after 4329b76)
Fixed a repeatable register problem: 6 of 8 fixtures clipped or obscured digits, reply or share controls; the worst team fixture at 568×320 clipped the actions by 155 px. Compact side-by-side paper and replies, and no duplicate notice over the paper. `python tests/overlay.py` passes 8/8 simulated solo/team panels at 568×320, 640×360, 844×390 and 390×844 in Chromium; not a physical phone test. Browser adapter checkpoint 4329b76, website unchanged.

## In progress / next five
1. New version only: mandatory fourth-floor key → three individually hidden fuses → damaged wiring note and slots; test ordering, wrong placement and bypass attempts on Java host and browser.
2. Separate switch and generator, cooperative hold or solo timed latch. Noise wakes Warden; one outage changes escape path with a guaranteed alternative.
3. Audit touch, collision, graphics and audio on small viewports. Use the five selected ideas and effort estimates in [IDEAS.md](IDEAS.md).
4. Erased-student register, two-half puzzles, pursuit, capture/rescue, solo fallback, easy/hard. Never strand a disconnected team.
5. Full solo and simulated multiplayer regression, speed/skip tests, screenshots and fresh version. Target 15–20 min first solo run; only a real playtest measures this.
After every task push code and this file together on the dev branch. Never force-push or replace earlier builds. Work only with existing free access.

## Assets
Three.js r160 and Kazuhiko Arase QR generator: MIT; Bebas Neue, Caveat, DM Mono and Inter: SIL OFL (notices in each build). [MakeHuman hm08 head/neck](android/hostel404/blackout/tools/README.md): CC0. [Six Poly Haven surface textures and creators](android/hostel404/blackout/README.md#credits): CC0. Monsoon material, restaged portraits, scene geometry and synthesized sound are project-created; no external art added.
