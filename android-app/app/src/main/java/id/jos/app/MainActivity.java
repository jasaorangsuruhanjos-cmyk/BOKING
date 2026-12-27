package id.jos.app;

import android.app.Activity;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.os.Build;
import android.provider.Settings;
import android.Manifest;
import android.Manifest;
import android.content.pm.PackageManager;
import android.webkit.GeolocationPermissions;
import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebResourceRequest;
import android.webkit.ValueCallback;
import android.webkit.JavascriptInterface;
import org.json.JSONObject;
import android.content.Intent;
import android.net.Uri;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.LayerDrawable;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.util.Base64;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import com.google.firebase.messaging.FirebaseMessaging;

public class MainActivity extends Activity {
    private static final int FILE_CHOOSER_REQUEST = 501;
    private static final int GEOLOCATION_REQUEST = 502;
    private static final int NOTIFICATION_PERMISSION_REQUEST = 503;
    private String pendingPushUrl = null;
    private GeolocationPermissions.Callback pendingGeoCallback;
    private String pendingGeoOrigin;
    private static final String HOME = "https://jasaorangsuruhan.my.id/";
    private WebView webView;
    private ValueCallback<Uri[]> uploadCallback;

    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        createCustomerNotificationChannel();
        requestCustomerNotificationPermission();
        FirebaseMessaging.getInstance().getToken().addOnSuccessListener(token ->
            getSharedPreferences("jos_customer_fcm", MODE_PRIVATE).edit().putString("fcm_token", token).apply());
        getWindow().setStatusBarColor(Color.rgb(7, 59, 53));
        getWindow().setNavigationBarColor(Color.rgb(241, 241, 241));
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.WHITE);

        webView = new WebView(this);
        webView.setBackgroundColor(Color.WHITE);
        webView.setVisibility(View.INVISIBLE);
        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setGeolocationEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setSupportMultipleWindows(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        webView.addJavascriptInterface(new JosAndroidBridge(), "JosAndroid");
        pendingPushUrl = getIntent() == null ? null : getIntent().getStringExtra("jos_push_url");

        webView.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView view, String url) {
                // APK-only splash replacement: read the bundled image natively and
                // inject it as a data URI so WebView does not depend on file URL access.
                final String josSplashData = getSplashDataUri();
                if (pendingPushUrl != null && pendingPushUrl.startsWith("/")) {
                    final String target = pendingPushUrl;
                    pendingPushUrl = null;
                    view.postDelayed(() -> view.evaluateJavascript("window.location.href=" + JSONObject.quote(HOME.substring(0, HOME.length()-1) + target) + ";", null), 700);
                }
                view.evaluateJavascript("(function(){"
                    + "var s=document.getElementById('josLaunchSplash');if(!s)return;"
                    + "s.style.setProperty('background','#ffffff','important');"
                    + "s.style.setProperty('background-image','none','important');"
                    + "s.style.setProperty('perspective','none','important');"
                    + "var img=s.querySelector('img');if(img){"
                    + "img.src=" + JSONObject.quote(josSplashData) + ";"
                    + "img.alt='JOS - Jasa Orang Suruhan';"
                    + "img.style.setProperty('display','block','important');"
                    + "img.style.setProperty('width','min(90vw,680px)','important');"
                    + "img.style.setProperty('height','auto','important');"
                    + "img.style.setProperty('max-height','46vh','important');"
                    + "img.style.setProperty('object-fit','contain','important');"
                    + "img.style.setProperty('object-position','center','important');"
                    + "img.style.setProperty('border-radius','0','important');"
                    + "img.style.setProperty('background','transparent','important');"
                    + "img.style.setProperty('box-shadow','none','important');"
                    + "img.style.setProperty('transform','none','important');"
                    + "img.style.setProperty('transition','none','important');"
                    + "}"
                    + "})();", new ValueCallback<String>() {
                        @Override public void onReceiveValue(String value) {
                            // Reveal the WebView only after the old web splash has been
                            // replaced by the new bundled 3D logo. Prevents a double splash.
                            view.setVisibility(View.VISIBLE);
                        }
                    });
                // Hide the website's PWA-install banner only inside this native APK.
                view.evaluateJavascript("(function(){"
                    + "var hideJosInstall=function(){"
                    + "document.querySelectorAll('body *').forEach(function(el){"
                    + "if(el.children.length===0 && /Pasang Aplikasi JOS|Akses layanan JOS lebih cepat langsung dari layar utama|Cara Instal/i.test(el.textContent||'')){"
                    + "var p=el; for(var i=0;i<6 && p && p!==document.body;i++){"
                    + "var r=p.getBoundingClientRect();"
                    + "if(r.width>window.innerWidth*0.60 && r.height>35){p.style.setProperty('display','none','important');break;}"
                    + "p=p.parentElement;}"
                    + "}"
                    + "});};"
                    + "window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();},true);"
                    + "hideJosInstall();"
                    + "new MutationObserver(hideJosInstall).observe(document.documentElement,{childList:true,subtree:true});"
                    + "})();", null);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handleUrl(request.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleUrl(Uri.parse(url));
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override public void onGeolocationPermissionsShowPrompt(String origin,
                    GeolocationPermissions.Callback callback) {
                Uri requestedOrigin = Uri.parse(origin);
                String host = requestedOrigin.getHost() == null ? "" : requestedOrigin.getHost().toLowerCase();
                boolean trustedOrigin = "https".equals(requestedOrigin.getScheme())
                    && (host.equals("jasaorangsuruhan.my.id") || host.equals("www.jasaorangsuruhan.my.id"));
                if (!trustedOrigin) {
                    callback.invoke(origin, false, false);
                    return;
                }
                boolean fineGranted = checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)
                    == PackageManager.PERMISSION_GRANTED;
                boolean coarseGranted = checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)
                    == PackageManager.PERMISSION_GRANTED;
                if (fineGranted || coarseGranted) {
                    callback.invoke(origin, true, false);
                    return;
                }
                pendingGeoOrigin = origin;
                pendingGeoCallback = callback;
                requestPermissions(new String[] {
                    Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION
                }, GEOLOCATION_REQUEST);
            }

            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                    FileChooserParams params) {
                if (uploadCallback != null) uploadCallback.onReceiveValue(null);
                uploadCallback = callback;
                Intent intent = params.createIntent();
                try {
                    startActivityForResult(intent, FILE_CHOOSER_REQUEST);
                    return true;
                } catch (Exception e) {
                    uploadCallback = null;
                    return false;
                }
            }
        });

        root.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);

        if (savedInstanceState == null) webView.loadUrl(HOME);
        else {
            webView.restoreState(savedInstanceState);
            if (webView.getUrl() == null) webView.loadUrl(HOME);
        }
    }



    private void createCustomerNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                JosFirebaseMessagingService.CHANNEL_ID, "Notifikasi JOS", NotificationManager.IMPORTANCE_HIGH);
            channel.setDescription("Notifikasi pesanan dan pesan dari JOS");
            channel.enableVibration(true);
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) manager.createNotificationChannel(channel);
        }
    }

    private void requestCustomerNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIFICATION_PERMISSION_REQUEST);
        }
    }

    private String getSplashDataUri() {
        try (InputStream in = getAssets().open("jos_splash_3d.webp");
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            int count;
            while ((count = in.read(buffer)) != -1) out.write(buffer, 0, count);
            return "data:image/webp;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
        } catch (Exception e) {
            return "";
        }
    }


    private class JosAndroidBridge {
        @JavascriptInterface
        public String getFcmToken() {
            return getSharedPreferences("jos_customer_fcm", MODE_PRIVATE).getString("fcm_token", "");
        }

        @JavascriptInterface
        public void openChat() {
            runOnUiThread(() -> {
                if (webView != null) {
                    // Keep the same WebView browsing context so the website can
                    // transfer the active Supabase session before navigating to chat.
                    webView.evaluateJavascript(
                        "(function(){if(window.josOpenChatFromNative){window.josOpenChatFromNative();}"
                        + "else{window.location.href='" + HOME + "chat.html';}})();",
                        null
                    );
                }
            });
        }

        @JavascriptInterface
        public void openGoogleAuth(String url) {
            try {
                Uri target = Uri.parse(url);
                String host = target.getHost() == null ? "" : target.getHost().toLowerCase();
                if (!"https".equals(target.getScheme()) || !host.endsWith(".supabase.co")) return;
                runOnUiThread(() -> {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, target)); }
                    catch (Exception ignored) {}
                });
            } catch (Exception ignored) {}
        }
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String pushUrl = intent == null ? null : intent.getStringExtra("jos_push_url");
        if (pushUrl != null && pushUrl.startsWith("/") && webView != null) {
            webView.post(() -> webView.evaluateJavascript("window.location.href=" + JSONObject.quote(HOME.substring(0, HOME.length()-1) + pushUrl) + ";", null));
        }
        Uri callback = intent == null ? null : intent.getData();
        if (callback != null && "josapp".equals(callback.getScheme())
                && "auth".equals(callback.getHost()) && "/callback".equals(callback.getPath())) {
            final String callbackUrl = callback.toString();
            if (webView != null) {
                webView.post(() -> webView.evaluateJavascript(
                    "if(window.josHandleNativeGoogleCallback){window.josHandleNativeGoogleCallback("
                    + JSONObject.quote(callbackUrl) + ");}", null));
            }
        }
    }

    private boolean handleUrl(Uri uri) {
        String scheme = uri.getScheme() == null ? "" : uri.getScheme();
        if ("http".equals(scheme) || "https".equals(scheme)) {
            String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase();
            if (host.equals("jasaorangsuruhan.my.id")
                    || host.equals("www.jasaorangsuruhan.my.id")
                    || host.endsWith(".supabase.co")) return false;
            try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (Exception ignored) {}
            return true;
        }
        try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (Exception ignored) {}
        return true;
    }

    @Override public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == GEOLOCATION_REQUEST && pendingGeoCallback != null) {
            boolean granted = checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)
                    == PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)
                    == PackageManager.PERMISSION_GRANTED;
            pendingGeoCallback.invoke(pendingGeoOrigin, granted, false);
            pendingGeoCallback = null;
            pendingGeoOrigin = null;
        }
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST && uploadCallback != null) {
            Uri[] result = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            uploadCallback.onReceiveValue(result);
            uploadCallback = null;
        }
    }

    @Override protected void onSaveInstanceState(Bundle outState) {
        if (webView != null) webView.saveState(outState);
        super.onSaveInstanceState(outState);
    }

    private boolean isJosHomePage() {
        if (webView == null || webView.getUrl() == null) return true;
        try {
            Uri current = Uri.parse(webView.getUrl());
            String host = current.getHost() == null ? "" : current.getHost().toLowerCase();
            String path = current.getPath() == null ? "" : current.getPath();
            boolean josHomeHost = host.equals("jasaorangsuruhan.my.id")
                    || host.equals("www.jasaorangsuruhan.my.id");
            return josHomeHost && (path.isEmpty() || path.equals("/") || path.equals("/index.html"));
        } catch (Exception ignored) {
            return false;
        }
    }

    @Override public void onBackPressed() {
        // At the JOS Beranda screen, the Android Back button should exit the APK,
        // not walk through old WebView redirects or page history.
        if (isJosHomePage()) {
            finish();
            return;
        }
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            finish();
        }
    }

    @Override protected void onDestroy() {
        if (uploadCallback != null) uploadCallback.onReceiveValue(null);
        if (webView != null) { webView.destroy(); webView = null; }
        super.onDestroy();
    }
}
