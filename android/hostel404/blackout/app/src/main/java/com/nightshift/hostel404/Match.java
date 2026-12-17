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
    private PageCall pa;
    private String sighting;
    private int witness = -1;
    private long gateTime,pipeUntil;
    private Player caller;
    private int pipeFloor,pipeId;
    private String pattern;
    private boolean sharedPattern,freed;
    private static final int[] RECORD_X={0,-6,6,-6,0,6,0},RECORD_Z={-23,-5,-5,5,0,5,-6};
    private boolean scattered,broadcast;
    private int frequency;
    private int sharedDigits;
    private int evidence,edition,run,nextId,targets,fuses,stage,encounters;
    private boolean solo,hard,swept;
    private PowerChain power;
    private Ledger ledger;
    static final long RETURN_MS=30000;
    private int dropId,knocks;
    private final List<Bag> bags=new ArrayList<>();
    private static final class Bag {
        final int id,items,keys;
        final double x,z;
        final String name;
        Bag(int id,Player p,int keyMask){
            this.id=id;items=p.items;keys=keyMask;name=p.name;
            x=p.x;z=p.z;
        }
    }
    private final boolean classic;
    Match(){this(false);}
    // Only the archived regression suite instantiates the old campaign. No LAN switch.
    Match(boolean classic){this.classic=classic;}
    private final List<Player> people=new ArrayList<>();
    // Only network timeouts reserve a return identity, never an explicit leave/kick.
    private final List<Player> missing=new ArrayList<>();
    static final class Player {
        int avatar,items,withheld,hiding;
        boolean returned;
        boolean trapped;
        long nextKnock;
        final int id;
        final String name,token;
        // Short-lived LAN audio only. Deliver once to each listening peer.
        final List<Frame> inbox=new ArrayList<>();
        boolean listening;
        long seen,stunUntil,dangerSince,shield,attempt;
        boolean lamp=true,read=false,copy,running,answered;
        double x,z,a,b;
        int signal,signalFloor;
        double signalX,signalZ;
        long signalUntil;
        int inspected,discovered,hits,floor=4;
        Player(int id,String name,String token){this.id=id;this.name=name;this.token=token;}
        void reset(int i){
            inbox.clear();listening=false;signalUntil=0;
            returned=trapped=false;items=withheld=hiding=0;nextKnock=0;
            x=i%2==0?-.58:.58;
            z=new double[]{9.34,6.55,5.29,4.10,7.64,8.17,10.15,9.78}[i];a=b=0;
            inspected=discovered=0;floor=4;lamp=true;copy=read=running=answered=false;hits=0;attempt=stunUntil=dangerSince=shield=0;
        }
    }
    static final class Frame {
        final int sender;
        final String samples;
        final long time;
        Frame(int id,String data,long t){sender=id;samples=data;time=t;}
    }
    private void radio(Player me,Map<String,String> args,long t,JSONObject state)throws Exception{
        boolean active=!solo && phase.equals("playing") && stage<5;
        for(Player peer:people){
            peer.inbox.removeIf(f->!active || t-f.time>350);
        }
        if(!active || me.trapped || number(args.get("edition"))!=edition)return;
        me.listening="1".equals(args.get("listen"));
        if(!me.listening){me.inbox.clear();return;}
        JSONArray incoming=new JSONArray();
        for(Frame f:me.inbox)incoming.put(new JSONArray().put(f.sender).put(f.samples));
        me.inbox.clear();
        if(incoming.length()>0)state.put("radio",incoming);
        String samples=args.get("voice");
        if(samples==null || samples.length()>2140 || samples.length()%4!=0 ||
           !samples.matches("[A-Za-z0-9_-]+={0,2}"))return;
        Frame frame=new Frame(me.id,samples,t);
        for(Player peer:people){
            if(peer==me || !peer.listening || t-peer.seen>1000)continue;
            if(peer.inbox.size()>=16)peer.inbox.remove(0);
            peer.inbox.add(frame);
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
    private boolean taken(int avatar){
        for(Player p:people)if(p.avatar==avatar)return true;
        return false;
    }
    private void lobby(){
        caller=null;freed=broadcast=false;frequency=0;bags.clear();missing.clear();swept=false;knocks=dropId=0;
        power=null;ledger=null;scattered=false;phase="lobby";edition++;gateTime=0;sharedDigits=0;evidence=stage=fuses=targets=encounters=0;notice="";start=finished=0;warden=null;pa=null;witness=-1;
        for(int i=0;i<people.size();i++)people.get(i).reset(i);
    }
    private void begin(long t){
        lobby();run++;phase="playing";start=t;
        frequency=881+2*random.nextInt(100);
        pin=String.valueOf(1000+random.nextInt(9000));
        if(!classic){
            // Keep every initial spawn on the landing, not in a lit patrol lane.
            double[] rows={9.34,8.54,7.74,10.14};
            for(int i=0;i<people.size();i++)people.get(i).z=rows[i/2];
            power=new PowerChain(random,hard);
            ledger=new Ledger(random,pin,people.size());
            return;
        }
        // One fuse in each pair of rooms. The side varies on every run.
        for(int i=0;i<3;i++)targets|=1<<(i*2+random.nextInt(2));
    }
    private void scatter(){
        scattered=true;
        List<Integer> floors=new ArrayList<>();
        for(int i=0;i<7;i++)floors.add(i);
        java.util.Collections.shuffle(floors,random);
        for(int i=0;i<people.size();i++){
            Player p=people.get(i);
            // Eight players, seven levels. The last starts at the opposite end.
            p.floor=floors.get(i%7);
            p.x=0;
            p.z=i==7?-2:9.4;
            p.a=i==7?Math.PI:0;
        }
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
        if(power!=null&&x>1.78&&z>=-11)return false;
        if(Math.abs(x)<1.95 && z>-10.98&&z<10.98)return true;
        if(stage>=2 && Math.abs(x)<3.95 && z< -11.02 && z> -16.98)return true;
        if(stage>=2 && Math.abs(x)<.93&&z>=-11.05&&z<=-10.94)return true;
        if(Math.abs(x)>2.05&&Math.abs(x)<7.97&&Math.abs(z)<8.96)
            return Math.abs(z-3)>.04&&Math.abs(z+3)>.04;
        return Math.abs(x)<=2.06&&Math.abs(z-6*Math.round(z/6.0))<.82&&Math.abs(z)<8;
    }
    private void move(Player p,Map<String,String> args,long t){
        if(p.hiding!=0||t<p.stunUntil||number(args.get("hits"))!=p.hits)return;
        int floor=args.containsKey("floor")?number(args.get("floor")):p.floor;
        if(floor<0||floor>6||power!=null&&floor!=4)return;
        double x=read(args.get("x"),p.x,-16.5,16.5), z=read(args.get("z"),p.z,-35,17.4);
        if(power!=null&&z>10.69)return;
        // Adjacent flights meet only on the far landing.
        if(p.floor!=floor && (Math.abs(p.floor-floor)!=1 || Math.max(p.z,z)<13))return;
        boolean valid=z>10.69 ? Math.abs(x)<1.95 && (floor!=0||x>=0) && (floor!=6||x<0)
                : floor==4 ? inside(x,z)
                : floor==0 && z< -11 ? Math.abs(x)<16.5 && z>-35
                : Math.abs(x)<8 && z>=-11;
        if(valid){
            if(scattered && (floor!=p.floor || z>10.69 || Math.abs(x)>2 || Math.abs(z)<1))
                p.discovered|=1<<floor;
            p.floor=floor;
            double beforeX=p.x,beforeZ=p.z;
            p.x=x;p.z=z;
            if(power!=null&&warden!=null)warden.door(p,beforeX,beforeZ,t);
            p.running="1".equals(args.get("running"));
        }
        p.a=read(args.get("a"),p.a,-6.29,6.29);p.b=read(args.get("b"),p.b,-1.5,1.5);
        if(args.containsKey("lamp"))p.lamp="1".equals(args.get("lamp"));
    }
    private boolean inStudio(Player p){
        return p.floor==0 && p.x>8.2 && p.x<15.8 && p.z< -19.2 && p.z> -26.8;
    }
    private void transmit(Player me,int dial,long t){
        if(stage!=4 || evidence!=111 || !inStudio(me) || me.z<=-25.5 || dist(me,12,-25.8)>=2.45)return;
        for(Player p:people)if(!inStudio(p)||t-p.seen>8000)return;
        if(dial!=frequency){say("Only static. Check the cassette and the pump log.",t);return;}
        broadcast=true;gateTime=t;stage=5;say("",t);
    }
    private boolean atGate(Player p){if(power!=null)return p.floor==4&&p.z>=9.6&&p.z<=10.69&&Math.abs(p.x)<1.2;return p.floor==0 && p.z< -30 && Math.abs(p.x)<3;}
    private boolean atPanel(Player p){return p.floor==4&&p.z<=10.69&&p.z>7.32&&Math.abs(p.x)<2;}
    private int freeCount(){
        int count=0;
        for(Player p:people)if(!p.trapped)count++;
        return count;
    }
    private void loseIfCaught(long t){
        if(power!=null&&phase.equals("playing")&&freeCount()==0){
            phase="lost";finished=t;
        }
    }
    private void relinquish(Player p){
        // Count before departure or capture: the last survivor must latch, not inherit a hold.
        if(freeCount()==2)power.clearSwitch();
        else power.release(p.id);
        int seat=people.indexOf(p);
        ledger.share(seat,people.size());
        int keys=p.read?ledger.dropKeys(seat):0;
        if(p.items!=0||keys!=0){
            bags.add(new Bag(++dropId,p,keys));
            p.items=0;
        }
    }
    private void capture(Player p,long t){
        if(p.trapped||!phase.equals("playing"))return;
        relinquish(p);
        p.trapped=true;p.hits++;encounters++;
        p.x=0;p.z=-14;p.a=Math.PI;p.b=0;
        p.signalUntil=p.dangerSince=0;p.running=p.lamp=p.listening=false;
        p.inbox.clear();
        for(Player other:people)other.inbox.removeIf(f->f.sender==p.id);
        if(p.id==witness)witness=-1;
        say(p.name+" is locked in 404. "+(stage<2?"Restore backup power first.":"Release the door latch."),t);
        loseIfCaught(t);
    }
    private void rescue(Player p,long t){
        if(stage<2||p.floor!=4||p.z<=-11||dist(p,0,-10.9)>1.9)return;
        for(Player prisoner:people)if(prisoner.trapped){
            prisoner.trapped=false;prisoner.hits++;
            prisoner.z=-12.4;prisoner.x=0;prisoner.shield=t+6000;
            say(p.name+" freed "+prisoner.name+" from 404.",t);
            return;
        }
    }
    private void retrieve(Player p,int id,long t){
        for(int k=0;k<bags.size();k++){
            Bag bag=bags.get(k);
            if(bag.id!=id||dist(p,bag.x,bag.z)>1.85||p.floor!=4)continue;
            if((p.z< -11)!=(bag.z< -11)&&Math.abs(p.x)>.94)return;
            if(p.x< -2&&bag.x< -2&&Math.round(p.z/6)!=Math.round(bag.z/6))return;
            bags.remove(k);
            p.items|=bag.items;
            ledger.takeKeys(people.indexOf(p),bag.keys);
            say(p.name+" recovered "+bag.name+"’s satchel.",t);
            return;
        }
    }
    private void haunt(Player p,long t){
        if(p.hiding!=0||(pa!=null&&pa.obeying(p,t))){p.dangerSince=0;return;}
        boolean checked=warden!=null&&warden.checking(p);
        if (p.floor!=4 || warden == null || !warden.awake(t) || t < p.shield ||
                (!checked&&(!Warden.exposed(p)||warden.x< -1.95))
                || (!p.lamp && !p.running && !warden.alarmed(t)&&(!checked||dist(p,warden.x,warden.z)>1.4)) || dist(p, warden.x, warden.z) > 2.45) {
            p.dangerSince=0;
            return;
        }
        if(p.dangerSince==0)p.dangerSince=t;
        if(t-p.dangerSince>=Warden.GRACE_MS){
            if(power!=null){capture(p,t);return;}
            p.hits++;encounters++;p.z=9.4;p.x=0;p.a=p.b=0;
            p.lamp=p.running=false;p.stunUntil=t+1250;p.shield=t+8000;p.dangerSince=0;
            say(p.name+" was sent back to the stairs.",t);
        }
    }
    private void circuitAction(Player p,int item,Map<String,String> args,long t){
        if(!bags.isEmpty()){say("Recover the dropped satchel first. Check the map.",t);return;}
        int oldNoise=power.noise,oldPhase=power.phase;
        power.act(p,item,number(args.get("amps")),number(args.get("rev")),freeCount()==1,t);
        if(power.message.isEmpty())return;
        if(oldPhase==PowerChain.KEY&&power.phase==PowerChain.FUSES)p.items|=1;
        p.items|=(power.found^fuses)<<1;
        if(oldPhase==PowerChain.NOTE&&power.phase==PowerChain.BOARD)p.items|=16;
        if(power.phase>=PowerChain.SWITCH)for(Player student:people)student.items=0;
        say(power.message,t);
        if(fuses==0&&power.found!=0)warden=new Warden(t,hard);
        if(fuses!=power.found&&Integer.bitCount(power.found)==2){
            witness=p.id;sighting=key();pa=new PageCall(people,t,random);
        }
        fuses=power.found;
        if(power.noise!=oldNoise&&warden!=null)warden.alarm(t,power.phase==PowerChain.RUNNING?6:-9.3);
        if(power.phase==PowerChain.BACKUP)stage=2;
        else if(power.phase>=PowerChain.NOTE)stage=1;
    }
    private boolean allRead(){
        for(Player student:people)if(!student.read||student.trapped)return false;
        return true;
    }
    private void openCopy(Player p,int spot,int revision,long t){
        if(stage!=3||!p.read||p.floor!=4||p.x>=-2.1)return;
        if(Math.abs(p.z-(6-6*(spot/4)))>=2.97)return;
        if(dist(p,PowerChain.X[spot],PowerChain.Z[spot])>=1.68)return;
        if(!ledger.open(people.indexOf(p),people.size(),spot,revision))return;
        say(ledger.complete()?"All rubbings found. Compare both records.":"A rubbing slipped out. Check the case file.",t);
    }
    private void act(Player p,Map<String,String> args,long t){
        if(t<p.stunUntil)return;
        if(p.hiding!=0)return;
        int picked=number(args.get("item"));
        if(power!=null&&picked==62){
            if(!swept&&power.checkLeft(t)>0){
                p.hiding=PowerChain.bedNear(p);
                if(p.hiding!=0){p.lamp=p.running=false;p.dangerSince=0;}
            }
            return;
        }
        if(power!=null&&picked==60){rescue(p,t);return;}
        if(power!=null&&picked==61){retrieve(p,number(args.get("bag")),t);return;}
        if(ledger!=null&&picked>=40&&picked<52){
            openCopy(p,picked-40,number(args.get("bookRev")),t);
            return;
        }
        if(power!=null&&stage<2){
            if(picked>=20&&picked<=35)circuitAction(p,picked,args,t);
            return;
        }
        if(p.floor!=4){
            if(picked==10+p.floor && atRecord(p)){
                int flag=1<<p.floor;
                if((evidence&flag)==0)say(p.name+" recovered a record. "+(Integer.bitCount(evidence)+1)+" / 6",t);
                evidence|=flag;p.inspected|=flag;
                if(scattered){
                    p.copy=true;
                    if(stage==2)stage=3;
                }
            }
            return;
        }
        if(picked>=0&&picked<6 && stage==0){
            int flag=1<<picked;
            if((targets&flag)!=0&&(fuses&flag)==0&&dist(p,picked%2==0?-6.65:6.65,6-6*(picked/2))<=2.25){
                if(fuses==0)warden=new Warden(t);
                fuses|=flag;
                if(Integer.bitCount(fuses)==2){witness=p.id;sighting=key();}
                say(p.name+" recovered a fuse.  "+Integer.bitCount(fuses)+" / 3",t);
                if(fuses==targets)stage=1;
            }
        }else if(picked==6&&stage==1&&dist(p,1.53,-10.75)<2.4){
            stage=2;
            for(Player reader:people)if(reader.copy)stage=3;
            say(stage==3?"Power restored. Check your map for carbon copies.":"Power restored. Room 404 is open.",t);
        }else if(picked==7&&stage>=2&&dist(p,0,-14.68)<2.45){
            p.read=true;
            if(stage==2){stage=3;say("The register has an extra name.",t);}
        }else if(picked==8&&atPanel(p)&&stage==3&&dist(p,-1.64,10.78)<2.4&&t>=p.attempt){
            if(ledger!=null&&(!ledger.complete()||!allRead())){
                say("Every student needs to check 404. Recover both copies first.",t);
                return;
            }
            p.attempt=t+1000;
            if(pin.equals(args.get("pin"))){stage=4;say(power==null?"Gate relay online. Find all six records.":"Relay online. Gather at the stair landing.",t);}
            else say("Wrong code. Compare the register entries.",t);
        }
    }
    private boolean atRecord(Player p){
        return p.floor!=4 && dist(p,RECORD_X[p.floor],RECORD_Z[p.floor])<2.4;
    }
    private void checkPipe(long t){
        if(caller!=null && (t>=pipeUntil || t-caller.seen>8000 || caller.floor!=pipeFloor ||
            !atRecord(caller) || stage>=5 || people.size()<2))caller=null;
    }
    private void pipe(Player p,Map<String,String> args,long t){
        if(solo || people.size()<2 || freed || stage>=5 || !atRecord(p) ||
            (p.inspected & (1<<p.floor))==0)return;
        String action=args.get("action");
        if(caller==null && "start".equals(action)){
            caller=p;pipeFloor=p.floor;pipeId++;pipeUntil=t+45000;sharedPattern=false;
            int bits=1+random.nextInt(6);
            pattern=""+(bits>>2)+((bits>>1)&1)+(bits&1);
            say(p.name+" knocked. Answer at a record on another floor.",t);
        }else if(caller!=null && number(args.get("pipeId"))==pipeId){
            if(caller==p && "share".equals(action))sharedPattern=true;
            if(caller!=p && pipeFloor!=p.floor && "reply".equals(action)){
                freed=pattern.equals(args.get("pattern"));
                caller=null;
                say(freed?"The pipes fall silent. Aarav remembers the way home.":"Something knocked back wrong. Try again.",t);
            }
        }
    }
    private void tick(long t){
        if(!phase.equals("playing"))return;
        if(power!=null&&stage<5){
            // The host owns the room; a reconnecting guest keeps the exact seat for 30 s.
            for(int k=people.size()-1;k>0;k--){
                Player guest=people.get(k);
                if(t-guest.seen>RETURN_MS){
                    guest.withheld|=ledger.transferred(k);
                    remove(guest,t);
                    missing.add(guest);
                }
            }
            if(!phase.equals("playing"))return;
            if(!swept&&power.phase==PowerChain.RUNNING&&power.checkLeft(t)==0){
                swept=true;
                // Do not confiscate items from disconnected guests during their grace period.
                for(Player p:people)if(!p.trapped&&p.hiding==0&&(p.id==0||t-p.seen<=2000))capture(p,t);
                if(!phase.equals("playing"))return;
            }
            if(power.advance(t)){
                for(Player p:people)p.hiding=0;
                say(power.message,t);
            }
        }
        if(stage<4||(power==null&&evidence!=0b1101111))return;
        if(stage==4){
            for(Player p:people)if(!atGate(p)||t-p.seen>8000)return;
            gateTime=t;stage=5;say("",t);
        }
        if(t-gateTime>=3200){phase="won";finished=t;}
    }
    private Player returnGuest(String token,long t){
        if(power==null||!phase.equals("playing")||stage>=5)return null;
        for(int k=0;k<missing.size();k++){
            Player p=missing.get(k);
            if(!p.token.equals(token))continue;
            missing.remove(k);
            int withheld=p.withheld,hits=p.hits;
            boolean captive=p.trapped;
            p.reset(0);
            p.withheld=withheld;p.hits=hits+1;p.returned=true;p.seen=t;
            p.lamp=false;p.trapped=captive;
            if(captive){p.x=0;p.z=-14;p.a=Math.PI;}
            // A second free player requires a fresh team hold. A solo latch would block it.
            if(!captive&&freeCount()==1)power.clearSwitch();
            people.add(p);ledger.appendGuest();
            say(p.name+" returned. Dropped items and transferred clues stay behind.",t);
            return p;
        }
        return null;
    }
    private void remove(Player p,long t){
        if(caller==p)caller=null;
        if(power!=null&&phase.equals("playing")){
            if(!p.trapped)relinquish(p);
            ledger.leave(people.indexOf(p));
        }
        people.remove(p);loseIfCaught(t);
        for(Player other:people)other.inbox.removeIf(frame->frame.sender==p.id);
        if(phase.equals("playing"))say(p.name+(ledger==null?" left. Code fragments reassigned.":" left. Check the map for dropped items."),t);
    }
    private String fragment(Player p){
        if(ledger!=null)return "––––";
        StringBuilder s=new StringBuilder(); int i=people.indexOf(p);
        for(int k=0;k<4;k++)
            s.append((p.read || (p.copy && stage>=3))&&((k%people.size()==i)||(people.size()>4&&i%4==k))?pin.charAt(k):'–');
        return s.toString();
    }
    private String teamPage(){
        StringBuilder page=new StringBuilder("––––");
        for(int k=0;k<4;k++)if((sharedDigits & (1<<k))!=0)page.setCharAt(k,pin.charAt(k));
        return page.toString();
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
        if(me==null&&!host&&(!op.equals("join")||code.equals(args.get("code")))){
            me=returnGuest(token,t);
            // Ignore actions queued on the stale client, including its last position.
            if(me!=null&&!op.equals("join")&&!op.equals("leave"))op="state";
        }
        if(me!=null && !host && op.equals("join") && !code.equals(args.get("code")))return err("Room closed.");
        // A delayed roster command must not change the next night.
        boolean stale=args.containsKey("edition") && number(args.get("edition"))!=edition;
        if(stale && (op.equals("leave") || op.equals("remove") || op.equals("lobby") ||
                op.equals("start") || op.equals("close")))op="state";
        if(host && op.equals("close")) {
            people.clear(); missing.clear(); code=""; phase="home"; solo=false; me=null; edition++;
        } else if(host && phase.equals("home") && (op.equals("host")||op.equals("solo"))) {
            String n=name(args.get("name"));
            solo=op.equals("solo");
            if(!solo && n.isEmpty())return err("Enter a name for the register.");
            code=String.valueOf(100000+random.nextInt(900000)); nextId=1;
            me=new Player(0,n.isEmpty()?"You":n,owner); people.add(me); lobby();
            hard="hard".equals(args.get("difficulty"));
            if(solo)begin(t);
        } else if(op.equals("join") && me==null && !host) {
            if(code.isEmpty() || !code.equals(args.get("code")) || solo)return err("Room closed. Scan the current QR code.");
            if(!phase.equals("lobby"))return err("A night is in progress. Wait for the next lobby.");
            if(people.size()>=LIMIT)return err("The hostel is full.");
            String n=name(args.get("name"));
            if(n.isEmpty())return err("Enter a name for the register.");
            for(Player p:people) if(p.name.equalsIgnoreCase(n))return err("That name is taken. Try another.");
            me=new Player(nextId++,n,key());
            while(taken(me.avatar))me.avatar++;
            people.add(me);
        } else if(me==null && !host) {
            return err("Disconnected. Scan the host’s current code to rejoin.").put("expired",true);
        }
        if(me==null)return new JSONObject().put("phase","home").put("host",true);
        checkPipe(t);
        if(t-me.seen>2500){
            me.dangerSince=0;
            me.running=false;
        }
        me.seen=t;
        if(!host && op.equals("leave")) {
            remove(me,t);return new JSONObject().put("left",true);
        }
        if(op.equals("cast") && phase.equals("lobby") && number(args.get("edition"))==edition){
            int pick=number(args.get("avatar"));
            if(pick>=0 && pick<LIMIT && !taken(pick))me.avatar=pick;
        }
        if(host&&!me.trapped&&op.equals("remove")) {
            int id=number(args.get("id"));
            for(Player p:new ArrayList<Player>(people))if(id>0&&p.id==id)remove(p,t);
        }
        if(host&&(!me.trapped||!phase.equals("playing"))&&op.equals("lobby")&&!solo)lobby();
        if(host&&op.equals("start")&&(phase.equals("lobby")||phase.equals("lost")||phase.equals("won"))) {
            if(!solo && people.size()<2)return err("At least two players are needed.");
            for(Player p:people)if(t-p.seen>8000)return err(p.name+" is offline. Reconnect or remove them first.");
            if(args.containsKey("difficulty"))hard="hard".equals(args.get("difficulty"));
            begin(t);
            if(classic&&!solo && "1".equals(args.get("scatter")))scatter();
        }
        if(phase.equals("playing")&&me.trapped&&number(args.get("edition"))==edition&&
                "knock".equals(op)&&t>=me.nextKnock&&number(args.get("hits"))==me.hits){
            me.nextKnock=t+1500;knocks++;
            say(me.name+" knocked from 404.",t);
        }
        if(phase.equals("playing")&&!me.trapped&&number(args.get("edition"))==edition){
            if(me.id==witness && sighting.equals(args.get("seen")))witness=-1;
            if(me.read && "1".equals(args.get("answer")))me.answered=true;
            // A departure can reassign pages between rendering and pressing Share.
            if(stage==3&&ledger!=null&&me.read&&op.equals("shareCopy")){
                ledger.share(people.indexOf(me),people.size());
            }
            if(stage==3 && ledger==null && (me.read || me.copy) && op.equals("share")){
                String page=fragment(me);
                if(page.equals(args.get("page"))){
                    for(int k=0;k<4;k++)if(page.charAt(k)!='–')sharedDigits|=1<<k;
                }
            }
            if(stage<5)move(me,args,t);
            checkPipe(t);
            if(power==null&&op.equals("transmit"))transmit(me,number(args.get("dial")),t);
            if(power==null&&op.equals("pipe"))pipe(me,args,t);
            if(!solo && stage<5 && op.equals("signal") && t>=me.stunUntil){
                int kind=number(args.get("kind"));
                if(kind>=0 && kind<3 && t>=me.signalUntil-9000){
                    me.signal=kind;
                    me.signalFloor=me.floor;
                    me.signalX=me.x;me.signalZ=me.z;
                    me.signalUntil=t+12000;
                }
            }
            if(pa!=null&&pa.watch(me,t)){
                warden.alarm(t,Math.max(-9,Math.min(6,me.z)));
                say("A voice answered the PA. The Warden heard it.",t);
            }
            if(warden!=null)warden.advance(t,people);
            haunt(me,t);
            if(power!=null&&!me.trapped&&freeCount()>1)
                power.heartbeat(me,"1".equals(args.get("hold"))&&number(args.get("hits"))==me.hits,t);
            if(!me.trapped&&stage<5 && op.equals("use")&&(power==null||number(args.get("hits"))==me.hits))act(me,args,t);
            tick(t);
        }
        JSONObject state=new JSONObject().put("phase",phase).put("host",host).put("solo",solo)
            .put("scatter",scattered).put("discovered",scattered?me.discovered:127)
            .put("me",me.id).put("run",run).put("edition",edition).put("stage",stage)
            .put("evidence",evidence).put("targets",targets).put("fuses",fuses).put("pin",fragment(me)).put("teamPage",teamPage()).put("encounters",encounters)
            .put("elapsed",start==0?0:(finished!=0?finished:t)-start).put("notice",t<noticeUntil?notice:"")
            .put("danger",me.dangerSince==0?0:Math.max(1,t-me.dangerSince)).put("stun",Math.max(0,me.stunUntil-t));
        checkPipe(t);
        if(power!=null){
            JSONArray dropped=new JSONArray();
            for(Bag bag:bags)dropped.put(new JSONObject().put("id",bag.id).put("name",bag.name)
                .put("x",bag.x).put("z",bag.z).put("items",bag.items).put("keys",Integer.bitCount(bag.keys)));
            state.put("sweepLoss",swept&&phase.equals("lost")&&power.phase==PowerChain.RUNNING&&solo).put("hiding",me.hiding).put("grid",power.view(t,freeCount()==1)).put("trapped",me.trapped).put("knocks",knocks)
                .put("knockWait",Math.max(0,me.nextKnock-t)).put("items",me.items).put("bags",dropped).put("returned",me.returned);
        }
        if(pa!=null&&!me.trapped)state.put("pa",pa.view(me,t));
        if(ledger!=null&&!me.trapped&&stage>=3){
            JSONObject file=ledger.view(people.indexOf(me),people.size(),me.read,me.withheld);
            state.put("book",file.put("allRead",allRead()));
        }
        if((evidence&8)!=0)state.put("band",frequency/10);
        if((evidence&64)!=0)state.put("decimal",frequency%10);
        if(broadcast)state.put("broadcast",true);
        if(freed)state.put("freed",true);
        if(caller!=null){
            JSONObject pipe=new JSONObject().put("id",pipeId).put("caller",caller.id)
                .put("remaining",pipeUntil-t).put("sameFloor",me.floor==pipeFloor)
                .put("shared",sharedPattern);
            if(me==caller || sharedPattern)pipe.put("pattern",pattern);
            state.put("pipe",pipe);
        }
        radio(me,args,t,state);
        if(me.answered)state.put("answered",true);
        if(me.id==witness && phase.equals("playing"))state.put("witness",true).put("sighting",sighting);
        if(me.floor==4 && warden!=null && warden.awake(t)){
            state.put("ghost",new JSONArray().put(warden.x).put(warden.z))
                .put("pursuit",warden.mode).put("marked",warden.target==me.id);
            if(power!=null)state.put("listenRoom",warden.listeningRoom)
                .put("cue",warden.cue).put("heard",warden.sound);
        }
        if(op.equals("join"))state.put("token",me.token);
        if(host&&!solo)state.put("code",code);
        JSONArray players=new JSONArray();
        for(Player p:people){
            JSONObject info=new JSONObject().put("name",p.name).put("id",p.id).put("avatar",p.avatar).put("away",t-p.seen>8000);
            if(power!=null){
                info.put("trapped",p.trapped).put("hiding",p.hiding);
                if(p.id>0&&t-p.seen>8000)info.put("grace",Math.max(0,RETURN_MS-(t-p.seen)));
            }
            if(phase.equals("playing")||phase.equals("won")||phase.equals("lost"))
                info.put("floor",p.floor).put("x",p.x).put("z",p.z).put("a",p.a).put("b",p.b).put("lamp",p.lamp)
                    .put("hits",p.hits).put("studio",inStudio(p)).put("ready",atGate(p)).put("read",p.read);
            if(phase.equals("playing") && stage<5 && t<p.signalUntil && t-p.seen<=8000){
                JSONObject mark=new JSONObject().put("kind",p.signal).put("until",p.signalUntil-start);
                if(!scattered || (me.discovered & (1<<p.signalFloor))!=0)
                    mark.put("floor",p.signalFloor).put("x",p.signalX).put("z",p.signalZ);
                info.put("signal",mark);
            }
            players.put(info);
        }
        return state.put("players",players);
    }
}
