package com.tyz.noor;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONObject;

public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent intent) {
        try { handle(c, new JSONObject(intent.getStringExtra("payload"))); } catch (Exception ignored) {}
    }

    static void handle(Context c, JSONObject o) throws Exception {
        int id = o.getInt("id");
        long at = o.getLong("at");
        boolean test = o.optBoolean("test", false);
        if (!test) {
            // ignore stale deliveries (>30 min late) and duplicates of the same alarm
            if (System.currentTimeMillis() - at > 30 * 60 * 1000L) return;
            SharedPreferences p = c.getSharedPreferences("noor_fired", Context.MODE_PRIVATE);
            String key = id + ":" + at;
            if (key.equals(p.getString("k" + id, ""))) return;
            p.edit().putString("k" + id, key).apply();
        }
        String mode = o.optString("mode", "beep");
        String title = o.optString("title"), body = o.optString("body");
        String kind = o.optString("kind", "prayer");
        if ("adhan".equals(mode)) {
            Intent s = new Intent(c, AdhanService.class)
                    .putExtra("title", title).putExtra("body", body)
                    .putExtra("sound", o.optString("sound", ""))
                    .putExtra("volume", (float) o.optDouble("volume", 1.0));
            try {
                if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(s); else c.startService(s);
                return;
            } catch (Exception notAllowed) {
                // Android may refuse a foreground service (e.g. exact alarms disabled) — fall back to a sound notification.
                mode = "beep";
            }
        }
        String ch = "silent".equals(mode) ? Notifier.CH_SILENT : "reminder".equals(kind) ? Notifier.CH_REMIND : Notifier.CH_BEEP;
        Notifier.show(c, id, ch, title, body);
    }
}
