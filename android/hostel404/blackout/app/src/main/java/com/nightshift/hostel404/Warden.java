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

    // On the fourth floor an investigation has a visible warning and a walkable route.
    // Do not steer diagonally through dorm walls. Enter and leave on the doorway axis.
    private boolean fourth,hard;
    int listeningRoom, cue;
    String sound="";
    private long alarmUntil, pauseUntil, nextPause, readyForNoise, checkUntil;
    private int visit;
    private double doorZ, alarmGoal;
    Warden(long pickupTime,boolean difficult){
        this(pickupTime);fourth=true;hard=difficult;nextPause=pickupTime+7500;
    }
    void door(Match.Player p,double beforeX,double beforeZ,long now){
        if(!fourth||!awake(now)||now<readyForNoise||alarmed(now)||p.trapped||p.floor!=4)return;
        if((beforeX< -2)==(p.x< -2)||Math.hypot(p.x-beforeX,p.z-beforeZ)>1.9)return;
        int row=(int)Math.round(p.z/6);
        if(Math.abs(row)>1||Math.abs(p.z-6*row)>.95)return;
        if(Math.hypot(x+2,z-6*row)>(hard?14:10))return;
        investigate(p,row,now,"door");
    }
    private void investigate(Match.Player p,int row,long now,String heard){
        if(visit!=0||alarmed(now)||now<readyForNoise)return;
        visit=1;doorZ=row*6;listeningRoom=402-row;pauseUntil=now+(hard?1250:1900);
        sound=heard;target=p.id;cue++;mode="listen";lastStep=now;
    }
    boolean checking(Match.Player p){
        return visit>=3&&visit<=4&&x< -1.95&&p.x< -1.95&&Math.abs(p.z-doorZ)<2.96;
    }
    private boolean toward(double gx,double gz,double speed,double seconds){
        double d=Math.hypot(gx-x,gz-z);
        if(d<=speed*seconds+.001){x=gx;z=gz;return true;}
        double amount=speed*seconds/d;
        x+=(gx-x)*amount;z+=(gz-z)*amount;return false;
    }
    private void investigateStep(long now,double seconds){
        if(visit==1){
            if(now<pauseUntil)return;
            visit=2;mode="approach";
        }
        if(visit==2){
            if(toward(-.82,doorZ,hard?3.3:2.7,seconds))visit=3;
        }else if(visit==3){
            mode="check";
            if(toward(-3.13,doorZ,1.7,seconds)){
                visit=4;checkUntil=now+(hard?3300:2400);
            }
        }else if(visit==4){
            if(now>=checkUntil){visit=5;mode="retreat";}
        }else if(visit==5&&toward(-.82,doorZ,2.15,seconds)){
            visit=0;target=-1;listeningRoom=0;sound="";readyForNoise=now+1800;
            nextPause=now+7000;mode=alarmed(now)?"search":"patrol";
            goalX=.5;goalZ=alarmed(now)?alarmGoal:SOUTH;
        }
    }
    void alarm(long now,double destination){
        if(visit>0){
            if(x< -1.15)visit=5;
            else{visit=0;listeningRoom=0;}
        }
        sound="";pauseUntil=0;alarmGoal=destination;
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
        if(visit>0){investigateStep(now,seconds);return;}
        if(fourth&&mode.equals("listen")&&now<pauseUntil)seconds=0;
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
            if (p.trapped || p.hiding!=0 || p.floor!=4 || now < p.shield || now - p.seen > 1000) continue;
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
            if(fourth&&!seen&&best.x< -1.9&&now>=readyForNoise){
                investigate(best,(int)Math.round(best.z/6),now,"steps");
                return;
            }
            mode = seen ? "hunt" : "search";
            // Running in a room draws her to the doorway, never through its wall.
            double destination = exposed(best) ? best.z : Math.round(best.z / 6) * 6;
            goalZ = Math.max(NORTH, Math.min(SOUTH, destination));
            goalX = Math.max(-.72, Math.min(.72, best.x));
            searchUntil = now + MEMORY_MS;
        } else if (now < searchUntil) {
            mode = "search";
        } else {
            if(fourth&&now>=nextPause){
                pauseUntil=now+(hard?1100:1800);nextPause=now+(hard?6200:9100);
                mode="listen";sound="quiet";cue++;
            }
            if(fourth&&mode.equals("listen")&&now<pauseUntil)return;
            mode = "patrol";sound="";
            if (z >= SOUTH - .05) southbound = false;
            if (z <= NORTH + .05) southbound = true;
            goalZ = southbound ? SOUTH : NORTH;
            goalX = southbound ? .42 : -.42;
        }
    }
}
