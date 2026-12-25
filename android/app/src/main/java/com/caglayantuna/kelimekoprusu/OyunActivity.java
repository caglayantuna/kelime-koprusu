package com.caglayantuna.kelimekoprusu;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.IOException;

/** Uygulama paketindeki site dosyalarını gösterir. İnternet izni yoktur. */
public class OyunActivity extends Activity {
    // Sabit bir https kökeni, localStorage'ın (ilerleme) kalıcı olmasını sağlar.
    private static final String KOK = "https://kelimekoprusu.invalid/";
    private WebView web;

    @Override
    protected void onCreate(Bundle durum) {
        super.onCreate(durum);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.zemin));
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.addJavascriptInterface(new Kopru(), "KopruAndroid");
        web.setWebViewClient(new PaketDosyalari());

        FrameLayout cerceve = new FrameLayout(this);
        cerceve.setBackgroundColor(getColor(R.color.zemin));
        cerceve.addView(web);
        if (Build.VERSION.SDK_INT >= 30) {
            // Android 15+ kenardan kenara çizer; oyun durum çubuğunun altında kalmasın
            getWindow().setDecorFitsSystemWindows(false);
            cerceve.setOnApplyWindowInsetsListener((View v, WindowInsets w) -> {
                Insets i = w.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(cerceve);
        web.loadUrl(KOK + "index.html");
    }

    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

    private class Kopru {
        @JavascriptInterface
        public void paylas(String metin) {
            Intent gonder = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, metin);
            runOnUiThread(() -> startActivity(Intent.createChooser(gonder, null)));
        }
    }

    private class PaketDosyalari extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest istek) {
            String url = istek.getUrl().toString();
            if (!url.startsWith(KOK)) return null;
            String yol = istek.getUrl().getPath().substring(1);
            String tur = yol.endsWith(".html") ? "text/html" : yol.endsWith(".css") ? "text/css"
                    : yol.endsWith(".js") ? "text/javascript" : "image/svg+xml";
            try {
                return new WebResourceResponse(tur, "utf-8", getAssets().open(yol));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Yok", null, null);
            }
        }
    }
}
