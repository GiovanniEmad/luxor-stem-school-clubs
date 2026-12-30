package eg.luxorstem.clubs;
import android.app.Activity;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebSettings;
import android.webkit.WebResourceRequest;
import android.widget.Toast;
import android.view.View;
import android.view.WindowInsets;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;

public final class ClubActivity extends Activity {
 private WebView web;
 private String origin;
 private String read(String path) throws IOException {
  try(InputStream in=getAssets().open(path);ByteArrayOutputStream out=new ByteArrayOutputStream()){
   byte[] buf=new byte[8192];
   int len;
   while((len=in.read(buf))>0)out.write(buf,0,len);
   return out.toString("UTF-8");
  }
 }
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  web=new WebView(this);
  web.setBackgroundColor(Color.rgb(7,9,25));
  web.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener(){
   @Override public WindowInsets onApplyWindowInsets(View v,WindowInsets i){
    v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());
    return i;
   }
  });
  setContentView(web);
  WebSettings prefs=web.getSettings();
  prefs.setJavaScriptEnabled(true);
  prefs.setAllowFileAccess(false);
  prefs.setAllowContentAccess(false);
  prefs.setBlockNetworkLoads(true);
  prefs.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
    Uri uri=r.getUrl();
    if(r.isForMainFrame()&&uri.toString().startsWith(origin+"/#")){
     try{startActivity(new Intent(Intent.ACTION_VIEW,uri).addCategory(Intent.CATEGORY_BROWSABLE));}
     catch(ActivityNotFoundException ex){Toast.makeText(ClubActivity.this,"A browser is required for live posts.",Toast.LENGTH_LONG).show();}
    }
    return true;
   }
  });
  try{
   origin=read("base.txt").trim();
   web.loadDataWithBaseURL("https://offline.luxorstem.invalid/",read("index.html"),"text/html","UTF-8",null);
  }catch(IOException ex){Toast.makeText(this,"Club library could not load",Toast.LENGTH_LONG).show();}
 }
 @Override protected void onPause(){web.onPause();super.onPause();}
 @Override protected void onResume(){super.onResume();web.onResume();}
 @Override protected void onDestroy(){web.destroy();super.onDestroy();}
}
