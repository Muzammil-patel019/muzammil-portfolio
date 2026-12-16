package com.nightshift.hostel404;

import java.net.*;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONObject;

/** A private IPv4 room. No DNS, outbound requests, directory access or external resources. */
public final class Lan implements Closeable {
    public interface Assets { InputStream open(String path) throws IOException; }
    final Match match=new Match();
    private final ServerSocket listener=new ServerSocket();
    private final ThreadPoolExecutor pool=new ThreadPoolExecutor(20,28,10,TimeUnit.SECONDS,
            new ArrayBlockingQueue<Runnable>(18));
    private final Map<String,byte[]> files=new HashMap<String,byte[]>();
    private JSONArray urls;
    private long lastCheck;
    private final boolean preview;
    public Lan(Assets assets) throws IOException { this(assets,false); }
    Lan(Assets assets, boolean localhostOnly) throws IOException {
        preview=localhostOnly;
        for(String s: new String[]{"index.html","radio.js","app.js","style.css","qr.js","three.min.js","engine.js","terrace.js","echo.js","portrait.js","students.jpg","world.js","campus.js","haunting.js","game.js","monsoon.webp","fl.webp","blue_plaster_weathered.webp","damaged_plaster.webp","dirty_tiles.webp","peeling_painted_wall.webp","wood_table_worn.webp","BebasNeue_400Regular.ttf",
                "Inter_400Regular.ttf","DMMono_400Regular.ttf","Caveat_400Regular.ttf"}) {
            try(InputStream in=assets.open(s); ByteArrayOutputStream out=new ByteArrayOutputStream()){
                byte[] buf=new byte[16384]; int n;
                while((n=in.read(buf))!=-1)out.write(buf,0,n);
                files.put("/"+s,out.toByteArray());
            }
        }
        listener.setReuseAddress(true);
        try {listener.bind(new InetSocketAddress(preview?"127.0.0.1":"0.0.0.0",8404));}
        catch(BindException used){listener.bind(new InetSocketAddress(preview?"127.0.0.1":"0.0.0.0",0));}
        new Thread(new Runnable(){public void run(){serve();}},"Hostel404-LAN").start();
    }
    public String hostUrl(){return "http://127.0.0.1:"+listener.getLocalPort()+"/#"+match.owner;}
    public void close(){try{listener.close();}catch(IOException ignored){}pool.shutdownNow();}
    private void serve() {
        while(!listener.isClosed()){
            try {
                final Socket s=listener.accept();
                InetAddress a=s.getInetAddress();
                if(!(a.isLoopbackAddress()||a.isSiteLocalAddress()||a.isLinkLocalAddress())){s.close();continue;}
                try{ pool.execute(new Runnable(){public void run(){
                    try{handle(s);}catch(Exception ignored){}finally{try{s.close();}catch(IOException ignored){}}
                }}); }catch(RejectedExecutionException busy){s.close();}
            }catch(IOException e){if(!listener.isClosed())close();}
        }
    }
    private synchronized JSONArray addresses(long t) {
        if(urls!=null && t-lastCheck<2500)return urls;
        lastCheck=t; urls=new JSONArray();
        List<String> list=new ArrayList<String>();
        try{
            Enumeration<NetworkInterface> interfaces=NetworkInterface.getNetworkInterfaces();
            while(interfaces!=null&&interfaces.hasMoreElements()){
                NetworkInterface nic=interfaces.nextElement();
                String n=nic.getName().toLowerCase(Locale.US);
                if(n.startsWith("rmnet")||n.startsWith("ccmni")||n.startsWith("tun")||n.startsWith("pdp")||n.startsWith("v4-"))continue;
                Enumeration<InetAddress> items=nic.getInetAddresses();
                while(items.hasMoreElements()){
                    InetAddress a=items.nextElement();
                    if(a instanceof Inet4Address && (a.isSiteLocalAddress()||a.isLinkLocalAddress())){
                        String u="http://"+a.getHostAddress()+":"+listener.getLocalPort()+"/";
                        if(n.startsWith("wlan")||n.contains("ap"))list.add(0,u);else list.add(u);
                    }
                }
            }
        }catch(Exception ignored){}
        if(preview) urls.put("http://127.0.0.1:"+listener.getLocalPort()+"/");
        else for(String u:list)urls.put(u);
        return urls;
    }
    private static String line(InputStream in) throws IOException{
        StringBuilder b=new StringBuilder(); int c;
        while((c=in.read())!=-1&&c!='\n') {
            if(b.length()>4096)throw new IOException();
            if(c!='\r')b.append((char)c);
        }
        return b.toString();
    }
    private void handle(Socket s)throws Exception{
        s.setSoTimeout(3500);s.setTcpNoDelay(true);
        InputStream in=new BufferedInputStream(s.getInputStream());
        for(int turn=0;turn<128;turn++){
        String[] req=line(in).split(" ");
        if(req.length!=3)return;
        int len=0; String host="",origin="",flag="";
        for(int i=0;i<60;i++){
            String header=line(in);
            if(header.isEmpty())break;
            int p=header.indexOf(':');
            if(p<1||i==59)return;
            String k=header.substring(0,p).toLowerCase(Locale.US), v=header.substring(p+1).trim();
            if(k.equals("content-length")) len=Integer.parseInt(v);
            if(k.equals("host"))host=v;
            if(k.equals("origin"))origin=v;
            if(k.equals("x-hostel"))flag=v;
            if(k.equals("transfer-encoding"))return;
        }
        String expected=s.getLocalAddress().getHostAddress()+":"+listener.getLocalPort();
        if(!host.equals(expected)||(!origin.isEmpty()&&!origin.equals("http://"+host)))return;
        String path=req[1], type="text/plain", status="200 OK"; byte[] data=null;
        if(req[0].equals("GET")){
            if(path.equals("/")||path.matches("/[0-9]{6}/?"))path="/index.html";
            data=files.get(path);
            type=path.endsWith(".html")?"text/html; charset=utf-8":path.endsWith(".js")?"application/javascript; charset=utf-8":
                path.endsWith(".css")?"text/css":path.endsWith(".jpg")?"image/jpeg":path.endsWith(".webp")?"image/webp":"font/ttf";
        }else if(req[0].equals("POST") && path.equals("/play")&&flag.equals("404")&&len>0&&len<=4096){
            byte[] raw=new byte[len];
            for(int at=0;at<len;){int n=in.read(raw,at,len-at);if(n<0)return;at+=n;}
            Map<String,String> args=new HashMap<String,String>();
            for(String item:new String(raw,StandardCharsets.UTF_8).split("&")){
                String[] pair=item.split("=",2);
                if(pair.length==2)args.put(pair[0],URLDecoder.decode(pair[1],"UTF-8"));
            }
            JSONObject reply;
            synchronized(match) {
                reply=match.request(args,s.getInetAddress().isLoopbackAddress(),Match.now());
            }
            if(reply.optBoolean("host")&&reply.has("code")) {
                reply.put("port",listener.getLocalPort());
                if("lobby".equals(reply.optString("phase")))reply.put("urls",addresses(Match.now()));
            }
            data=reply.toString().getBytes(StandardCharsets.UTF_8); type="application/json; charset=utf-8";
        }
        if(data==null){data=new byte[0];status="404 Not Found";}
        boolean reuse=path.equals("/play")&&turn<127&&data.length>0;
        String h="HTTP/1.1 "+status+"\r\nContent-Type: "+type+"\r\nContent-Length: "+data.length+
          "\r\nCache-Control: "+((path.endsWith(".html")||path.equals("/play"))?"no-store":"private, max-age=0, must-revalidate")+
          "\r\nX-Content-Type-Options: nosniff\r\nReferrer-Policy: no-referrer\r\nConnection: "+(reuse?"keep-alive":"close")+
          "\r\nContent-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; "+
          "object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'\r\n\r\n";
        OutputStream out=s.getOutputStream();
        out.write(h.getBytes(StandardCharsets.US_ASCII));out.write(data);out.flush();
        if(!reuse)break;
        }
    }
}
