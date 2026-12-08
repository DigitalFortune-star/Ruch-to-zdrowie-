package com.digitalfortunestar.zacznijtrening;

import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Locale;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private WebView web;
    private TextToSpeech speech;
    private boolean speechReady;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        speech = new TextToSpeech(this, status -> runOnUiThread(() -> {
            if (speech == null || status != TextToSpeech.SUCCESS) return;
            speechReady = speech.setLanguage(Locale.forLanguageTag("pl-PL")) >= TextToSpeech.LANG_AVAILABLE;
            speech.setSpeechRate(1.1f);
        }));

        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setBlockNetworkLoads(true);
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Voice(), "WorkoutAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !local(request.getUrl()) || !"/index.html".equals(request.getUrl().getPath());
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                String file = url.getPath();
                if (local(url) && file != null) {
                    String mime;
                    switch (file) {
                        case "/index.html": mime = "text/html"; break;
                        case "/style.css": mime = "text/css"; break;
                        case "/app.js":
                        case "/exercises.js": mime = "text/javascript"; break;
                        case "/hero.webp": mime = "image/webp"; break;
                        default: return empty();
                    }
                    try {
                        return new WebResourceResponse(mime, file.endsWith(".webp") ? null : "UTF-8",
                                getAssets().open(file.substring(1)));
                    } catch (IOException ignored) {
                        return empty();
                    }
                }
                return empty();
            }
        });

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(246, 247, 242));
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets bars = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                int keyboard = insets.getInsets(WindowInsets.Type.ime()).bottom;
                view.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, keyboard));
                return insets;
            });
            getWindow().getInsetsController().setSystemBarsAppearance(
                    android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS,
                    android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS);
        }
        web.setKeepScreenOn(true);
        web.loadUrl("https://" + HOST + "/index.html");
    }

    private static boolean local(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost()) &&
                (uri.getPort() == -1 || uri.getPort() == 443);
    }

    private static WebResourceResponse empty() {
        return new WebResourceResponse("text/plain", "UTF-8", new ByteArrayInputStream(new byte[0]));
    }

    private final class Voice {
        @JavascriptInterface public void speak(String text) {
            runOnUiThread(() -> {
                if (speechReady && speech != null) speech.speak(text, TextToSpeech.QUEUE_ADD, null, "workout");
            });
        }

        @JavascriptInterface public void stop() {
            runOnUiThread(() -> {
                if (speech != null) speech.stop();
            });
        }
    }

    @Override protected void onPause() {
        if (speech != null) speech.stop();
        super.onPause();
    }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (speech != null) {
            speech.shutdown();
            speech = null;
        }
        ((FrameLayout) web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }
}
