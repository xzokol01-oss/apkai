package com.tyz.vanta;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;

import androidx.core.app.NotificationCompat;

public class OverlayService extends Service {

    public static final String ACTION_START = "com.tyz.vanta.START";
    public static final String ACTION_STOP = "com.tyz.vanta.STOP";
    private static final String CHANNEL_ID = "overlay_service";
    private static final int NOTIF_ID = 42;
    private static final String TAG = "OverlayService";

    private OverlayController controller;

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent == null ? ACTION_START : intent.getAction();
        if (ACTION_STOP.equals(action)) {
            stop();
            stopSelf();
        } else {
            start();
        }
        return START_STICKY;
    }

    private void start() {
        startForegroundSafely();
        if (controller == null) {
            controller = new OverlayController(this);
            controller.attach();
            Logger.i(TAG, "overlay attached");
        }
    }

    private void stop() {
        if (controller != null) {
            controller.detach();
            controller = null;
            Logger.i(TAG, "overlay detached");
        }
    }

    @Override
    public void onDestroy() {
        stop();
        super.onDestroy();
    }

    private void startForegroundSafely() {
        ensureChannel();
        PendingIntent tap = PendingIntent.getActivity(
            this, 0, new Intent(this, MainActivity.class),
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);

        Notification notif = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_menu_manage)
            .setContentTitle(getString(R.string.notif_title))
            .setContentText(getString(R.string.notif_text))
            .setContentIntent(tap)
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .build();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(NOTIF_ID, notif);
        }
    }

    private void ensureChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm.getNotificationChannel(CHANNEL_ID) == null) {
                NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID, "Overlay running", NotificationManager.IMPORTANCE_LOW);
                ch.setDescription("Keeps the floating menu alive");
                nm.createNotificationChannel(ch);
            }
        }
    }
}
