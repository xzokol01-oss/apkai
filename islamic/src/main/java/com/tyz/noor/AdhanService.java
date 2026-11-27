package com.tyz.noor;

import android.app.Notification;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

import java.io.File;

/** Plays the adhan (user-chosen file, or the device alarm tone) as a foreground service with a Stop action. */
public class AdhanService extends Service {
    private MediaPlayer player;
    private PowerManager.WakeLock lock;
    private static final int NOTIF_ID = 4242;

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && "STOP".equals(intent.getAction())) { stopSelf(); return START_NOT_STICKY; }
        String title = intent == null ? "حان وقت الصلاة" : intent.getStringExtra("title");
        String body = intent == null ? "" : intent.getStringExtra("body");
        String sound = intent == null ? "" : intent.getStringExtra("sound");
        float vol = intent == null ? 1f : intent.getFloatExtra("volume", 1f);

        Notifier.ensureChannels(this);
        Intent stop = new Intent(this, AdhanService.class).setAction("STOP");
        PendingIntent stopPi = PendingIntent.getService(this, 1, stop, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification n = Notifier.builder(this, Notifier.CH_ADHAN)
                .setContentTitle(title).setContentText(body)
                .setOngoing(true).setAutoCancel(false)
                .setCategory(Notification.CATEGORY_ALARM)
                .setDeleteIntent(stopPi)
                .addAction(new Notification.Action.Builder(null, "إيقاف الأذان", stopPi).build())
                .build();
        if (Build.VERSION.SDK_INT >= 29) startForeground(NOTIF_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        else startForeground(NOTIF_ID, n);

        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        if (pm != null) { lock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "noor:adhan"); lock.acquire(10 * 60 * 1000L); }

        release();
        try {
            Uri uri = null;
            if (sound != null && !sound.isEmpty()) {
                File f = new File(sound);
                if (f.exists()) uri = Uri.fromFile(f);
            }
            if (uri == null) uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
            if (uri == null) uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
            player = new MediaPlayer();
            player.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
            player.setDataSource(this, uri);
            player.setVolume(vol, vol);
            boolean custom = sound != null && !sound.isEmpty();
            player.setLooping(false);
            player.setOnCompletionListener(mp -> stopSelf());
            player.setOnErrorListener((mp, w, e) -> { stopSelf(); return true; });
            player.prepare();
            player.start();
            if (!custom) {
                // the system tone is short or looping; stop after 30 seconds at most
                new android.os.Handler(getMainLooper()).postDelayed(this::stopSelf, 30000);
            }
        } catch (Exception e) {
            stopSelf();
        }
        return START_NOT_STICKY;
    }

    private void release() {
        if (player != null) { try { player.stop(); } catch (Exception ignored) {} player.release(); player = null; }
    }

    @Override
    public void onDestroy() {
        release();
        if (lock != null && lock.isHeld()) lock.release();
        stopForeground(true);
        super.onDestroy();
    }
}
