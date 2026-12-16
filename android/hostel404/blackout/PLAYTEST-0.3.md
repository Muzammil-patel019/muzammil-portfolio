# Blackout 0.3 · D Wing playtest

This development branch builds on `d60bd6f`. Install the debug APK alongside 0.2 and follow the [hosting guide](README.md). The live site and the playtest downloads are separate releases.

## What to try

1. Take the first fuse, switch off your light and sprint near a doorway. Listen for the keys changing direction. Walk quietly away from the sound you made. A friend can draw the warden away while you reach the breaker.
2. Leave your torch on in the corridor. The tubes turn red when the warden hunts. A personal warning tells the targeted player what gave them away. Break contact before the 1.7-second capture window runs out. Hiding in a room works even with the light on.
3. Whoever picks up the second fuse should look down a clear stretch of hall. Check the map and ask the other players who they see. An extra figure can copy a friend's jacket and name. In solo it copies you. Train your torch on the figure for about 1.5 seconds to dispel it. The light can attract the real warden.
4. Finish the register and stair puzzle. On a rematch the fuses, code, pursuit, witness and encounter count reset.

The double is a private visual and sound event. It can appear once per loaded round when the sight line is clear. It never takes a lobby slot, a digit or a place at the exit. It can be missed, and reloading a witness's tab can replay it. The host awards the sighting to the second collector to encourage players to trade collection duties.

## Audit and engine decision

**Keep Three.js and the Android host for 0.3.** A guest can join with a phone camera and a WebGL browser on a private HTTP connection. The current offline assets, Java rules and browser tests support that path. Changing engines would require a second client and protocol compatibility work before a group could play together again.

| Option | Rendering and Android costs | Offline guests, tooling and long-term ownership |
| --- | --- | --- |
| Three.js r160 + WebView | Small current APK, area batching and direct control over shader cost. GPU drivers, texture memory, screen resolution and WebView versions need device profiling. | MIT. Reuse the bundled client, Java server and QR links. Procedural rooms are easy to ship but hand-authored mesh code gets harder to maintain as the building grows. |
| Godot 4 | Strong scene, light baking, animation and asset import tools. Android and web exports add engine payload and require separate mobile and web profiling. | MIT. A native host could still serve a web export. Test single-threaded web export startup over ordinary LAN HTTP, the browser network transport and Android lifecycle in a separate prototype. |
| Unity | Mature mobile profilers, animation pipeline, asset tooling and scalable rendering options. Engine and web runtime overhead would need measurement. | Proprietary, with plan eligibility and licensing to track. Rebuild the gameplay in C# and validate phone browser support for the chosen version or maintain another guest client. |
| Native Android renderer | Direct graphics and lifecycle controls. Highest custom rendering and content-tooling workload for this team. | The Java host could survive, but browser friends would still need a separately maintained renderer. |

Revisit Godot if authored animation or room production becomes the constraint. Compare the same corridor, eight avatars and three remote beams on the same phones. Record APK bytes, guest load time on a hotspot, frame times after 20 minutes and peak memory. There are no comparative device benchmarks yet.

## Priorities

| Priority | Finding and response | Acceptance check |
| --- | --- | --- |
| P0 · implemented | The old patrol ran on a fixed cosine path. A dark sprint was silent. One host clock now drives patrol, pursuit and a 3.2-second search at the last signal. A lit player within 7 world units takes priority over a runner within 10. Rooms block visual detection. | Quiet movement breaks contact. A runner can lure the patrol to a door. Eight requests at the same timestamp cannot move the warden eight times. |
| P0 · implemented | The register's extra name had no counterpart in the world. The private double gives friends a reason to compare their views. | Exactly one eligible witness, separate browser views, unchanged player count, solvable PIN and replay. |
| P0 · implemented | Static window streaks and glow leaking through walls hurt visibility. The window shader replaces 630 small static streak meshes in the geometry batches. Added rain, projected bars, delayed thunder, a keyed warden model, directional audio, dust and alert lighting. Hand rendering now follows world transparency. | Inspect the corridor, dorm, chase and closed doors. Low quality hides dust. Use the optional performance display to check FPS, backing resolution and group request round trips. |
| P1 · before wider testing | Host requests are serial per client with an 86 ms delay after each response. A stalled request delays actions. Movement, collisions and sprint intent still depend on trusted clients. A host process exit ends the round. | Exercise device sleep, tab reload, Wi-Fi changes and packet loss. Measure latency and test removing an absent player, including clue redistribution. Recheck private network access on Android 17. |
| P1 · before wider testing | The renderer still builds rooms at startup, uses a large sign atlas and has no device-specific thermal budget. A lost WebGL context currently requires reopening the game. | Profile a mid-range handset and the iQOO 15 at all presets. Target 30 and 60 FPS respectively. Test memory pressure, rotation, audio focus, app resume and eight phones with moving lights. |
| P2 · next design pass | Repeating the same three window tables and code path limits replay. Players can still complete the entire trip by walking in darkness. | Playtest alternate clue locations and one simultaneous two-room task with a solo fallback. Track completion, captures and player confusion before adding floors or enemies. |

## Verification and release gates

The [test commands](README.md) use the real Java host on loopback. Automated checks covered 80 randomised rounds for 1–8 players, pursuit and protection, stale inputs, witness assignment, eight HTTP clients sending 320 updates, and a two-browser touch session through escape and replay. Traversal used the collision system to reach all six fuse tables, breaker, office and keypad. A separate scripted Chromium run completed the website solo game and replay. The website has its own single-player simulation in `web/public/game/blackout/warden.js`. Keep it aligned with `Warden.java` when tuning the patrol.

The desktop camera captures use scripted positions and a controlled browser clock for the video. They show game rendering and interactions. They provide no Android performance measurements.

Gradle 8.9, JDK 17 and SDK 35 produced a debug APK and development AAB. Android lint reported three warnings for landscape orientation, JavaScript in the local WebView and backup configuration. Review those settings on modern Android devices before release. The APK uses a development signing identity. A store submission requires the release application ID, a private upload key, current Play target requirements, device testing and a review of local network permissions. Ship the site, release APK, checksums and changelog together after those checks.
