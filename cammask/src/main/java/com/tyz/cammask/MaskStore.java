package com.tyz.cammask;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;

/** Owns the single image file that gets served as the fake camera output. */
public class MaskStore {
    public static final String FILE_NAME = "mask.jpg";

    private final Context ctx;

    public MaskStore(Context ctx) { this.ctx = ctx.getApplicationContext(); }

    public File file() { return new File(ctx.getFilesDir(), FILE_NAME); }

    public boolean has() { return file().exists() && file().length() > 0; }

    /** Copies the image at `source` into our storage as a JPEG. */
    public boolean setFrom(Uri source) {
        InputStream in = null;
        try {
            in = ctx.getContentResolver().openInputStream(source);
            if (in == null) return false;
            Bitmap bmp = BitmapFactory.decodeStream(in);
            if (bmp == null) return false;
            try (FileOutputStream out = new FileOutputStream(file())) {
                bmp.compress(Bitmap.CompressFormat.JPEG, 92, out);
            }
            bmp.recycle();
            return true;
        } catch (Throwable t) {
            return false;
        } finally {
            try { if (in != null) in.close(); } catch (Throwable ignored) {}
        }
    }

    public Bitmap readBitmap() {
        if (!has()) return null;
        return BitmapFactory.decodeFile(file().getAbsolutePath());
    }

    public Bitmap readThumbnail(int maxDim) {
        if (!has()) return null;
        BitmapFactory.Options probe = new BitmapFactory.Options();
        probe.inJustDecodeBounds = true;
        BitmapFactory.decodeFile(file().getAbsolutePath(), probe);
        int sample = 1;
        while ((probe.outWidth / sample) > maxDim || (probe.outHeight / sample) > maxDim) sample *= 2;
        BitmapFactory.Options opts = new BitmapFactory.Options();
        opts.inSampleSize = sample;
        return BitmapFactory.decodeFile(file().getAbsolutePath(), opts);
    }
}
