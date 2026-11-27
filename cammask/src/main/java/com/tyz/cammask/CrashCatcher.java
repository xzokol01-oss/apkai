package com.tyz.cammask;

import android.content.Context;

import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.io.StringWriter;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Logs any throwable to a file the MainActivity can display. */
public final class CrashCatcher {
    private static final String FILE = "cammask_crash.log";

    private CrashCatcher() {}

    public static void install(final Context ctx) {
        final Thread.UncaughtExceptionHandler prev = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((t, e) -> {
            record(ctx, "uncaught:" + t.getName(), e);
            if (prev != null) prev.uncaughtException(t, e);
        });
    }

    public static void record(Context ctx, String tag, Throwable t) {
        try {
            File f = new File(ctx.getFilesDir(), FILE);
            StringWriter sw = new StringWriter();
            t.printStackTrace(new PrintWriter(sw));
            String stamp = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US).format(new Date());
            try (FileWriter w = new FileWriter(f, true)) {
                w.write("=== " + stamp + " [" + tag + "] ===\n");
                w.write(sw.toString());
                w.write("\n");
            }
        } catch (Throwable ignored) {}
    }

    public static String read(Context ctx) {
        try {
            File f = new File(ctx.getFilesDir(), FILE);
            if (!f.exists() || f.length() == 0) return "";
            StringBuilder sb = new StringBuilder();
            try (java.io.BufferedReader r = new java.io.BufferedReader(new java.io.FileReader(f))) {
                String line;
                while ((line = r.readLine()) != null) sb.append(line).append('\n');
            }
            return sb.toString();
        } catch (Throwable t) { return "read failed: " + t; }
    }

    public static void clear(Context ctx) {
        new File(ctx.getFilesDir(), FILE).delete();
    }
}
