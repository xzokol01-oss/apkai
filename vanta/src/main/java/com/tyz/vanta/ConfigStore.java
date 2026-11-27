package com.tyz.vanta;

import android.content.Context;
import android.content.SharedPreferences;

public class ConfigStore {
    private static final String FILE = "mod_menu_config";
    private final SharedPreferences prefs;

    public ConfigStore(Context ctx) {
        prefs = ctx.getSharedPreferences(FILE, Context.MODE_PRIVATE);
    }

    public boolean getBool(String k, boolean d) { return prefs.getBoolean(k, d); }
    public void putBool(String k, boolean v) { prefs.edit().putBoolean(k, v).apply(); }

    public int getInt(String k, int d) { return prefs.getInt(k, d); }
    public void putInt(String k, int v) { prefs.edit().putInt(k, v).apply(); }

    public float getFloat(String k, float d) { return prefs.getFloat(k, d); }
    public void putFloat(String k, float v) { prefs.edit().putFloat(k, v).apply(); }

    public String getString(String k, String d) { String s = prefs.getString(k, d); return s != null ? s : d; }
    public void putString(String k, String v) { prefs.edit().putString(k, v).apply(); }

    public void save() { /* apply() is async; explicit hook */ }
    public void resetAll() { prefs.edit().clear().apply(); }
}
