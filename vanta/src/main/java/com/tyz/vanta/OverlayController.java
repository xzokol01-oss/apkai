package com.tyz.vanta;

import android.annotation.SuppressLint;
import android.content.Context;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.os.Build;
import android.view.ContextThemeWrapper;
import android.view.Gravity;
import android.view.LayoutInflater;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.SeekBar;
import android.widget.Switch;
import android.widget.TextView;
import android.widget.Toast;

import com.tyz.vanta.mods.ActionMod;
import com.tyz.vanta.mods.Mod;
import com.tyz.vanta.mods.SliderMod;
import com.tyz.vanta.mods.ToggleMod;

import java.util.List;
import java.util.Map;

/**
 * Owns bubble + menu windows. Menu is built in code, framework widgets only,
 * zero XML inflation so theme attr resolution can't crash the service.
 */
public class OverlayController {

    private static final String TAG = "OverlayController";
    private static final int TOUCH_SLOP = 12;
    private static final String KEY_BUBBLE_X = "bubble_x";
    private static final String KEY_BUBBLE_Y = "bubble_y";

    private final Context base;
    private final Context themed;
    private final WindowManager wm;
    private final ConfigStore config;
    private final ModRegistry registry;

    private View bubbleView;
    private View menuView;
    private WindowManager.LayoutParams bubbleParams;
    private WindowManager.LayoutParams menuParams;

    private Mod.Category currentCategory = Mod.Category.PLAYER;

    public OverlayController(Context ctx) {
        this.base = ctx;
        this.themed = new ContextThemeWrapper(ctx, R.style.Theme_Vanta);
        this.wm = (WindowManager) ctx.getSystemService(Context.WINDOW_SERVICE);
        this.config = new ConfigStore(ctx);
        this.registry = ModRegistry.defaults(config);
    }

    public void attach() {
        try { addBubble(); }
        catch (Throwable t) { report("attach", t); }
    }

    public void detach() {
        safeRemove(menuView); menuView = null;
        safeRemove(bubbleView); bubbleView = null;
    }

    // ---- bubble ----

    @SuppressLint("ClickableViewAccessibility")
    private void addBubble() {
        // Build bubble in code — no XML dependency.
        FrameLayout frame = new FrameLayout(themed);
        int size = dp(56);
        frame.setLayoutParams(new ViewGroup.LayoutParams(size, size));
        android.graphics.drawable.GradientDrawable bg = new android.graphics.drawable.GradientDrawable();
        bg.setShape(android.graphics.drawable.GradientDrawable.OVAL);
        bg.setColor(Color.parseColor("#CC0B0D12"));
        bg.setStroke(dp(1), Color.parseColor("#3A5CB0"));
        frame.setBackground(bg);
        frame.setElevation(dp(12));

        TextView label = new TextView(themed);
        label.setText("V");
        label.setTextColor(Color.parseColor("#E7EAF0"));
        label.setTextSize(22);
        label.setTypeface(label.getTypeface(), android.graphics.Typeface.BOLD);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.gravity = Gravity.CENTER;
        frame.addView(label, lp);

        bubbleView = frame;
        bubbleParams = baseParams();
        bubbleParams.gravity = Gravity.START | Gravity.TOP;
        bubbleParams.x = config.getInt(KEY_BUBBLE_X, 32);
        bubbleParams.y = config.getInt(KEY_BUBBLE_Y, 240);

        bubbleView.setOnTouchListener(new View.OnTouchListener() {
            int startX, startY;
            float downRawX, downRawY;
            boolean dragged;

            @Override public boolean onTouch(View v, MotionEvent e) {
                try {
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
                } catch (Throwable t) {
                    report("onTouch", t);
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
            menuView = buildMenu();
            menuParams = baseParams();
            menuParams.gravity = Gravity.CENTER;
            menuParams.width = (int) (base.getResources().getDisplayMetrics().widthPixels * 0.9f);
            menuParams.height = WindowManager.LayoutParams.WRAP_CONTENT;
            wm.addView(menuView, menuParams);
        } catch (Throwable t) {
            menuView = null;
            report("showMenu", t);
            try {
                Toast.makeText(base, "Menu failed: " + t.getClass().getSimpleName()
                    + " — open the app to see details", Toast.LENGTH_LONG).show();
            } catch (Throwable ignored) {}
        }
    }

    private void hideMenu() {
        safeRemove(menuView);
        menuView = null;
    }

    /** Build the entire menu in code — no XML, no AppCompat dependency, no Material. */
    private View buildMenu() {
        LinearLayout root = new LinearLayout(themed);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(12), dp(12), dp(12), dp(12));

        android.graphics.drawable.GradientDrawable panel = new android.graphics.drawable.GradientDrawable();
        panel.setShape(android.graphics.drawable.GradientDrawable.RECTANGLE);
        panel.setColor(Color.parseColor("#F213161D"));
        panel.setCornerRadius(dp(18));
        panel.setStroke(dp(1), Color.parseColor("#232833"));
        root.setBackground(panel);
        root.setElevation(dp(18));

        // header
        LinearLayout header = new LinearLayout(themed);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.setGravity(Gravity.CENTER_VERTICAL);

        final TextView headerLabel = new TextView(themed);
        headerLabel.setText(themed.getString(currentCategory.titleRes));
        headerLabel.setTextColor(Color.parseColor("#E7EAF0"));
        headerLabel.setTextSize(18);
        headerLabel.setTypeface(headerLabel.getTypeface(), android.graphics.Typeface.BOLD);
        LinearLayout.LayoutParams hlp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        header.addView(headerLabel, hlp);

        Button close = new Button(themed);
        close.setText("Close");
        close.setOnClickListener(v -> hideMenu());
        header.addView(close);

        root.addView(header);

        // body container (sidebar + content)
        LinearLayout content = new LinearLayout(themed);
        content.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams clp = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, dp(420));
        clp.topMargin = dp(8);
        content.setLayoutParams(clp);

        // sidebar
        ScrollView sidebarScroll = new ScrollView(themed);
        sidebarScroll.setLayoutParams(new LinearLayout.LayoutParams(dp(110), ViewGroup.LayoutParams.MATCH_PARENT));
        final LinearLayout sidebar = new LinearLayout(themed);
        sidebar.setOrientation(LinearLayout.VERTICAL);
        sidebarScroll.addView(sidebar);
        content.addView(sidebarScroll);

        // body
        ScrollView bodyScroll = new ScrollView(themed);
        bodyScroll.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 1f));
        final LinearLayout body = new LinearLayout(themed);
        body.setOrientation(LinearLayout.VERTICAL);
        body.setPadding(dp(4), 0, 0, 0);
        bodyScroll.addView(body);
        content.addView(bodyScroll);

