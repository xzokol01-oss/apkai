package com.tyz.vanta;

import android.util.Log;

public final class Logger {
    private static final String GLOBAL = "VANTA";
    private Logger() {}
    public static void i(String tag, String msg) { Log.i(GLOBAL + "/" + tag, msg); }
    public static void w(String tag, String msg) { Log.w(GLOBAL + "/" + tag, msg); }
    public static void e(String tag, String msg, Throwable t) { Log.e(GLOBAL + "/" + tag, msg, t); }
}
