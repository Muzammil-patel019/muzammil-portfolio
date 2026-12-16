package com.nightshift.hostel404;
import java.util.*;
import org.json.*;

/** Black-box group tests use the same private snapshots seen by players. */
public class MatchTest {
    Match m;
    ArrayList<String> tokens;
    long clock;
    static void ok(boolean value,String problem) {
        if(!value)throw new AssertionError(problem);
    }
    JSONObject act(int player,String op,String... fields)throws Exception {
        Map<String,String> request=new HashMap<>();
        request.put("op",op);
        request.put("token",player<0?"":tokens.get(player));
        for(int i=0;i<fields.length;i+=2)request.put(fields[i],fields[i+1]);
        return m.request(request,player==0,clock);
    }
    JSONObject snapshot(int i)throws Exception{return act(i,"state");}
    String edition;
    JSONObject start(int count)throws Exception {
        m=new Match(true);tokens=new ArrayList<>();tokens.add(m.owner);
        clock=100000;
        JSONObject s;
        if(count==1)s=act(0,"solo","name","Solo");
        else{
            String code=act(0,"host","name","Host").getString("code");
            ok(act(-1,"join","code","wrong","name","Guest").has("error"),"wrong invitation");
            ok(act(0,"start").has("error"),"cannot start an empty room");
            for(int i=1;i<count;i++) {
                JSONObject res=act(-1,"join","code",code,"name","Guest"+i);
                ok(!res.has("code")&&res.has("token"),"guest access");
                tokens.add(res.getString("token"));
            }
            ok("lobby".equals(act(1,"start").get("phase")),"guests cannot start");
            ok(act(-1,"join","code",code,"name","guest1").has("error"),"duplicate name");
            if(count==8)ok(act(-1,"join","code",code,"name","Ninth").has("error"),"room cap");
            s=act(0,"start");
        }
        edition=String.valueOf(s.getInt("edition"));
        int mask=s.getInt("targets");
        for(int row=0;row<3;row++)ok(Integer.bitCount((mask>>(row*2))&3)==1,"one fuse per row");
        return s;
    }
    JSONObject use(int player,int item,double x,double z,String pin)throws Exception{
        return act(player,"use","edition",edition,"item",""+item,"x",""+x,"z",""+z,
                   "hits","0","lamp","0","pin",pin);
    }
    JSONObject pickup(int i,int who)throws Exception {
        return use(who,i,(i%2==0?-5.45:5.45),6-6*(i/2),"");
    }
    JSONObject travel(int player,int floor,double x,double z)throws Exception{
        return act(player,"state","edition",edition,"hits","0","floor",""+floor,"x",""+x,"z",""+z);
    }
    JSONObject escape(boolean studio,int... crew)throws Exception{
        int leader=crew[0];
        for(int who:crew)for(int n=3;n>=0;n--)travel(who,n,1,16);
        for(int who:crew)travel(who,0,0,-32);
        ok(snapshot(leader).getInt("stage")==4,"gate needs records");
        for(int n=1;n<=6;n++){
            travel(leader,n,-1,16);
            if(n!=4)use(leader,10+n,n==6?0:n%2==0||n==5?6:-6,n==6?-6:n<=2?-5:5,"");
        }
        for(int n=5;n>=0;n--)travel(leader,n,1,16);
        ok(travel(leader,0,0,-32).getInt("stage")==4,"one missing still locked");
        ok(use(leader,10,0,-22,"").getInt("evidence")==111,"all records");
        if(studio){
            JSONObject s=snapshot(leader);
            int dial=s.getInt("band")*10+s.getInt("decimal");
            ok(dial>=881 && dial<=1079 && dial%2==1,"FM dial range");
            String[] tx={"edition",edition,"dial",""+dial};
            ok(act(leader,"transmit",tx).getInt("stage")==4,"cannot transmit outside studio");
            travel(leader,0,12,-24);
            if(crew.length>1)ok(act(leader,"transmit",tx).getInt("stage")==4,"wait for teammates");
            for(int who:crew)if(who!=leader)travel(who,0,10,-23);
            ok(act(leader,"transmit","edition",edition,"dial","900").getInt("stage")==4,"wrong frequency");
            ok(act(leader,"transmit","edition","-1","dial",""+dial).getInt("stage")==4,"stale broadcast");
            s=act(leader,"transmit",tx);
            ok(s.getInt("stage")==5 && s.getBoolean("broadcast"),"studio exit");
        }else ok(travel(leader,0,0,-32).getInt("stage")==5,"gate opens");
        clock+=3300;
        return snapshot(leader);
    }
    void play(int count,boolean studio)throws Exception{
        JSONObject s=start(count);
        int mask=s.getInt("targets"),first=Integer.numberOfTrailingZeros(mask);
        ok(use(0,first,0,9,"").getInt("fuses")==0,"remote pickup");
        ok(use(0,7,0,-13.2,"").getInt("stage")==0,"locked office");
        int found=0;
        for(int i=0;i<6;i++)if((mask&(1<<i))!=0){
            found|=1<<i;s=pickup(i,i%count);
            ok(s.getInt("fuses")==found,"collection");
            if(Integer.bitCount(found)==2){
                for(int player=0;player<count;player++)
                    ok(snapshot(player).optBoolean("witness")==(player==i%count),"one private apparition");
            }
            ok(pickup(i,0).getInt("fuses")==found,"one per team");
        }
        ok(s.getInt("stage")==1,"power off");
        ok(use(0,6,1.15,-9.22,"").getInt("stage")==2,"breaker");
        StringBuilder pin=new StringBuilder("––––");
        for(int i=0;i<count;i++){
            ok("––––".equals(snapshot(i).getString("pin")),"private until read");
            String note=use(i,7,0,-13.26,"").getString("pin");
            if(count>1)ok(note.contains("–")&&!note.equals("––––"),"partial clues");
            for(int k=0;k<4;k++)if(note.charAt(k)!='–')pin.setCharAt(k,note.charAt(k));
        }
        ok(pin.toString().matches("[0-9]{4}"),"complete PIN");
        ok(snapshot(0).getString("teamPage").equals("––––"),"private by default");
        if(tokens.size()==2){
            String page=snapshot(1).getString("pin");
            act(1,"share","edition","-1","page",page);
            act(1,"share","edition",edition,"page",pin.toString());
            ok(snapshot(0).getString("teamPage").equals("––––"),"reject stale and forged shares");
            act(1,"share","edition",edition,"page",page);
            ok(snapshot(0).getString("teamPage").equals(page),"only shared positions");
        }
        ok(use(0,8,-1.32,9.27,"0000").getInt("stage")==3,"reject incorrect code");
        clock+=1010;
        s=use(0,8,-1.32,9.27,pin.toString());
        ok(s.getInt("stage")==4,"unlock");
        if(count>1)ok(s.getString("phase").equals("playing"),"wait for everyone");
        s=escape(studio,java.util.stream.IntStream.range(0,count).toArray());
        ok("won".equals(s.getString("phase")),"finish");
        s=act(0,"start");
        ok(!s.has("broadcast")&&!s.has("band")&&!s.has("decimal"),"transmitter reset");
        ok(s.getString("teamPage").equals("––––") && s.getInt("stage")==0 && s.getInt("evidence")==0 && !s.has("ghost") && !s.has("witness"),"replay");
        ok(pickup(first,0).getInt("fuses")==0,"ignore stale input");
        ok("home".equals(act(0,"close").getString("phase")),"close");
        if(count>1)ok(snapshot(1).optBoolean("expired"),"expired session");
    }
    JSONObject danger(int i,boolean lamp)throws Exception{
        return act(i,"state","edition",edition,"hits","0","x","0","z","-8.45","lamp",lamp?"1":"0");
    }
    void patrol()throws Exception {
        int f=Integer.numberOfTrailingZeros(start(2).getInt("targets"));
        pickup(f,0);clock+=1100;
        ok(danger(1,true).has("ghost"),"awake");danger(0,false);
        clock+=1710;
        JSONObject s=danger(1,true);
        ok(s.getLong("stun")>0&&s.getInt("encounters")==1,"caught");
        ok(danger(0,false).getInt("encounters")==1,"safe with light off");
        ok(s.getJSONArray("players").getJSONObject(1).getDouble("z")>8,"returned");
        clock+=1300;
        ok(!danger(1,true).getJSONArray("players").getJSONObject(1).getBoolean("lamp"),"stale packet");
        for(int i=0;i<6;i++)if((s.getInt("targets")&(1<<i))!=0)pickup(i,0);
        use(0,6,1.15,-9.22,"");
        use(0,7,0,-13.26,"");
        ok(act(0,"remove","id","1").getString("pin").matches("[0-9]{4}"),"reassign missing clues");
    }
    JSONObject move(int player, double x, double z, boolean lamp, boolean running)throws Exception {
        return act(player,"state","edition",edition,"hits","0","x",""+x,"z",""+z,
                "lamp",lamp?"1":"0","running",running?"1":"0");
    }
    void stealth()throws Exception {
        int fuse=Integer.numberOfTrailingZeros(start(2).getInt("targets"));
        pickup(fuse,0);
        clock+=1100;
        JSONObject guest=move(1,3,-6,true,false);
        ok("patrol".equals(guest.getString("pursuit")),"room wall blocks light");
        guest=move(1,3.3,-6,true,true);
        ok("search".equals(guest.getString("pursuit")) && guest.getBoolean("marked"),"steps in room");
        ok(guest.getLong("danger")==0,"room is safe");
        JSONObject host=move(0,0,-5,true,false);
        ok("hunt".equals(host.getString("pursuit")) && host.getBoolean("marked"),"visible lamp wins");
        double z=host.getJSONArray("ghost").getDouble(1);
        for(int i=0;i<8;i++){
            guest=move(1,3.3,-6,false,false);
            ok(guest.getJSONArray("ghost").getDouble(1)==z,"extra polls do not accelerate movement");
            ok(!guest.getBoolean("marked"),"only the target receives the cue");
        }
        clock+=400;
        host=move(0,0,-5,true,false);
        ok(host.getJSONArray("ghost").getDouble(1)>z+1,"pursuit speed");
        ok(host.getLong("danger")>0,"lamp in reach");
        clock+=500;
        host=move(0,0,-5,true,false);
        JSONArray ghost=host.getJSONArray("ghost");
        ok(Math.hypot(ghost.getDouble(0),ghost.getDouble(1)+5)>=1.54,"keep clear of camera");
        host=move(0,0,-5,false,false);
        ok("search".equals(host.getString("pursuit")) && !host.getBoolean("marked"),"last known position");
        ok(host.getLong("danger")==0,"going dark breaks contact");
        clock+=3300;
        ok("patrol".equals(move(0,0,-5,false,false).getString("pursuit")),"memory expires");
        for(int i=0;i<=18;i++){
            clock+=100;
            host=move(0,(i%2==0?.3:-.3),-5,false,true);
        }
        ok(host.getInt("encounters")==1,"sprinting in darkness is audible");
        ok(host.getInt("fuses")==1<<fuse,"progress survives capture");
        clock+=1400;
        host=act(0,"state","edition",edition,"hits","1","x","0","z","-5","lamp","1");
        ok(host.getLong("danger")==0 && !host.getBoolean("marked"),"respawn protection");
    }
    void recovery() throws Exception {
        int targets=start(3).getInt("targets");
        String code=snapshot(0).getString("code");
        for(int i=0;i<6;i++)if((targets&(1<<i))!=0)pickup(i,1);
        clock+=1100;
        JSONObject chase=danger(1,true);
        ok(chase.getBoolean("marked") && !snapshot(2).has("sighting"),"private pursuit");
        String event=chase.getString("sighting");
        clock+=400;
        JSONObject reload=act(1,"state","edition","-1");
        ok(reload.getInt("me")==1 && reload.getLong("danger")>=400 &&
            event.equals(reload.getString("sighting")),"reload preserves danger and pending sighting");
        act(2,"state","edition",edition,"seen",event);
        ok(snapshot(1).has("witness"),"another player cannot consume sighting");
        act(1,"state","edition",edition,"seen",event);
        ok(!snapshot(1).has("witness"),"no duplicate on reload");
        use(0,6,1.15,-9.22,"");
        for(int i=0;i<3;i++)use(i,7,0,-13.26,"");
        ok(act(2,"answer","edition",edition,"answer","1").optBoolean("answered"),"reader can answer");
        ok(!snapshot(0).has("answered") && !snapshot(1).has("answered"),"answer stays private");
        ok(act(2,"join","code",code).optBoolean("answered"),"restore answer on rejoin");
        String note=snapshot(1).getString("pin");
        clock+=8100;
        ok(snapshot(0).getJSONArray("players").getJSONObject(1).getBoolean("away"),"offline reader");
        ok(note.equals(act(1,"join","code",code).getString("pin")),"restore private note");
        snapshot(2);
        JSONObject host=act(0,"remove","id","1","edition",edition);
        ok(snapshot(1).optBoolean("expired"),"removed guest expired");
        String a=host.getString("pin"),b=snapshot(2).getString("pin");
        ok(a.matches("[0-9]–[0-9]–") && b.matches("–[0-9]–[0-9]"),"reassigned notes");
        use(0,8,-1.32,9.27,""+a.charAt(0)+b.charAt(1)+a.charAt(2)+b.charAt(3));
        ok(escape(false,0,2).getString("phase").equals("won"),"escape after removal");
        act(0,"start");
        act(2,"leave","edition",edition);
        act(0,"remove","id","2","edition",edition);
        act(0,"lobby","edition",edition);
        JSONObject next=act(2,"join","code",code);
        ok(!next.has("answered"),"reset answer on replay");
        ok(!act(2,"answer","edition",edition,"answer","1").has("answered"),"ignore late answer");
        ok(!act(2,"answer","edition",""+next.getInt("edition"),"answer","1").has("answered"),"must read first");
        ok(next.getInt("me")==2 && next.getInt("run")==2 && next.getString("phase").equals("playing")
            && next.getString("pin").equals("––––"),"return across replay without stale commands");
    }
    void campus()throws Exception{
        JSONObject s=start(2);
        int target=Integer.numberOfTrailingZeros(s.getInt("targets"));
        act(1,"state","edition",edition,"hits","0","floor","3","x","1","z","4");
        ok(snapshot(0).getJSONArray("players").getJSONObject(1).getInt("floor")==4,"no floor change in room");
        act(1,"state","edition",edition,"hits","0","floor","4","x","-1","z","16");
        act(1,"state","edition",edition,"hits","0","floor","3","x","1","z","16");
        ok(pickup(target,1).getInt("fuses")==0,"no interaction through ceiling");
        use(1,13,-5,5,"");
        ok(snapshot(0).getInt("evidence")==8,"shared guest record");
        act(1,"state","edition",edition,"hits","0","floor","3","x","1","z","16");
        act(1,"state","edition",edition,"hits","0","floor","4","x","-1","z","16");
        ok(pickup(target,1).getInt("fuses")!=0,"return upstairs");
    }
    void carbonCopies()throws Exception{
        start(2);
        act(0,"lobby");
        JSONObject s=act(0,"start","scatter","1");
        edition=""+s.getInt("edition");
        for(int i=0;i<2;i++){
            int n=s.getJSONArray("players").getJSONObject(i).getInt("floor");
            while(n!=3){
                int d=Integer.signum(3-n);
                n+=d;
                travel(i,n,-d,16);
            }
            ok(use(i,13,-6,5,"").getString("pin").equals("––––"),"no copy before power");
        }
        travel(0,4,-1,16);
        for(int i=0;i<6;i++)if((s.getInt("targets")&(1<<i))!=0)pickup(i,0);
        s=use(0,6,1.15,-9.22,"");
        ok(s.getInt("stage")==3,"copies activate with breaker");
        String a=s.getString("pin"),b=snapshot(1).getString("pin");
        ok(s.getString("teamPage").equals("––––"),"private copies");
        String code=""+a.charAt(0)+b.charAt(1)+a.charAt(2)+b.charAt(3);
        ok(use(0,8,-1.32,9.27,code).getInt("stage")==4,"manual solve across floors without office");
    }
    void scattered()throws Exception{
        start(8);
        act(0,"lobby");
        JSONObject s=act(0,"start","scatter","1");
        edition=""+s.getInt("edition");
        Set<Integer> floors=new HashSet<>();
        for(int i=0;i<8;i++){
            JSONObject p=s.getJSONArray("players").getJSONObject(i);
            floors.add(p.getInt("floor"));
            ok(snapshot(i).getInt("discovered")==0,"blank map");
            ok(p.getDouble("z")== (i==7?-2:9.4),"distinct starts");
        }
        ok(floors.size()==7,"use all levels");
        int floor=s.getJSONArray("players").getJSONObject(0).getInt("floor");
        ok(travel(0,floor,0,0).getInt("discovered")==1<<floor,"explore corridor");
        ok(snapshot(1).getInt("discovered")==0,"personal discovery");
        act(0,"lobby");
        ok(act(0,"start","scatter","1").getInt("discovered")==0,"reset discovery");
    }
    void casting()throws Exception{
        start(8);
        JSONObject s=act(0,"lobby");
        String rev=""+s.getInt("edition");
        for(int i=0;i<8;i++)ok(s.getJSONArray("players").getJSONObject(i).getInt("avatar")==i,"distinct cast");
        act(1,"cast","edition",rev,"avatar","0");
        act(1,"cast","edition",rev,"avatar","8");
        ok(snapshot(1).getJSONArray("players").getJSONObject(1).getInt("avatar")==1,"taken and invalid slots");
        act(0,"remove","id","7");
        act(1,"cast","edition","-1","avatar","7");
        ok(snapshot(0).getJSONArray("players").getJSONObject(1).getInt("avatar")==1,"old lobby");
        act(1,"cast","edition",rev,"avatar","7");
        s=act(0,"start");
        act(1,"cast","edition",""+s.getInt("edition"),"avatar","1");
        ok(act(0,"lobby").getJSONArray("players").getJSONObject(1).getInt("avatar")==7,"choice locked and retained");
    }
    void pipes()throws Exception{
        start(2);
        travel(0,3,1,16);
        travel(1,3,1,16);
        use(0,13,-6,5,"");
        use(1,13,-6,5,"");
        String[] start={"edition",edition,"action","start"};
        JSONObject first=act(0,"pipe",start).getJSONObject("pipe");
        String id=""+first.getInt("id"),answer=first.getString("pattern");
        String[] reply={"edition",edition,"action","reply","pipeId",id,"pattern",answer};
        ok(!act(0,"pipe",reply).has("freed"),"no self reply");
        ok(!act(1,"pipe",reply).has("freed"),"different floors required");
        ok(!snapshot(1).getJSONObject("pipe").has("pattern"),"private rhythm");
        travel(1,2,1,16);
        travel(1,2,6,-5);
        ok(!act(1,"pipe",reply).has("freed"),"inspect record first");
        use(1,12,6,-5,"");
        act(1,"pipe","edition",edition,"action","reply","pipeId",id,"pattern","000");
        ok(!snapshot(0).has("pipe")&&!snapshot(0).has("freed"),"wrong reply resets");
        act(0,"pipe",start);
        ok(act(1,"pipe",reply).has("pipe"),"stale attempt rejected");
        travel(0,3,0,2);
        ok(!snapshot(1).has("pipe"),"walking away cancels");
        travel(0,3,-6,5);
        act(0,"pipe",start);
        for(int i=0;i<9;i++){
            clock+=5000;
            snapshot(0);
        }
        ok(!snapshot(1).has("pipe"),"45 second timeout");
        JSONObject last=act(0,"pipe",start).getJSONObject("pipe");
        ok(act(1,"pipe","edition",edition,"action","reply","pipeId",""+last.getInt("id"),
            "pattern",last.getString("pattern")).getBoolean("freed"),"answer without share");
        act(0,"lobby");
        ok(!act(0,"start").has("freed"),"ending resets");
        start(1);
        travel(0,3,1,16);
        use(0,13,-6,5,"");
        ok(!act(0,"pipe","edition",edition,"action","start").has("pipe"),"solo unaffected");
    }
    void signals()throws Exception{
        start(2);
        act(0,"lobby");
        JSONObject s=act(0,"start","scatter","1");
        edition=""+s.getInt("edition");
        int n=s.getJSONArray("players").getJSONObject(0).getInt("floor");
        travel(0,n,0,0);
        act(0,"signal","edition","-1","kind","1");
        act(0,"signal","edition",edition,"kind","99");
        ok(!snapshot(1).getJSONArray("players").getJSONObject(0).has("signal"),"bad calls rejected");
        act(0,"signal","edition",edition,"kind","2");
        act(0,"signal","edition",edition,"kind","0");
        travel(0,n,1,3);
        JSONObject mark=snapshot(1).getJSONArray("players").getJSONObject(0).getJSONObject("signal");
        ok(!mark.has("floor")&&!mark.has("x")&&mark.getInt("kind")==2,"hidden position and cooldown");
        mark=snapshot(0).getJSONArray("players").getJSONObject(0).getJSONObject("signal");
        ok(mark.getInt("floor")==n && mark.getDouble("z")==0,"fixed position");
        clock+=12000;
        ok(!snapshot(0).getJSONArray("players").getJSONObject(0).has("signal"),"signal expires");
        act(0,"signal","edition",edition,"kind","1");
        act(0,"lobby");
        snapshot(1);
        ok(!act(0,"start").getJSONArray("players").getJSONObject(0).has("signal"),"clear at restart");
    }
    void radio()throws Exception{
        start(3);
        String[] listen={"edition",edition,"listen","1"};
        String[] speak={"edition",edition,"listen","1","voice","AQID"};
        act(0,"state",listen);
        ok(!act(1,"state",speak).has("radio"),"no loopback");
        ok(!act(2,"state",listen).has("radio"),"no backlog before opt-in");
        ok(act(0,"state",listen).getJSONArray("radio").getJSONArray(0).getInt(0)==1,"sender from session");
        ok(!act(0,"state",listen).has("radio"),"deliver once");
        act(1,"state","edition","-1","listen","1","voice","AQID");
        ok(!act(0,"state",listen).has("radio"),"old round rejected");
        act(1,"state",speak);
        clock+=351;
        ok(!act(0,"state",listen).has("radio"),"drop expired frames");
        act(1,"state",speak);
        act(0,"state","edition",edition);
        ok(!act(0,"state",listen).has("radio"),"off clears inbox");
        act(1,"state",speak);
        act(0,"lobby");
        edition=""+act(0,"start").getInt("edition");
        ok(!act(0,"state","edition",edition,"listen","1").has("radio"),"no audio across rematch");
    }
    public static void main(String[] args)throws Exception{
        MatchTest test=new MatchTest();
        test.casting();test.pipes();test.signals();test.radio();test.campus();test.scattered();test.carbonCopies();
        for(int n=1;n<=8;n++)for(int i=0;i<10;i++)test.play(n,i%2==0);
        test.recovery();
        test.patrol();
        test.stealth();
        System.out.println("PASS: 80 runs with 1–8 players, patrol, pursuit, sound, evasion, stale input and clue reassignment.");
    }
}
