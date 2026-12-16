package com.nightshift.hostel404;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;

public final class MainActivity extends Activity {
    private final ExecutorService starter=Executors.newSingleThreadExecutor();
    private Lan server;
    private PermissionRequest pendingAudio;
    private static final int MIC=404;
    private static final String RECORD=android.Manifest.permission.RECORD_AUDIO;
    private static final String AUDIO=PermissionRequest.RESOURCE_AUDIO_CAPTURE;
    private boolean localAudio(PermissionRequest req){
        return !closed && server!=null && "http".equals(req.getOrigin().getScheme())
            && req.getOrigin().getAuthority().equals(android.net.Uri.parse(server.hostUrl()).getAuthority())
            && req.getResources().length==1 && AUDIO.equals(req.getResources()[0]);
    }
    @Override public void onRequestPermissionsResult(int code,String[] names,int[] results){
        super.onRequestPermissionsResult(code,names,results);
        if(code!=MIC || pendingAudio==null)return;
        PermissionRequest req=pendingAudio;
        pendingAudio=null;
        if(localAudio(req) && checkSelfPermission(RECORD)==android.content.pm.PackageManager.PERMISSION_GRANTED)
            req.grant(new String[]{AUDIO});
        else req.deny();
    }
    private WebView web;
    private volatile boolean closed;
    @SuppressWarnings("deprecation")
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        final FrameLayout root=new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(8,11,12));
        setContentView(root);
        root.setOnApplyWindowInsetsListener((v,w)->{
            v.setPadding(w.getSystemWindowInsetLeft(),w.getSystemWindowInsetTop(),
                        w.getSystemWindowInsetRight(),w.getSystemWindowInsetBottom());
            return w.consumeSystemWindowInsets();
        });
        final TextView status=new TextView(this);
        status.setTextColor(Color.WHITE);status.setGravity(Gravity.CENTER);
        status.setText("HOSTEL  404\n\nOpening the register…");
        root.addView(status);
        starter.execute(()->{
            try{
                Lan session=new Lan(path->getAssets().open(path));
                runOnUiThread(()->{
                    if(closed){session.close();return;}
                    server=session;
                    web=new WebView(this);
                    web.setBackgroundColor(Color.rgb(8,11,12));
                    WebSettings w=web.getSettings();
                    w.setJavaScriptEnabled(true);
                    w.setDomStorageEnabled(true);
                    w.setAllowContentAccess(false);
                    w.setAllowFileAccess(false);
                    w.setCacheMode(WebSettings.LOAD_NO_CACHE);
                    w.setTextZoom(100);
                    web.setWebChromeClient(new WebChromeClient(){
                        @Override public void onPermissionRequest(PermissionRequest req){
                            if(!localAudio(req)||pendingAudio!=null){req.deny();return;}
                            if(checkSelfPermission(RECORD)==android.content.pm.PackageManager.PERMISSION_GRANTED){
                                req.grant(new String[]{AUDIO});return;
                            }
                            pendingAudio=req;
                            requestPermissions(new String[]{RECORD},MIC);
                        }
                        @Override public void onPermissionRequestCanceled(PermissionRequest req){
                            if(req==pendingAudio)pendingAudio=null;
                        }
                    });
                    web.setWebViewClient(new WebViewClient(){
                        @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest req){return true;}
                    });
                    root.removeAllViews();
                    root.addView(web,new FrameLayout.LayoutParams(-1,-1));
                    web.loadUrl(session.hostUrl());
                });
            }catch(Exception e){runOnUiThread(()->status.setText("Couldn't open a local room.\nClose and reopen Hostel 404."));}
        });
        starter.shutdown();
    }
    @SuppressWarnings("deprecation")
    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if(focused)getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY |
            View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }
    @Override public void onBackPressed(){
        if(web==null){finish();return;}
        web.evaluateJavascript("!!(window.goBack && window.goBack())",handled->{
            if(!"true".equals(handled))finish();
        });
    }
    @Override protected void onPause(){
        if(web!=null)web.evaluateJavascript("window.quiet && window.quiet()",null);
        super.onPause();
    }
    @Override protected void onDestroy(){
        closed=true;
        if(web!=null){((ViewGroup)web.getParent()).removeView(web);web.destroy();web=null;}
        if(server!=null)server.close();
        super.onDestroy();
    }
}
