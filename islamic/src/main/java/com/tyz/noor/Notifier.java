package com.tyz.noor;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.os.Build;

final class Notifier {
    static final String CH_ADHAN = "adhan_v1", CH_BEEP = "prayer_beep_v1", CH_SILENT = "prayer_silent_v1", CH_REMIND = "reminders_v1";

    static void ensureChannels(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        NotificationChannel a = new NotificationChannel(CH_ADHAN, "الأذان", NotificationManager.IMPORTANCE_HIGH);
        a.setDescription("إشعار دخول وقت الصلاة مع تشغيل الأذان");
        a.setSound(null, null); // the AdhanService plays the audio itself
        NotificationChannel b = new NotificationChannel(CH_BEEP, "تنبيه مختصر للصلاة", NotificationManager.IMPORTANCE_HIGH);
        b.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
                new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build());
        NotificationChannel s = new NotificationChannel(CH_SILENT, "إشعار صامت للصلاة", NotificationManager.IMPORTANCE_DEFAULT);
        s.setSound(null, null);
        NotificationChannel r = new NotificationChannel(CH_REMIND, "التذكيرات", NotificationManager.IMPORTANCE_DEFAULT);
        r.setDescription("الأذكار، القرآن، الوتر، المناسبات والتذكيرات المخصصة");
        nm.createNotificationChannel(a);
        nm.createNotificationChannel(b);
        nm.createNotificationChannel(s);
        nm.createNotificationChannel(r);
    }

    static PendingIntent openApp(Context c) {
        Intent i = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    @SuppressWarnings("deprecation")
    static Notification.Builder builder(Context c, String channel) {
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, channel) : new Notification.Builder(c);
        b.setSmallIcon(android.R.drawable.ic_popup_reminder)
                .setContentIntent(openApp(c))
                .setAutoCancel(true)
                .setColor(0xFF0B3D2E);
        if (Build.VERSION.SDK_INT < 26) b.setPriority(Notification.PRIORITY_HIGH);
        return b;
    }

    static void show(Context c, int id, String channel, String title, String body) {
        ensureChannels(c);
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        Notification.Builder b = builder(c, channel).setContentTitle(title).setContentText(body)
                .setStyle(new Notification.BigTextStyle().bigText(body));
        if (Build.VERSION.SDK_INT < 26 && CH_BEEP.equals(channel))
            b.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION));
        try { nm.notify(id, b.build()); } catch (SecurityException ignored) {}
    }
}
