package industrial.einhorn.gf.shankphone;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;

/**
 * GF's SHANKPHONE: one Activity, one WebView, and the page packed in the app (scripts/shankphone_web.sh). After SHANKPIT's
 * android-netkit/MainActivity.java, without what a game does not need: no sockets, no sign-in, no other origin at all. The page is served from an
 * address that exists only in here, so fetch() and WebAssembly work as they do in a browser, and every other address is refused.
 */
public class MainActivity extends Activity {
    private static final String TAG = "shankphone-gf";
    private static final String ORIGIN = "https://gf.local";

    private WebView web;

    // The page's code is PARENA, compiled to wasm and to generated JavaScript, and nothing but the packaged page is ever loaded.
    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WindowManager.LayoutParams lp = getWindow().getAttributes();
        if (Build.VERSION.SDK_INT >= 28) lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        getWindow().setAttributes(lp);

        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.sky));
        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);                   // the few settings: look speed, which hand, the buzz
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Shell(this, web), "GfShell");
        web.setWebViewClient(new Page());
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        setContentView(web);
        web.requestFocus();                              // a keyboard or a mouse goes straight to the page
        web.loadUrl(ORIGIN + "/index.html");

        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
    }

    /** The page says what Back does: it closes a sheet or pauses the game. If there was nothing to do, the app closes. */
    private void back() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("(window.gfBack && window.gfBack())", handled -> { if (!"true".equals(handled)) finish(); });
    }

    /** Android 12 and older. */
    @Deprecated
    @Override
    public void onBackPressed() { back(); }

    /** Nothing on the screen but the game; a swipe from the edge brings the bars back for a moment. */
    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) fullScreen();
    }

    private void fullScreen() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars != null) {
                bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                bars.hide(WindowInsets.Type.systemBars());
            }
        } else {
            fullScreenBefore30();
        }
    }

    @SuppressWarnings("deprecation")
    private void fullScreenBefore30() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override protected void onPause() { if (web != null) web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) { web.onResume(); web.requestFocus(); } }

    @Override
    protected void onDestroy() {
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }

    /** Hands the packaged page to the WebView. Nothing is ever fetched from a network. */
    private static final class Page extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) { return true; }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (url == null || !ORIGIN.equals(url.getScheme() + "://" + url.getHost())) return status(403, "Forbidden");
            String path = url.getPath();
            if (path == null || path.isEmpty() || "/".equals(path)) path = "/index.html";
            path = path.substring(1);
            if (path.contains("..")) return status(404, "Not Found");
            try {
                InputStream in = view.getContext().getAssets().open(path);
                String type = typeOf(path);
                HashMap<String, String> headers = new HashMap<>();
                headers.put("Cache-Control", "no-store");
                headers.put("Content-Security-Policy", "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; font-src 'self'; img-src 'self'; "
                        + "connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
                return new WebResourceResponse(type, type.startsWith("text/") ? "utf-8" : null, 200, "OK", headers, in);
            } catch (IOException e) {
                Log.w(TAG, "not in the app: " + path);
                return status(404, "Not Found");
            }
        }

        private static WebResourceResponse status(int code, String text) {
            return new WebResourceResponse("text/plain", "utf-8", code, text, new HashMap<>(), new ByteArrayInputStream(text.getBytes(StandardCharsets.UTF_8)));
        }

        private static String typeOf(String path) {
            String p = path.toLowerCase(Locale.ROOT);
            if (p.endsWith(".html")) return "text/html";
            if (p.endsWith(".js")) return "text/javascript";
            if (p.endsWith(".css")) return "text/css";
            if (p.endsWith(".wasm")) return "application/wasm";
            if (p.endsWith(".svg")) return "image/svg+xml";
            if (p.endsWith(".woff2")) return "font/woff2";
            return "text/plain";
        }
    }
}
