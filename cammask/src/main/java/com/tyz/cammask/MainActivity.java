package com.tyz.cammask;

import android.content.Intent;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;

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
        pick.setOnClickListener(v -> pickImage.launch("image/*"));

        Button howto = findViewById(R.id.btnHowto);
        howto.setOnClickListener(v -> showHowto());

        refresh();
    }

    private void refresh() {
        Bitmap bmp = store.readThumbnail(1024);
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
}
