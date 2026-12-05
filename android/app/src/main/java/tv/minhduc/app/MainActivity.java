package tv.minhduc.app;

import android.app.Activity;
import android.app.UiModeManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

/**
 * App Minh Đức cho Fire TV / Android TV / điện thoại Android.
 * Mở trang web Minh Đức trong WebView; trang tự bật giao diện điều khiển bằng remote
 * khi thấy chuỗi "MinhDucTV" trong User-Agent.
 */
public class MainActivity extends Activity {

    private static final String HOME = "https://sdboy4452caidau.github.io/minhductv/";
    private static final String SITE_HOST = "sdboy4452caidau.github.io";

    private WebView web;
    private FrameLayout root;
    private View customView;
    private WebChromeClient.CustomViewCallback customCallback;
    private boolean isTv;
    private WebChromeClient chrome;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().setFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN, WindowManager.LayoutParams.FLAG_FULLSCREEN);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        isTv = detectTv();

        root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#0A0B10"));
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0A0B10"));
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setUserAgentString(s.getUserAgentString() + (isTv ? " MinhDucTV/1.0" : " MinhDucApp/1.0"));
        if (Build.VERSION.SDK_INT >= 21) {
            CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
        }
        CookieManager.getInstance().setAcceptCookie(true);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return openOutside(request.getUrl());
            }

            @SuppressWarnings("deprecation")
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return openOutside(Uri.parse(url));
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) showOffline();
            }
        });

        chrome = new WebChromeClient() {
            // Nút toàn màn hình của YouTube (khi dùng trên điện thoại)
            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                if (customView != null) { callback.onCustomViewHidden(); return; }
                customView = view;
                customCallback = callback;
                root.addView(view, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
                web.setVisibility(View.GONE);
            }

            @Override
            public void onHideCustomView() {
                if (customView == null) return;
                root.removeView(customView);
                customView = null;
                web.setVisibility(View.VISIBLE);
                if (customCallback != null) customCallback.onCustomViewHidden();
                customCallback = null;
                web.requestFocus();
            }
        };
        web.setWebChromeClient(chrome);

        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl(HOME);
        web.requestFocus();
    }

    private boolean detectTv() {
        UiModeManager ui = (UiModeManager) getSystemService(Context.UI_MODE_SERVICE);
        boolean tvMode = ui != null && ui.getCurrentModeType() == Configuration.UI_MODE_TYPE_TELEVISION;
        boolean fireTv = getPackageManager().hasSystemFeature("amazon.hardware.fire_tv");
        boolean leanback = getPackageManager().hasSystemFeature("android.software.leanback");
        return tvMode || fireTv || leanback;
    }

    /** Trang Minh Đức và trình phát YouTube mở trong app; link khác (GitHub, YouTube…) mở bằng app ngoài nếu có. */
    private boolean openOutside(Uri uri) {
        String host = uri.getHost() == null ? "" : uri.getHost();
        if (host.equals(SITE_HOST) || host.endsWith("youtube-nocookie.com") || host.endsWith("googlevideo.com")
                || uri.toString().startsWith("https://www.youtube.com/embed")) return false;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (ActivityNotFoundException e) {
            return false; // không có app nào mở được: mở luôn trong app
        }
        return true;
    }

    private void showOffline() {
        String html = "<html><body style='margin:0;background:#0A0B10;color:#EEF1F8;font-family:sans-serif;display:flex;"
                + "align-items:center;justify-content:center;height:100vh;text-align:center'><div>"
                + "<h1 style='font-size:32px'>Không có kết nối mạng</h1>"
                + "<p style='font-size:20px;color:#98A0B3'>Kiểm tra Wi-Fi rồi bấm OK để thử lại.</p>"
                + "<button autofocus onclick=\"location.href='" + HOME + "'\" style='font-size:22px;padding:14px 28px;"
                + "border-radius:12px;border:0;background:#5B8CFF;color:#0A0B10;font-weight:700'>Thử lại</button>"
                + "</div></body></html>";
        web.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
    }

    /** Nút media trên remote: chuyển cho trang (MDTV.key). */
    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (event.getAction() == KeyEvent.ACTION_DOWN && customView == null) {
            String key = null;
            switch (event.getKeyCode()) {
                case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE: key = "MediaPlayPause"; break;
                case KeyEvent.KEYCODE_MEDIA_PLAY: key = "MediaPlay"; break;
                case KeyEvent.KEYCODE_MEDIA_PAUSE: key = "MediaPause"; break;
                case KeyEvent.KEYCODE_MEDIA_FAST_FORWARD: key = "MediaFastForward"; break;
                case KeyEvent.KEYCODE_MEDIA_REWIND: key = "MediaRewind"; break;
                case KeyEvent.KEYCODE_MENU: key = "ContextMenu"; break;
                default: break;
            }
            if (key != null) {
                web.evaluateJavascript("window.MDTV && MDTV.key('" + key + "')", null);
                return true;
            }
        }
        return super.dispatchKeyEvent(event);
    }

    /** Nút Back: thoát trình phát / quay lại trang trước; ở trang chủ thì thoát app. */
    @Override
    public void onBackPressed() {
        if (customView != null) {
            chrome.onHideCustomView();
            return;
        }
        web.evaluateJavascript("window.MDTV ? MDTV.back() : false", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String handled) {
                if ("true".equals(handled)) return;
                if (web.canGoBack()) web.goBack();
                else finish();
            }
        });
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    @Override
    protected void onPause() {
        // Lưu vị trí đang xem trước khi app vào nền
        web.evaluateJavascript("window.MDTV && MDTV.saveNow && MDTV.saveNow()", null);
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.destroy();
        }
        super.onDestroy();
    }
}
