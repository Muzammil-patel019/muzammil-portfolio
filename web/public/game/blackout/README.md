# Blackout browser release

Browser solo adaptation of Android source commit 0552cca, including the campus, radio ending, rain, lighting and student models. Open /game/blackout/index.html in Chrome.

The static client runs its solo round in the tab. Multiplayer hosting and the cooperative knock ending require the Android host. Reloading the solo page starts a new round.

The player assets share Android source. app.js keeps a browser-only state adapter, and warden.js supplies the JavaScript patrol. Keep relative asset URLs when updating this directory.

Run CHROMIUM=/usr/bin/chromium python3 android/hostel404/blackout/tests/solo.py from the repository root. The test checks floor traversal, maps, six records, the gate, replay and the radio ending.

The release was prepared on a branch based on production main. Only browser game files, its test and this documentation are included. Physical phone performance is still untested.
