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
    void open(int count)throws Exception {
        m=new Match();tokens=new ArrayList<>();tokens.add(m.owner);
        clock=100000;
        String code=act(0,"host","name","Host").getString("code");
        ok(act(-1,"join","code","wrong","name","Guest").has("error"),"wrong invitation");
        ok(act(0,"start").has("error"),"empty room");
        for(int i=1;i<count;i++) {
            JSONObject response=act(-1,"join","code",code,"name","Guest"+i);
            ok(!response.has("code")&&!response.has("marks"),"private lobby");
            tokens.add(response.getString("token"));
        }
        if(count==8)ok(act(-1,"join","code",code,"name","Nine").has("error"),"ninth guest");
        ok(act(1,"start").getString("phase").equals("lobby"),"guests cannot start");
        ok(act(0,"start").getString("phase").equals("playing"),"host start");
        ok(act(-1,"join","code",code,"name","Late").has("error"),"late joins");
    }
    void solve(int room)throws Exception {
        List<Set<Integer>> sets=new ArrayList<>();
        int n=tokens.size();
        int[][] seen=new int[n][3];
        String rev=""+snapshot(0).getInt("edition");
        for(int p=0;p<n;p++){
            JSONObject state=snapshot(p);
            ok(!state.has("answer")&&!state.has("echo"),"unshared clues");
            JSONArray a=state.getJSONArray("marks");
            Set<Integer> marks=new HashSet<>();
            for(int j=0;j<3;j++){seen[p][j]=a.getInt(j);marks.add(seen[p][j]);}
            ok(marks.size()==3,"unique on each phone");sets.add(marks);
        }
        int[] ans=new int[n];
        if(room==2){
            Set<Integer> all=sets.get(0);
            for(Set<Integer> s:sets)all.retainAll(s);
            ok(all.size()==1,"only one shared mark");
            for(int i=0;i<n;i++)for(int j=0;j<3;j++)if(all.contains(seen[i][j]))ans[i]=j;
        }else{
            int options=0;
            for(int j=0;j<3;j++){
                Set<Integer> s=new HashSet<>();
                for(int[] row:seen)s.add(row[j]);
                if((s.size()==1)==(room==0)){options++;Arrays.fill(ans,j);}
            }
            ok(options==1,"only one valid object");
        }
        for(int i=0;i<n;i++)act(i,"pick","edition",rev,"choice",""+ans[i]);
        ok(snapshot(0).getInt("room")==room+1,"next room");
        ok(act(1,"pick","edition",rev,"choice","0").getInt("choice")==-1,"stale revision");
    }
    void hold(int count)throws Exception {
        String rev=""+snapshot(0).getInt("edition");
        for(int k=0;k<5;k++){
            for(int i=0;i<count;i++)act(i,"state","edition",rev,"pressed","1");
            clock+=300;
        }
        ok(act(1,"state","edition",rev,"pressed","0").getInt("held")==0,"release resets hold");
        for(int k=0;k<12;k++){
            for(int i=0;i<count;i++)act(i,"state","edition",rev,"pressed","1");
            clock+=300;
        }
        ok(snapshot(0).getString("phase").equals("won"),"group win");
    }
    void check(int n)throws Exception{
        open(n);
        for(int r=0;r<3;r++)solve(r);
        hold(n);
        act(0,"start");clock+=244001;
        ok(snapshot(0).getString("phase").equals("lost"),"timeout");
        ok(snapshot(1).getString("phase").equals("lost"),"timeout shared");
        for(int i=0;i<n;i++)snapshot(i);
        act(0,"start");
        int old=snapshot(0).getInt("edition");
        act(0,"remove","id","1");
        ok(snapshot(1).optBoolean("expired"),"remove");
        if(n==2)ok(snapshot(0).getString("phase").equals("lobby"),"insufficient players");
        else ok(snapshot(0).getInt("edition")!=old,"re-deal after departure");
        act(0,"close");
        ok(snapshot(0).getString("phase").equals("home"),"close");
    }
    public static void main(String[] args)throws Exception{
        int rounds=0;
        for(int n=2;n<=8;n++)for(int rep=0;rep<20;rep++){new MatchTest().check(n);rounds++;}
        System.out.println(rounds+" sessions passed for groups of 2 through 8.");
    }
}
