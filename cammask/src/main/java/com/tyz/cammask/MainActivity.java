package com.tyz.cammask;

import android.animation.ObjectAnimator;
import android.content.ContentValues;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.media.MediaActionSound;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageButton;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.PopupMenu;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;

import java.io.FileInputStream;
import java.io.OutputStream;

public class MainActivity extends AppCompatActivity {

    private MaskStore store;
    private ImageView preview;
    private View flash;
    private View shutter;
    private LinearLayout emptyOverlay;
    private TextView status;
    private MediaActionSound sound;

    private ActivityResultLauncher<String> pickImage;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Install crash handler FIRST, before anything else can throw.
        CrashCatcher.install(getApplicationContext());
        super.onCreate(savedInstanceState);

        try {
            pickImage = registerForActivityResult(new ActivityResultContracts.GetContent(), uri -> {
                if (uri == null) return;
                try {
                    if (store.setFrom(uri)) {
                        refresh();
                        Toast.makeText(this, R.string.toast_saved, Toast.LENGTH_SHORT).show();
                    } else {
                        Toast.makeText(this, R.string.toast_failed, Toast.LENGTH_LONG).show();
                    }
                } catch (Throwable t) { CrashCatcher.record(this, "pickResult", t); }
            });

            setup(savedInstanceState);
        } catch (Throwable t) {
            CrashCatcher.record(this, "onCreate", t);
            showCrashScreen(t);
        }
    }

    private void setup(Bundle savedInstanceState) {
        goImmersive();
        setContentView(R.layout.activity_main);

        store = new MaskStore(this);
        preview = findViewById(R.id.preview);
        flash = findViewById(R.id.flash);
        shutter = findViewById(R.id.btnShutter);
        emptyOverlay = findViewById(R.id.emptyOverlay);
        status = findViewById(R.id.status);

        ImageButton menu = findViewById(R.id.btnMenu);
        Button pickEmpty = findViewById(R.id.btnPickEmpty);

        shutter.setOnClickListener(v -> safe("shutter", this::onShutter));
        menu.setOnClickListener(v -> safe("menu", () -> showMenu(v)));
        pickEmpty.setOnClickListener(v -> safe("pickEmpty", () -> pickImage.launch("image/*")));

        try {
            sound = new MediaActionSound();
            sound.load(MediaActionSound.SHUTTER_CLICK);
        } catch (Throwable t) { CrashCatcher.record(this, "soundLoad", t); }

        getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        refresh();
    }

    @Override
    protected void onDestroy() {
        try { if (sound != null) sound.release(); } catch (Throwable ignored) {}
        super.onDestroy();
    }

    private void refresh() {
        try {
            Bitmap bmp = store.readThumbnail(2000);
            if (bmp != null) {
                preview.setImageBitmap(bmp);
                emptyOverlay.setVisibility(View.GONE);
                findViewById(R.id.shutterContainer).setVisibility(View.VISIBLE);
                status.setText(R.string.status_ready);
            } else {
                preview.setImageDrawable(null);
                emptyOverlay.setVisibility(View.VISIBLE);
                findViewById(R.id.shutterContainer).setVisibility(View.GONE);
                status.setText(R.string.status_empty);
            }
        } catch (Throwable t) { CrashCatcher.record(this, "refresh", t); }
    }

    private void showMenu(View anchor) {
        PopupMenu popup = new PopupMenu(this, anchor);
        popup.getMenu().add(0, 1, 0, R.string.btn_pick);
        popup.getMenu().add(0, 2, 1, R.string.btn_howto);
        popup.getMenu().add(0, 3, 2, R.string.btn_log);
        popup.setOnMenuItemClickListener(item -> {
            int id = item.getItemId();
            if (id == 1) pickImage.launch("image/*");
            else if (id == 2) showHowto();
            else if (id == 3) showLog();
            return true;
        });
        popup.show();
    }

    private void showHowto() {
        new androidx.appcompat.app.AlertDialog.Builder(this)
            .setTitle(R.string.howto_title)
            .setMessage(R.string.howto_body)
            .setPositiveButton(R.string.ok, null)
            .show();
    }

    private void showLog() {
        String log = CrashCatcher.read(this);
        if (log.isEmpty()) log = getString(R.string.log_empty);
        new androidx.appcompat.app.AlertDialog.Builder(this)
            .setTitle(R.string.btn_log)
            .setMessage(log)
            .setPositiveButton(R.string.ok, null)
            .setNegativeButton(R.string.btn_clear_log, (d, w) -> CrashCatcher.clear(this))
            .show();
    }

    private void onShutter() {
        if (!store.has()) return;
        try { sound.play(MediaActionSound.SHUTTER_CLICK); } catch (Throwable ignored) {}
        flashOnce();
        if (saveToGallery()) {
            Toast.makeText(this, R.string.toast_captured, Toast.LENGTH_SHORT).show();
        } else {
            Toast.makeText(this, R.string.toast_failed, Toast.LENGTH_LONG).show();
        }
    }

    private void flashOnce() {
        flash.setAlpha(0f);
        flash.setVisibility(View.VISIBLE);
        ObjectAnimator up = ObjectAnimator.ofFloat(flash, "alpha", 0f, 1f);
        up.setDuration(60);
        up.start();
        up.addListener(new android.animation.AnimatorListenerAdapter() {
            @Override public void onAnimationEnd(android.animation.Animator a) {
                ObjectAnimator down = ObjectAnimator.ofFloat(flash, "alpha", 1f, 0f);
                down.setDuration(200);
                down.start();
            }
        });
    }

    private boolean saveToGallery() {
        String name = "CamMask_" + System.currentTimeMillis() + ".jpg";
        ContentValues v = new ContentValues();
        v.put(MediaStore.Images.Media.DISPLAY_NAME, name);
        v.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            v.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/CamMask");
            v.put(MediaStore.Images.Media.IS_PENDING, 1);
        }
        Uri uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
        if (uri == null) return false;
        try (OutputStream out = getContentResolver().openOutputStream(uri);
             FileInputStream in = new FileInputStream(store.file())) {
            if (out == null) return false;
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
            out.flush();
        } catch (Throwable t) {
            CrashCatcher.record(this, "saveToGallery", t);
            return false;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            v.clear();
            v.put(MediaStore.Images.Media.IS_PENDING, 0);
            getContentResolver().update(uri, v, null, null);
        }
        return true;
    }

    private void goImmersive() {
        try {
            Window w = getWindow();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                w.setDecorFitsSystemWindows(false);
                WindowInsetsController c = w.getInsetsController();
                if (c != null) {
                    c.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                    c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                }
            } else {
                //noinspection deprecation
                w.getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
            }
        } catch (Throwable t) { CrashCatcher.record(this, "immersive", t); }
    }

    /** Fallback UI when onCreate blows up — plain scroll view showing the error. */
    private void showCrashScreen(Throwable t) {
        try {
            FrameLayout root = new FrameLayout(this);
            root.setBackgroundColor(Color.parseColor("#0B0D12"));
            LinearLayout col = new LinearLayout(this);
            col.setOrientation(LinearLayout.VERTICAL);
            col.setPadding(dp(24), dp(24), dp(24), dp(24));

            TextView title = new TextView(this);
            title.setText(R.string.crash_title);
            title.setTextColor(Color.parseColor("#E7EAF0"));
            title.setTextSize(20);
            col.addView(title);

            TextView body = new TextView(this);
            java.io.StringWriter sw = new java.io.StringWriter();
            t.printStackTrace(new java.io.PrintWriter(sw));
            body.setText(sw.toString() + "\n\n--- full log ---\n" + CrashCatcher.read(this));
            body.setTextColor(Color.parseColor("#E7EAF0"));
            body.setTextSize(11);
            body.setTypeface(android.graphics.Typeface.MONOSPACE);
            ScrollView sv = new ScrollView(this);
            sv.addView(body);
            col.addView(sv, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

            Button clear = new Button(this);
            clear.setText(R.string.btn_clear_log);
            clear.setOnClickListener(v -> {
                CrashCatcher.clear(this);
                finish();
            });
            col.addView(clear);

            root.addView(col);
            setContentView(root);
        } catch (Throwable ignored) {
            finish();
        }
    }

    private int dp(int v) { return (int) (v * getResources().getDisplayMetrics().density); }

    private interface Action { void run(); }
    private void safe(String tag, Action a) {
        try { a.run(); }
        catch (Throwable t) {
            CrashCatcher.record(this, tag, t);
            Toast.makeText(this, t.getClass().getSimpleName() + ": " + t.getMessage(), Toast.LENGTH_LONG).show();
        }
    }
}
