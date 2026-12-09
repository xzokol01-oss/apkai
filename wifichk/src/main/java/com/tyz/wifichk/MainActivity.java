package com.tyz.wifichk;

import android.Manifest;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkRequest;
import android.net.wifi.ScanResult;
import android.net.wifi.WifiConfiguration;
import android.net.wifi.WifiManager;
import android.net.wifi.WifiNetworkSpecifier;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.animation.AlphaAnimation;
import android.view.animation.Animation;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;

public class MainActivity extends android.app.Activity {

    private static final int PERM_REQ = 100;
    private static final int BG_DARK = 0xFF1A1A2E;
    private static final int BG_CARD = 0xFF16213E;
    private static final int ACCENT = 0xFF00D4AA;
    private static final int TEXT_PRIMARY = 0xFFEEEEEE;
    private static final int TEXT_DIM = 0xFF888888;
    private static final int RED = 0xFFFF4757;
    private static final int YELLOW = 0xFFFFD93D;

    private WifiManager wifiManager;
    private ConnectivityManager connManager;
    private Handler handler = new Handler(Looper.getMainLooper());

    private LinearLayout networkListLayout;
    private EditText passwordInput;
    private TextView statusText;
    private View checkButton;
    private TextView checkButtonText;
    private ProgressBar progressBar;
    private TextView selectedNetworkText;
    private String selectedSSID = null;
    private String selectedBSSID = null;

