# Hostel 404 · Blackout 0.12 development build

A first-person Android playtest for 2–8 people on one local network. Play solo to explore the hostel. The host runs the game in an Android WebView and serves the same 3D client to friends' browsers. The APK contains all textures, models, typefaces, scripts, and sounds. No account, cloud server, or internet connection is required to play.

See the [technical audit and playtest plan](PLAYTEST-0.3.md) for the engine decision, changes, evidence and remaining work.

## Set up a game

1. Install the development APK on the host phone. The app is labelled **Hostel 404 · Blackout Dev** and installs alongside the published 0.2 game. Use the Dev icon to host this version. For USB debugging on a connected, authorised device, use the following command in the download folder.

       adb install "Blackout-0.12.0-dev.apk"

2. Turn on the host's hotspot and have friends join it. Alternatively, use one private Wi-Fi network that lets devices communicate. The app does not turn on the hotspot for you.
3. Tap **Host a game**, enter a nickname, then **Create room**. Keep the app open in the foreground. Guests scan the lobby QR code in their camera and open the local HTTP link in a modern WebGL-capable browser. Guests may also type the full address shown under the QR. Everyone should rotate their phone to landscape.
4. In builds from current source, tap **Change student** in the lobby to pick an available portrait or keep your assigned student. Each student has the same abilities. Once the names appear, tap **Start night**. Only players already checked in can join that round. Keep the guest tab open. Reload the same URL in the same browser to recover a session, if local storage is available.
5. If the QR link fails, verify that the host address belongs to the shared network. Use the address selector or **Change host address**. For a phone hotspot the gateway shown in a guest's Wi-Fi details is usually the host. Stay connected even if Wi-Fi reports that internet access is unavailable. Guest Wi-Fi with client isolation may block the game. Use a different LAN or a phone hotspot in that case.

Use a trusted network and nicknames. The room uses plain HTTP on local IPv4, usually port 8404. The server accepts private, link-local and loopback addresses. The host link printed by the desktop test harness grants control of the room and should stay private. A guest invitation contains a six-digit code. The host can remove a disconnected player from the roster. Closing the host process ends the session. There is no persistent save.

## Team signals

Tap the pin beside the map or press **P** in multiplayer. Choose **Meet here**, **Danger** or **Need help**. The host marks your current spot for 12 seconds. Open the map for the list of calls. The location stays hidden until you discover that floor. A new call replaces yours after a three-second cooldown.

## Three knocks · optional multiplayer mystery

Split up and inspect two different records, for example the cassette on 3 and the exposure plate on 5. Stay beside the records. One player taps **Knock three times** to hear and see a private rhythm. Tell your friend the Low and High notes or tap **Share rhythm**. Your friend has 45 seconds to repeat the three notes at their record. The third tap submits. A wrong answer, timeout or the caller walking away ends the attempt. Try again at any pair of records.

Finish the normal escape after solving this mystery for a shared ending. Skipping it keeps the usual ending choices. Solo practice stays unchanged.

## Team radio · experimental

In a multiplayer round, open **Menu → Team radio**. Choose **Listen with mic off** or **Turn on microphone**. The microphone stays live until muted. Tap **Mute mic** in the upper right to keep listening. Choose **Radio off** to stop both. Headphones reduce echo. Turning off game sound, backgrounding the game, losing contact or ending the round closes the radio.

Use a trusted private network. Everyone listening in the room can hear you. The Android host relays short, unencrypted audio frames in game updates. The game stores no audio files. Slow clients can experience gaps or delays.

Android hosting uses the local WebView. Grant audio permission when prompted. If the system dialog pauses the game, reopen Team radio and turn the microphone on again. Guests on a normal HTTP hotspot link can generally listen only because browsers require a secure context for microphone access. Guests can still share digits from the map or speak in person. There is no Android in-app guest mode yet.

## Share the register

With **Start apart** on, inspect any story record in person. After the breaker is on, the carbon copy on its back reveals your private digits on the map. Several players can inspect the same record. You can solve the relay without entering Room 404. Reading the register still lets you knock back.

