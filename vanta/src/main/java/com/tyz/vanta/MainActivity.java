package com.tyz.vanta;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.widget.Button;
import android.widget.TextView;

import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;

public class MainActivity extends AppCompatActivity {

    private TextView status;
    private Button grant, start, stop;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        status = findViewById(R.id.txtStatus);
        grant = findViewById(R.id.btnGrantOverlay);
        start = findViewById(R.id.btnStart);
        stop = findViewById(R.id.btnStop);

        grant.setOnClickListener(v -> requestOverlayPermission());
        start.setOnClickListener(v -> startOverlay());
        stop.setOnClickListener(v -> stopOverlay());

        refreshStatus();
    }

    @Override
    protected void onResume() {
        super.onResume();
        refreshStatus();
    }

    private void refreshStatus() {
        boolean granted = Settings.canDrawOverlays(this);
        status.setText(granted ? R.string.overlay_granted : R.string.overlay_needed);
        grant.setEnabled(!granted);
        start.setEnabled(granted);
    }

    private void requestOverlayPermission() {
        Intent i = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
            Uri.parse("package:" + getPackageName()));
        startActivity(i);
    }

    private void startOverlay() {
        if (!Settings.canDrawOverlays(this)) { requestOverlayPermission(); return; }
        Intent i = new Intent(this, OverlayService.class).setAction(OverlayService.ACTION_START);
        ContextCompat.startForegroundService(this, i);
    }

    private void stopOverlay() {
        Intent i = new Intent(this, OverlayService.class).setAction(OverlayService.ACTION_STOP);
        startService(i);
    }
}
