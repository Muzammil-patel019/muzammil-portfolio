package com.nightshift.hostel404;

import java.util.HashSet;
import java.util.Random;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

public final class LedgerTest {
    private static void check(boolean ok,String message){if(!ok)throw new AssertionError(message);}
    static String solve(JSONObject page)throws Exception{
        StringBuilder code=new StringBuilder();
        JSONArray rows=page.getJSONArray("rows");
        for(int i=0;i<4;i++){
            String seal=page.getJSONArray("seals").getString(i);
            for(int j=0;j<rows.length();j++){
                JSONObject row=rows.getJSONObject(j);
                if(!seal.equals(row.getString("seal")))continue;
                String a=row.getString("before"),b=row.getString("after");
                int changed=0;
                for(int c=0;c<9;c++)if(a.charAt(c)!=b.charAt(c))changed++;
                code.append(changed);
            }
        }
        check(code.length()==4,"missing seal");
        return code.toString();
    }
    public static void main(String[] args)throws Exception{
        Set<String> placements=new HashSet<String>(),orders=new HashSet<String>();
        Random seeds=new Random(404);
        for(int k=0;k<1024;k++){
            int size=1+k%8;
            String pin=k==0?"9000":""+(1000+seeds.nextInt(9000));
            Ledger ledger=new Ledger(seeds,pin,size);
            Set<Integer> owners=new HashSet<Integer>();
            StringBuilder places=new StringBuilder();
            for(int i=0;i<Math.max(2,size);i++){
                int me=i%size;
                JSONObject sealed=ledger.view(me,size,false);
                check(!sealed.has("spot")&&!sealed.has("rows"),"read bypass");
                JSONObject page=ledger.view(me,size,true);
                int spot=page.getInt("spot"),owner=page.getInt("owner"),rev=page.getInt("rev");
                owners.add(owner);
                if(size>1)check(owner==(me+1)%size,"wrong key");
                check(!ledger.open(me,size,spot,rev-1),"stale");
                check(!ledger.open(me,size,-1,rev),"bad drawer");
                check(ledger.open(me,size,spot,rev),"valid key rejected");
                check(!ledger.open(me,size,spot,rev),"duplicate");
                places.append(spot);
                if(size==1&&i==0){
                    JSONObject first=ledger.view(me,size,true);
                    check(!first.getJSONArray("rows").getJSONObject(0).has("after"),"both halves at once");
                    check(first.getInt("spot")!=spot,"same locker");
                }
            }
            placements.add(places.toString());
            check(owners.size()==size&&ledger.complete(),"missing owner");
            for(int i=0;i<size;i++){
                JSONObject page=ledger.view(i,size,true);
                check(!page.has("pin"),"plaintext");
                if(size>1)for(int j=0;j<5;j++){
                    JSONObject row=page.getJSONArray("rows").getJSONObject(j);
                    check(!row.has("before")||!row.has("after"),"both halves without sharing");
                }
                if(i>=4)check(!page.getJSONArray("seals").getString(i-4).equals("?"),"missing bonus role");
            }
            for(int i=0;i<size;i++)ledger.share(i,size);
            JSONObject complete=ledger.view(0,size,true);
            check(pin.equals(solve(complete)),"wrong answer");
            orders.add(complete.getJSONArray("seals").toString());
            Ledger spare=new Ledger(seeds,pin,size);
            JSONObject page=spare.view(0,size,true);
            check(spare.open(0,size,page.getInt("spot"),0),"first");
            while(!spare.complete()){
                page=spare.view(0,1,true);
                check(spare.open(0,1,page.getInt("spot"),page.getInt("rev")),"stranded packet");
            }
            check(pin.equals(solve(spare.view(0,1,true))),"reassigned answer");
        }
        check(orders.size()>110&&placements.size()>30,"little variation");
        System.out.println("PASS 1024 paired ledgers, "+orders.size()+" seal orders, solo through eight players, duplicate keys, disclosure and reassignment.");
    }
}

