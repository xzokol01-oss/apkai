package com.tyz.cammask;

import android.content.ContentResolver;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

import java.io.FileInputStream;
import java.io.OutputStream;

/**
 * Handles ACTION_IMAGE_CAPTURE (and siblings) from other apps.
 * Returns the user's chosen mask image instead of launching the real camera.
 *
 * Two intent flavors:
 *  - EXTRA_OUTPUT set → write our image bytes to that URI, setResult(OK) with no data
 *  - No EXTRA_OUTPUT → put a small bitmap in the result intent's "data" extra
 */
public class CaptureActivity extends AppCompatActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        handle();
    }

    private void handle() {
        MaskStore store = new MaskStore(this);
        if (!store.has()) {
            Toast.makeText(this, R.string.toast_no_image_configured, Toast.LENGTH_LONG).show();
            setResult(RESULT_CANCELED);
            finish();
            return;
        }

        Intent in = getIntent();
        Uri output = in != null ? in.getParcelableExtra(MediaStore.EXTRA_OUTPUT) : null;

        if (output != null) {
            boolean ok = writeTo(output, store);
            setResult(ok ? RESULT_OK : RESULT_CANCELED);
        } else {
            Bitmap thumb = store.readThumbnail(512);
            Intent result = new Intent();
            if (thumb != null) result.putExtra("data", thumb);
            setResult(RESULT_OK, result);
        }
        finish();
    }

    private boolean writeTo(Uri output, MaskStore store) {
        ContentResolver cr = getContentResolver();
        try (OutputStream out = cr.openOutputStream(output);
             FileInputStream in = new FileInputStream(store.file())) {
            if (out == null) return false;
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
            out.flush();
            return true;
        } catch (Throwable t) {
            return false;
        }
    }
}
