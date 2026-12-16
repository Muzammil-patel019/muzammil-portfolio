package com.nightshift.hostel404;

import java.util.HashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/** Drive the production host's packet handler at each supported party size. */
public final class CrewTest {
    private final Match match=new Match();
    private final String[] tokens;
    private final int count;
    private int edition,rev;
    private long time=10000;
    private JSONObject state;
    private static void check(boolean good,String why){if(!good)throw new AssertionError(why);}
    private CrewTest(int size)throws Exception{
        count=size;
        tokens=new String[size];tokens[0]=match.owner;
        String code=send(0,"host","name","Host").getString("code");
        for(int i=1;i<size;i++)tokens[i]=send(i,"join","code",code,"name","Reader"+i).getString("token");
    }
    private JSONObject send(int i,String op,String... input)throws Exception{
        Map<String,String> req=new HashMap<>();
        req.put("token",tokens[i]);req.put("op",op);req.put("edition",""+edition);req.put("rev",""+rev);
        req.put("hits","0");req.put("lamp","0");
        for(int k=0;k<input.length;k+=2)req.put(input[k],input[k+1]);
        state=match.request(req,i==0,time);
        check(!state.has("error"),state.optString("error"));
        edition=state.getInt("edition");
        if(state.has("grid"))rev=state.getJSONObject("grid").getInt("rev");
        return state;
    }
    private void use(int i,int item,double x,double z,String key,String value)throws Exception{
        send(i,"use","item",""+item,"x",""+x,"z",""+z,key,value);
    }
    private void heartbeat()throws Exception{
        for(int i=0;i<count;i++)send(i,"state");
    }
    private JSONObject file(int i)throws Exception{return send(i,"state").getJSONObject("book");}
    private void run(boolean hard)throws Exception{
        send(0,"start","difficulty",hard?"hard":"easy");
        for(int phase=0;phase<3;phase++){
            for(int k=0;k<12&&state.getJSONObject("grid").getInt("phase")==phase;k++){
                use(k%count,k+20,PowerChain.X[k],PowerChain.Z[k],"a","0");
                if(state.has("pa")&&state.getJSONObject("pa").getString("outcome").isEmpty()){
                    int named=0;String announcement=state.getJSONObject("pa").getString("names");
                    for(int i=0;i<count;i++){
                        JSONObject pa=send(i,"state").getJSONObject("pa");
                        if(pa.getBoolean("mine"))named++;
                        check(pa.getString("names").equals(announcement),"PA disagreement");
                    }
                    check(named==1,"multiple targets");
                    for(int j=0;j<7;j++){time+=1000;heartbeat();}
                    check(state.getJSONObject("pa").getString("outcome").equals("clear"),"PA failure");
                }
            }
        }
        String note=state.getJSONObject("grid").getString("note");
        for(int amp:PowerChainTest.solve(note))use(0,32,1.42,-9.64,"amps",""+amp);
        send(0,"state","hold","1");time+=400;send(0,"state","hold","1");time+=400;
        use(1,34,.52,8.12,"a","0");
        check(state.getJSONObject("grid").getInt("phase")==5,"generator");
        for(int i=0;i<count;i++){
            use(i,62,-5.41,i%2==0?-7:4.96,"a","0");
            check(state.getInt("hiding")!=0,"unsafe bed");
        }
        for(int j=0;j<12;j++){time+=1000;heartbeat();}
        use(0,35,-3.4,.11,"a","0");
        for(int i=0;i<count;i++)use(i,7,0,-13.4,"a","0");
        for(int i=0;i<count;i++){
            JSONObject page=file(i);
            check(page.getInt("owner")==((i+1)%count),"not the next player's key");
            int spot=page.getInt("spot");
            use(i,40+spot,PowerChain.X[spot],PowerChain.Z[spot],"bookRev",""+page.getInt("rev"));
            check(state.getJSONObject("book").getInt("found")==i+1,"no new packet");
        }
        for(int i=0;i<count;i++){
            JSONObject page=file(i);
            check(page.getBoolean("complete")&&page.getBoolean("allRead"),"lost role");
            check(page.getBoolean("shareable"),"role without evidence");
            JSONArray rows=page.getJSONArray("rows");
            for(int j=0;j<5;j++){
                JSONObject row=rows.getJSONObject(j);
                check(!row.has("before")||!row.has("after"),"private leak");
            }
            if(i>3){
                int position=i-4;
                check(!page.getJSONArray("seals").getString(position).equals("?"),"missing order role");
                check(file(0).getJSONArray("seals").getString(position).equals("?"),"leaked order");
            }
        }
        for(int i=0;i<count;i++)send(i,"shareCopy");
        String pin=LedgerTest.solve(file(0));
        for(int i=1;i<count;i++)check(pin.equals(LedgerTest.solve(file(i))),"different solutions");
        use(0,8,-1.16,9.4,"pin",pin);
        for(int i=0;i<count-1;i++)send(i,"state","x","0","z","10");
        check(state.getInt("stage")==4,"exit without full team");
        send(count-1,"state","x","0","z","10");
        check(state.getInt("stage")==5,"no escape");
        time+=3300;heartbeat();check(state.getString("phase").equals("won"),"ending");
        check(state.getInt("encounters")==0,"unexpected catch");
    }
    public static void main(String[] args)throws Exception{
        for(int n=2;n<=8;n++)for(int k=0;k<6;k++)new CrewTest(n).run(k%2==1);
        System.out.println("PASS 42 whole-team Java nights, 2–8 players, both difficulties; one PA target, all bed checks, next-player keys, private order roles, agreed deduction and all-player gate.");
    }
}
