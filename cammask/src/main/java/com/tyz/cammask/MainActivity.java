package com.tyz.cammask;

import android.animation.ObjectAnimator;
import android.content.ContentValues;
import android.graphics.Bitmap;
import android.media.MediaActionSound;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.widget.Button;
import android.widget.ImageButton;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.PopupMenu;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;

import java.io.FileInputStream;
import java.io.OutputStream;

/**
 * Full-screen camera-like UI. The entire window is the preview; a single
 * round shutter at the bottom saves the image to the gallery. A small
 * menu button in the corner opens pick/how-to.
 */
public class MainActivity extends AppCompatActivity {

    private MaskStore store;
    private ImageView preview;
    private View flash;
    private View shutter;
    private LinearLayout emptyOverlay;
    private TextView status;
    private MediaActionSound sound;

    private final ActivityResultLauncher<String> pickImage =
        registerForActivityResult(new ActivityResultContracts.GetContent(), uri -> {
            if (uri == null) return;
            if (store.setFrom(uri)) {
                refresh();
                Toast.makeText(this, R.string.toast_saved, Toast.LENGTH_SHORT).show();
            } else {
                Toast.makeText(this, R.string.toast_failed, Toast.LENGTH_LONG).show();
            }
        });

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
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

        shutter.setOnClickListener(v -> onShutter());
        menu.setOnClickListener(this::showMenu);
        pickEmpty.setOnClickListener(v -> pickImage.launch("image/*"));

        sound = new MediaActionSound();
        sound.load(MediaActionSound.SHUTTER_CLICK);

        getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        refresh();
    }

    @Override
    protected void onDestroy() {
        try { if (sound != null) sound.release(); } catch (Throwable ignored) {}
        super.onDestroy();
    }

    private void refresh() {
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
    }

    private void showMenu(View anchor) {
        PopupMenu popup = new PopupMenu(this, anchor);
        popup.getMenu().add(0, 1, 0, R.string.btn_pick);
        popup.getMenu().add(0, 2, 1, R.string.btn_howto);
        popup.setOnMenuItemClickListener(item -> {
            if (item.getItemId() == 1) pickImage.launch("image/*");
            else if (item.getItemId() == 2) showHowto();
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
    }
}
