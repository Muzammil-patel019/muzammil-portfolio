# Hostel 404 for Android

Open either project folder in Android Studio. Each is an independent Gradle project with its own Android host, offline multiplayer server, game assets and tests.

| Game | Android project | Application ID | Solo website |
| --- | --- | --- | --- |
| Blackout 0.3.0-dev · first-person 3D | [blackout](blackout/) | `com.nightshift.hostel404.blackout` | [Blackout web client](../../web/public/game/blackout/) |
| Original 0.1.0 · room puzzles | [original](original/) | `com.nightshift.hostel404` | [Original web client](../../web/public/game/original/) |

## Where to make changes

Start in [Blackout](blackout/README.md) for the 3D game or [Original](original/README.md) for the puzzle game. Paths in this table are relative to the selected project.

| Feature | Source |
| --- | --- |
| Android activity and WebView | `app/src/main/java/com/nightshift/hostel404/MainActivity.java` |
| Local HTTP server, discovery and guest connections | `app/src/main/java/com/nightshift/hostel404/Lan.java` |
| Blackout patrol and pursuit | `app/src/main/java/com/nightshift/hostel404/Warden.java` |
| Host game rules, lobby and player state | `app/src/main/java/com/nightshift/hostel404/Match.java` |
| Game client served to the host and guests | `app/src/main/assets/` |
| Blackout rendering, rooms and controls | `app/src/main/assets/engine.js`, `world.js`, `game.js` |
| Test harness and game simulations | `tests/` |

The Android app serves its bundled client over the host phone’s private Wi-Fi or hotspot. The [website](../../web/public/game/) runs separate solo editions. Changes to one client do not automatically update the other. The [published APKs](../../web/public/game/downloads/) are also separate release files.

## Build and test

Use JDK 17, Android SDK 35 and Gradle 8.9. Both projects use Android Gradle Plugin 8.7.3. These snapshots use an installed Gradle executable and have no Gradle wrapper.

From the repository root, select either project and build a debug APK.

```sh
cd android/hostel404/blackout  # or android/hostel404/original
gradle :app:assembleDebug
```

The debug APK is written to `app/build/outputs/apk/debug/` with a `.dev` application ID suffix.

For the standalone Java tests, set `JSON_JAR` to the absolute path of the [org.json 20240303 JAR](https://repo.maven.apache.org/maven2/org/json/json/20240303/json-20240303.jar). Run the following from the same project directory.

```sh
sh tests/run.sh
sh tests/run.sh preview
```

Preview starts a loopback-only server after the tests pass. Its printed URL includes host control credentials. Keep the URL private. Each project's README covers its browser tests and physical-device setup.

## Signing

These source snapshots exclude private playtest signing keys, machine-specific SDK settings and build outputs. Use a development build for testing. Updating an existing signed installation in place requires the corresponding signing key.
