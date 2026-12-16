package com.nightshift.hostel404;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Random;
import java.util.Set;
import org.json.JSONObject;

public final class PowerChainTest {
    private static void check(boolean ok,String msg){if(!ok)throw new AssertionError(msg);}
    private static Match.Player at(int id,double x,double z){
        Match.Player p=new Match.Player(id,"P"+id,"T"+id);p.x=x;p.z=z;return p;
    }
    static int[] solve(String note){
        int[] answer=null;
        for(int a:PowerChain.AMPS)for(int b:PowerChain.AMPS)for(int c:PowerChain.AMPS){
            if(a==b||b==c||a==c)continue;
            int[] f={a,b,c};
            String[] tokens=note.split(" ");
            if(f[tokens[1].charAt(0)-'A']!=Integer.parseInt(tokens[3]))continue;
            if(f[tokens[5].charAt(0)-'A']>=f[tokens[9].charAt(0)-'A'])continue;
            check(answer==null,"ambiguous note");answer=f;
        }
        check(answer!=null,"unsolvable");return answer;
    }
    public static void main(String[] args)throws Exception{
        Set<String> layouts=new HashSet<String>(),orders=new HashSet<String>();
        for(int seed=0;seed<512;seed++){
            boolean single=(seed&1)==0,hard=(seed&2)!=0;
            PowerChain chain=new PowerChain(new Random(seed),hard);
            Match.Player box=at(0,1.45,-9.7),gen=at(1,.5,8.2),desk=at(0,-3.4,.11);
            long t=50000;
            int picked=0;
            int mask=0,rooms=0;
            String layout="";
            while(chain.phase<PowerChain.BOARD){
                check(!chain.view(t,single).has("note"),"early note leak");
                int rev=chain.revision;
                chain.act(box,32,5,rev,single,t);
                chain.act(box,33,0,rev,single,t);
                chain.act(gen,34,0,rev,single,t);
                chain.act(desk,35,0,rev,single,t);
                check(chain.revision==rev,"skipped search");
                check(!chain.hint().isEmpty(),"missing clue");
                int old=chain.phase*8+chain.found;
                for(int n=0;n<12;n++){
                    Match.Player p=at(0,PowerChain.X[n],PowerChain.Z[n]);
                    p.floor=3;chain.act(p,20+n,0,chain.revision,single,t);
                    check(chain.phase*8+chain.found==old,"wrong floor");
                    p.floor=4;chain.act(p,20+n,0,chain.revision,single,t);
                    if(old==chain.phase*8+chain.found)continue;
                    check((mask&(1<<n))==0,"same spot twice");
                    if(picked>0&&picked<=3)rooms|=1<<(n/4);
                    mask|=1<<n;layout+=n+",";break;
                }
                check(++picked<=5&&old!=chain.phase*8+chain.found,"stalled");
            }
            check(rooms==7&&picked==5&&chain.found==7,"missing key, fuse or note");layouts.add(layout);
            JSONObject v=chain.view(t,single);
            int[] f=solve(v.getString("note"));orders.add(Arrays.toString(f));
            chain.act(box,32,f[0],chain.revision-1,single,t);check(chain.installed==0,"stale");
            chain.act(gen,32,f[0],chain.revision,single,t);check(chain.installed==0,"distance");
            chain.act(box,32,f[0],chain.revision,single,t);
            chain.act(box,32,f[2],chain.revision,single,t);
            check(chain.noise==1&&chain.trips==1&&chain.installed==0,"bad fuse");
            chain.act(box,32,f[0],chain.revision,single,t);check(chain.installed==0,"trip cooldown");
            t+=6000;
            for(int amps:f)chain.act(box,32,amps,chain.revision,single,t);
            check(chain.phase==PowerChain.SWITCH,"unwired");
            chain.act(gen,34,0,chain.revision,single,t);check(chain.phase==4,"pull with no latch");
            if(single){
                gen=at(0,.5,8.2);
                chain.act(box,33,0,chain.revision,true,t);
                t+=hard?9001:15001;
                chain.act(gen,34,0,chain.revision,true,t);check(chain.phase==4,"expired latch");
                chain.act(box,33,0,chain.revision,true,t);t+=6500;
            }else{
                chain.act(box,33,0,chain.revision,false,t);
                check(!chain.held(t),"multiplayer solo bypass");
                chain.heartbeat(box,true,t);chain.heartbeat(box,true,t+500);
                chain.act(gen,34,0,chain.revision,false,t+650);check(chain.phase==4,"short hold");
                chain.act(gen,34,0,chain.revision,false,t+1200);check(chain.phase==4,"stale holder");
                t+=2000;chain.heartbeat(box,true,t);chain.heartbeat(box,true,t+500);t+=800;
                chain.act(at(0,.5,8.2),34,0,chain.revision,false,t);check(chain.phase==4,"same player");
            }
            chain.act(gen,34,0,chain.revision,single,t);
            check(chain.phase==5&&chain.noise==2,"generator");
            chain.act(desk,35,0,chain.revision,single,t);check(chain.phase==5,"early backup");
            check(!chain.advance(t+11999)&&chain.advance(t+12000)&&!chain.advance(t+99999),"one outage");
            chain.act(box,35,0,chain.revision,single,t+13000);check(chain.phase==6,"wrong desk");
            chain.act(desk,35,0,chain.revision,single,t+13000);
            check(chain.phase==7&&!chain.advance(t+120000),"backup stable");
        }
        check(layouts.size()>420&&orders.size()==6,"poor variety");
        System.out.println("PASS 512 circuits, "+layouts.size()+" layouts, six unique slot orders, solo and two-player, easy/hard; ordering, alarm, stale, timeout, distance and recovery checks.");
    }
}
