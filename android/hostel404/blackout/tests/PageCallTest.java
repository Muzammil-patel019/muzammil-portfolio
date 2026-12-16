package com.nightshift.hostel404;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import org.json.JSONObject;

public final class PageCallTest {
    private static void check(boolean ok,String label){if(!ok)throw new AssertionError(label);}
    public static void main(String[] args)throws Exception{
        String[] names={"Ira","Rafi","Niki","Vijay","Tanvi","Reva","Kabir","Arya"};
        for(int k=0;k<256;k++){
            List<Match.Player> roster=new ArrayList<>();
            int count=k%8+1;
            for(int i=0;i<count;i++){
                Match.Player p=new Match.Player(i,names[i],"t"+i);
                p.seen=10000;p.reset(i);roster.add(p);
            }
            if(count>2){roster.get(0).trapped=true;roster.get(1).seen=0;}
            PageCall call=new PageCall(roster,10000,new Random(k*6543));
            Match.Player target=null;
            int real=0;
            for(Match.Player p:roster){
                JSONObject v=call.view(p,10000);
                String[] pair=v.getString("names").split(" / ");
                if(pair[0].equals(p.name)||pair[1].equals(p.name))real++;
                if(v.getBoolean("mine")){
                    check(!p.trapped&&p.seen==10000&&target==null,"ineligible");
                    target=p;
                }
                check(v.getLong("lead")==1800&&v.getLong("left")==5000,"lead");
            }
            check(real==1&&target!=null,"real/fake");
            target.x+=.5;target.lamp=false;
            check(!call.watch(target,11799),"lead action");
            check(call.obeying(target,11800)&&call.obeying(target,16799)&&!call.obeying(target,16800),"freeze window");
            for(Match.Player p:roster)if(p!=target){
                p.x+=2;p.lamp=false;check(!call.watch(p,12000),"teammate violation");
            }
            if(k%3==0)target.x+=.33;
            else if(k%3==1)target.lamp=true;
            boolean violation=k%3!=2;
            check(call.watch(target,16799)==violation,"violation");
            check(!call.watch(target,16800),"repeat alert");
            check(call.view(target,16800).getString("outcome").equals(violation?"heard":"clear"),"result");
            check(call.view(target,18550)==null,"ended");
        }
        System.out.println("PASS 256 PA challenges, 1–8 players, decoy collisions, eligibility, torch and movement, five-second boundary, teammates and no repeated alarm.");
    }
}
