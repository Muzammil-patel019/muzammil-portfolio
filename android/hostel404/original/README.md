# Hostel 404 · Android playtest 0.1

One night, three rooms and a locked exit. Your group has 4 minutes and 4 seconds. The hostel changes what each person sees.

## Start playing

1. Install the signed test APK on one Android phone (Android 8 or newer, with a recent Android System WebView). A guest needs only a recent mobile browser.
2. Use a private Wi-Fi network, or enable the host phone’s hotspot and connect the other phones to it. Internet service is unnecessary.
3. Tap **Host a game**, enter a nickname, and select **Create room**. Keep the host phone awake with the app open. Friends scan the lobby QR with their camera or type the full address, including http://, port and room number. They sign in with different nicknames.
4. Choose **Start night** with 2–8 players including the host. Use **Play solo** to practise with an automatically generated second viewpoint called Echo.
5. Inspect all three glowing points, compare marks aloud and tap one revealed card. Lock in your choice. You can change it until the last person commits. The group loses 12 seconds for an incorrect set of answers.
6. In the dorm, find the object with the same mark for everyone. In the washroom, locate the mirror that differs on one phone. In the office, find the shared mark and pick the object that carries it on your own phone. Hold the door together for three seconds.

The speaker button mutes audio. The menu offers room hints and the guest list. The clock continues while the menu is open. A rematch shuffles the evidence. Each scene is a point-and-tap illustration. There is no free-roaming 3D map, voice chat, online service or account.

## Connection notes

- Play on a trusted private network. The host runs a local HTTP server, normally on port 8404. Room traffic is unencrypted. Use nicknames and avoid posting the QR publicly. Close the app after playing.
- If the QR leads to the wrong network, use **Change host address**. Choose the Wi-Fi address or enter it manually. With a hotspot hosted by the Android phone, its IP is normally the gateway shown on a guest’s Wi-Fi details. Some guest networks isolate devices. Try a private hotspot if peers cannot reach the host.
- Refresh the same browser tab to rejoin a live match. The browser stores your nickname, sound setting and a room token locally. A different browser has no token. The host can remove a disconnected player. Doing so reshuffles the current room, or returns the host to the lobby if fewer than two remain. Closing the host process ends the session.
- Only the host installs the APK. The application uses Android network permissions for local sockets. All game art, fonts, sounds and the QR generator are bundled or generated on device. The game does not request camera, microphone or location access.

## Build the source

The app is Java with a bundled HTML/CSS/JavaScript game surface in an Android WebView. The Java game engine and server live under app/src/main/java/com/nightshift/hostel404. All client assets are under app/src/main/assets.

For the optional Android Studio build, open this folder as a Gradle project. Use JDK 17, Gradle 8.9, Android Gradle Plugin 8.7.3 and Android SDK 35. A wrapper is not included. With Gradle installed, run the following from the project root.

    gradle :app:assembleDebug

The debug package has a .dev suffix and can coexist with the supplied build. The playtest APK was compiled directly with ECJ 3.38.0, SDK platform 35 and Android Build Tools 35.0.0 (AAPT2, D8, zipalign, apksigner). The alternative Gradle build has not been run here. The playtest uses a local test certificate. The signing key is excluded. Use your own key for distribution. A differently signed release using the same app ID will require removing this prototype before installation.

## Tests

With a JDK and the org.json 20240303 jar from Maven Central, set JSON_JAR to the absolute jar path. The JVM harness uses the real game engine and HTTP server. Android uses the built-in JSON classes.

    export JSON_JAR=/absolute/path/to/json-20240303.jar
    sh tests/run.sh
    sh tests/run.sh preview

Preview binds to loopback only. Open the private URL printed by the test server in a local browser. For the eight-session test, start a fresh preview and set HOST_URL to the full printed URL, including its fragment, in a second shell. Run with Python, Playwright, Chromium, Pillow and zxing-cpp. CHROMIUM can point to an installed browser executable.

    python tests/browser.py

The integration test uses temporary nicknames and writes diagnostic screenshots to check/. Do not share the host URL. Real Android play uses a different entry point and advertises the phone’s private IPv4 addresses.

## Validation and limitations

- 140 simulated group matches covering 2–8 players passed the Java tests. These include room limits, clue consistency, stale votes, release and hold, timeout, replay and player removal.
- A browser playtest ran with three and eight separate Chromium sessions and in solo mode. The QR was decoded and its join URL opened. Tests exercised wrong guesses, reload, all three puzzles, a simultaneous exit, replay and room closure.
- The APK passed v2/v3 signature and ZIP alignment verification. Installation, Android WebView behaviour and device-to-device traffic on a physical hotspot still require a handset test.
- This is a private prototype. The working title has no formal name clearance.

## Credits

Original game logic and interface for this prototype. The environment artwork was generated for the project. Fonts are Bebas Neue, Caveat, DM Mono and Inter. OFL texts accompany each font. The QR generator is Kazuhiko Arase’s qrcode-generator 1.4.4, under the MIT license. Its notice is in the assets directory.