        root.addView(content);

        // populate sidebar
        for (final Mod.Category cat : Mod.Category.values()) {
            Button b = new Button(themed);
            b.setText(themed.getString(cat.titleRes));
            b.setAllCaps(false);
            LinearLayout.LayoutParams blp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            blp.topMargin = dp(4);
            b.setLayoutParams(blp);
            b.setOnClickListener(v -> {
                currentCategory = cat;
                headerLabel.setText(themed.getString(cat.titleRes));
                renderBody(body);
            });
            sidebar.addView(b);
        }

        renderBody(body);
        return root;
    }

    private void renderBody(LinearLayout body) {
        body.removeAllViews();
        Map<Mod.Category, List<Mod>> grouped = registry.byCategory();
        List<Mod> mods = grouped.get(currentCategory);
        if (mods == null || mods.isEmpty()) {
            TextView tv = new TextView(themed);
            tv.setText("No mods in this category.");
            tv.setTextColor(Color.parseColor("#8A93A6"));
            tv.setPadding(dp(16), dp(16), dp(16), dp(16));
            body.addView(tv);
            return;
        }
        for (Mod m : mods) {
            body.addView(buildCard(m));
        }
    }

    private View buildCard(Mod m) {
        LinearLayout card = new LinearLayout(themed);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(12), dp(10), dp(12), dp(10));
        LinearLayout.LayoutParams clp = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        clp.topMargin = dp(6); clp.bottomMargin = dp(6);
        card.setLayoutParams(clp);

        android.graphics.drawable.GradientDrawable bg = new android.graphics.drawable.GradientDrawable();
        bg.setShape(android.graphics.drawable.GradientDrawable.RECTANGLE);
        bg.setColor(Color.parseColor("#1A1E27"));
        bg.setCornerRadius(dp(14));
        bg.setStroke(dp(1), Color.parseColor("#232833"));
        card.setBackground(bg);

        TextView label = new TextView(themed);
        label.setText(m.label);
        label.setTextColor(Color.parseColor("#E7EAF0"));
        label.setTextSize(15);
        card.addView(label);

        if (m instanceof ToggleMod) {
            final ToggleMod t = (ToggleMod) m;
            Switch sw = new Switch(themed);
            sw.setChecked(t.defaultValue);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            lp.topMargin = dp(6); lp.gravity = Gravity.END;
            sw.setLayoutParams(lp);
            sw.setOnCheckedChangeListener((b, v) -> {
                try { t.onChange.onChange(v); config.save(); }
                catch (Throwable ex) { report("toggle:" + t.id, ex); }
            });
            card.addView(sw);
        } else if (m instanceof SliderMod) {
            final SliderMod s = (SliderMod) m;
            LinearLayout row = new LinearLayout(themed);
            row.setOrientation(LinearLayout.HORIZONTAL);
            row.setGravity(Gravity.CENTER_VERTICAL);
            LinearLayout.LayoutParams rowLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            rowLp.topMargin = dp(6);
            row.setLayoutParams(rowLp);

            SeekBar seek = new SeekBar(themed);
            seek.setMax(s.max - s.min);
            seek.setProgress(s.defaultValue - s.min);
            row.addView(seek, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

            final TextView value = new TextView(themed);
            value.setText(s.defaultValue + s.suffix);
            value.setTextColor(Color.parseColor("#8A93A6"));
            value.setMinimumWidth(dp(50));
            value.setGravity(Gravity.END);
            row.addView(value);

            seek.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
                @Override public void onProgressChanged(SeekBar sb, int p, boolean fromUser) {
                    int v = s.min + p;
                    value.setText(v + s.suffix);
                    if (fromUser) {
                        try { s.onChange.onChange(v); }
                        catch (Throwable ex) { report("slider:" + s.id, ex); }
                    }
                }
                @Override public void onStartTrackingTouch(SeekBar sb) {}
                @Override public void onStopTrackingTouch(SeekBar sb) { config.save(); }
            });
            card.addView(row);
        } else if (m instanceof ActionMod) {
            final ActionMod a = (ActionMod) m;
            Button btn = new Button(themed);
            btn.setText("Run");
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            lp.topMargin = dp(6); lp.gravity = Gravity.END;
            btn.setLayoutParams(lp);
            btn.setOnClickListener(v -> {
                try { a.onInvoke.invoke(); config.save(); }
                catch (Throwable ex) { report("action:" + a.id, ex); }
            });
            card.addView(btn);
        }

        return card;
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

    private int dp(int v) {
        return (int) (v * base.getResources().getDisplayMetrics().density);
    }

    private void report(String tag, Throwable t) {
        Logger.e(TAG, tag, t);
        CrashLog.record(base, tag, t);
    }
}
