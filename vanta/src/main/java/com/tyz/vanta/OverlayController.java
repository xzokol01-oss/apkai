package com.tyz.vanta;

import android.annotation.SuppressLint;
import android.content.Context;
import android.graphics.PixelFormat;
import android.os.Build;
import android.view.ContextThemeWrapper;
import android.view.Gravity;
import android.view.LayoutInflater;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

/** Owns bubble + menu windows, handles drag, show/hide. */
public class OverlayController {

    private static final String TAG = "OverlayController";
    private static final int TOUCH_SLOP = 12;
    private static final String KEY_BUBBLE_X = "bubble_x";
    private static final String KEY_BUBBLE_Y = "bubble_y";

    private final Context ctx;
    private final WindowManager wm;
    private final LayoutInflater inflater;
    private final ConfigStore config;
    private final ModRegistry registry;

    private View bubbleView;
    private View menuView;
    private WindowManager.LayoutParams bubbleParams;
    private WindowManager.LayoutParams menuParams;

    public OverlayController(Context ctx) {
        // Wrap in the app theme so Material3 styles resolve inside overlay windows.
        this.ctx = new ContextThemeWrapper(ctx, R.style.Theme_Vanta);
        this.wm = (WindowManager) ctx.getSystemService(Context.WINDOW_SERVICE);
        this.inflater = LayoutInflater.from(this.ctx);
        this.config = new ConfigStore(ctx);
        this.registry = ModRegistry.defaults(config);
    }

    public void attach() { addBubble(); }

    public void detach() {
        safeRemove(menuView); menuView = null;
        safeRemove(bubbleView); bubbleView = null;
    }

    // ---- bubble ----

    @SuppressLint("ClickableViewAccessibility")
    private void addBubble() {
        bubbleView = inflater.inflate(R.layout.overlay_bubble, null);
        bubbleParams = baseParams();
        bubbleParams.gravity = Gravity.START | Gravity.TOP;
        bubbleParams.x = config.getInt(KEY_BUBBLE_X, 32);
        bubbleParams.y = config.getInt(KEY_BUBBLE_Y, 240);

        bubbleView.setOnTouchListener(new View.OnTouchListener() {
            int startX, startY;
            float downRawX, downRawY;
            boolean dragged;

            @Override public boolean onTouch(View v, MotionEvent e) {
                switch (e.getAction()) {
                    case MotionEvent.ACTION_DOWN:
                        startX = bubbleParams.x; startY = bubbleParams.y;
                        downRawX = e.getRawX(); downRawY = e.getRawY();
                        dragged = false;
                        return true;
                    case MotionEvent.ACTION_MOVE: {
                        int dx = (int) (e.getRawX() - downRawX);
                        int dy = (int) (e.getRawY() - downRawY);
                        if (Math.abs(dx) > TOUCH_SLOP || Math.abs(dy) > TOUCH_SLOP) dragged = true;
                        bubbleParams.x = startX + dx;
                        bubbleParams.y = startY + dy;
                        if (bubbleView != null) wm.updateViewLayout(bubbleView, bubbleParams);
                        return true;
                    }
                    case MotionEvent.ACTION_UP:
                        if (!dragged) toggleMenu();
                        else {
                            config.putInt(KEY_BUBBLE_X, bubbleParams.x);
                            config.putInt(KEY_BUBBLE_Y, bubbleParams.y);
                        }
                        return true;
                }
                return false;
            }
        });

        wm.addView(bubbleView, bubbleParams);
    }

    // ---- menu ----

    private void toggleMenu() {
        if (menuView == null) showMenu(); else hideMenu();
    }

    private void showMenu() {
        try {
            menuView = inflater.inflate(R.layout.overlay_menu, null);
            menuParams = baseParams();
            menuParams.gravity = Gravity.CENTER;
            menuParams.width = (int) (ctx.getResources().getDisplayMetrics().widthPixels * 0.9f);
            menuParams.height = WindowManager.LayoutParams.WRAP_CONTENT;

            menuView.findViewById(R.id.btnClose).setOnClickListener(v -> hideMenu());

            final View contentArea = menuView.findViewById(R.id.contentArea);
            menuView.findViewById(R.id.btnCollapse).setOnClickListener(v ->
                contentArea.setVisibility(contentArea.getVisibility() == View.VISIBLE ? View.GONE : View.VISIBLE));

            LinearLayout sidebar = menuView.findViewById(R.id.sidebar);
            LinearLayout body = menuView.findViewById(R.id.body);
            TextView header = menuView.findViewById(R.id.header);

            MenuRenderer renderer = new MenuRenderer(ctx, sidebar, body, header, registry, config::save);
            renderer.renderCategories();

            wm.addView(menuView, menuParams);
        } catch (Throwable t) {
            Logger.e(TAG, "showMenu failed", t);
            menuView = null;
            Toast.makeText(ctx, "Menu failed: " + t.getClass().getSimpleName()
                + " " + (t.getMessage() == null ? "" : t.getMessage()), Toast.LENGTH_LONG).show();
        }
    }

    private void hideMenu() {
        safeRemove(menuView);
        menuView = null;
    }

    // ---- helpers ----

    private WindowManager.LayoutParams baseParams() {
        int type = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            : WindowManager.LayoutParams.TYPE_PHONE;
        return new WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            type,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT);
    }

    private void safeRemove(View v) {
        try { if (v != null && v.isAttachedToWindow()) wm.removeView(v); }
        catch (Throwable t) { Logger.e(TAG, "removeView failed", t); }
    }
}
