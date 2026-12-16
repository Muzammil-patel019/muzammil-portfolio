package com.nightshift.hostel404;

import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/** All timekeeping and verification lives on the host. Each phone only gets its own evidence. */
final class Match {
    static final int LIMIT=8, TIME=244000, PENALTY=12000, HOLD=3000;
    static long now() { return System.nanoTime()/1000000L; }
    private final SecureRandom random=new SecureRandom();
    final String owner=key();
    private String code="", phase="home", notice="";
    private long deadline, remaining, noticeUntil, heldSince=-1, blockedUntil;
    private int room, edition, misses, run, nextId;
    private boolean solo;
    private final List<Player> people=new ArrayList<Player>();
    private final Player echo=new Player(-1,"Echo","");
    private static class Player {
        final int id;
        final String name, token;
        long seen, holdUntil;
        int[] marks=new int[3];
        int answer, choice=-1;
        Player(int id, String name, String token) { this.id=id; this.name=name; this.token=token; }
    }
    private String key() {
        StringBuilder s=new StringBuilder();
        for(int i=0;i<4;i++) s.append(Long.toHexString(random.nextLong())).append('x');
        return s.toString();
    }
    private static String name(String n) {
        if(n==null) return "";
        String s=n.replaceAll("[^\\p{L}\\p{M}\\p{N} _.-]","").trim().replaceAll(" +"," ");
        return s.length()>16 ? s.substring(0,16) : s;
    }
    private static int number(String n) {
        try {return Integer.parseInt(n);} catch(Exception e) {return -1;}
    }
    private Player find(String token) {
        for(Player p:people) if(p.token.equals(token))return p;
        return null;
    }
    private void lobby() {
        phase="lobby"; room=0; edition++; misses=0; notice=""; heldSince=-1;
        for(Player p:people) { p.choice=-1; p.holdUntil=0; }
    }
    private void begin(long t) {
        run++; room=0; misses=0; deadline=t+TIME; phase="playing"; notice=""; deal(t);
    }
    private void deal(long t) {
        edition++; blockedUntil=t; heldSince=-1;
        List<Integer> bag=new ArrayList<Integer>();
        for(int i=0;i<8;i++) bag.add(i);
        Collections.shuffle(bag,random);
        int spot=random.nextInt(3), count=solo ? 2 : people.size();
        int odd=random.nextInt(count);
        for(int i=0;i<count;i++) {
            Player p=i<people.size()?people.get(i):echo;
            p.holdUntil=0; p.choice=-1;
            if(room==3)continue;
            p.answer=spot;
            if(room==0) { // A single stationary mark. Other marks cycle independently.
                p.marks[spot]=bag.get(0);
                p.marks[(spot+1)%3]=bag.get(1+i%7);
                p.marks[(spot+2)%3]=bag.get(1+(i+3+i/7)%7);
            } else if(room==1) { // Only one record was tampered with.
                for(int j=0;j<3;j++)p.marks[j]=bag.get(j);
                if(i==odd)p.marks[spot]=bag.get(3+random.nextInt(5));
            } else { // Two disjoint sets of distractors guarantee only one common symbol.
                p.answer=(spot+i)%3;
                p.marks[p.answer]=bag.get(0);
                int start=i%2==0 ? 1 : 4, k=random.nextInt(3);
                p.marks[(p.answer+1)%3]=bag.get(start+k);
                p.marks[(p.answer+2)%3]=bag.get(start+(k+1+random.nextInt(2))%3);
            }
        }
    }
    private void say(String msg,long t) {notice=msg;noticeUntil=t+3400;}
    private void check(long t) {
        boolean right=true;
        for(Player p:people) {
            if(p.choice<0)return;
            if(p.choice!=p.answer)right=false;
        }
        if(right) {
            room++; deal(t);
            say(new String[]{"","A key turns inside the wall.","The mirror fogs from the other side.","Someone is holding the door shut."}[room],t);
        } else {
            misses++; deadline-=PENALTY; edition++; blockedUntil=t+1300;
            for(Player p:people)p.choice=-1;
            say("Wrong seal. The hostel took 12 seconds.",t);
        }
    }
    private void tick(long t) {
        if(!phase.equals("playing"))return;
        if(t>=deadline){ phase="lost"; remaining=0; return; }
        if(room==3) {
            for(Player p:people) if(p.holdUntil<=t){heldSince=-1;return;}
            if(heldSince<0)heldSince=t;
            if(t-heldSince>=HOLD){phase="won";remaining=deadline-t;}
        }
    }
    private void remove(Player p,long t) {
        people.remove(p);
        if(phase.equals("playing")){
            if(people.size()<2) {lobby(); say("One player left. Invite another to restart.",t);}
            else {deal(t); say("A player left. Search this room again.",t);}
        }
    }
    private JSONObject err(String msg) throws Exception {
        return new JSONObject().put("error",msg);
    }
    synchronized JSONObject request(Map<String,String> args, boolean loopback, long t) throws Exception {
        String op=args.get("op"), token=args.get("token");
        boolean host=loopback && owner.equals(token);
        if(op==null || (!host && owner.equals(token))) return err("Session expired.");
        tick(t);
        Player me=find(token);
        if(me!=null && !host && op.equals("join") && !code.equals(args.get("code")))return err("Room closed.");
        if(host && op.equals("close")) {
            people.clear(); code=""; phase="home"; solo=false; me=null; edition++;
        } else if(host && phase.equals("home") && (op.equals("host")||op.equals("solo"))) {
            String n=name(args.get("name"));
            solo=op.equals("solo");
            if(!solo && n.isEmpty())return err("Enter a name for the register.");
            code=String.valueOf(100000+random.nextInt(900000)); nextId=1;
            me=new Player(0,n.isEmpty()?"You":n,owner); people.add(me); lobby();
            if(solo)begin(t);
        } else if(op.equals("join") && me==null && !host) {
            if(code.isEmpty() || !code.equals(args.get("code")) || solo)return err("Room closed. Scan the current QR code.");
            if(!phase.equals("lobby"))return err("A night is in progress. Wait for the next lobby.");
            if(people.size()>=LIMIT)return err("The hostel is full.");
            String n=name(args.get("name"));
            if(n.isEmpty())return err("Enter a name for the register.");
            for(Player p:people) if(p.name.equalsIgnoreCase(n))return err("That name is taken. Try another.");
            me=new Player(nextId++,n,key()); people.add(me);
        } else if(me==null && !host) {
            return err("Disconnected. Scan the host’s current code to rejoin.").put("expired",true);
        }
        if(me==null)return new JSONObject().put("phase","home").put("host",true);
        me.seen=t;
        if(!host && op.equals("leave")) {
            remove(me,t);return new JSONObject().put("left",true);
        }
        if(host&&op.equals("remove")) {
            int id=number(args.get("id"));
            for(Player p:new ArrayList<Player>(people))if(id>0&&p.id==id)remove(p,t);
        }
        if(host&&op.equals("lobby")&&!solo)lobby();
        if(host&&op.equals("start")&&(phase.equals("lobby")||phase.equals("lost")||phase.equals("won"))) {
            if(!solo && people.size()<2)return err("At least two players are needed.");
            for(Player p:people)if(t-p.seen>8000)return err(p.name+" is offline. Reconnect or remove them first.");
            begin(t);
        }
        if(phase.equals("playing") && number(args.get("edition"))==edition) {
            if(room<3&&t>=blockedUntil&&op.equals("pick")) {
                int choice=number(args.get("choice"));
                if(choice>=-1&&choice<3){me.choice=choice;check(t);}
            } else if(room==3) {
                me.holdUntil="1".equals(args.get("pressed")) ? t+1050 : 0;
            }
        }
        tick(t);
        JSONObject state=new JSONObject().put("phase",phase).put("host",host).put("solo",solo)
            .put("me",me.id).put("run",run).put("room",room).put("edition",edition).put("misses",misses)
            .put("leftMs",phase.equals("playing")?Math.max(0,deadline-t):remaining)
            .put("notice",t<noticeUntil?notice:"").put("held",heldSince<0?0:Math.min(HOLD,t-heldSince))
            .put("wait",Math.max(0,blockedUntil-t)).put("choice",me.choice);
        if(op.equals("join"))state.put("token",me.token);
        if(host&&!solo)state.put("code",code);
        if(phase.equals("playing")&&room<3) {
            state.put("marks",new JSONArray().put(me.marks[0]).put(me.marks[1]).put(me.marks[2]));
            if(solo)state.put("echo",new JSONArray().put(echo.marks[0]).put(echo.marks[1]).put(echo.marks[2]));
        }
        JSONArray players=new JSONArray();
        for(Player p:people)players.put(new JSONObject().put("name",p.name).put("id",p.id)
            .put("away",t-p.seen>8000).put("ready",room==3?p.holdUntil>t:p.choice>=0));
        return state.put("players",players);
    }
}
