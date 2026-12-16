package com.nightshift.hostel404;

import java.util.Random;
import org.json.JSONArray;
import org.json.JSONObject;

/** Private, paired occupancy rubbings. A page alone never contains a gate digit. */
final class Ledger {
    private static final String[] SEALS={"KITE","BELL","MOON","LEAF","OWL"};
    private final int[] order={0,1,2,3,4}, lockers={1,7,9};
    private final String[][] paper=new String[2][5];
    private final int packets, extras;
    private int recovered, shared;
    // A negative key slot means a physical dropped key, not a duplicate.
    private final int[] keys,owners;
    private int seats;
    int revision;

    Ledger(Random rng,String pin,int count){
        if(count<1||count>8||pin.length()!=4)throw new IllegalArgumentException();
        packets=Math.max(2,count);
        extras=Math.max(0,count-4);
        seats=count;keys=new int[packets];owners=new int[packets];
        for(int i=0;i<packets;i++){
            owners[i]=i%seats;
            keys[i]=(i+seats-1)%seats;
        }
        shuffle(rng,order);
        shuffle(rng,lockers);
        for(int i=0;i<5;i++){
            int first=rng.nextInt(512);
            int[] cells={0,1,2,3,4,5,6,7,8};
            shuffle(rng,cells);
            int changed=i<4?pin.charAt(i)-'0':rng.nextInt(10);
            int second=first;
            for(int k=0;k<changed;k++)second^=1<<cells[k];
            paper[0][order[i]]=marks(first);
            paper[1][order[i]]=marks(second);
        }
    }
    private static void shuffle(Random rng,int[] list){
        for(int i=list.length-1;i>0;i--){
            int j=rng.nextInt(i+1),tmp=list[i];list[i]=list[j];list[j]=tmp;
        }
    }
    private static String marks(int cells){
        StringBuilder text=new StringBuilder();
        for(int k=0;k<9;k++)text.append((cells&(1<<k))==0?'o':'x');
        return text.toString();
    }
    // On a departure, surviving players inherit unfinished keys and evidence without duplicating it.
    int transferred(int seat){
        int mask=0;
        for(int i=0;i<packets;i++)if(owners[i]==seat)mask|=recovered&(1<<i);
        return mask;
    }
    // Append an empty seat. Transferred owners and keys keep their new assignments.
    void appendGuest(){seats++;revision++;}
    void leave(int seat){
        if(seats<=1)return;
        seats--;
        for(int i=0;i<packets;i++){
            owners[i]=moveSeat(owners[i],seat);
            keys[i]=moveSeat(keys[i],seat);
        }
        revision++;
    }
    private int moveSeat(int slot,int left){
        return slot==left?left%seats:(slot>left?slot-1:slot);
    }
    int dropKeys(int seat){
        int mask=0;
        for(int i=0;i<packets;i++){
            if(keys[i]!=seat||(recovered&(1<<i))!=0)continue;
            mask|=1<<i;keys[i]=-1;
        }
        if(mask!=0)revision++;
        return mask;
    }
    void takeKeys(int seat,int mask){
        for(int i=0;i<packets;i++)if((mask&(1<<i))!=0&&keys[i]==-1)keys[i]=seat;
        if(mask!=0)revision++;
    }
    private int next(int player,int count){
        for(int i=0;i<packets;i++){
            if((recovered&(1<<i))!=0)continue;
            if(keys[i]==player)return i;
        }
        return -1;
    }
    boolean complete(){return recovered==(1<<packets)-1;}
    boolean open(int player,int count,int spot,int expected){
        int packet=next(player,count);
        if(packet<0||expected!=revision||spot!=lockers[packet%3])return false;
        recovered|=1<<packet;
        revision++;
        return true;
    }
    void share(int player,int count){
        for(int i=0;i<packets;i++)if(owners[i]==player)shared|=recovered&(1<<i);
    }
    private boolean available(int packet,int player,int withheld){
        int flag=1<<packet;
        return (recovered&flag)!=0&&(owners[packet]==player||((shared&flag)!=0&&(withheld&flag)==0));
    }
    private int packetFor(int side,int row){
        if(packets==2)return side;
        if(packets==3&&side==1)return 2;
        return side*2+(row<3?0:1);
    }
    JSONObject view(int player,int count,boolean read)throws Exception{
        return view(player,count,read,0);
    }
    JSONObject view(int player,int count,boolean read,int withheld)throws Exception{
        while(count>0&&seats>count)leave(seats-1);
        JSONObject result=new JSONObject().put("rev",revision).put("total",packets)
           .put("found",Integer.bitCount(recovered)).put("complete",complete());
        if(!read)return result;
        int target=next(player,count);
        if(target!=-1){
            result.put("spot",lockers[target%3]).put("owner",owners[target]);
        }
        boolean unshared=false;
        for(int i=0;i<packets;i++)if(owners[i]==player&&(recovered&~shared&(1<<i))!=0)unshared=true;
        JSONArray rows=new JSONArray(),seals=new JSONArray();
        for(int i=0;i<5;i++){
            JSONObject row=new JSONObject().put("seal",SEALS[i]);
            if(available(packetFor(0,i),player,withheld))row.put("before",paper[0][i]);
            if(available(packetFor(1,i),player,withheld))row.put("after",paper[1][i]);
            rows.put(row);
        }
        for(int i=0;i<4;i++){
            boolean known=i>=extras||available(i+4,player,withheld);
            seals.put(known?SEALS[order[i]]:"?");
        }
        return result.put("rows",rows).put("seals",seals).put("shareable",count>1&&unshared);
    }
}