Tell a teammate the positions and digits out loud, or tap **Share** on the register or map. The keypad shows your page and the shared digits separately. Enter all four digits yourself. Sharing is optional and separate from knocking back. Shared digits survive a player leaving until the round resets. The radio is optional.

## Explore the hostel

Multiplayer starts apart by default. Each round shuffles the seven levels. An eighth player starts across the same floor as another player. Explore the centre of the corridor, step into a side room or reach the stairs to uncover a floor. A single knock marks discovery. Each player keeps their own map until the rematch.

Uncheck **Start apart** for a group start. In this mode and solo practice you start on floor 4 facing Room 404. Turn around to see the stairs. Take the left flight to climb or the right flight to descend. At the far landing cross to the other side, turn around and keep walking. The stairs are open from the start.

Use the map to find the amber record in each new area. Visit the watch office across the courtyard through the ground floor lobby, lecture rooms on 1, records on 2, common rooms on 3, the observatory on 5 and the roof beyond it. Friends can split up. Open the map and select **Read shared records** to review pages the team has found. The team needs all six records. Collect them in any order. The choice you make in Room 404 changes your own ending.

## Controls

| Action | Touch | Keyboard or mouse |
| --- | --- | --- |
| Walk | Drag the left stick | WASD |
| Look up, down or around | Drag the view | Drag with the mouse or turn with the arrow keys |
| Run | Tap the runner to toggle | Hold either Shift or toggle R |
| Flashlight | Tap the torch | L or F |
| Signal teammates | Pin icon | P |
| Interact | Face an object and tap its prompt | E |
| Floor plan | Tap the map | M to open or close |
| Repeat tutorial | Menu → Replay tutorial | H |
| Gate relay | Tap keypad | Digits, Backspace and Enter |

Open the menu to adjust look speed, sound, and graphics quality. Use **Low** to reduce the resolution cap and switch off airborne dust. **Show performance stats** displays the recent frame rate and render size. In a group it also shows the last round trip to the host in milliseconds. On the host this is a loopback request. The menu does not pause other players or the warden.

## Power the relay and leave

1. On floor 4 check the map for three amber rooms. Look for the yellow fuse on each window table. The dormitory, laundry, reading hall, washroom, infirmary and mess hall each have a different layout. Three of them contain fuses in each round.
2. The first pickup wakes the warden. Listen for her keys. She follows lit players down the hall and investigates running footsteps, even in side rooms. Turn off the light and walk, or hide in a room. The group keeps its progress if you are sent back to the stairs. After the second pickup, compare the people you see with the map. You can shine your torch on a suspicious figure, but the warden may see the beam.
3. Restore power at the fuse box to the right of Room 404. Walk through the door and read the register on the desk.
4. Tell the others the digits you see and their positions. Compare pages to assemble the four-digit code. In solo mode you get all four digits. If a guest leaves, the remaining players share the missing digits.
5. Turn back toward the stairs and enter the code on the keypad there. This powers the gate relay.
6. Finish any remaining records. On G walk through the lobby and cross the rain court. Enter the watch office and check the desk. Walk around it and out through the opposite door. For the original exit, everyone gathers at the centre of the north gate under the EXIT sign. The gate slides open when the whole team is in place.

## Alternate escape · Last transmission

Find Building B on the east side of the rain court. From the hostel lobby head right, then enter under the radio tower. You can explore before restoring power. The cassette on 3 gives the whole MHz reading and the pump log on the roof gives the decimal. Check the shared journal for both clues. Each new round picks a frequency.

After the relay and six records, gather everyone inside Studio B. Face the console, tap **Tune transmitter** and use the slider or plus and minus buttons. When the signal locks, tap **Broadcast the roll call**. This fictional transmitter works without using the microphone. The broadcast ending reflects whether you solved Three Knocks. Solo players can use either exit.

## Build

The project uses Java, Android SDK 35 and a minimum Android API level of 26. A current Android System WebView with WebGL is necessary. The Android application ID is com.nightshift.hostel404.blackout. The published 0.2 playtest APK was compiled with Eclipse ECJ, AAPT2, D8 and SDK Build Tools 35, aligned, signed with a local test certificate, and checked with apksigner. The test keystore is excluded.

