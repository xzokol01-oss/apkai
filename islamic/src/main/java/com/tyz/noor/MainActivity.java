package com.tyz.noor;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity implements SensorEventListener {
    private static final int REQ_LOCATION = 11, REQ_NOTIF = 12, REQ_FILE = 13;

    private WebView web;
    private final Handler main = new Handler(Looper.getMainLooper());
    private ValueCallback<Uri[]> fileCallback;
    private boolean pendingLocation = false;

    private SensorManager sensors;
    private float[] rotation = new float[9], orient = new float[3], grav, geo;
    private float declination = 0f;
    private int sensorAccuracy = SensorManager.SENSOR_STATUS_UNRELIABLE;
    private long lastHeadingPush = 0;
    private boolean compassOn = false;

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Window w = getWindow();
        w.setStatusBarColor(Color.parseColor("#0B2A21"));
        w.setNavigationBarColor(Color.parseColor("#0B2A21"));
        Notifier.ensureChannels(this);

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0B2A21"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowFileAccessFromFileURLs(true);
        s.setAllowUniversalAccessFromFileURLs(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if ("file".equals(u.getScheme())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException ignored) {}
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                try {
                    Intent i = p.createIntent();
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    startActivityForResult(i, REQ_FILE);
                    return true;
                } catch (Exception e) {
                    fileCallback = null;
                    return false;
                }
            }
        });
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
        sensors = (SensorManager) getSystemService(SENSOR_SERVICE);
    }

    private void js(String code) {
        main.post(() -> { if (web != null) web.evaluateJavascript(code, null); });
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(window.App&&App.back)?App.back():false", v -> {
            if (!"true".equals(v)) moveTaskToBack(true);
        });
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == REQ_FILE && fileCallback != null) {
            fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            fileCallback = null;
            return;
        }
        super.onActivityResult(req, res, data);
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] results) {
        boolean ok = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
        if (req == REQ_LOCATION) {
            if (ok && pendingLocation) fetchLocation();
            else js("window.Native&&Native.onLocationError('denied')");
            pendingLocation = false;
        } else if (req == REQ_NOTIF) {
            js("window.Native&&Native.onNotificationPermission(" + ok + ")");
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (compassOn) registerCompass();
        js("window.Native&&Native.onResume()");
    }

    @Override
    protected void onPause() {
        super.onPause();
        sensors.unregisterListener(this); // save battery; WebView keeps running so audio continues
    }

    // ---------- location ----------
    private boolean hasLocationPermission() {
        return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    @SuppressLint("MissingPermission")
    @SuppressWarnings("deprecation")
    private void fetchLocation() {
        LocationManager lm = (LocationManager) getSystemService(LOCATION_SERVICE);
        if (lm == null) { js("Native.onLocationError('unavailable')"); return; }
        boolean gps = lm.isProviderEnabled(LocationManager.GPS_PROVIDER);
        boolean net = lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER);
        if (!gps && !net) { js("Native.onLocationError('disabled')"); return; }
        Location best = null;
        for (String p : lm.getProviders(true)) {
            try {
                Location l = lm.getLastKnownLocation(p);
                if (l != null && (best == null || l.getTime() > best.getTime())) best = l;
            } catch (Exception ignored) {}
        }
        final Location last = best;
        final boolean[] done = {false};
        LocationListener listener = new LocationListener() {
            @Override public void onLocationChanged(Location l) {
                if (done[0]) return;
                done[0] = true;
                lm.removeUpdates(this);
                sendLocation(l);
            }
            @Override public void onStatusChanged(String p, int s, Bundle e) {}
            @Override public void onProviderEnabled(String p) {}
            @Override public void onProviderDisabled(String p) {}
        };
        try {
            lm.requestLocationUpdates(net ? LocationManager.NETWORK_PROVIDER : LocationManager.GPS_PROVIDER, 0, 0, listener, Looper.getMainLooper());
        } catch (Exception e) {
            if (last != null) { done[0] = true; sendLocation(last); } else js("Native.onLocationError('unavailable')");
            return;
        }
        main.postDelayed(() -> {
            if (done[0]) return;
            done[0] = true;
            lm.removeUpdates(listener);
            if (last != null) sendLocation(last); else js("Native.onLocationError('timeout')");
        }, 20000);
    }

    private void sendLocation(Location l) {
        js("Native.onLocation(" + l.getLatitude() + "," + l.getLongitude() + "," + l.getAccuracy() + ")");
    }

    // ---------- compass ----------
    private void registerCompass() {
        Sensor rv = sensors.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        Sensor acc = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        Sensor mag = sensors.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD);
        if (rv == null && (acc == null || mag == null)) { js("Native.onCompassUnavailable()"); return; }
        if (rv != null) sensors.registerListener(this, rv, SensorManager.SENSOR_DELAY_UI);
        else {
            sensors.registerListener(this, acc, SensorManager.SENSOR_DELAY_UI);
        }
        if (mag != null) sensors.registerListener(this, mag, SensorManager.SENSOR_DELAY_UI);
    }

    @Override
    public void onSensorChanged(SensorEvent e) {
        int type = e.sensor.getType();
        boolean have = false;
        if (type == Sensor.TYPE_ROTATION_VECTOR) {
            SensorManager.getRotationMatrixFromVector(rotation, e.values);
            have = true;
        } else if (type == Sensor.TYPE_ACCELEROMETER) {
            grav = e.values.clone();
        } else if (type == Sensor.TYPE_MAGNETIC_FIELD) {
            geo = e.values.clone();
            if (sensors.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR) == null && grav != null)
                have = SensorManager.getRotationMatrix(rotation, null, grav, geo);
        }
        if (!have) return;
        long now = System.currentTimeMillis();
        if (now - lastHeadingPush < 66) return;
        lastHeadingPush = now;
        SensorManager.getOrientation(rotation, orient);
        double az = Math.toDegrees(orient[0]) + declination;
        az = (az % 360 + 360) % 360;
        js("Native.onHeading(" + Math.round(az * 10) / 10.0 + "," + sensorAccuracy + ")");
    }

    @Override
    public void onAccuracyChanged(Sensor s, int accuracy) {
        if (s.getType() == Sensor.TYPE_MAGNETIC_FIELD || s.getType() == Sensor.TYPE_ROTATION_VECTOR)
            sensorAccuracy = accuracy;
    }

    // ---------- JS bridge ----------
    private class Bridge {
        @JavascriptInterface public String version() { return "1.0.0"; }
        @JavascriptInterface public int sdk() { return Build.VERSION.SDK_INT; }

        @JavascriptInterface public void requestLocation() {
            main.post(() -> {
                if (hasLocationPermission()) fetchLocation();
                else {
                    pendingLocation = true;
                    requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION}, REQ_LOCATION);
                }
            });
        }
        @JavascriptInterface public boolean hasLocation() { return hasLocationPermission(); }

        @JavascriptInterface public void startCompass(double lat, double lng) {
            declination = new GeomagneticField((float) lat, (float) lng, 0f, System.currentTimeMillis()).getDeclination();
            compassOn = true;
            main.post(MainActivity.this::registerCompass);
        }
        @JavascriptInterface public void stopCompass() {
            compassOn = false;
            main.post(() -> sensors.unregisterListener(MainActivity.this));
        }

        @JavascriptInterface public boolean notificationsAllowed() {
            if (Build.VERSION.SDK_INT >= 33)
                return checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
            return true;
        }
        @JavascriptInterface public void requestNotifications() {
            if (Build.VERSION.SDK_INT >= 33)
                main.post(() -> requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIF));
            else js("Native.onNotificationPermission(true)");
        }
        @JavascriptInterface public boolean exactAlarmsAllowed() {
            if (Build.VERSION.SDK_INT < 31) return true;
            AlarmManager am = (AlarmManager) getSystemService(ALARM_SERVICE);
            return am != null && am.canScheduleExactAlarms();
        }
        @JavascriptInterface public void openAppSettings() {
            main.post(() -> {
                Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()));
                try { startActivity(i); } catch (Exception ignored) {}
            });
        }
        @JavascriptInterface public void openBatterySettings() {
            main.post(() -> {
                try { startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); } catch (Exception ignored) {}
            });
        }

        /** json: [{id:int,at:epochMillis,title,body,mode:'adhan'|'beep'|'silent',sound:'',volume:0..1}] */
        @JavascriptInterface public int scheduleAlarms(String json) {
            return Scheduler.replaceAll(MainActivity.this, json);
        }
        @JavascriptInterface public void testAlert(String mode, String sound, float volume) {
            Scheduler.fireNow(MainActivity.this, "تجربة التنبيه", "هذا اختبار لصوت التنبيه", mode, sound, volume);
        }
        @JavascriptInterface public void stopAdhan() {
            stopService(new Intent(MainActivity.this, AdhanService.class));
        }

        @JavascriptInterface public String saveAudio(String name, String base64) {
            try {
                File dir = new File(getFilesDir(), "adhan");
                if (!dir.exists() && !dir.mkdirs()) return "";
                String safe = name.replaceAll("[^A-Za-z0-9._-]", "_");
                File f = new File(dir, safe);
                try (FileOutputStream o = new FileOutputStream(f)) { o.write(Base64.decode(base64, Base64.DEFAULT)); }
                return f.getAbsolutePath();
            } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public boolean deleteAudio(String path) {
            File f = new File(path);
            return f.getAbsolutePath().startsWith(getFilesDir().getAbsolutePath()) && f.delete();
        }

        @JavascriptInterface public void vibrate(int ms) {
            Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
            if (v == null) return;
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE));
            else v.vibrate(ms);
        }
        @JavascriptInterface public void share(String text) {
            main.post(() -> {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_TEXT, text);
                try { startActivity(Intent.createChooser(i, "مشاركة")); } catch (Exception ignored) {}
            });
        }
        @JavascriptInterface public void copy(String text) {
            ClipboardManager cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
            if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("noor", text));
        }
        @JavascriptInterface public void openUrl(String url) {
            main.post(() -> { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception ignored) {} });
        }
        @JavascriptInterface public void setBars(String color) {
            main.post(() -> {
                try {
                    int c = Color.parseColor(color);
                    getWindow().setStatusBarColor(c);
                    getWindow().setNavigationBarColor(c);
                    View d = getWindow().getDecorView();
                    boolean light = (Color.red(c) * 299 + Color.green(c) * 587 + Color.blue(c) * 114) / 1000 > 150;
                    int f = d.getSystemUiVisibility();
                    f = light ? (f | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR) : (f & ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
                    if (Build.VERSION.SDK_INT >= 26)
                        f = light ? (f | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR) : (f & ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
                    d.setSystemUiVisibility(f);
                } catch (Exception ignored) {}
            });
        }

        // ----- offline audio -----
        @JavascriptInterface public long download(String url, String relPath) {
            try {
                File target = new File(getExternalFilesDir(null), relPath);
                File parent = target.getParentFile();
                if (parent != null && !parent.exists()) parent.mkdirs();
                if (target.exists() && target.length() > 0) return 0;
                DownloadManager dm = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
                DownloadManager.Request r = new DownloadManager.Request(Uri.parse(url));
                r.setDestinationInExternalFilesDir(MainActivity.this, null, relPath);
                r.setNotificationVisibility(DownloadManager.Request.VISIBILITY_HIDDEN);
                r.setAllowedOverMetered(true);
                return dm.enqueue(r);
            } catch (Exception e) { return -1; }
        }
        @JavascriptInterface public String localFile(String relPath) {
            File f = new File(getExternalFilesDir(null), relPath);
            return f.exists() && f.length() > 0 ? Uri.fromFile(f).toString() : "";
        }
        @JavascriptInterface public int countFiles(String relDir) {
            File[] l = new File(getExternalFilesDir(null), relDir).listFiles();
            int n = 0;
            if (l != null) for (File f : l) if (f.isFile() && f.length() > 0) n++;
            return n;
        }
        @JavascriptInterface public boolean deleteDir(String relDir) {
            return deleteRec(new File(getExternalFilesDir(null), relDir));
        }
        @JavascriptInterface public long storageUsed() { return size(getExternalFilesDir(null)); }

        // ----- backup -----
        @JavascriptInterface public String saveBackup(String fileName, String json) {
            try {
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Downloads.DISPLAY_NAME, fileName);
                    v.put(MediaStore.Downloads.MIME_TYPE, "application/json");
                    v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (u == null) return "";
                    try (OutputStream o = getContentResolver().openOutputStream(u)) {
                        if (o == null) return "";
                        o.write(json.getBytes(StandardCharsets.UTF_8));
                    }
                    return "Download/" + fileName;
                }
                share(json);
                return "shared";
            } catch (Exception e) { return ""; }
        }
    }

    private static boolean deleteRec(File f) {
        if (f.isDirectory()) { File[] l = f.listFiles(); if (l != null) for (File c : l) deleteRec(c); }
        return f.delete();
    }
    private static long size(File f) {
        if (f == null) return 0;
        if (f.isFile()) return f.length();
        long s = 0; File[] l = f.listFiles();
        if (l != null) for (File c : l) s += size(c);
        return s;
    }
}
