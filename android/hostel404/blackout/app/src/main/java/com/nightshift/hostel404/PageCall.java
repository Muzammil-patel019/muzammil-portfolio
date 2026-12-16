package com.nightshift.hostel404;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import org.json.JSONObject;

/** The PA is only a challenge for the named student; teammates may continue moving. */
final class PageCall {
    private static final String[] DECOYS={"Ira","Rafi","Niki","Vijay","Tanvi","Reva","Kabir","Arya","Adi"};
    private final int target;
    private final String names;
    private final long freezeAt,end;
    private double x,z;
    private boolean lamp;
    private String verdict="";
    PageCall(List<Match.Player> roster,long now,Random rng){
        List<Match.Player> active=new ArrayList<>();
        for(Match.Player p:roster)if(!p.trapped&&now-p.seen<1500)active.add(p);
        if(active.isEmpty())throw new IllegalArgumentException("No listeners");
        Match.Player p=active.get(rng.nextInt(active.size()));
        int i=rng.nextInt(DECOYS.length);
        String other;
        while(true){
            other=DECOYS[i++%DECOYS.length];
            boolean used=false;
            for(Match.Player peer:roster)if(peer.name.equalsIgnoreCase(other))used=true;
            if(!used)break; // Eight seats, nine distinct options.
        }
        names=rng.nextBoolean()?p.name+" / "+other:other+" / "+p.name;
        target=p.id;freezeAt=now+1800;end=freezeAt+5000;
        watch(p,now);
    }
    boolean watch(Match.Player p,long now){
        if(p.id!=target||!verdict.isEmpty())return false;
        if(p.trapped){verdict="silent";return false;}
        if(now<freezeAt){x=p.x;z=p.z;lamp=p.lamp;return false;}
        if(now>=end){verdict="clear";return false;}
        if(p.lamp==lamp&&Math.hypot(p.x-x,p.z-z)<=.085&&!p.running)return false;
        verdict="heard";return true;
    }
    boolean obeying(Match.Player p,long now){
        return target==p.id&&now>=freezeAt&&now<end&&verdict.isEmpty();
    }
    JSONObject view(Match.Player p,long now)throws Exception{
        if(now>=end+1750)return null;
        String outcome=verdict.isEmpty()&&now>=end?"clear":verdict;
        return new JSONObject().put("names",names).put("mine",p.id==target)
            .put("lead",Math.max(0,freezeAt-now)).put("left",Math.max(0,end-Math.max(now,freezeAt)))
            .put("outcome",outcome);
    }
}
