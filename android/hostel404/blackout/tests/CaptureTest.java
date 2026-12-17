package com.nightshift.hostel404;

import java.util.HashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

// Synthetic monotonic clock and input packets. No direct edits to game state.
public final class CaptureTest {
    private final Match game=new Match();
    private final String[] tokens={game.owner,""};
    private final int[] hits={0,0};
    private int edition,rev;
    private long t=50000;
    private JSONObject state;
    private static void check(boolean ok,String what){if(!ok)throw new AssertionError(what);}
    private JSONObject send(int id,String op,String... fields)throws Exception{
        Map<String,String> req=new HashMap<>();
        req.put("op",op);req.put("token",tokens[id]);req.put("edition",""+edition);
        req.put("rev",""+rev);req.put("lamp","0");req.put("hits",""+hits[id]);
        for(int k=0;k<fields.length;k+=2)req.put(fields[k],fields[k+1]);
        state=game.request(req,id==0,t);
        if(!state.has("error")){
            edition=state.optInt("edition",edition);
            if(state.has("grid")){
                rev=grid().getInt("rev");
                hits[id]=player(id).getInt("hits");
            }
        }
        return state;
    }
    private JSONObject grid()throws Exception{return state.getJSONObject("grid");}
    private JSONObject player(int id)throws Exception{return state.getJSONArray("players").getJSONObject(id);}
    private JSONArray bags()throws Exception{return state.getJSONArray("bags");}
    private JSONObject use(int id,int item,double x,double z,String... data)throws Exception{
        String[] args={"item",""+item,"x",""+x,"z",""+z,data.length>0?data[0]:"a",data.length>0?data[1]:"0"};
        return send(id,"use",args);
    }
    private CaptureTest(boolean solo)throws Exception{
        if(solo)send(0,"solo");
        else{
            String c=send(0,"host","name","Host").getString("code");
            tokens[1]=send(1,"join","code",c,"name","Guest").getString("token");
            send(0,"start");
        }
    }
    private void search(int who,int goal)throws Exception{
        for(int i=0;i<12&&grid().getInt("phase")<goal;i++){
            use(who,20+i,PowerChain.X[i],PowerChain.Z[i]);
            if(goal==1&&grid().getInt("phase")==1)break;
        }
    }
    private void untilNote(int who)throws Exception{
        search(who,1);search(who,2);search(who,3);check(grid().getInt("phase")==3,"search");
    }
    private void caught(int who)throws Exception{
        if(state.has("pa"))t+=6900;
        t+=1001;send(who,"state","x","0","z","9");
        JSONArray ghost=state.getJSONArray("ghost");
        for(int i=0;i<12&&!state.getBoolean("trapped");i++){
            send(who,"state","x",""+ghost.getDouble(0),"z",""+ghost.getDouble(1),"lamp","1");
            ghost=state.getJSONArray("ghost");t+=200;
        }
        check(state.getBoolean("trapped"),"not caught");
    }
    private void pickup(int who)throws Exception{
        JSONObject bag=bags().getJSONObject(0);
        String id=""+bag.getInt("id");
        double x=bag.getDouble("x"),z=bag.getDouble("z");
        use(who,61,.1,z>0?-8:8,"bag",id);
        check(bags().length()==1,"remote pickup");
        use(who,61,x,z,"bag","-1");
        check(bags().length()==1,"unknown bag");
        use(who,61,x,z,"bag",id);
        check(bags().length()==0,"pickup");
        int items=state.getInt("items");
        use(who,61,x,z,"bag",id);
        check(bags().length()==0&&state.getInt("items")==items,"duplicate");
    }
    private void startGenerator()throws Exception{
        for(int fuse:PowerChainTest.solve(grid().getString("note")))use(0,32,1.4,-9.7,"amps",""+fuse);
        check(grid().getInt("phase")==4&&state.getInt("items")==0,"consume kit");
        use(0,33,1.4,-9.7);t+=5000;
        use(0,34,.5,8.2);
        check(grid().getInt("phase")==5,"last survivor latch");
        use(0,62,-5.4,4.95);
        t+=12005;send(0,"state");use(0,35,-3.38,.11);
        check(state.getInt("stage")==2,"power");
    }
    private void trapped()throws Exception{
        untilNote(1);caught(1);
        check(state.getString("phase").equals("playing")&&bags().length()==1,"solo loss in team");
        check(state.getInt("items")==0&&bags().getJSONObject(0).getInt("items")==31,"lost items");
        send(1,"signal","kind","1","x","0","z","10","lamp","1","running","1","listen","1");
        check(player(1).getDouble("z")==-14&&!player(1).getBoolean("lamp")&&!player(1).has("signal"),"trapped movement");
        send(1,"knock");send(1,"knock");check(state.getInt("knocks")==1,"knock rate");
        t+=1500;send(1,"knock");check(state.getInt("knocks")==2,"knock again");
        use(0,60,0,-10);check(player(1).getBoolean("trapped"),"early rescue");
        use(0,32,1.45,-9.7,"amps","5");
        check(grid().getInt("placed")==0&&grid().getInt("trips")==0,"bypass bag");
        pickup(0);check(state.getInt("items")==31,"transfer");
        startGenerator();
        use(1,7,0,-13);check(!player(1).getBoolean("read")&&!state.has("book"),"captured register");
        use(0,60,0,-6);check(player(1).getBoolean("trapped"),"remote rescue");
        use(0,60,0,-10);check(!player(1).getBoolean("trapped"),"rescue");
        send(1,"state","x","0","z","10");check(player(1).getDouble("z")==-12.4,"delayed movement");
        use(0,7,0,-13);use(1,7,0,-13);
        JSONObject file=send(0,"state").getJSONObject("book");
        int slot=file.getInt("spot");
        use(0,40+slot,PowerChain.X[slot],PowerChain.Z[slot],"bookRev",""+file.getInt("rev"));
        check(!state.getJSONObject("book").getJSONArray("rows").getJSONObject(0).has("after"),"leak");
        t+=6001;caught(1);
        send(0,"state");
        check(state.getJSONObject("book").getJSONArray("rows").getJSONObject(0).has("after"),"clue not passed");
        check(!state.getJSONObject("book").has("spot")&&bags().getJSONObject(0).getInt("keys")==1,"dropped key");
        pickup(0);
        file=state.getJSONObject("book");slot=file.getInt("spot");
        use(0,40+slot,PowerChain.X[slot],PowerChain.Z[slot],"bookRev",""+file.getInt("rev"));
        check(state.getJSONObject("book").getBoolean("complete"),"missing key");
        String pin=LedgerTest.solve(state.getJSONObject("book"));
        use(0,8,-1.12,9.4,"pin",pin);check(state.getInt("stage")==3,"abandoned player");
        use(0,60,0,-10);use(0,8,-1.12,9.4,"pin",pin);
        send(0,"state","x","0","z","10");check(state.getInt("stage")==4,"team exit");
        send(1,"state");send(1,"state","x","0","z","10");check(state.getInt("stage")==5,"escape");
        t+=3300;check(send(0,"state").getString("phase").equals("won"),"win");
    }
    private void timeout()throws Exception{
        untilNote(1);t+=30000;
        send(0,"state");check(bags().length()==0&&player(1).getBoolean("away"),"premature expiry");
        send(1,"state");check(state.getInt("items")==31&&bags().length()==0,"grace lost kit");
        int run=state.getInt("run");
        t+=30001;
        send(0,"state");check(bags().length()==1&&state.getJSONArray("players").length()==1,"timeout");
        send(1,"state","x","-5","z","-6");
        check(state.getInt("run")==run&&state.getBoolean("returned")&&state.getInt("items")==0,"late return");
        check(player(1).getDouble("z")==9.34,"stale pose");
        send(1,"state");check(bags().length()==1&&state.getJSONArray("players").length()==2,"duplicate return");
        send(0,"state");check(bags().length()==1,"double drop");
        pickup(0);
        t+=30001;send(0,"state");check(bags().length()==0,"duplicate on second timeout");
        startGenerator();
        use(0,7,0,-13);
        for(int i=0;i<2;i++){
            JSONObject b=state.getJSONObject("book");int spot=b.getInt("spot");
            use(0,40+spot,PowerChain.X[spot],PowerChain.Z[spot],"bookRev",""+b.getInt("rev"));
        }
        check(state.getJSONObject("book").getBoolean("complete"),"orphaned ledger");
    }
    private void switchRejoin()throws Exception{
        untilNote(0);
        for(int fuse:PowerChainTest.solve(grid().getString("note")))use(0,32,1.4,-9.7,"amps",""+fuse);
        // Only the non-holder expires. A live co-op hold must not become a solo latch.
        t+=29200;send(0,"state","hold","1");
        t+=500;send(0,"state","hold","1");
        t+=300;send(0,"state","hold","1");
        check(!grid().getBoolean("single")&&grid().getBoolean("held"),"hold lost during grace");
        t++;send(0,"state","hold","1");
        check(grid().getBoolean("single")&&!grid().getBoolean("held")&&grid().getLong("latch")==0,"stale co-op hold");
        use(0,33,1.4,-9.7);
        check(grid().getBoolean("held")&&grid().getLong("latch")==15000,"solo latch");
        t+=100;send(1,"state");
        check(state.getBoolean("returned")&&!grid().getBoolean("single"),"guest not back");
        check(!grid().getBoolean("held")&&grid().getLong("latch")==0,"stale solo latch");
        use(1,34,.5,8.2);
        check(grid().getInt("phase")==4,"solo latch used by team");
        send(0,"state","hold","1");t+=500;send(0,"state","hold","1");
        t+=199;use(1,34,.5,8.2);
        check(grid().getInt("phase")==4,"short hold after return");
        t++;use(1,34,.5,8.2);
        check(grid().getInt("phase")==5,"old latch blocked fresh team hold");
    }
    private void lateEvidence()throws Exception{
        untilNote(0);
        for(int fuse:PowerChainTest.solve(grid().getString("note")))use(0,32,1.4,-9.7,"amps",""+fuse);
        send(0,"state","hold","1");t+=500;send(0,"state","hold","1");t+=350;
        use(1,34,.5,8.2);
        use(0,62,-5.4,-7);use(1,62,-5.4,4.95);
        t+=12005;send(0,"state");use(0,35,-3.38,.11);
        use(0,7,0,-13);use(1,7,0,-13);
        JSONObject file=send(0,"state").getJSONObject("book");
        int key=file.getInt("spot");
        use(0,40+key,PowerChain.X[key],PowerChain.Z[key],"bookRev",""+file.getInt("rev"));
        check(!state.getJSONObject("book").getJSONArray("rows").getJSONObject(0).has("after"),"early transfer");
        t+=30001;send(0,"state");
        check(state.getJSONObject("book").getJSONArray("rows").getJSONObject(0).has("after"),"missing transfer");
        check(bags().length()==1&&bags().getJSONObject(0).getInt("keys")==1,"missing locker key");
        send(1,"state");use(1,7,0,-13);
        file=state.getJSONObject("book");
        check(!file.has("spot")&&!file.getJSONArray("rows").getJSONObject(0).has("after"),"late guest regained clue");
        send(0,"state");pickup(0);file=state.getJSONObject("book");
        key=file.getInt("spot");
        use(0,40+key,PowerChain.X[key],PowerChain.Z[key],"bookRev",""+file.getInt("rev"));
        String pin=LedgerTest.solve(state.getJSONObject("book"));
        use(0,8,-1.12,9.4,"pin",pin);
        send(0,"state","x","0","z","10");check(state.getInt("stage")==4,"late guest missing from exit");
        send(1,"state","x","0","z","10");check(state.getInt("stage")==5,"late guest escape");
    }
    private void bedCheck(boolean solo)throws Exception{
        untilNote(0);
        for(int f:PowerChainTest.solve(grid().getString("note")))use(0,32,1.4,-9.7,"amps",""+f);
        if(solo)use(0,33,1.4,-9.7);
        else{
            send(0,"state","hold","1");t+=500;send(0,"state","hold","1");t+=350;
        }
        use(solo?0:1,34,.5,8.2);
        check(grid().getLong("bedTime")==10500,"warning");
        if(!solo){
            use(0,62,-5.4,-7);check(state.getInt("hiding")==4,"hide in 403");
            send(0,"state","x","0","z","4","lamp","1");check(player(0).getDouble("z")==-7&&!player(0).getBoolean("lamp"),"moving under bed");
        }
        t+=10499;send(solo?0:1,"state");check(state.getString("phase").equals("playing"),"early bed catch");
        t++;send(0,"state");
        if(solo)check(state.getString("phase").equals("lost"),"missed bed check");
        else{
            check(player(1).getBoolean("trapped")&&!player(0).getBoolean("trapped"),"missed player");
            t+=1500;send(0,"state");use(0,35,-3.38,.11);use(0,60,0,-10);
            check(!player(1).getBoolean("trapped")&&state.getInt("encounters")==1,"single rescue");
        }
    }
    private void lost(boolean solo)throws Exception{
        untilNote(0);caught(0);
        if(!solo)caught(1);
        check(state.getString("phase").equals("lost"),"missing loss");
        send(0,"start");check(state.getString("phase").equals("playing")&&bags().length()==0&&!player(0).getBoolean("trapped"),"replay");
    }
    public static void main(String[]args)throws Exception{
        for(int n=0;n<12;n++){
            new CaptureTest(false).trapped();
            new CaptureTest(false).timeout();
            new CaptureTest(false).switchRejoin();
            new CaptureTest(false).lateEvidence();
            new CaptureTest(false).bedCheck(false);
            new CaptureTest(true).bedCheck(true);
            new CaptureTest(true).lost(true);
            new CaptureTest(false).lost(false);
        }
        System.out.println("PASS 96 capture, satchel, rescue, bed checks, grace/late return, switch rejoin, solo/team loss, rematch and escape sequences.");
    }
}
