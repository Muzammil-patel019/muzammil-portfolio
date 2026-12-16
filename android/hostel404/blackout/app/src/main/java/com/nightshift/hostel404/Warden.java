package com.nightshift.hostel404;

import java.util.List;

/** One corridor patrol per match. The host advances it on a monotonic clock. */
final class Warden {
    static final int GRACE_MS = 1700;
    private static final int MEMORY_MS = 3200;
    private static final double SOUTH = 6.9, NORTH = -9.3;
    double x, z = -8.5;
    String mode = "patrol";
    int target = -1;
    private double goalX, goalZ = SOUTH;
    private long lastStep, searchUntil;
    private boolean southbound = true;

    Warden(long pickupTime) {
        lastStep = pickupTime + 1000;
    }

    private long alarmUntil;
    void alarm(long now,double destination){
        goalZ=destination;goalX=.6;target=-1;
        mode="search";lastStep=now;
        alarmUntil=now+6000;searchUntil=now+10000;
    }
    boolean alarmed(long now){return now<alarmUntil;}

    boolean awake(long now) {
        return now >= lastStep;
    }

    static boolean exposed(Match.Player p) {
        // Side rooms, the landing and the office are safe even with the lamp on.
        return Math.abs(p.x) < 1.9 && p.z > -11 && p.z < 7.32;
    }

    void advance(long now, List<Match.Player> players) {
        if (!awake(now)) return;
        // Move toward the previous observation before considering new input.
        // Limit catch-up after the host sleeps or the network stalls.
        double seconds = Math.min(now - lastStep, 500) / 1000.0;
        lastStep = now;
        double speed = mode.equals("hunt") ? 3.55 : mode.equals("search") ? 2.35 : 1.35;
        double distance = Math.hypot(goalX - x, goalZ - z);
        // Stop within reach of a signal, clear of the first-person camera.
        double stop = target < 0 ? 0 : 1.55;
        if (distance > stop) {
            double amount = Math.min(distance - stop, seconds * speed) / distance;
            x += (goalX - x) * amount;
            z += (goalZ - z) * amount;
        }

        if(alarmed(now))return;
        Match.Player best = null;
        double bestScore = Double.POSITIVE_INFINITY;
        boolean seen = false;
        for (Match.Player p : players) {
            if (p.floor!=4 || now < p.shield || now - p.seen > 1000) continue;
            double range = Math.hypot(p.x - x, p.z - z);
            boolean light = p.lamp && exposed(p) && range <= 7;
            boolean steps = p.running && (exposed(p) || Math.abs(p.x) >= 1.9 && p.z > -9) && range <= 10;
            if (!light && !steps) continue;
            // Prefer visible lamps and avoid changing targets when two players cross.
            double score = range + (light ? 0 : 11) - (target == p.id ? 1 : 0);
            if (score < bestScore) {
                bestScore = score;
                best = p;
                seen = light;
            }
        }

        target = best == null ? -1 : best.id;
        if (best != null) {
            mode = seen ? "hunt" : "search";
            // Running in a room draws her to the doorway, never through its wall.
            double destination = exposed(best) ? best.z : Math.round(best.z / 6) * 6;
            goalZ = Math.max(NORTH, Math.min(SOUTH, destination));
            goalX = Math.max(-.72, Math.min(.72, best.x));
            searchUntil = now + MEMORY_MS;
        } else if (now < searchUntil) {
            mode = "search";
        } else {
            mode = "patrol";
            if (z >= SOUTH - .05) southbound = false;
            if (z <= NORTH + .05) southbound = true;
            goalZ = southbound ? SOUTH : NORTH;
            goalX = southbound ? .42 : -.42;
        }
    }
}