    private ConnectivityManager.NetworkCallback activeCallback = null;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        wifiManager = (WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE);
        connManager = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
        buildUI();
        requestPerms();
    }

    private void requestPerms() {
        List<String> perms = new ArrayList<>();
        perms.add(Manifest.permission.ACCESS_FINE_LOCATION);
        perms.add(Manifest.permission.ACCESS_COARSE_LOCATION);
        if (Build.VERSION.SDK_INT >= 33) {
            perms.add(Manifest.permission.NEARBY_WIFI_DEVICES);
        }
        boolean needRequest = false;
        for (String p : perms) {
            if (checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) {
                needRequest = true;
                break;
            }
        }
        if (needRequest) {
            requestPermissions(perms.toArray(new String[0]), PERM_REQ);
        } else {
            startScan();
        }
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] results) {
        if (req == PERM_REQ) {
            boolean granted = true;
            for (int r : results) {
                if (r != PackageManager.PERMISSION_GRANTED) { granted = false; break; }
            }
            if (granted) {
                startScan();
            } else {
                statusText.setText("⚠ نحتاج صلاحية الموقع لمسح الشبكات");
                statusText.setTextColor(YELLOW);
            }
        }
    }

    // ─── UI ────────────────────────────────────────────────────

    private void buildUI() {
        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(BG_DARK);
        scroll.setFillViewport(true);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        int pad = dp(20);
        root.setPadding(pad, dp(48), pad, pad);

        // title
        TextView title = new TextView(this);
        title.setText("فاحص WiFi");
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 28);
        title.setTextColor(TEXT_PRIMARY);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setGravity(Gravity.CENTER);
        root.addView(title, lp(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        // subtitle
        TextView sub = new TextView(this);
        sub.setText("اختر شبكة وادخل كلمة المرور");
        sub.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        sub.setTextColor(TEXT_DIM);
        sub.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams subLp = lp(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        subLp.topMargin = dp(4);
        subLp.bottomMargin = dp(20);
        root.addView(sub, subLp);

        // selected network display
        selectedNetworkText = new TextView(this);
        selectedNetworkText.setText("لم يتم اختيار شبكة");
        selectedNetworkText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        selectedNetworkText.setTextColor(TEXT_DIM);
        selectedNetworkText.setGravity(Gravity.CENTER);
        selectedNetworkText.setPadding(dp(16), dp(14), dp(16), dp(14));
        selectedNetworkText.setBackground(makeRoundRect(BG_CARD, dp(12)));
        LinearLayout.LayoutParams selLp = lp(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        selLp.bottomMargin = dp(12);
        root.addView(selectedNetworkText, selLp);

        // password input
        passwordInput = new EditText(this);
        passwordInput.setHint("كلمة المرور");
        passwordInput.setHintTextColor(0xFF555555);
        passwordInput.setTextColor(TEXT_PRIMARY);
        passwordInput.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        passwordInput.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        passwordInput.setPadding(dp(16), dp(14), dp(16), dp(14));
        passwordInput.setBackground(makeRoundRect(BG_CARD, dp(12)));
        passwordInput.setGravity(Gravity.RIGHT);
        LinearLayout.LayoutParams passLp = lp(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        passLp.bottomMargin = dp(12);
        root.addView(passwordInput, passLp);

        // check button
        FrameLayout btnFrame = new FrameLayout(this);
        btnFrame.setBackground(makeRoundRect(ACCENT, dp(12)));
        btnFrame.setPadding(0, dp(14), 0, dp(14));
        btnFrame.setClickable(true);
        btnFrame.setFocusable(true);
        checkButton = btnFrame;

        checkButtonText = new TextView(this);
        checkButtonText.setText("فحص ✓");
        checkButtonText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        checkButtonText.setTextColor(0xFF0F0F1A);
        checkButtonText.setTypeface(Typeface.DEFAULT_BOLD);
        checkButtonText.setGravity(Gravity.CENTER);
        btnFrame.addView(checkButtonText, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER));

        progressBar = new ProgressBar(this);
        progressBar.setVisibility(View.GONE);
        FrameLayout.LayoutParams pbLp = new FrameLayout.LayoutParams(dp(28), dp(28), Gravity.CENTER);
        btnFrame.addView(progressBar, pbLp);

        btnFrame.setOnClickListener(v -> onCheckClicked());
        LinearLayout.LayoutParams btnLp = lp(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        btnLp.bottomMargin = dp(12);
        root.addView(btnFrame, btnLp);

        // status
        statusText = new TextView(this);
        statusText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        statusText.setTextColor(TEXT_DIM);
        statusText.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams stLp = lp(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        stLp.bottomMargin = dp(20);
        root.addView(statusText, stLp);

        // scan button
        TextView scanBtn = new TextView(this);
        scanBtn.setText("🔄  مسح الشبكات");
        scanBtn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        scanBtn.setTextColor(ACCENT);
        scanBtn.setGravity(Gravity.CENTER);
        scanBtn.setPadding(0, dp(8), 0, dp(12));
        scanBtn.setClickable(true);
        scanBtn.setOnClickListener(v -> startScan());
        root.addView(scanBtn, lp(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        // network list header
        TextView listHeader = new TextView(this);
        listHeader.setText("الشبكات المتاحة");
        listHeader.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        listHeader.setTextColor(TEXT_DIM);
        LinearLayout.LayoutParams hdrLp = lp(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        hdrLp.bottomMargin = dp(8);
        root.addView(listHeader, hdrLp);

        // network list container
        networkListLayout = new LinearLayout(this);
        networkListLayout.setOrientation(LinearLayout.VERTICAL);
        root.addView(networkListLayout, lp(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        // credit
        TextView credit = new TextView(this);
        credit.setText("@4.tyz");
        credit.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        credit.setTextColor(0xFF444444);
        credit.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams credLp = lp(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        credLp.topMargin = dp(24);
        root.addView(credit, credLp);

        scroll.addView(root, new ScrollView.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        setContentView(scroll);
    }

    // ─── SCAN ──────────────────────────────────────────────────

    private void startScan() {
        if (!wifiManager.isWifiEnabled()) {
            statusText.setText("⚠ شغّل الواي فاي أولاً");
            statusText.setTextColor(YELLOW);
            return;
        }
        statusText.setText("جاري المسح...");
        statusText.setTextColor(TEXT_DIM);

        registerReceiver(new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                try { unregisterReceiver(this); } catch (Exception ignored) {}
                displayResults();
            }
        }, new IntentFilter(WifiManager.SCAN_RESULTS_AVAILABLE_ACTION));

        boolean started = wifiManager.startScan();
        if (!started) {
            // fallback: use cached results
            handler.postDelayed(this::displayResults, 500);
        }
    }

    private void displayResults() {
        List<ScanResult> results;
        try {
            results = wifiManager.getScanResults();
        } catch (SecurityException e) {
            statusText.setText("⚠ ما عندنا صلاحية");
            statusText.setTextColor(RED);
            return;
        }

        // filter duplicates, keep strongest signal per SSID
        java.util.Map<String, ScanResult> best = new java.util.LinkedHashMap<>();
        for (ScanResult r : results) {
            String ssid = r.SSID;
            if (ssid == null || ssid.isEmpty()) continue;
            ScanResult existing = best.get(ssid);
            if (existing == null || r.level > existing.level) {
                best.put(ssid, r);
            }
        }
        List<ScanResult> filtered = new ArrayList<>(best.values());
        Collections.sort(filtered, (a, b) -> b.level - a.level);

        networkListLayout.removeAllViews();

        if (filtered.isEmpty()) {
            statusText.setText("ما لقيت شبكات — جرب مسح ثاني");
            statusText.setTextColor(TEXT_DIM);
            return;
        }

        statusText.setText("تم العثور على " + filtered.size() + " شبكة");
        statusText.setTextColor(ACCENT);

        for (ScanResult r : filtered) {
            addNetworkItem(r);
        }
    }

    private void addNetworkItem(ScanResult result) {
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(dp(14), dp(12), dp(14), dp(12));
        row.setBackground(makeRoundRect(BG_CARD, dp(10)));
        row.setClickable(true);

        boolean isSelected = result.SSID.equals(selectedSSID);
        if (isSelected) {
            row.setBackground(makeRoundRect(0xFF1B3A4B, dp(10)));
        }

        // signal icon
        TextView signal = new TextView(this);
        int bars = WifiManager.calculateSignalLevel(result.level, 5);
        String icon = bars >= 4 ? "📶" : bars >= 3 ? "📶" : bars >= 2 ? "📶" : "📶";
        signal.setText(icon);
        signal.setTextSize(TypedValue.COMPLEX_UNIT_SP, 20);
        LinearLayout.LayoutParams sigLp = lp(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        sigLp.rightMargin = dp(12);
        row.addView(signal, sigLp);

        // info column
        LinearLayout info = new LinearLayout(this);
        info.setOrientation(LinearLayout.VERTICAL);

        TextView name = new TextView(this);
        name.setText(result.SSID);
        name.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        name.setTextColor(isSelected ? ACCENT : TEXT_PRIMARY);
        name.setTypeface(Typeface.DEFAULT_BOLD);
        info.addView(name);

        TextView detail = new TextView(this);
        String security = getSecurityType(result);
        detail.setText(security + "  •  " + result.level + " dBm");
        detail.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        detail.setTextColor(TEXT_DIM);
        info.addView(detail);

        row.addView(info, lp(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        // selected indicator
        if (isSelected) {
            TextView check = new TextView(this);
            check.setText("✓");
            check.setTextSize(TypedValue.COMPLEX_UNIT_SP, 20);
            check.setTextColor(ACCENT);
            row.addView(check);
        }

        row.setOnClickListener(v -> {
            selectedSSID = result.SSID;
            selectedBSSID = result.BSSID;
            selectedNetworkText.setText("🔗  " + result.SSID);
            selectedNetworkText.setTextColor(ACCENT);
            displayResults(); // refresh selection highlighting
        });

        LinearLayout.LayoutParams rowLp = lp(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        rowLp.bottomMargin = dp(6);
        networkListLayout.addView(row, rowLp);
    }

    private String getSecurityType(ScanResult result) {
        String caps = result.capabilities;
        if (caps.contains("WPA3")) return "WPA3";
        if (caps.contains("WPA2")) return "WPA2";
        if (caps.contains("WPA")) return "WPA";
        if (caps.contains("WEP")) return "WEP";
        return "مفتوحة";
    }

    // ─── CHECK PASSWORD ────────────────────────────────────────

    private void onCheckClicked() {
        if (selectedSSID == null) {
            statusText.setText("⚠ اختر شبكة أولاً");
            statusText.setTextColor(YELLOW);
            shake(checkButton);
            return;
        }

        String pass = passwordInput.getText().toString();
        if (pass.isEmpty()) {
            statusText.setText("⚠ ادخل كلمة المرور");
            statusText.setTextColor(YELLOW);
            shake(passwordInput);
            return;
        }

        if (pass.length() < 8) {
            statusText.setText("✖ كلمة المرور أقل من 8 حروف — خطأ");
            statusText.setTextColor(RED);
            return;
        }

        setLoading(true);
        statusText.setText("جاري الفحص...");
        statusText.setTextColor(TEXT_DIM);

        if (Build.VERSION.SDK_INT >= 29) {
            checkPasswordModern(selectedSSID, pass);
        } else {
            checkPasswordLegacy(selectedSSID, pass);
        }
    }

    // Android 10+ — WifiNetworkSpecifier
    private void checkPasswordModern(String ssid, String password) {
        if (Build.VERSION.SDK_INT < 29) return;

        // clean up previous callback
        if (activeCallback != null) {
            try { connManager.unregisterNetworkCallback(activeCallback); } catch (Exception ignored) {}
            activeCallback = null;
        }

        WifiNetworkSpecifier specifier = new WifiNetworkSpecifier.Builder()
                .setSsid(ssid)
                .setWpa2Passphrase(password)
                .build();

        NetworkRequest request = new NetworkRequest.Builder()
                .addTransportType(NetworkCapabilities.TRANSPORT_WIFI)
                .setNetworkSpecifier(specifier)
                .build();

        final boolean[] responded = {false};

        activeCallback = new ConnectivityManager.NetworkCallback() {
            @Override
            public void onAvailable(Network network) {
                if (responded[0]) return;
                responded[0] = true;
                handler.post(() -> {
                    setLoading(false);
                    showResult(true, ssid);
                    cleanup();
                });
            }

            @Override
            public void onUnavailable() {
                if (responded[0]) return;
                responded[0] = true;
                handler.post(() -> {
                    setLoading(false);
                    showResult(false, ssid);
                    cleanup();
                });
            }

            private void cleanup() {
                try { connManager.unregisterNetworkCallback(this); } catch (Exception ignored) {}
                activeCallback = null;
            }
        };

        try {
            connManager.requestNetwork(request, activeCallback);
        } catch (Exception e) {
            setLoading(false);
            statusText.setText("⚠ خطأ: " + e.getMessage());
            statusText.setTextColor(RED);
            return;
        }

        // timeout — 15 seconds max
        handler.postDelayed(() -> {
            if (!responded[0]) {
                responded[0] = true;
                setLoading(false);
                showResult(false, ssid);
                try { connManager.unregisterNetworkCallback(activeCallback); } catch (Exception ignored) {}
                activeCallback = null;
            }
        }, 15000);
    }

    // Android 9 and below — deprecated WifiManager API
    @SuppressWarnings("deprecation")
    private void checkPasswordLegacy(String ssid, String password) {
        WifiConfiguration config = new WifiConfiguration();
        config.SSID = "\"" + ssid + "\"";
        config.preSharedKey = "\"" + password + "\"";
        config.allowedKeyManagement.set(WifiConfiguration.KeyMgmt.WPA_PSK);

        int netId = wifiManager.addNetwork(config);
        if (netId == -1) {
            setLoading(false);
            showResult(false, ssid);
            return;
        }

        wifiManager.disconnect();
        boolean enabled = wifiManager.enableNetwork(netId, true);
        if (!enabled) {
            wifiManager.removeNetwork(netId);
            setLoading(false);
            showResult(false, ssid);
            return;
        }

        // wait and check connection
        handler.postDelayed(() -> {
            android.net.wifi.WifiInfo info = wifiManager.getConnectionInfo();
            boolean connected = info != null
                    && info.getSSID() != null
                    && info.getSSID().replace("\"", "").equals(ssid)
                    && info.getNetworkId() != -1;

            // cleanup
            wifiManager.removeNetwork(netId);
            wifiManager.reconnect();

            setLoading(false);
            showResult(connected, ssid);
        }, 6000);
    }

    // ─── RESULT ────────────────────────────────────────────────

    private void showResult(boolean correct, String ssid) {
        if (correct) {
            statusText.setText("✔ كلمة المرور صحيحة — " + ssid);
            statusText.setTextColor(ACCENT);
            pulseView(statusText);
        } else {
            statusText.setText("✖ كلمة المرور خاطئة — " + ssid);
            statusText.setTextColor(RED);
            shake(statusText);
        }
    }

    // ─── HELPERS ───────────────────────────────────────────────

    private void setLoading(boolean loading) {
        if (loading) {
            checkButtonText.setVisibility(View.INVISIBLE);
            progressBar.setVisibility(View.VISIBLE);
            checkButton.setEnabled(false);
            checkButton.setAlpha(0.6f);
        } else {
            checkButtonText.setVisibility(View.VISIBLE);
            progressBar.setVisibility(View.GONE);
            checkButton.setEnabled(true);
            checkButton.setAlpha(1f);
        }
    }

    private void shake(View v) {
        android.view.animation.TranslateAnimation anim =
                new android.view.animation.TranslateAnimation(-dp(8), dp(8), 0, 0);
        anim.setDuration(80);
        anim.setRepeatCount(3);
        anim.setRepeatMode(Animation.REVERSE);
        v.startAnimation(anim);
    }

    private void pulseView(View v) {
        AlphaAnimation pulse = new AlphaAnimation(0.3f, 1f);
        pulse.setDuration(400);
        pulse.setRepeatCount(1);
        pulse.setRepeatMode(Animation.REVERSE);
        v.startAnimation(pulse);
    }

    private GradientDrawable makeRoundRect(int color, int radius) {
        GradientDrawable d = new GradientDrawable();
        d.setShape(GradientDrawable.RECTANGLE);
        d.setColor(color);
        d.setCornerRadius(radius);
        return d;
    }

    private int dp(int v) {
        return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics());
    }

    private LinearLayout.LayoutParams lp(int w, int h) {
        return new LinearLayout.LayoutParams(w, h);
    }

    private LinearLayout.LayoutParams lp(int w, int h, float weight) {
        return new LinearLayout.LayoutParams(w, h, weight);
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        if (activeCallback != null) {
            try { connManager.unregisterNetworkCallback(activeCallback); } catch (Exception ignored) {}
        }
    }
}
