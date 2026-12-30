package eg.luxorstem.clubs;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;

public final class ClubActivity extends Activity {
 private static final int PICK=21,SAVE=22;
 private static final int INK=0xff080a1c;
 private FrameLayout root;
 private WebView school, link;
 private LinearLayout panel;
 private ProgressBar progress;
 private View movie;
 private WebChromeClient.CustomViewCallback movieDone;
 private ValueCallback<Uri[]> selection;
 private String origin, pendingFile;
 private boolean offline;

 private String read(String name) throws IOException {
  try(InputStream stream=getAssets().open(name);ByteArrayOutputStream out=new ByteArrayOutputStream()){
   byte[] buf=new byte[8192];int n;
   while((n=stream.read(buf))!=-1)out.write(buf,0,n);
   return out.toString("UTF-8").trim();
  }
 }
 private void toast(String message){Toast.makeText(this,message,Toast.LENGTH_SHORT).show();}
 private boolean ours(Uri uri){return uri!=null && origin!=null && uri.toString().startsWith(origin+"/");}
 private boolean https(Uri uri){return "https".equals(uri.getScheme())&&uri.getHost()!=null&&uri.getUserInfo()==null;}
 private void library(){
  if(offline)return;
  offline=true;
  try{school.loadDataWithBaseURL("https://offline.luxorstem.invalid/",read("index.html"),"text/html","UTF-8",null);}
  catch(IOException bad){toast("Offline library is unavailable");}
 }
 private WebView view(){
  WebView w=new WebView(this);
  w.setBackgroundColor(INK);
  WebSettings s=w.getSettings();
  s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false);s.setAllowContentAccess(false);
  s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  s.setJavaScriptCanOpenWindowsAutomatically(false);
  s.setSupportMultipleWindows(false);
  s.setUserAgentString(s.getUserAgentString()+" LuxorSTEM/2");
  CookieManager.getInstance().setAcceptThirdPartyCookies(w,false);
  return w;
 }
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  root=new FrameLayout(this);root.setBackgroundColor(INK);
  root.setOnApplyWindowInsetsListener((v,i)->{
   if(Build.VERSION.SDK_INT>=35){
    android.graphics.Insets b=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
    v.setPadding(b.left,b.top,b.right,b.bottom);
   }
   return i;
  });

  setContentView(root);
  school=view();root.addView(school);
  progress=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);
  progress.setProgressTintList(android.content.res.ColorStateList.valueOf(0xffac88ff));
  root.addView(progress,new FrameLayout.LayoutParams(-1,(int)(4*getResources().getDisplayMetrics().density),Gravity.TOP));
  school.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
    Uri u=r.getUrl();
    if(!r.isForMainFrame())return !https(u);
    if(!https(u))return true;
    if(!ours(u)){
     if(r.hasGesture())openLink(u);
     return true;
    }
    if("/__offline".equals(u.getPath())){library();return true;}
    offline=false;return false;
   }
   @Override public void onPageStarted(WebView w,String u,android.graphics.Bitmap icon){
    if(ours(Uri.parse(u)))offline=false;
   }
   @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError e){
    if(r.isForMainFrame()&&ours(r.getUrl()))library();
   }
   @Override public void onReceivedHttpError(WebView v,WebResourceRequest r,WebResourceResponse resp){
    if(r.isForMainFrame()&&resp.getStatusCode()>=500)library();
   }
   @Override public void onPageFinished(WebView v,String url){CookieManager.getInstance().flush();}
  });
  school.setWebChromeClient(new WebChromeClient(){
   @Override public void onProgressChanged(WebView w,int percent){progress.setProgress(percent);progress.setVisibility(percent>=100?View.GONE:View.VISIBLE);}
   @Override public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> callback,FileChooserParams p){
    if(w.getUrl()==null||!ours(Uri.parse(w.getUrl())))return false;
    if(selection!=null)selection.onReceiveValue(null);
    selection=callback;
    Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
    String[] types=p.getAcceptTypes();
    if(types!=null&&types.length>0&&types[0].contains("/"))pick.putExtra(Intent.EXTRA_MIME_TYPES,types);
    try{startActivityForResult(pick,PICK);}
    catch(Exception err){callback.onReceiveValue(null);selection=null;toast("No file picker available");}
    return true;
   }
   @Override public void onShowCustomView(View v,CustomViewCallback cb){
    if(movie!=null){cb.onCustomViewHidden();return;}
    movie=v;movieDone=cb;root.addView(v,new FrameLayout.LayoutParams(-1,-1));school.setVisibility(View.INVISIBLE);
   }
   @Override public void onHideCustomView(){endMovie();}
  });
  school.setDownloadListener((url,agent,disposition,mime,size)->{
   Uri u=Uri.parse(url);
   if(!ours(u)||pendingFile!=null||!(u.getPath().startsWith("/examples/")||("/api".equals(u.getPath())&&u.getQueryParameter("resource")!=null)))return;
   pendingFile=url;
   String name=URLUtil.guessFileName(url,disposition,mime);
   if(disposition!=null&&disposition.contains("UTF-8''"))name=Uri.decode(disposition.split("UTF-8''",2)[1]);
   Intent pick=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime==null?"application/octet-stream":mime).putExtra(Intent.EXTRA_TITLE,name.replace('/','_'));
   try{startActivityForResult(pick,SAVE);}catch(Exception e){pendingFile=null;toast("No file picker available");}
  });
  try{origin=read("base.txt");school.loadUrl(origin+"/?app=android");}catch(IOException e){library();}
 }
 // Keep linked HTTPS documents separate from the school view and its upload controls.
 private void openLink(Uri uri){
  panel=new LinearLayout(this);panel.setOrientation(LinearLayout.VERTICAL);panel.setBackgroundColor(INK);
  Button back=new Button(this);back.setTextColor(Color.WHITE);back.setBackgroundColor(0xff342561);back.setAllCaps(false);
  back.setText("‹  Luxor STEM     ·     "+uri.getHost());back.setOnClickListener(v->closeLink());
  panel.addView(back,new LinearLayout.LayoutParams(-1,-2));
  link=view();panel.addView(link,new LinearLayout.LayoutParams(-1,0,1));
  link.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return !https(r.getUrl());}
   @Override public void onPageStarted(WebView v,String url,android.graphics.Bitmap icon){back.setText("‹  Luxor STEM     ·     "+Uri.parse(url).getHost());}
  });
  root.addView(panel);link.loadUrl(uri.toString());
 }
 private void closeLink(){if(link!=null){root.removeView(panel);panel.removeView(link);link.destroy();link=null;panel=null;}}
 private void endMovie(){
  if(movie==null)return;
  root.removeView(movie);movie=null;school.setVisibility(View.VISIBLE);
  WebChromeClient.CustomViewCallback cb=movieDone;movieDone=null;cb.onCustomViewHidden();
 }
 @Override protected void onActivityResult(int code,int result,Intent data){
  super.onActivityResult(code,result,data);
  Uri picked=result==RESULT_OK&&data!=null?data.getData():null;
  if(picked!=null&&!"content".equals(picked.getScheme()))picked=null;
  if(code==PICK&&selection!=null){selection.onReceiveValue(picked==null?null:new Uri[]{picked});selection=null;}
  if(code==SAVE&&pendingFile!=null){
   final String url=pendingFile;pendingFile=null;final Uri destination=picked;
   if(destination==null)return;
   new Thread(()->{
    HttpsURLConnection c=null;
    try{
     c=(HttpsURLConnection)new URL(url).openConnection();c.setInstanceFollowRedirects(false);
     c.setConnectTimeout(12000);c.setReadTimeout(30000);
     if(c.getResponseCode()!=200)throw new IOException();
     try(InputStream in=c.getInputStream();OutputStream out=getContentResolver().openOutputStream(destination,"w")){
      byte[] b=new byte[16384];int n;while((n=in.read(b))!=-1)out.write(b,0,n);
     }
     runOnUiThread(()->toast("File saved"));
    }catch(Exception e){runOnUiThread(()->toast("Download failed. Please retry."));}
    finally{if(c!=null)c.disconnect();}
   }).start();
  }
 }
 @Override public void onBackPressed(){
  if(movie!=null){endMovie();return;}
  if(link!=null){if(link.canGoBack())link.goBack();else closeLink();return;}
  school.evaluateJavascript("(()=>{let d=document.querySelector('dialog[open]');if(d){d.querySelector('button')?.click();return true}return false})()",v->{
   if(!"true".equals(v)){if(school.canGoBack())school.goBack();else finish();}
  });
 }
 @Override protected void onPause(){if(link!=null)link.onPause();school.onPause();CookieManager.getInstance().flush();super.onPause();}
 @Override protected void onResume(){super.onResume();school.onResume();if(link!=null)link.onResume();}
 @Override protected void onDestroy(){closeLink();if(selection!=null)selection.onReceiveValue(null);root.removeAllViews();school.destroy();super.onDestroy();}
}
