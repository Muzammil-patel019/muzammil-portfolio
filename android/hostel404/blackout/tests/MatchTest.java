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
        m=new Match();tokens=new ArrayList<>();tokens.add(m.owner);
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
    void play(int count)throws Exception{
        JSONObject s=start(count);
        int mask=s.getInt("targets"),first=Integer.numberOfTrailingZeros(mask);
        ok(use(0,first,0,9,"").getInt("fuses")==0,"remote pickup");
        ok(use(0,7,0,-13.2,"").getInt("stage")==0,"locked office");
        int found=0;
        for(int i=0;i<6;i++)if((mask&(1<<i))!=0){
            found|=1<<i;s=pickup(i,i%count);
            ok(s.getInt("fuses")==found,"collection");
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
        ok(use(0,8,-1.32,9.27,"0000").getInt("stage")==3,"reject incorrect code");
        clock+=1010;
        s=use(0,8,-1.32,9.27,pin.toString());
        ok(s.getInt("stage")==4,"unlock");
        if(count>1)ok(s.getString("phase").equals("playing"),"wait for everyone");
        for(int i=1;i<count;i++)s=use(i,-1,0,8.91,"");
        ok("won".equals(s.getString("phase")),"finish");
        ok(act(0,"start").getInt("stage")==0,"replay");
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
    public static void main(String[] args)throws Exception{
        MatchTest test=new MatchTest();
        for(int n=1;n<=8;n++)for(int i=0;i<10;i++)test.play(n);
        test.patrol();
        System.out.println("PASS: 80 runs with 1–8 players, patrol, stale input and clue reassignment.");
    }
}
