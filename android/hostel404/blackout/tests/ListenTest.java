package com.nightshift.hostel404;

import java.util.Collections;

public final class ListenTest {
    static void check(boolean ok,String cause){if(!ok)throw new AssertionError(cause);}
    public static void main(String[] args){
        for(int row=-1;row<=1;row++)for(boolean hard:new boolean[]{false,true}){
            Warden officer=new Warden(0,hard);
            Match.Player p=new Match.Player(0,"Player","token");
            p.x=-2.1;p.z=6*row;p.lamp=false;p.seen=1000;
            officer.x=.2;officer.z=p.z+1.2;
            officer.door(p,-1.8,p.z,1000);
            check(officer.listeningRoom==402-row&&officer.mode.equals("listen")&&officer.cue==1,"door");
            double x=officer.x,z=officer.z;
            boolean inside=false,retreat=false,hall=false;
            for(int t=1000;t<=14500;t+=100){
                p.seen=t;officer.advance(t,Collections.singletonList(p));
                if(t<2200)check(officer.x==x&&officer.z==z,"early step");
                if(officer.x< -1)check(Math.abs(officer.z-row*6)<.001,"wall");
                if(officer.checking(p)){
                    inside=true;p.z+=6;check(!officer.checking(p),"other room");p.z-=6;
                }
                if(officer.mode.equals("retreat"))retreat=true;
                if(retreat&&officer.x> -1)hall=true;
            }
            check(inside&&retreat&&hall,"missing visit");
            officer=new Warden(0,hard);officer.z=p.z;
            p.running=true;p.seen=1500;officer.advance(1500,Collections.singletonList(p));
            check(officer.sound.equals("steps")&&officer.mode.equals("listen"),"steps");
            for(int t=1500;t<=5500;t+=100)officer.advance(t,Collections.singletonList(p));
            check(officer.x< -2,"no approach");
            officer.alarm(5500,6);
            for(int t=5500;t<=8000;t+=100){
                officer.advance(t,Collections.singletonList(p));
                if(officer.x< -1)check(Math.abs(officer.z-row*6)<.001,"alarm through wall");
            }
            check(officer.x> -1,"alarm exit");
            officer=new Warden(0,hard);p.running=false;p.x=-5;
            officer.advance(7500,Collections.singletonList(p));
            check(officer.mode.equals("listen")&&officer.listeningRoom==0,"patrol pause");
            officer.advance(9600,Collections.singletonList(p));check(officer.mode.equals("patrol"),"resume");
        }
        System.out.println("PASS 6 Java patrol/listen fixtures: 3 dorms, hard/easy, steps, door, no crossing walls, emergency exit, resume.");
    }
}
