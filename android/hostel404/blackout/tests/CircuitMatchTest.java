package com.nightshift.hostel404;

import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

public final class CircuitMatchTest {
    private final Match game=new Match();
    private final String[] ids={game.owner,""};
    private long time=50000;
    private int edition,rev;
    private JSONObject response;
    private static void check(boolean valid,String name){if(!valid)throw new AssertionError(name);}
    private JSONObject call(int id,String op,String... pairs)throws Exception{
        Map<String,String> args=new HashMap<String,String>();
        args.put("op",op);args.put("token",ids[id]);args.put("edition",""+edition);args.put("rev",""+rev);
        args.put("hits","0");args.put("lamp","0");
        for(int i=0;i<pairs.length;i+=2)args.put(pairs[i],pairs[i+1]);
        response=game.request(args,id==0,time);
        check(!response.has("error"),response.optString("error"));
        edition=response.optInt("edition",edition);
        if(response.has("grid"))rev=grid().getInt("rev");
        return response;
    }
    private JSONObject grid()throws Exception{return response.getJSONObject("grid");}
    private JSONObject use(int id,int item,double x,double z,int amps)throws Exception{
        return call(id,"use","item",""+item,"x",""+x,"z",""+z,"amps",""+amps);
    }
    private void play(boolean solo,boolean hard,boolean leave)throws Exception{
        if(solo)call(0,"solo","name","Host","difficulty",hard?"hard":"easy");
        else{
            String code=call(0,"host","name","Host").getString("code");
            ids[1]=call(1,"join","name","Guest","code",code).getString("token");
            call(0,"start","difficulty",hard?"hard":"easy","scatter","1");
        }
        check(!response.getBoolean("scatter")&&grid().getBoolean("hard")==hard,"floor or difficulty");
        call(0,"state","floor","3","z","15","x","1");
        check(response.getJSONArray("players").getJSONObject(0).getInt("floor")==4,"floor escape");
        for(int z=-6;z<=6;z+=6){
            call(0,"state","floor","4","x","5","z",""+z);
            check(response.getJSONArray("players").getJSONObject(0).getDouble("x")<1.8,"locked wing");
        }
        use(0,6,1.5,-9.8,0);use(0,7,0,-13.3,0);use(0,8,-1.1,9.4,0);
        check(response.getInt("stage")==0&&grid().getInt("phase")==0,"old shortcut");
        for(int k=0;k<5;k++){
            int old=grid().getInt("found")*8+grid().getInt("phase");
            for(int i=0;i<12;i++){
                double x=PowerChain.X[i],z=PowerChain.Z[i];
                use(solo?0:k%2,20+i,x,z,0);
                if(grid().getInt("found")*8+grid().getInt("phase")!=old)break;
            }
        }
        check(grid().getInt("phase")==3&&response.getInt("stage")==1,"search");
        int[] amps=PowerChainTest.solve(grid().getString("note"));
        use(0,32,1.45,-9.7,amps[1]);
        check(grid().getInt("trips")==1&&response.getString("pursuit").equals("search"),"alert");
        call(0,"state","x","-4","z","-6");time+=6500;
        for(int f:amps)use(0,32,1.45,-9.7,f);
        check(grid().getInt("phase")==4,"slots");
        if(leave)call(1,"leave");
        if(solo||leave){
            use(0,33,1.45,-9.7,0);time+=6500;
        }else{
            call(0,"state","hold","1");time+=500;call(0,"state","hold","1");time+=300;
        }
        use(solo||leave?0:1,34,.5,8.2,0);
        check(grid().getInt("phase")==5&&grid().getInt("noise")==2,"start engine");
        use(0,7,0,-13,0);check(response.getInt("stage")==1,"skip outage");
        use(0,62,0,5,0);check(response.getInt("hiding")==0,"hall hiding");
        use(0,62,-5.4,4.96,0);check(response.getInt("hiding")==1,"hide in 401");
        if(!solo&&!leave)use(1,62,-5.4,-7,0);
        time+=12005;call(0,"state");
        check(response.getInt("hiding")==0&&response.getInt("encounters")==0,"safe after sweep");
        check(grid().getInt("phase")==6,"outage");
        use(0,35,-3.38,.11,0);check(response.getInt("stage")==2,"emergency route");
        int active=solo||leave?1:2;
        for(int i=0;i<active;i++){
            use(i,7,0,-13.2,0);
            check(response.getString("pin").equals("––––"),"direct digit leak");
            check(response.getString("teamPage").equals("––––"),"team digit leak");
        }
        for(int i=0;i<2;i++){
            int me=i%active;
            JSONObject file=call(me,"state").getJSONObject("book");
            int spot=file.getInt("spot"),bookRev=file.getInt("rev");
            call(me,"use","item",""+(40+spot),"bookRev",""+bookRev,"x","0","z","0");
            check(response.getJSONObject("book").getInt("rev")==bookRev,"remote key");
            call(me,"use","item",""+(40+spot),"bookRev",""+bookRev,"x",""+PowerChain.X[spot],"z",""+PowerChain.Z[spot]);
            check(response.getJSONObject("book").getInt("rev")==bookRev+1,"no rubbing");
        }
        if(active==2){
            call(0,"shareCopy");call(1,"shareCopy");
        }
        JSONObject book=call(0,"state").getJSONObject("book");
        check(book.getBoolean("complete")&&book.getBoolean("allRead"),"missing copies");
        String pin=LedgerTest.solve(book);
        call(0,"use","item","8","x","-1.12","z","9.4","pin",pin);
        check(response.getInt("stage")==4,"unlock");
        if(!solo&&!leave)call(1,"state","x","0","z","10");
        call(0,"state","x","0","z","10");
        check(response.getInt("stage")==5,"exit");
        time+=3300;check(call(0,"state").getString("phase").equals("won"),"win");
        if(leave){
            String code=call(0,"lobby").getString("code");
            ids[1]="";
            ids[1]=call(1,"join","name","Guest2","code",code).getString("token");
        }
        call(0,"start");check(grid().getInt("phase")==0&&grid().getInt("noise")==0,"rematch");
    }
    private void safeStart()throws Exception{
        String code=call(0,"host","name","Host").getString("code");
        for(int i=1;i<8;i++){
            ids[1]="";call(1,"join","name","Guest"+i,"code",code);
        }
        call(0,"start");
        java.util.Set<String> spaces=new java.util.HashSet<>();
        for(int i=0;i<8;i++){
            JSONObject p=response.getJSONArray("players").getJSONObject(i);
            double x=p.getDouble("x"),z=p.getDouble("z");
            check(z>=7.32&&z<10.69&&Math.abs(x)<1,"initial patrol exposure");
            spaces.add(x+"/"+z);
        }
        check(spaces.size()==8,"overlapping spawn");
    }
    public static void main(String[] args)throws Exception{
        new CircuitMatchTest().safeStart();
        for(int i=0;i<60;i++)new CircuitMatchTest().play(i%3==0,i%2==0,i%3==2);
        System.out.println("PASS: 60 host request sequences through the fourth-floor exit, including guest departure, stale classic items, hard/easy and replay.");
    }
}
