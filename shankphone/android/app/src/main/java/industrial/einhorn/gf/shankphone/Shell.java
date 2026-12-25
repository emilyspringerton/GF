package industrial.einhorn.gf.shankphone;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.pm.ActivityInfo;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;

/** What the page asks of the app (window.GfShell). Two things a page cannot do by itself. Called on the WebView's own thread, done on the app's. */
final class Shell {
    private final Activity app;
    private final View view;

    Shell(Activity app, View view) {
        this.app = app;
        this.view = view;
    }

    /** 1: a game is on -- sideways, and the screen stays awake. 0: whichever way it is held. */
    @SuppressLint("SourceLockedOrientationActivity")
    @JavascriptInterface
    public void play(final int on) {
        app.runOnUiThread(() -> {
            app.setRequestedOrientation(on != 0 ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
            if (on != 0) app.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else app.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        });
    }

    /** A short buzz: the raptor has hold of something. */
    @JavascriptInterface
    public void tap(final int strength) {
        app.runOnUiThread(() -> view.performHapticFeedback(strength > 1 ? HapticFeedbackConstants.LONG_PRESS : HapticFeedbackConstants.VIRTUAL_KEY));
    }
}
