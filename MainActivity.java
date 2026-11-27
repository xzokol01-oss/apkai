package com.tyz.counter;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.os.Vibrator;
import android.view.Gravity;
import android.view.MotionEvent;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

public class MainActivity extends Activity {
    private int count, best;
    private TextView number, bestText;
    private SharedPreferences prefs;

    private int dp(int v) { return (int) (v * getResources().getDisplayMetrics().density); }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        prefs = getSharedPreferences("counter", MODE_PRIVATE);
        count = prefs.getInt("count", 0);
        best = prefs.getInt("best", 0);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setBackgroundColor(Color.parseColor("#15112B"));
        root.setPadding(dp(16), dp(16), dp(16), dp(16));

        TextView title = new TextView(this);
        title.setText("اضغط الزر!");
        title.setTextColor(Color.parseColor("#B8B0E0"));
        title.setTextSize(20);
        title.setGravity(Gravity.CENTER);
        root.addView(title);

        number = new TextView(this);
        number.setTextColor(Color.WHITE);
        number.setTextSize(96);
        number.setTypeface(Typeface.DEFAULT_BOLD);
        number.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams np = new LinearLayout.LayoutParams(-2, -2);
        np.setMargins(0, dp(12), 0, dp(28));
        root.addView(number, np);

        Button tap = new Button(this);
        tap.setText("اضغط");
        tap.setTextColor(Color.WHITE);
        tap.setTextSize(30);
        tap.setTypeface(Typeface.DEFAULT_BOLD);
        GradientDrawable circle = new GradientDrawable();
        circle.setShape(GradientDrawable.OVAL);
        circle.setColor(Color.parseColor("#FF5A5F"));
        tap.setBackground(circle);
        tap.setStateListAnimator(null);
        tap.setElevation(dp(10));
        root.addView(tap, new LinearLayout.LayoutParams(dp(240), dp(240)));
        tap.setOnTouchListener((v, e) -> {
            if (e.getAction() == MotionEvent.ACTION_DOWN) { v.setScaleX(0.92f); v.setScaleY(0.92f); }
            else if (e.getAction() == MotionEvent.ACTION_UP || e.getAction() == MotionEvent.ACTION_CANCEL) { v.setScaleX(1f); v.setScaleY(1f); }
            return false;
        });
        tap.setOnClickListener(v -> {
            count++;
            if (count > best) best = count;
            update();
            number.setScaleX(1.15f); number.setScaleY(1.15f);
            number.animate().scaleX(1f).scaleY(1f).setDuration(120).start();
            try {
                Vibrator vib = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
                if (vib != null) vib.vibrate(15);
            } catch (Exception ignored) {}
        });

        LinearLayout row = new LinearLayout(this);
        row.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams rp = new LinearLayout.LayoutParams(-2, -2);
        rp.setMargins(0, dp(36), 0, dp(12));
        root.addView(row, rp);
        row.addView(small("− ١", () -> { if (count > 0) count--; update(); }));
        row.addView(small("تصفير", () -> { count = 0; update(); }));

        bestText = new TextView(this);
        bestText.setTextColor(Color.parseColor("#B8B0E0"));
        bestText.setTextSize(15);
        bestText.setGravity(Gravity.CENTER);
        root.addView(bestText);

        setContentView(root);
        update();
    }

    private Button small(String text, Runnable action) {
        Button btn = new Button(this);
        btn.setText(text);
        btn.setTextColor(Color.WHITE);
        btn.setTextSize(16);
        btn.setAllCaps(false);
        GradientDrawable bg = new GradientDrawable();
        bg.setCornerRadius(dp(24));
        bg.setColor(Color.parseColor("#2C2456"));
        btn.setBackground(bg);
        btn.setStateListAnimator(null);
        btn.setPadding(dp(24), 0, dp(24), 0);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-2, dp(48));
        p.setMargins(dp(8), 0, dp(8), 0);
        btn.setLayoutParams(p);
        btn.setOnClickListener(v -> action.run());
        return btn;
    }

    private void update() {
        number.setText(String.valueOf(count));
        bestText.setText("أعلى رقم: " + best);
        prefs.edit().putInt("count", count).putInt("best", best).apply();
    }
}
