package com.nightshift.hostel404;

import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/** All timekeeping and verification lives on the host. Each phone only gets its own evidence. */
final class Match {
    static final int LIMIT=8;
    static long now(){return System.nanoTime()/1000000L;}
    private final SecureRandom random=new SecureRandom();
    final String owner=key();
    private String code="", phase="home", notice="", pin="";
    private long start,noticeUntil,finished;
    private Warden warden;
    private int witness = -1;
    private int edition,run,nextId,targets,fuses,stage,encounters;
    private boolean solo;
    private final List<Player> people=new ArrayList<>();
    static final class Player {
        final int id;
        final String name,token;
        long seen,stunUntil,dangerSince,shield,attempt;
        boolean lamp=true,read=false,running;
        double x,z,a,b;
        int hits;
        Player(int id,String name,String token){this.id=id;this.name=name;this.token=token;}
        void reset(int i){
            x=i%2==0?-.58:.58;
            z=new double[]{9.34,6.55,5.29,4.10,7.64,8.17,10.15,9.78}[i];a=b=0;
            lamp=true;read=running=false;hits=0;attempt=stunUntil=dangerSince=shield=0;
        }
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
    private void lobby(){
        phase="lobby";edition++;stage=fuses=targets=encounters=0;notice="";start=finished=0;warden=null;witness=-1;
        for(int i=0;i<people.size();i++)people.get(i).reset(i);
    }
    private void begin(long t){
        lobby();run++;phase="playing";start=t;
        pin=String.valueOf(1000+random.nextInt(9000));
        // One fuse in each pair of rooms. The side varies on every run.
        for(int i=0;i<3;i++)targets|=1<<(i*2+random.nextInt(2));
    }
    private void say(String text,long t){ notice=text;noticeUntil=t+2900; }
    private static double dist(Player p,double x,double z){return Math.hypot(p.x-x,p.z-z);}
    private static double read(String s,double fallback,double min,double max){
        try{
            double x=Double.parseDouble(s);
            if(!Double.isNaN(x)&&!Double.isInfinite(x))return Math.max(min,Math.min(max,x));
        }catch(Exception ignored){}
        return fallback;
    }
    // This checks the building boundary. The clients also slide along the furniture.
    private boolean inside(double x,double z){
        if(Math.abs(x)<1.95 && z>-10.98&&z<10.98)return true;
        if(stage>=2 && Math.abs(x)<3.95 && z< -11.02 && z> -16.98)return true;
        if(stage>=2 && Math.abs(x)<.93&&z>=-11.05&&z<=-10.94)return true;
        if(Math.abs(x)>2.05&&Math.abs(x)<7.97&&Math.abs(z)<8.96)
            return Math.abs(z-3)>.04&&Math.abs(z+3)>.04;
        return Math.abs(x)<=2.06&&Math.abs(z-6*Math.round(z/6.0))<.82&&Math.abs(z)<8;
    }
    private void move(Player p,Map<String,String> args,long t){
        if(t<p.stunUntil||number(args.get("hits"))!=p.hits)return;
        double x=read(args.get("x"),p.x,-8,8), z=read(args.get("z"),p.z,-17,11);
        if(inside(x,z)){
            p.x=x;p.z=z;
            p.running="1".equals(args.get("running"));
        }
        p.a=read(args.get("a"),p.a,-6.29,6.29);p.b=read(args.get("b"),p.b,-1.5,1.5);
        if(args.containsKey("lamp"))p.lamp="1".equals(args.get("lamp"));
    }
    private boolean atExit(Player p){return p.z>7.32&&Math.abs(p.x)<2;}
    private void haunt(Player p,long t){
        if (warden == null || !warden.awake(t) || t < p.shield || !Warden.exposed(p)
                || (!p.lamp && !p.running) || dist(p, warden.x, warden.z) > 2.45) {
            p.dangerSince=0;
            return;
        }
        if(p.dangerSince==0)p.dangerSince=t;
        if(t-p.dangerSince>=Warden.GRACE_MS){
            p.hits++;encounters++;p.z=9.4;p.x=0;p.a=p.b=0;
            p.lamp=p.running=false;p.stunUntil=t+1250;p.shield=t+8000;p.dangerSince=0;
            say(p.name+" was sent back to the stairs.",t);
        }
    }
    private void act(Player p,Map<String,String> args,long t){
        if(t<p.stunUntil)return;
        int picked=number(args.get("item"));
        if(picked>=0&&picked<6 && stage==0){
            int flag=1<<picked;
            if((targets&flag)!=0&&(fuses&flag)==0&&dist(p,picked%2==0?-6.65:6.65,6-6*(picked/2))<=2.25){
                if(fuses==0)warden=new Warden(t);
                fuses|=flag;
                if(Integer.bitCount(fuses)==2)witness=p.id;
                say(p.name+" recovered a fuse.  "+Integer.bitCount(fuses)+" / 3",t);
                if(fuses==targets)stage=1;
            }
        }else if(picked==6&&stage==1&&dist(p,1.53,-10.75)<2.4){
            stage=2;say("Power restored. Room 404 is open.",t);
        }else if(picked==7&&stage>=2&&dist(p,0,-14.68)<2.45){
            p.read=true;
            if(stage==2){stage=3;say("The register has an extra name.",t);}
        }else if(picked==8&&stage==3&&dist(p,-1.32,10.78)<2.4&&t>=p.attempt){
            p.attempt=t+1000;
            if(pin.equals(args.get("pin"))){stage=4;say("Unlocked. Everyone to the stairs.",t);}
            else say("Wrong code. Compare the register entries.",t);
        }
    }
    private void tick(long t){
        if(!phase.equals("playing")||stage!=4)return;
        for(Player p:people)if(!atExit(p)||t-p.seen>8000)return;
        phase="won";finished=t;say("",t);
    }
    private void remove(Player p,long t){
        people.remove(p);
        if(phase.equals("playing"))say(p.name+" left. Code fragments reassigned.",t);
    }
    private String fragment(Player p){
        StringBuilder s=new StringBuilder(); int i=people.indexOf(p);
        for(int k=0;k<4;k++)
            s.append(p.read&&((k%people.size()==i)||(people.size()>4&&i%4==k))?pin.charAt(k):'–');
        return s.toString();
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
        if(t-me.seen>2500){
            me.dangerSince=0;
            me.running=false;
        }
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
        if(phase.equals("playing")&&number(args.get("edition"))==edition){
            move(me,args,t);
            if(warden!=null)warden.advance(t,people);
            haunt(me,t);
            if(op.equals("use"))act(me,args,t);
            tick(t);
        }
        JSONObject state=new JSONObject().put("phase",phase).put("host",host).put("solo",solo)
            .put("me",me.id).put("run",run).put("edition",edition).put("stage",stage)
            .put("targets",targets).put("fuses",fuses).put("pin",fragment(me)).put("encounters",encounters)
            .put("elapsed",start==0?0:(finished!=0?finished:t)-start).put("notice",t<noticeUntil?notice:"")
            .put("danger",me.dangerSince==0?0:Math.max(1,t-me.dangerSince)).put("stun",Math.max(0,me.stunUntil-t));
        if(me.id==witness && phase.equals("playing"))state.put("witness",true);
        if(warden!=null && warden.awake(t)){
            state.put("ghost",new JSONArray().put(warden.x).put(warden.z))
                .put("pursuit",warden.mode).put("marked",warden.target==me.id);
        }
        if(op.equals("join"))state.put("token",me.token);
        if(host&&!solo)state.put("code",code);
        JSONArray players=new JSONArray();
        for(Player p:people){
            JSONObject info=new JSONObject().put("name",p.name).put("id",p.id).put("away",t-p.seen>8000);
            if(phase.equals("playing")||phase.equals("won"))
                info.put("x",p.x).put("z",p.z).put("a",p.a).put("b",p.b).put("lamp",p.lamp)
                    .put("hits",p.hits).put("ready",atExit(p)).put("read",p.read);
            players.put(info);
        }
        return state.put("players",players);
    }
}
