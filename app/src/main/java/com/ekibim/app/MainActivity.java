package com.ekibim.app;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebViewAssetLoader;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

public class MainActivity extends Activity {
    private static final int REQ_LOC = 42;
    private static final String ORIGIN_HOST = "appassets.androidplatform.net";
    private WebView web;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final List<String> waitingForPermission = new ArrayList<>();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        setContentView(web);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);

        web.addJavascriptInterface(new Bridge(), "EkibimNative");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                return loader.shouldInterceptRequest(req.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                String h = u.getHost();
                // Uygulamanın kendi sayfaları ve Firebase/reCAPTCHA doğrulama sayfaları içeride açılır
                if (h != null && (h.equals(ORIGIN_HOST) || h.endsWith("firebaseapp.com") || h.endsWith("google.com") || h.endsWith("gstatic.com"))) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) {}
                return true;
            }
        });

        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl("https://" + ORIGIN_HOST + "/assets/index.html");
    }

    /** Sayfadaki JavaScript'in çağırdığı köprü. Sadece uygulamanın kendi sayfası kullanabilir. */
    private class Bridge {
        @JavascriptInterface
        public void getLocation(final String id) {
            main.post(() -> {
                String url = web.getUrl();
                if (url == null || !Uri.parse(url).getHost().equals(ORIGIN_HOST)) return;
                if (hasPermission()) fetchLocation(id);
                else {
                    waitingForPermission.add(id);
                    if (waitingForPermission.size() == 1) {
                        requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, REQ_LOC);
                    }
                }
            });
        }

        @JavascriptInterface
        public boolean hasLocationPermission() { return hasPermission(); }
    }

    private boolean hasPermission() {
        return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        super.onRequestPermissionsResult(code, perms, results);
        if (code != REQ_LOC) return;
        List<String> ids = new ArrayList<>(waitingForPermission);
        waitingForPermission.clear();
        for (String id : ids) {
            if (hasPermission()) fetchLocation(id);
            else reply(id, "{\"error\":\"denied\"}");
        }
    }

    @SuppressWarnings({"MissingPermission", "deprecation"})
    private void fetchLocation(final String id) {
        final LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        boolean gps = lm.isProviderEnabled(LocationManager.GPS_PROVIDER);
        boolean net = lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER);
        if (!gps && !net) { reply(id, "{\"error\":\"off\"}"); return; }
        final String provider = gps ? LocationManager.GPS_PROVIDER : LocationManager.NETWORK_PROVIDER;
        final boolean[] done = {false};

        // 20 saniyede tam konum gelmezse, ağ konumu ya da son bilinen konum (2 dk'dan yeni) denenir
        final Runnable timeout = () -> {
            if (done[0]) return;
            done[0] = true;
            Location last = null;
            try { last = lm.getLastKnownLocation(provider); } catch (Exception ignored) {}
            if (last != null && System.currentTimeMillis() - last.getTime() < 120000) reply(id, toJson(last));
            else reply(id, "{\"error\":\"timeout\"}");
        };
        main.postDelayed(timeout, 20000);

        if (Build.VERSION.SDK_INT >= 30) {
            lm.getCurrentLocation(provider, null, getMainExecutor(), loc -> {
                if (done[0]) return;
                if (loc == null) { main.removeCallbacks(timeout); timeout.run(); return; }
                done[0] = true; main.removeCallbacks(timeout);
                reply(id, toJson(loc));
            });
        } else {
            lm.requestSingleUpdate(provider, new LocationListener() {
                @Override public void onLocationChanged(Location loc) {
                    if (done[0]) return;
                    done[0] = true; main.removeCallbacks(timeout);
                    reply(id, toJson(loc));
                }
                @Override public void onStatusChanged(String p, int st, Bundle b) {}
                @Override public void onProviderEnabled(String p) {}
                @Override public void onProviderDisabled(String p) {}
            }, Looper.getMainLooper());
        }
    }

    @SuppressWarnings("deprecation")
    private String toJson(Location l) {
        try {
            boolean mock = Build.VERSION.SDK_INT >= 31 ? l.isMock() : l.isFromMockProvider();
            JSONObject o = new JSONObject();
            o.put("lat", l.getLatitude());
            o.put("lng", l.getLongitude());
            o.put("accuracy", l.hasAccuracy() ? l.getAccuracy() : 9999);
            o.put("mock", mock);
            o.put("time", l.getTime());
            return o.toString();
        } catch (Exception e) {
            return "{\"error\":\"timeout\"}";
        }
    }

    private void reply(String id, String json) {
        main.post(() -> web.evaluateJavascript("window.__loc && window.__loc(" + JSONObject.quote(id) + "," + JSONObject.quote(json) + ")", null));
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript("window.onAndroidBack ? window.onAndroidBack() : false", value -> {
            if (!"true".equals(value)) finish();
        });
    }
}
