# Hostel 404 and MP Games development handover

## Paste this into a new chat

> Continue Muzammil Patel’s Hostel 404 Blackout Android game in https://github.com/Muzammil-patel019/muzammil-portfolio on branch `feature/blackout-next`. Read `android/hostel404/HANDOVER.md` first. Verify the branch and current source, review the game code and tests, then implement the next priority below unless I give a different task. Preserve offline multiplayer, browser guests, solo practice, the Original game and the portfolio. Test source changes. Show gameplay screenshots for visual changes. Only make APKs, bundles, ZIPs or patch downloads when explicitly requested. Report actual results and outstanding device checks. After each feature, update this file, commit and push the checkpoint to feature/blackout-next and verify the remote hash. Before context runs low, record incomplete tests and the next action. Keep the production site unchanged.

[Direct GitHub link to this document](https://github.com/Muzammil-patel019/muzammil-portfolio/blob/feature/blackout-next/android/hostel404/HANDOVER.md)

Give the new chat access to **Muzammil-patel019/muzammil-portfolio**. The separate `hostel-404` repository contained only a README when inspected. A private repository requires a connected account with read access. If access is unavailable, attach a ZIP of this branch. All paths below start at the portfolio repository root unless stated otherwise.

## Current source · student models after 9e0884d

[Multiplayer picker](playtests/student-picker.jpg) · [In-engine portraits](blackout/app/src/main/assets/students.jpg)

Kai, Mia, Leon, Tara, Zoya, Ezra, Neil and Luna occupy avatar slots 0–7 in world.js. Keep the cast visually varied without assuming a nationality from the hostel setting. The students share the Blender-processed head. Each profile now shapes eyelids, brows, cheekbones, jaw, chin and expression in world.js. Normals are recalculated after sculpting. Mia and Zoya use material 16.25 for freckles in engine.js. The player face shader uses material 16 for eyelid creases, skin and lip detail. Layered hair follows tapered curves in studentHair with material 17 for strand shading. The hair shares the existing head draw call. The eight lobby images use a separate studio scene and directional lighting in tests/portraits.py. Check [corridor lighting](playtests/student-corridor.jpg) for a staged close-up under the normal game shader. Expressions are static. No ability differences. Match.java assigns an unused slot and accepts lobby-only choices through **Change student**. Keep player IDs separate from avatar indices when rendering teammates, map markers and the private double. The Warden and solo flow are unchanged. Source only, absent from the 0.12.0 APK.

From blackout, run `sh tests/run.sh` for match tests. For each browser run, start a fresh `sh tests/run.sh preview` and export its private HOST_URL in the test shell. Run `CAST=1 SKIP_DRAW=1 QUICK_SHARE=1 python3 tests/browser.py` for two-client selection, guest reload and rematch checks. Regenerate students.jpg after art changes with `python3 tests/portraits.py` against a fresh preview. Both scripts use Playwright Chromium.

The model revision passed the 80-run host suite. Checked all eight portraits, the 920×480 browser picker and three staged corridor angles in Chromium. The two-client reload and rematch checks passed on the earlier picker revision. Next measure frame rate with seven visible teammates on a physical Android phone, especially for the higher vertex counts of the curly hairstyles.

## Previous character art after 0.12.0

User preference · Share photos of visual changes and avoid build downloads or archives unless specifically requested. The 0.12.0 APK below predates these source changes.

[Warden](playtests/portrait-warden.jpg) · [Player](playtests/portrait-player.jpg) · [Flashlight](playtests/portrait-coat.jpg)

Player and Warden faces now use an adapted CC0 MakeHuman head processed in Blender 4.3.2. See blackout/tools/README.md for credits and reproducible export. Added eye details, layered hair, animated head turns, tailored clothes, a draped sash and flashlight hardware. Updated the local server asset list and skin shading. Desktop WebGL2 tested all four presets. Java tests passed 80 rounds. Preview images use staged camera angles, game meshes and the live WebGL shader with the HUD hidden. No Android frame-time results yet. Next profile eight visible avatars on phones and consider a lower-detail distant head.

## Previous Android package · 0.12.0-dev · code 120

Source commit `e460841`. Patch base `1610192`. Use the APK on Android. Source ZIP includes the project, build-time handover and screenshots. The website remains unchanged.

| Playtest file | SHA-256 |
| --- | --- |
| [Blackout-0.11-to-0.12.patch](playtests/Blackout-0.11-to-0.12.patch) | `7e3568e06b23dd5c758471cbd8fd4aba3903b380da6a85816ec4ca1fed1c743f` |
| [Blackout-0.12.0-dev.aab](playtests/Blackout-0.12.0-dev.aab) | `2a212cf7c4f2bb78271f831ce094b4dae0f1721a7134d64c563765a2399eba68` |
| [Blackout-0.12.0-dev.apk](playtests/Blackout-0.12.0-dev.apk) | `66ef4dbbeba74b32cbfa2605dddf9351f679205d2995f648bfb02d5453638438` |
| [Blackout-0.12.0-source.zip](playtests/Blackout-0.12.0-source.zip) | `b5f1e6ecfb760e0c492287545d6f3e48d769adb041247701319c3cec459150f2` |

**Last transmission** · A walkable Building B stands on the east side of the rain court. Two doors lead to the FM transmitter at (12, −25.8). Use it in solo or multiplayer. The cassette on 3 reveals the whole MHz number and the roof pump log reveals the decimal in the shared journal. Tune in 0.2 MHz steps. The host chooses a frequency per round and checks the console distance, live team presence, stage 4, all six records and frequency before the new ending. The north gate remains available. Three Knocks changes the broadcast epilogue. This is a game puzzle independent of voice or microphone permissions.

[Entrance](playtests/Blackout-0.12.0-entrance.jpg) · [Studio console](playtests/Blackout-0.12.0-console.jpg) · Desktop WebGL captures with scripted positions.

**Checks** · Run the commands under Verification and next work. The Java suite passed 40 gate and 40 broadcast rounds with 1–8 players. Included rejection of stale commands, missing teammates, wrong frequencies and remote broadcasts. Desktop walk.py passed both studio entrances and an early locked console. Run `STUDIO=1 python3 tests/scattered.py` on a fresh preview for the new route, omit STUDIO for the gate. Two Chromium runs (one fully rendered and one with SKIP_DRAW=1) passed the scripted two-player broadcast, guest reload, Three Knocks and rematch. Gradle debug APK and bundle built, all 30 assets matched, signature and 16 KB alignment passed and Bundletool validated. Lint reported zero errors and three existing warnings. On physical Android check dial reachability on small screens, frame times in the rain and nearby team regrouping. No phone tests yet.

**Next** · Add the clinic in Building A and test alternate co-op routes. Continue Android guest audio and phone testing as listed below.

Ideas from open-source discussions about [interactive broadcasts](https://github.com/CleverRaven/Cataclysm-DDA/issues/79142) and [investigative storytelling](https://github.com/CleverRaven/Cataclysm-DDA/issues/80201). Original scene, story and game code. No external assets added.

## Previous Android development · 0.11.0-dev · code 110

Source commit `48f7e76`. Patch base `01f1d60`. Use the APK for Android playtests. The ZIP contains the project and handover at build time. The production website is unchanged.

| Playtest file | SHA-256 |
| --- | --- |
| [Blackout-0.10-to-0.11.patch](playtests/Blackout-0.10-to-0.11.patch) | `9b8e7663d185f01ea5a60d6973db0fa7874343b6e7543ff897941fee24b6a0f9` |
| [Blackout-0.11.0-dev.aab](playtests/Blackout-0.11.0-dev.aab) | `ffdeda2ca3e96c7ea2ced27bb0ea535ba3947d3565ff5fb635d5548bded23618` |
| [Blackout-0.11.0-dev.apk](playtests/Blackout-0.11.0-dev.apk) | `02e79b5e5af62b1d057a026e840f67b465ea5f7db91ac186995e6ecef1567762` |
| [Blackout-0.11.0-source.zip](playtests/Blackout-0.11.0-source.zip) | `040bf90aa8e2b6cd1afc29c072728080f550922839c21f889d8ef19c8612e27a` |

**Verification** · Classic multiplayer retained both original endings and passed reload and rematch with `SKIP_DRAW=1 QUICK_SHARE=1 python3 tests/browser.py`. Solo floor and room traversal passed with `python3 tests/walk.py`. `sh tests/run.sh` passed 80 rounds plus targeted cases. `python3 tests/scattered.py` passed with two rendered Chromium clients and scripted positions, including signals, the shared rhythm, guest reload, all records, Both sons home and rematch. The APK and AAB contain all 30 assets. Signature, alignment and bundle validation passed. Lint found zero errors and three existing warnings. On Android, check the pin and radio together at narrow landscape widths and test a spoken rhythm on two devices. No physical phones tested.

**Three knocks** · A new optional two-player mystery works in either multiplayer start mode. At two different records on separate floors, have one player knock and stay there. The other repeats three Low or High notes within 45 seconds, by ear, spoken instructions or an optional shared pattern. A correct answer unlocks the shared Both sons home ending after normal escape. The caller leaving range or going offline, a wrong answer or expiry permits retry. Host tests cover range, timeout, incorrect answers, private answers, stale replies, ordinary reset and solo exclusion.

**Checkpoint 1720ae9** · Team signals work in multiplayer with the pin button or P. Meet here, Danger and Need help mark the sender’s position for 12 seconds with a three-second cooldown. The map lists calls and draws a pulsing marker on discovered floors. In split starts the host withholds the marker location until discovery. Existing movement snapshots still include player positions. Two Chromium clients passed touch and keyboard calls plus escape and rematch with SKIP_DRAW=1. Java tests cover cooldown, expiration, invalid input, reset and disclosure.

Community design notes · [Co-op ping suggestion](https://github.com/Anuken/Mindustry-Suggestions/issues/4702) and [mobile discussion](https://github.com/Anuken/Mindustry-Suggestions/issues/6273) informed the short-lived pin and visible touch control. [Voice chat discussion](https://github.com/Anuken/Mindustry-Suggestions/issues/3486) raised concerns about pressure to speak and device load. Signals use existing state updates and no microphone. [Independent campaign discussion](https://github.com/Anuken/Mindustry-Suggestions/issues/5994) inspired exploring parallel tasks with a shared result. These are community proposals, not endorsements. No third-party assets or code copied.

## Previous Android build · 0.10.0-dev · code 100

Source commit `b752731`. Patch base `6a02d6f`. The classic quick-share escape, reload and rematch also passed with SKIP_DRAW=1.

| Playtest file | SHA-256 |
| --- | --- |
| [Blackout-0.10.0-dev.aab](playtests/Blackout-0.10.0-dev.aab) | `9d62176a83e59430f99edd9a4defe8a3c2e8ed392dd6629f093a107e8a87be4d` |
| [Blackout-0.10.0-dev.apk](playtests/Blackout-0.10.0-dev.apk) | `4dce72cc6c72e81d80c230a429228530e3c5f1a78a2d5622bc882e1e1d5c837a` |
| [Blackout-0.10.0-source.zip](playtests/Blackout-0.10.0-source.zip) | `f79a22f5f602ad834d85054bb7c02aeb819e4541e57f907996c2e6947ca3cce0` |
| [Blackout-0.9-to-0.10.patch](playtests/Blackout-0.9-to-0.10.patch) | `3ac629eb7c930049c9adfbce70f3fa3833af034fd8756140e230ac7212f1261d` |

**Experimental team radio.** In multiplayer use Menu → Team radio. Audio reception and mic start off. Listen without transmitting, or turn on the mic after reading the unencrypted LAN warning. Tap Mute mic on the HUD to stop capture while continuing to listen. Radio off stops both. Sound off, background, network error and round changes close the radio. No audio files are saved. Keep using private networks. The Android WebView only grants audio to its local game origin after Android permission. HTTP browser guests on Wi-Fi usually cannot transmit, but can listen and share digits. No in-app guest join or direct audio channel yet.

The implementation in `radio.js` sends 8 kHz mono audio with normal game updates. Match relays frames to opted-in peers, dropping frames older than 350 ms at polling time. The game uses ScriptProcessorNode for now. Check gaps on slower phones, investigate AudioWorklet support and keep gameplay independent of audio.

**Verification.** Host tests passed including stale, off, expiry and reset checks. With fresh previews run `SKIP_DRAW=1 python3 tests/radio.py` and `RADIO_TRAFFIC=1 python3 tests/traffic.py`. Two loopback Chromium clients exchanged synthetic audio, muted one mic while still receiving and stopped the other through quiet(). The same run entered the code from the private state without Share, escaped and rematched. This did not test spoken-digit intelligibility. Eight loopback clients each received frames from seven peers while exchanging 320 movement updates. Debug APK signature, 16 KB alignment, bundle validation and 30 assets passed. Lint reported zero errors and three existing warnings. Signing certificate matches the archived 0.9.0 Dev APK.

**Radio follow-up** · Test Android permission accept, deny and retry with a phone, headset, hotspot and a listening browser. Check mute, pause, rejoin, gameplay FPS and spoken PIN without Send. If no phones are available, prioritize an in-app guest path that keeps capture restricted to local code, then the campus expansion described below.

## Map checkpoint 64a89b3 · 0.9.1-dev · code 91

The map now refreshes objectives, private copies and sharing controls while open. This fixes the missing Share button when another player powers the relay. Away players no longer count as present on the gate HUD. A newly discovered floor replaces the blank map immediately.

Use `python3 tests/scattered.py` with a fresh preview as described below. Passed a split-start round with scripted movement, two WebGL clients, records on separate floors, a map held open across power-up, guest reload, relay entry without visiting the register, all six records, escape and rematch.

## Previous Android build · 0.9.0-dev · code 90

Source commit `783c9d2` · Development build only. The APK installs as `com.nightshift.hostel404.blackout.dev`. Use Download raw file on GitHub. The source ZIP includes Blackout and the handover at build time. Apply the patch only to the recovered eca6cc4 tree. The original source upload remains alongside these files.

| Playtest file | SHA-256 |
| --- | --- |
| [Blackout-0.8-to-0.9.patch](playtests/Blackout-0.8-to-0.9.patch) | `1fe56179b437adf5129f147381ead522987522c2a7d8c016a564988c36e118fe` |
| [Blackout-0.9.0-dev.aab](playtests/Blackout-0.9.0-dev.aab) | `dc8ed2f60677e29403ccd8ac737d944f4a304a8ae7da3c1b291117daf738708f` |
| [Blackout-0.9.0-dev.apk](playtests/Blackout-0.9.0-dev.apk) | `dcaf4cfe80a77e13e63e24823b989fde9a9c53ee8a7e75cdc3b26ec8636af372` |
| [Blackout-0.9.0-source.zip](playtests/Blackout-0.9.0-source.zip) | `209fbbea9b6b0d1cf878a7f1bb68806970965796cdfd216cfe4a87a0ff139d82` |

**New puzzle path** · In Start apart mode, inspect any of the six physical records before or after the breaker. Power reveals a private carbon copy to that reader. The shared journal cannot unlock it. Read digits on the map and speak or share them. A teammate can enter the PIN on 4 without anyone opening the register. Only reading the actual register lets you knock back. The six records, breaker, relay and courtyard exit remain mandatory.

**Checkpoint b171c49** · Default multiplayer now shuffles starting floors. Seven levels provide eight positions. Exploring the middle of the hall, a side room or the stairs reveals a personal floor map and directory entry. Others’ floor labels are hidden until you discover that floor. These are UI rules, actual positions still travel over trusted LAN. Uncheck Start apart in the lobby for classic play. Solo stays classic. Play again retains the mode and reshuffles. Host tests cover eight spawns, revealing a floor and reset. SCATTER=1 adds the browser discovery test. SKIP_DRAW=1 skips WebGL draw calls for faster networking checks.

Design references include [Godot multiplayer spawn slots](https://github.com/godotengine/godot-demo-projects/blob/master/networking/multiplayer_bomber/gamestate.gd) and [Luanti per-player HUD](https://github.com/luanti-org/luanti/blob/master/doc/lua_api.md). No outside assets added.

Recovered baseline at eca6cc4. Sharing checkpoint 9ee8182 passed a rendered two-browser escape, guest reload and rematch with QUICK_SHARE=1. Register digits stay private by default. Read a page and either speak in person or send its visible slots from the page or map. The keypad updates live. Guests cannot submit other digits or stale pages. Sharing is independent of the ending choice. Rematch clears all shares. No audio transport or microphone permission in this build.

Host suite passed 80 rounds including sharing, invalid requests and reset. Run tests/browser.py with QUICK_SHARE=1 for the map sharing route or without it for manual code entry. Neither route tests microphone audio.

## Recovery on feature/blackout-next

Restored Android from the supplied playtests/Blackout-0.8.0-source.zip (SHA-256 d209cfbb683b369225b916fb42627d01a49de80224c7e0077a220e8b826fc1be). Its web files stay inside the archive. Leave the website unchanged. The recovered host passed 80 simulated rounds. The interrupted newer campus and voice source was absent. Keep pushing each feature with this document to the same branch. No deployment.

## Verification and next work

From android/hostel404/blackout use JDK 17, Gradle 8.9, Android SDK 35 and set JSON_JAR to org.json json-20240303.jar.

~~~sh
sh tests/run.sh
gradle --max-workers=3 :app:assembleDebug :app:bundleDebug :app:lintDebug
sh tests/run.sh preview
~~~

Start a fresh preview per browser test. In another shell set HOST_URL to the private loopback URL printed by the server, CHROMIUM to the browser executable and install Python Playwright. Run `SCATTER=1 python3 tests/browser.py`, then repeat with QUICK_SHARE=1. The browser test verifies separate starts and map discovery before returning to the lobby for the classic full round. The Java carbonCopies test covers the cross-floor solve. For controls and setup see [Blackout README](blackout/README.md).

The 0.9.0 results include 80 host rounds plus the cross-floor manual solve, no Send required. Two Chromium clients with SKIP_DRAW=1 passed personal discovery, both manual and quick-share classic solves, two endings and guest reload on rematch after correcting an extra-round assumption in the test. Debug build, APK signature and 16 KB alignment, bundle validation and all 29 asset comparisons passed. Lint reports 0 errors and 3 warnings for orientation, JavaScript and backup settings.

1. Next check actual Android devices on trusted Wi-Fi and hotspot, QR join, small-screen controls, resume and sustained FPS on iQOO 15 if available. No phone tests yet. Preserve Dev data if signing keys differ.
2. Extend the experimental radio to Android guests. Default mic off, mute while listening, no recording, disclose any unencrypted LAN transport. Keep mic-free browser play. Test spoken code entry without sharing and verify Android permissions. Ordinary HTTP browsers may lack mic access.
3. Expand beyond D Wing and Studio B into a walkable clinic and generator hall. Plan alternate exits, changing puzzles, third-person view, private scares, rescue, persistent discoveries and variable campus events. The nine-record iteration is unverified and absent here.

<details>
<summary>Historical reports and older setup notes through 0.8. Use the current instructions above.</summary>

## Historical 0.8.0-dev checkpoint

Local branch `feature/blackout-next`, implementation `11390be`, Android Dev version code 80. No deployment or push. The fourth-floor relay now starts stage 4. The team must also recover six records, in any order, on G, 1, 2, 3, 5 and the roof. Read the shared file from the map. The route crosses the rain court through the new watch office. With evidence mask 111 and everyone at the north gate, stage 5 opens the gate and runs a 3.2 second exit shot. Answering the register changes the individual epilogue. The Warden still patrols 4. Private memories now appear at the other records. Skyline buildings are scenery.

WASD and drag to move and look, R to toggle sprint, either Shift to hold it, L or F for light, E to interact, M for the map and H to replay the tutorial. Digits, Backspace and Enter work at the keypad. See blackout/README.md for touch controls and play order.

Ran `sh tests/run.sh` with JSON_JAR for 80 simulated rounds and host checks including incomplete evidence, disconnections and rematches. Used fresh Desktop sessions via `sh tests/run.sh preview` with HOST_URL and CHROMIUM for browser.py, walk.py, traffic.py, tape.py and graphics.py. Two clients split the records, regrouped and escaped with distinct endings. Guest reload on rematch twice exceeded the 22-second wait. The test passed with the 60-second navigation budget and verified identity, pin reset, evidence reset and spawn floor. Room traversal, eight clients exchanging 320 updates, prologue replay and all four graphics presets passed. Ran `python tests/solo.py` against the web client to check controls, every record, journal, watch office traversal and ending. Also rendered the standalone HTML in Chromium.

Ran `gradle --max-workers=3 :app:assembleDebug :app:bundleDebug :app:lintDebug`. Debug APK signature and 16 KB alignment, Bundletool validation and all 29 assets in each artifact passed. Lint reported zero errors and three warnings about fixed orientation, JavaScript and allowBackup. APK SHA-256 `4f289ad4d6bc6b9f8bf592dfbdd940fb1fd6865cc0effe0529ef4d263fcb0fac`.

Next, playtest a full round on physical Android devices. Check the first-run tutorial, room navigation, memory card text, guest reconnects on the stairs, party arrival at the gate and frame times with rain and glass. Desktop simulations and software WebGL do not establish Android performance.

## Previous 0.7.0-dev checkpoint

Local branch `feature/blackout-next`, implementation `5c56aaf`, code 70. No publication. The project continues from 0.6. On spawn turn around. Facing the stairs, climb on the left or descend on the right. Cross the far landing and turn back along the other flight. Explore G through 5 and the tank terrace. Exit the ground lobby at its north end for the rain court. The main escape, keypad and Warden remain on 4. Find the six records before leaving for the shared “Both present” ending. The old choices remain when the archive is incomplete.

Both clients use campus.js for the world, maps, collision and elevation. Floor 4 remains at height zero. Other levels are 3.6 units apart. LAN movement and records are checked in Match.java. Keep its coordinates in sync with campus.js. Floor 6 represents the roof. Adjacent wings appear near the stairwell. Remote players and lights are filtered by floor. All scene geometry is built at launch. Monitor mobile startup memory and performance, especially on the records floor. The buildings beyond the perimeter are scenery.

Ran `sh tests/run.sh` with JSON_JAR, including shared discovery and through-floor rejection. Ran Playwright and loopback tests against fresh Desktop sessions from `sh tests/run.sh preview` with HOST_URL and CHROMIUM. walk.py traversed 4 → G → roof → 4 and all original puzzle locations. traffic.py passed 320 updates across eight clients. tape.py and graphics.py passed replay, skip, 2K material and four preset checks. `python tests/solo.py` walked all six record locations in the solo web client and reached the alternate ending. browser.py passed multiplayer escape, distinct endings, rematch and guest reload on rerun. The first run timed out waiting for the rematch guest reload while other renders ran.

Ran `gradle --max-workers=3 :app:assembleDebug :app:bundleDebug :app:lintDebug`. APK signature, 16 KB alignment, Bundletool validation and all 29 packaged assets in both artifacts passed. Lint reported zero errors and three warnings about fixed orientation, JavaScript and allowBackup. APK SHA-256 `5131ee6f2f042e206a71c058bd5849ab3bcba9920604528133b268d310f92e41`.

Next, test two physical devices on a hotspot. Separate the players onto different floors, collect records, reconnect on a landing, reunite at the keypad and check sustained frame time. This build has only been exercised in desktop simulations and Chromium. No phone, Android WebView or hotspot performance confirmation yet.

## Previous 0.6.0-dev checkpoint

Local feature/blackout-next, implementation c316c0d, Dev code 60. Full patch from 99a7e82. Echo.js animates the student behind the register. Each reader can answer the knocks or remain silent. Only their own report changes. Closing the note without answering counts as silence. The host preserves a confirmed answer across reconnects and resets it on replay. Web solo has matching endings.

Debug APK and bundle, signature, alignment, Bundletool and all 28 assets passed. Lint reported zero errors and three warnings. APK SHA-256 f9cc624c7ada8d4e2eb216a43991d155850497e9a98b487a2535882238c3fedf. Java simulations, two-client distinct endings, reload, traversal, traffic and tape passed using the commands below. Initial guest navigation timed out under desktop software rendering. The rerun used DOM readiness and a 60-second navigation timeout. Web solo exercised both choices. Next check mobile framing, audio synchronization and LAN joining on physical devices. Nothing published.

## Previous 0.5.0-dev checkpoint

Local feature/blackout-next implementation `522e9e8`, Dev version code 50, full patch from 99a7e82. See [graphics notes](blackout/tools/README.md). Both clients use the new generated wetness and relief map, detailed fabrics, additional room props, a rebuilt torch and new facade shading. High adds dynamic mirrored geometry and Ultra adds WebGL2 flashlight shadows. Adaptive scaling can suspend them.

The documented Gradle command, APK verification and alignment, Bundletool and all 27 packaged asset checks passed. Lint has zero errors and the same three warnings. APK SHA-256 `49ed0aa0028ad9445b6538afef3095add3866b2bd9af85c2e087e961cf256845`. Desktop checks passed with `sh tests/run.sh` and fresh previews for Python tests graphics, traffic, browser, walk and tape. Static web solo escape, replay and rain checks passed. Next profile Android devices for GPU frame time, heat, texture memory, Wi-Fi guest load time and WebView recovery. No Android hardware was measured. No publication.

## Previous 0.4.0-dev checkpoint

Local branch `feature/blackout-next`, implementation `b8c1d20`, version code 40. The full 0.4 patch applies to 99a7e82 and includes 0.3.1. No publication. Use the Android home screen or Night watch menu to watch Aarav’s tape. See [story notes](blackout/STORY.md). Terrace.js uses one instanced facade for the exterior. Only floor four is playable. Adaptive resolution adjusts the selected ceiling from 70 to 100 percent. The mimic replays short local motion samples.

Gradle assembleDebug, bundleDebug and lintDebug succeeded with zero errors and three existing warnings. APK signature, alignment, Bundletool and both sets of 26 assets passed. APK SHA-256 `ddb7c98e49ca5e9b001e25b96c592f214f035ae2c3bc18e308856c16962b3ad4`.
Desktop checks passed with `sh tests/run.sh`, fresh previews for `python tests/tape.py`, `traffic.py`, `browser.py`, `walk.py`, and static web solo smoke. Coverage includes tape skip and completion, 80 Java runs, eight clients, touch, witness reload, traversal, escape and rematch. Next check the cinematic framing, adaptive resolution, LAN and audio on Android phones. Physical tests and thermal profiles remain pending.

## Previous 0.3.1-dev checkpoint

Continue from local branch `feature/blackout-next`, implementation `804851a` based on `99a7e82` from `feature/blackout-0.3`. The branch has not been published. Transfer the patch or branch before switching machines. Version code 31 uses the separate Dev ID. The APK uses a fresh debug key. Preserve any previous Dev installation and data before testing.

- Match issues a private sighting ID. The witness remembers it on appearance and acknowledges it in subsequent polls. Old-edition roster and session commands are ignored. The 86 ms polling delay is unchanged.
- Android and web solo share alarm and flicker reflections on wet tiles, plus rain filtered by distance to windows and panned by view angle. No additional downloads or render passes.
- JDK 17, Gradle 8.9 and SDK 35. The Gradle command below passed. Lint reported 0 errors and the same 3 warnings. APK v2 verification, 16 KB zipalign, Bundletool 1.18.1 validation and all 25 asset comparisons passed in both packages. APK SHA-256 `eb6119ea1ddc841b1c018cf68f54ba5417bd3341639821868dc5db722a1dac7b`.
- Desktop `sh tests/run.sh` passed 80 rounds and targeted pursuit reload, witness acknowledgement, reader disconnect, clue reassignment, replay and stale commands. Fresh previews passed `python tests/walk.py` and `python tests/traffic.py` (320 movements, eight clients, loopback median 1.82 ms, p95 11.20 ms). Chromium static solo smoke checked rain filter/pan changes, graphics settings, escape and replay.
- On a fresh Desktop preview, `python tests/browser.py` passed touch controls, guest sighting recovery, private clues, escape and guest reload after replay. An earlier run timed out waiting for full page load on the second reload. The test now waits for DOM readiness and checks match state.
- Next, test the Dev APK on Android 17. Prioritize network access and QR joins, guest refresh before acknowledgement, resume, audio focus, and a 20-minute graphics and thermal profile. Loopback measurements do not predict Wi-Fi performance. No physical Android results yet. Leave production and public downloads unchanged.

## Previous 0.3 checkpoint

- Blackout is the priority. The source baseline was `d60bd6f` on main. Development commit `8d0b42e` introduced 0.3.0-dev, version code 30. Check for later commits before editing. The development app ID is `com.nightshift.hostel404.blackout.dev`. The release ID is `com.nightshift.hostel404.blackout`.
- Original 0.1 is a separate portrait puzzle game with a 4 minute 4 second countdown, private clues, an Echo solo partner and a cooperative door hold. Its application ID is `com.nightshift.hostel404`.
- The [MP Games website](https://www.muzammilpatel.com/game) uses Next.js on Vercel. The tracked downloads contain Original 0.1 and Blackout 0.2. The 0.3 APK, AAB, single-file solo export and gameplay captures from the development session were local deliverables. Build fresh artifacts from source in a new environment. The tracked trailer depicts 0.2.
- Primary handset for acceptance testing is an iQOO 15 running Android 17. Minimum API 26, compile and target API 35 at this checkpoint. Use landscape for Blackout.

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

</details>

## Rules for future changes

- Inspect the current source before editing, reuse working logic, isolate game changes, keep rendering separate from rules and networking, and test after meaningful changes. Prefer original or licensed offline assets and free tools. Preserve credits. Keep paid services subject to explicit approval.
- Protect the portfolio homepage, Resume Studio, Automation Lab, Barcode Designer, LabFlow, authentication, APIs and domain configuration. Keep experiments on development branches and preserve published downloads.
- Keep credentials, keystores, tokens and private host links out of the repository. The former playtest signing key was excluded from source.
- At each handoff update this document with the branch, implementation commit, tested commands, actual results, remaining limitations and next action. Package builds only on request. Clearly distinguish desktop simulations from physical phone results.
