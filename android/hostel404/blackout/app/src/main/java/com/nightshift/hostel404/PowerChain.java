package com.nightshift.hostel404;

import java.util.Random;
import org.json.JSONObject;

/** One round's authoritative circuit. The client sends actions, never stage or inventory. */
final class PowerChain {
    static final int KEY=0, FUSES=1, NOTE=2, BOARD=3, SWITCH=4, RUNNING=5, OUTAGE=6, BACKUP=7;
    static final int BOX=32, LEVER=33, PULL=34, RESET=35;
    static final int[] ROOMS={401,402,403};
    static final String[] OBJECTS={"bedding","locker","bag","drawer","bag","drawer","bedding","locker","bedding","locker","bag","drawer"};
    static final double[] X={-5.41,-2.87,-6.83,-6.83,-4.51,-6.83,-5.41,-2.87,-5.41,-2.87,-6.83,-6.83};
    static final double[] Z={3.84,8.51,5.38,6.42,.11,.42,-2.16,-2.51,-8.16,-3.49,-6.62,-5.58};
    static final int[] AMPS={5,10,15};
    static final double[] BEDS={3.84,8.16,-2.16,-8.16,-3.84};
    static int bedNear(Match.Player p){
        if(p.floor!=4||p.x>=-2.1)return 0;
        for(int i=0;i<BEDS.length;i++){
            double bed=BEDS[i],room=6*Math.round(bed/6);
            if(Math.abs(p.z-room)<2.97&&near(p,-5.41,bed,1.82))return i+1;
        }
        return 0;
    }
    long checkLeft(long t){
        return phase==RUNNING?Math.max(0,engineAt+(hard?8500:10500)-t):0;
    }
    private static final String[] CLUE={"where the red shirt dries","among the rows of books","beside the first-aid cross"};
    private final int[] places=new int[5], order={5,10,15};
    final boolean hard;
    int phase=KEY, found, installed, searched, revision, trips, noise;
    private int holder=-1;
    private long until, heldSince, trippedUntil, engineAt;
    private final String note;
    String message="";

