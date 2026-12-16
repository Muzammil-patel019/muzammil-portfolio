# Hostel 404 and MP Games development handover

## Paste this into a new chat

> Continue Muzammil Patel’s Hostel 404 Blackout Android game in https://github.com/Muzammil-patel019/muzammil-portfolio on branch `feature/blackout-0.3`. Read `android/hostel404/HANDOVER.md` first. Verify the branch and current source, review the game code and tests, then implement the next priority below unless I give a different task. Preserve offline multiplayer, browser guests, solo practice, the Original game and the portfolio. Build and test a separate development APK. Report actual results and outstanding device checks. Update this handover for the next chat.

[Direct GitHub link to this document](https://github.com/Muzammil-patel019/muzammil-portfolio/blob/feature/blackout-0.3/android/hostel404/HANDOVER.md)

Give the new chat access to **Muzammil-patel019/muzammil-portfolio**. The separate `hostel-404` repository contained only a README when inspected. A private repository requires a connected account with read access. If access is unavailable, attach a ZIP of this branch. All paths below start at the portfolio repository root unless stated otherwise.

## Current checkpoint

- Blackout is the priority. The source baseline was `d60bd6f` on main. Development commit `8d0b42e` introduced 0.3.0-dev, version code 30. Check for later commits before editing. The development app ID is `com.nightshift.hostel404.blackout.dev`. The release ID is `com.nightshift.hostel404.blackout`.
- Original 0.1 is a separate portrait puzzle game with a 4 minute 4 second countdown, private clues, an Echo solo partner and a cooperative door hold. Its application ID is `com.nightshift.hostel404`.
- The [MP Games website](https://www.muzammilpatel.com/game) uses Next.js on Vercel. The tracked downloads contain Original 0.1 and Blackout 0.2. The 0.3 APK, AAB, single-file solo export and gameplay captures from the development session were local deliverables. Build fresh artifacts from source in a new environment. The tracked trailer depicts 0.2.
- Primary handset for acceptance testing is an iQOO 15 running Android 17. Minimum API 26, compile and target API 35 at this checkpoint. Use landscape for Blackout.

## Get the correct code

For a fresh checkout, run the following in a writable directory.

```sh
git clone --branch feature/blackout-0.3 https://github.com/Muzammil-patel019/muzammil-portfolio.git
cd muzammil-portfolio
git status -sb
git log -3 --oneline
```

In an existing checkout, inspect `git status -sb` first and preserve local work. Fetch with `git fetch origin feature/blackout-0.3`. On a clean checkout you can start a new development branch with `git switch -c feature/blackout-next FETCH_HEAD`. If the branch has since merged, check the current main history for the latest implementation. Confirm that `Warden.java` and `haunting.js` exist before assuming 0.3 is present. Read applicable AGENTS.md files, especially `web/AGENTS.md` for website work.

## Architecture and source map

Keep Three.js r160, WebGL and the Java WebView host for the next iteration. This lets a single Android phone host the entire game over a LAN. Friends need only a browser. The asset pipeline uses local textures, batched geometry, custom shaders and Web Audio. Evaluate Godot 4 separately if animation quality or level authoring becomes a constraint. Compare device frame times, guest startup over local HTTP, download size and memory before migrating. Unity would also require rebuilding the guest path and reviewing licensing.

| Area | Location and responsibility |
| --- | --- |
| Android projects | [Blackout](blackout/) and [Original](original/) are independent Gradle projects. Each includes its own server, assets and tests. |
| Android host | Under `android/hostel404/blackout/app/src/main/java/com/nightshift/hostel404/`, `MainActivity.java` owns lifecycle, WebView and the server. `Lan.java` serves a fixed asset list and handles IPv4, invites and HTTP requests. Add every new served asset to its allowlist and set the correct MIME type. |
| Game rules | `Match.java` owns the roster, round edition, objectives, private digits, witness, captures and escape. `Warden.java` advances the shared enemy using host time. Keep private clues scoped to their recipient. |
| Android client | Under `android/hostel404/blackout/app/src/main/assets/`, `app.js` handles menus, requests and audio. `game.js` handles input, collision, avatars, map and performance stats. `world.js` builds rooms and characters. `engine.js` owns graphics and batching. `haunting.js` handles sightings, keys and storms. `index.html` controls script order. `style.css` controls the HUD. |
| Website | `web/public/game/blackout/` is a separate solo client. Update shared changes in both copies. Keep `warden.js` aligned with Java, preserve relative web asset URLs and keep LAN logic in the Android client. Check `web/public/game/original/` for the separate puzzle edition. |
| Platform | `web/public/game/index.html`, `arcade.js`, `arcade.css`, `downloads/`, `media/`, `fonts/` and `credits.txt` support the landing page. `web/next.config.ts` rewrites /game. |

## How a round works

One host and up to seven guests play on a trusted Wi-Fi network or hotspot without registration, internet or an external multiplayer server. The host uses private IPv4 HTTP, normally port 8404 with a fallback. Guests scan the QR code or type the full address including the six-digit room code. Keep the host open. A guest can reload the same URL in the same browser to recover a saved token. Removing a disconnected player redistributes clues. Closing the host ends the session.

Players walk using the left stick or WASD, drag to look, toggle sprint or hold Shift, use F for the light, E to interact and M for the map. The game menu does not pause the simulation.

1. Search the three amber rooms for window-table fuses. Each pair contributes one fuse. The pairs are 401 dormitory and 405 laundry, 402 reading hall and 406 washroom, 403 infirmary and 407 mess hall.
2. The first fuse wakes the warden. She hunts a visible corridor lamp within seven world units and investigates running within ten. Sprinting inside a room draws her to its doorway. Walk in darkness or enter a room to break contact. Search memory lasts 3.2 seconds. Exposure in reach for 1.7 seconds sends the player back to the stairs with team progress intact.
3. The second collector can see a private duplicate in a clear corridor. Compare sightings with the map. Holding a beam on it for about 1.5 seconds dispels it and can draw the real warden. It has no roster, clue or exit slot. Solo players can see their own double.
4. Restore power beside 404. Read the night register in the office, share digit positions, enter the four-digit code at the stair keypad and gather everyone on the landing. Solo receives every digit. A rematch resets the round.

Other 0.3 changes include rain, storm lighting, projected window bars, flashlight dust, revised warden details, directional keys, alert lighting and corrected glow occlusion. Low, Medium, High and Ultra control render resolution. Low disables dust. Enable **Show performance stats** for FPS, render dimensions and group request round trips. The host measures loopback timing.

## Rebuild and test

Install JDK 17, Gradle 8.9, Android SDK platform 35, Build Tools 34.0.0 and 35.0.0, and platform-tools. Configure JAVA_HOME and ANDROID_HOME for this machine. Use writable Gradle and Android user directories. Both projects use Android Gradle Plugin 8.7.3 and an installed Gradle executable. Keep SDK settings and signing material outside Git.

From the repository root, use a Linux shell.

```sh
cd android/hostel404/blackout
gradle --max-workers=3 :app:assembleDebug :app:bundleDebug :app:lintDebug
```

- Install `app/build/outputs/apk/debug/app-debug.apk` with `adb install -r app/build/outputs/apk/debug/app-debug.apk` on an authorized device. The Dev package coexists with 0.2. Updating an existing Dev install requires the same debug key. Preserve user data before any reinstall.
- The development bundle is `app/build/outputs/bundle/debug/app-debug.aab`. Validate with Bundletool. The previous AAB was unsigned. For the APK run `apksigner verify --verbose app/build/outputs/apk/debug/app-debug.apk` and `zipalign -c -P 16 4 app/build/outputs/apk/debug/app-debug.apk` using SDK Build Tools.
- For multiplayer, open **Hostel 404 · Blackout Dev → Host a game → Create room**. Join on a second phone using the QR code, then tap **Start night**. If the IP is wrong, choose **Change host address** and enter the shared Wi-Fi address or hotspot gateway. Check client isolation if devices cannot connect.

For desktop tests, stay in the Blackout project. The standalone Java harness uses org.json 20240303. Android uses its built-in JSON implementation.

```sh
export JSON_JAR="$PWD/check/json-20240303.jar"
mkdir -p check
curl -fsSL https://repo.maven.apache.org/maven2/org/json/json/20240303/json-20240303.jar -o "$JSON_JAR"
echo "3cf6cd6892e32e2b4c1c39e0f52f5248a2f5b37646fdfbb79a66b46b618414ed  $JSON_JAR" | sha256sum -c -
sh tests/run.sh
sh tests/run.sh preview
```

Stop if checksum verification fails. Preview prints a private loopback URL containing the host token. Keep it out of commits, chat, screenshots and public previews. In a second Bash terminal in the same project directory, use Python 3 and Playwright. Install Chromium through Playwright or export CHROMIUM pointing at an installed Chromium executable.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install playwright
python -m playwright install chromium
read -rs -p 'Private host URL: ' HOST_URL
export HOST_URL
python tests/traffic.py
```

Stop the preview and restart `sh tests/run.sh preview` for each subsequent test. Repeat the private URL input with the fresh URL before running `python tests/browser.py`, then again for `python tests/walk.py`. Clear the variable with `unset HOST_URL` afterward. To smoke-test the website independently, run `python3 -m http.server 4173 --bind 127.0.0.1 --directory web/public` from the repository root and open `/game/blackout/index.html` on that local server. Check solo escape, replay, graphics presets, audio and missing assets. The static server exercises the game files separately from Next.js routing.

## Evidence and open work

At the 0.3 checkpoint the Gradle build, APK signature and alignment, bundle structure, and 25 packaged asset comparisons passed. Lint reported zero errors and three warnings covering landscape orientation, WebView JavaScript and backup configuration. Blackout passed 80 randomized rounds across solo through eight players, pursuit and stale-input checks, 320 updates from eight loopback clients, two-browser touch movement, private sightings, clue sharing, escape and replay. Traversal verified all fuse tables, the locked office, breaker, register and keypad. Desktop Chromium completed web solo and replay. Original passed 140 Java simulations. Scripted captures used desktop rendering. Repeat relevant checks after changes.

### Next priorities in order

1. **Connection recovery and device testing.** Start by adding regression coverage for guest reload during pursuit, disconnection after reading the register, clue reassignment and rejoining across replay. A witness refresh can currently replay a sighting. Verify that stale input cannot corrupt the next round. Requests currently wait 86 ms after each response. Measure delays before changing the protocol. Client movement and sprint intent assume a trusted group.
2. **Android acceptance.** Test installation, app resume, local network access on Android 17, QR joining, hotspot and shared Wi-Fi, audio focus and up to eight phones. Profile 20-minute sessions on the iQOO 15 and a mid-range device. Record FPS, frame times, thermal behavior, memory and battery use. Targets are 60 FPS on capable flagships and 30 FPS on supported mid-range phones. All physical-device results are still pending.
3. **Replayability.** Test alternate clue locations and a two-room cooperative objective with a solo fallback. Evaluate hiding, richer AI, customizable controls, stamina, proximity audio and further story events from playtest feedback. Defer extra floors and engine migration until the core loop is proven.
4. **Release preparation.** Review current Android requirements, lint findings, permissions, asset licences and release signing. Verify signed downloads and SHA-256 checksums. Prepare gameplay footage, screenshots, changelog, setup instructions and known issues. Publish builds or deploy the production site only with the owner's approval.

## Rules for future changes

- Inspect the current source before editing, reuse working logic, isolate game changes, keep rendering separate from rules and networking, and test after meaningful changes. Prefer original or licensed offline assets and free tools. Preserve credits. Keep paid services subject to explicit approval.
- Protect the portfolio homepage, Resume Studio, Automation Lab, Barcode Designer, LabFlow, authentication, APIs and domain configuration. Keep experiments on development branches and preserve published downloads.
- Keep credentials, keystores, tokens and private host links out of the repository. The former playtest signing key was excluded from source.
- At each handoff update this document with the branch, implementation commit, tested commands, actual results, remaining limitations and next action. Include a working build when feasible. Clearly distinguish desktop simulations from physical phone results.
