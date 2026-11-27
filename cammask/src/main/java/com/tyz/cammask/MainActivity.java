package com.tyz.cammask;

import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.view.View;
import android.widget.Button;
import android.widget.ImageView;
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
    private TextView status;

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
        setContentView(R.layout.activity_main);

        store = new MaskStore(this);
        preview = findViewById(R.id.preview);
        status = findViewById(R.id.status);

        Button pick = findViewById(R.id.btnPick);
        Button howto = findViewById(R.id.btnHowto);
        Button shutter = findViewById(R.id.btnShutter);

        pick.setOnClickListener(v -> pickImage.launch("image/*"));
        howto.setOnClickListener(v -> showHowto());
        shutter.setOnClickListener(v -> onShutter());

        // Camera-mode: launched by hardware camera key / lock-screen camera / default camera handler
        String action = getIntent() != null ? getIntent().getAction() : null;
        boolean cameraMode =
            MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA.equals(action)
            || MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA_SECURE.equals(action)
            || Intent.ACTION_CAMERA_BUTTON.equals(action);

        if (cameraMode) {
            // Hide admin controls, show the shutter — looks like a camera
            pick.setVisibility(View.GONE);
            howto.setVisibility(View.GONE);
            status.setVisibility(View.GONE);
            shutter.setVisibility(View.VISIBLE);
        } else {
            shutter.setVisibility(View.GONE);
        }

        refresh();
    }

    private void refresh() {
        Bitmap bmp = store.readThumbnail(1600);
        if (bmp != null) {
            preview.setImageBitmap(bmp);
            status.setText(R.string.status_ready);
        } else {
            preview.setImageDrawable(null);
            status.setText(R.string.status_empty);
        }
    }

    private void showHowto() {
        new androidx.appcompat.app.AlertDialog.Builder(this)
            .setTitle(R.string.howto_title)
            .setMessage(R.string.howto_body)
            .setPositiveButton(R.string.ok, null)
            .show();
    }

    /** Saves the mask image to the gallery as if we just took a photo. */
    private void onShutter() {
        if (!store.has()) {
            Toast.makeText(this, R.string.toast_no_image_configured, Toast.LENGTH_LONG).show();
            return;
        }
        if (saveToGallery()) {
            Toast.makeText(this, R.string.toast_captured, Toast.LENGTH_SHORT).show();
        } else {
            Toast.makeText(this, R.string.toast_failed, Toast.LENGTH_LONG).show();
        }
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
}