For a development package, open the folder as an Android Studio project or use JDK 17, Gradle 8.9, Android Gradle Plugin 8.7.3 and Android SDK 35. A Gradle wrapper is not bundled. The following tasks build the development APK and app bundle, and run Android lint.

    gradle :app:assembleDebug :app:bundleDebug :app:lintDebug

Gradle writes `app/build/outputs/apk/debug/app-debug.apk` and `app/build/outputs/bundle/debug/app-debug.aab`. The debug application ID ends in .dev. Use your own signing key for releases. A differently signed package with the same ID cannot update the supplied playtest in place.

## Code and verification

- MainActivity.java opens the host view, handles full-screen mode and owns the server lifecycle.
- Lan.java handles HTTP, asset delivery, IPv4 discovery and host-only access. Match.java validates interactions, tracks the team, assigns register digits and chooses the witness. Warden.java advances the shared patrol, search and hunt. Clients send short snapshots approximately every 86 ms plus request latency. This is a cooperative prototype for trusted groups. The clients handle fine collision and movement.
- engine.js contains the WebGL shaders, textures and mesh batching. world.js constructs the building, props and animated characters. game.js handles movement, lighting, remote players, collision and the map. haunting.js handles the private double, storm and directional keys. app.js handles the lobby, controls, local audio, reconnection and objectives. The renderer uses the three nearest visible remote flashlight beams alongside the local beam.

With a JDK, set JSON_JAR to the full path of org.json's json-20240303.jar. Android uses its built-in JSON classes. Run the following from the project root.

    export JSON_JAR=/absolute/path/to/json-20240303.jar
    sh tests/run.sh
    sh tests/run.sh preview

The first command after export runs 80 randomised rounds from solo through eight players, plus checks for the warden, lost players and stale input. Preview runs the same tests, starts a loopback server and prints a private host URL. Open it to play on the desktop. To run the additional tests, export HOST_URL with the printed URL in quotes in a second terminal. Restart the preview and set the new URL before each independent test.

    python tests/traffic.py
    python tests/browser.py
    python tests/walk.py

The traffic test uses the standard Python library to exchange 320 movement and lamp updates across eight concurrent HTTP clients. The last two tests use Python Playwright and Chromium. Install these with pip install playwright and playwright install chromium or set CHROMIUM to a compatible executable. The two-browser test checks the performance display and touch input, then positions the players at objectives to verify the private sighting, shared progress, hidden digits, escape and replay. The separate traversal test exposes the movement functions only inside a test page, checks the locked door and walks a computed route through all rooms using the game's collision system. These are desktop checks. Mobile frame rate, Android installation and a physical hotspot remain unverified.

Run `python tests/solo.py` separately with Playwright and Chromium to walk the web solo game, collect all records and check keyboard controls and the courtyard escape. It serves the local web assets on loopback for the test.

The published 0.2 website’s 13-second preview is a scripted in-engine camera tour with an animated teammate and game sounds. The controls are hidden and the middle of the search is skipped. The video is rendered offline and does not measure device performance.

## Credits

The 3D scene, characters, puzzles, procedural sounds and game logic were created for this project. Three.js r160 and Kazuhiko Arase's QR Code Generator are bundled with their MIT licences. Bebas Neue, DM Mono, Caveat and Inter include their SIL Open Font Licences in app/src/main/assets.

The following CC0 diffuse textures from Poly Haven were converted to WebP for offline use.

- [Worn Tile Floor](https://polyhaven.com/a/worn_tile_floor) by Dimitrios Savva, bundled as fl.webp
- [Blue Plaster Weathered](https://polyhaven.com/a/blue_plaster_weathered) by Amal Kumar
- [Peeling Painted Wall](https://polyhaven.com/a/peeling_painted_wall) by Dimitrios Savva
- [Dirty Tiles](https://polyhaven.com/a/dirty_tiles) by Matterfield and Jenelle van Heerden
- [Damaged Plaster](https://polyhaven.com/a/damaged_plaster) by Amal Kumar
- [Wood Table Worn](https://polyhaven.com/a/wood_table_worn) by Dimitrios Savva and Rico Cilliers

