package com.tyz.noor;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

/** Stores the alarm list computed by the app and registers it with AlarmManager. */
final class Scheduler {
    private static final String PREFS = "noor_alarms";

    static int replaceAll(Context c, String json) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        cancelStored(c, p.getString("list", "[]"));
        p.edit().putString("list", json).apply();
        return registerStored(c);
    }

    /** Re-registers every stored alarm that is still in the future (after boot, time change...). */
    static int registerStored(Context c) {
        String json = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("list", "[]");
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return 0;
        long now = System.currentTimeMillis();
        int n = 0;
        try {
            JSONArray arr = new JSONArray(json);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.getJSONObject(i);
                long at = o.getLong("at");
                if (at <= now) continue;
                PendingIntent pi = pending(c, o.getInt("id"), o.toString());
                boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
                try {
                    if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                    else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                } catch (SecurityException se) {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                }
                n++;
            }
        } catch (Exception ignored) {}
        return n;
    }

    private static void cancelStored(Context c, String json) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        try {
            JSONArray arr = new JSONArray(json);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.getJSONObject(i);
                PendingIntent pi = pending(c, o.getInt("id"), o.toString());
                am.cancel(pi);
                pi.cancel();
            }
        } catch (Exception ignored) {}
    }

    private static PendingIntent pending(Context c, int id, String payload) {
        Intent i = new Intent(c, AlarmReceiver.class).setAction("com.tyz.noor.ALARM." + id).putExtra("payload", payload);
        return PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    static void fireNow(Context c, String title, String body, String mode, String sound, float volume) {
        try {
            JSONObject o = new JSONObject();
            o.put("id", 999999); o.put("at", System.currentTimeMillis()); o.put("title", title); o.put("body", body);
            o.put("mode", mode); o.put("sound", sound == null ? "" : sound); o.put("volume", volume); o.put("test", true);
            AlarmReceiver.handle(c, o);
        } catch (Exception ignored) {}
    }
}