    PowerChain(Random random,boolean hard){
        this.hard=hard;
        int[] dorms={0,1,2};
        shuffle(random,dorms);
        int[] spare=new int[9];
        for(int i=0;i<3;i++){
            int offset=4*dorms[i];
            int[] options={offset,offset+1,offset+2,offset+3};
            shuffle(random,options);
            places[i+1]=options[0];
            for(int j=1;j<4;j++)spare[3*i+j-1]=options[j];
        }
        shuffle(random,spare);
        places[0]=spare[0];places[4]=spare[1];
        shuffle(random,order);
        int known=random.nextInt(3),a=(known+1)%3,b=(known+2)%3;
        int low=order[a]<order[b]?a:b,high=order[a]<order[b]?b:a;
        note="Slot "+"ABC".charAt(known)+" takes "+order[known]+" A. "+"ABC".charAt(low)+
            " takes less than "+"ABC".charAt(high)+".";
    }
    private static void shuffle(Random random,int[] list){
        for(int i=list.length-1;i>0;i--){
            int j=random.nextInt(i+1),temp=list[i];list[i]=list[j];list[j]=temp;
        }
    }
    private String clue(int index){
        int spot=places[index],room=spot/4;
        return OBJECTS[spot]+" "+CLUE[room]+(hard?"":" ("+ROOMS[room]+")");
    }
    String hint(){
        if(phase==KEY)return "The caretaker hid his brass key in the "+clue(0)+".";
        if(phase==FUSES){
            for(int i=0;i<3;i++)if((found&(1<<i))==0)
                return "Tag "+(i+1)+": check the "+clue(i+1)+".";
        }
        if(phase==NOTE)return "A torn wiring note is in the "+clue(4)+".";
        if(phase==BOARD)return "At the box beside 404, fit A, B, C in order. "+note;
        if(phase==SWITCH)return "Hold the switch beside 404. Pull the generator cord by the stair landing.";
        if(phase==RUNNING)return "Get under a bed in 401, 402 or 403 before the footsteps stop. Stay until the lights fail.";
        if(phase==OUTAGE)return "Main line burnt out. Reset the emergency feed under the reading desk in 402.";
        return "Emergency lights on. The register is inside 404.";
    }
    private static boolean near(Match.Player p,double x,double z,double range){
        return p.floor==4&&Math.hypot(p.x-x,p.z-z)<range;
    }
    private static boolean atBox(Match.Player p){
        return p.z> -11 && near(p,1.46,-10.7,1.95);
    }
    void clearSwitch(){
        holder=-1;until=0;heldSince=0;
    }
    void release(int id){
        if(holder==id)clearSwitch();
    }
    void heartbeat(Match.Player p,boolean down,long t){
        if(phase!=SWITCH)return;
        if(!down||!atBox(p)||t<p.stunUntil){release(p.id);return;}
        if(holder!=p.id&&t<until)return;
        if(holder!=p.id||t>=until)heldSince=t;
        holder=p.id;until=t+650;
    }
    boolean held(long t){
        return t<until&&(holder<0||t-heldSince>=700);
    }
    private void search(int spot){
        if(phase==KEY&&places[0]==spot){
            phase=FUSES;searched=0;message="Brass key. Three tags are tied to it.";return;
        }
        if(phase==FUSES){
            for(int i=0;i<3;i++){
                int mask=1<<i;
                if(places[i+1]!=spot||(found&mask)!=0)continue;
                found|=mask;message="Recovered "+AMPS[i]+" A. "+Integer.bitCount(found)+" / 3";
                if(found==7){phase=NOTE;searched=0;}
                return;
            }
        }
        if(phase==NOTE&&places[4]==spot){
            phase=BOARD;message="Wiring note recovered. Check the map to reread it.";return;
        }
        message="No match for the current clue. Check the map.";
    }
    private void fit(int amps,long t){
        if(t<trippedUntil||!(amps==5||amps==10||amps==15))return;
        for(int i=0;i<installed;i++)if(order[i]==amps)return;
        if(order[installed]!=amps){
            installed=0;trips++;noise++;trippedUntil=t+(hard?5500:3000);
            message="Breaker tripped! Hide. The Warden heard the box.";return;
        }
        installed++;
        if(installed==3){phase=SWITCH;message="Circuit complete. Switch and generator ready.";}
        else message="Slot accepted. Next: "+"ABC".charAt(installed)+".";
    }
    void act(Match.Player p,int item,int amps,int expected,boolean single,long t){
        message="";
        if(t<p.stunUntil||p.floor!=4||expected!=revision)return;
        if(item>=20&&item<32&&phase<=NOTE){
            int spot=item-20;
            if(p.x>=-2.1||Math.abs(p.z-(6-6*(spot/4)))>=2.97||!near(p,X[spot],Z[spot],1.68))return;
            searched|=1<<spot;search(spot);
        }else if(item==BOX&&phase==BOARD&&atBox(p)){
            fit(amps,t);
        }else if(item==LEVER&&phase==SWITCH&&single&&atBox(p)){
            holder=-1;until=t+(hard?9000:15000);message="Latched. Run to the stair generator.";
        }else if(item==PULL&&phase==SWITCH&&near(p,1.56,7.92,1.7)&&p.z>6.9&&p.x<1.8){
            if(!held(t)||(!single&&(holder<0||holder==p.id))||(single&&holder>=0))return;
            phase=RUNNING;noise++;engineAt=t;until=0;holder=-1;
            message="Bed check! Get under a bed in a dorm.";
        }else if(item==RESET&&phase==OUTAGE&&near(p,-4.51,.11,1.6)){
            phase=BACKUP;message="Backup connected. Return to 404.";
        }
        if(!message.isEmpty())revision++;
    }
    boolean advance(long t){
        if(phase!=RUNNING||t-engineAt<12000)return false;
        phase=OUTAGE;revision++;
        message="The line failed. Find the reading desk in 402.";
        return true;
    }
    JSONObject view(long t,boolean single)throws Exception{
        JSONObject result=new JSONObject().put("phase",phase).put("hint",hint()).put("found",found)
           .put("bedTime",checkLeft(t)).put("checked",searched).put("placed",installed).put("rev",revision).put("trips",trips)
           .put("noise",noise).put("hard",hard).put("single",single).put("held",held(t))
           .put("latch",Math.max(0,until-t)).put("trip",Math.max(0,trippedUntil-t));
        if(phase>=BOARD)result.put("note",note);
        return result;
    }
}
