package com.tyz.vanta;

import android.content.Context;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.SeekBar;
import android.widget.TextView;

import com.google.android.material.card.MaterialCardView;
import com.google.android.material.switchmaterial.SwitchMaterial;
import com.tyz.vanta.mods.ActionMod;
import com.tyz.vanta.mods.Mod;
import com.tyz.vanta.mods.SliderMod;
import com.tyz.vanta.mods.ToggleMod;

import java.util.List;
import java.util.Map;

/** Builds the sidebar + body for the selected category. Pure view code. */
public class MenuRenderer {

    public interface PersistHook { void save(); }

    private final Context ctx;
    private final LinearLayout sidebar;
    private final LinearLayout body;
    private final TextView header;
    private final ModRegistry registry;
    private final PersistHook onPersist;
    private final LayoutInflater inflater;

    private Mod.Category current = Mod.Category.PLAYER;

    public MenuRenderer(Context ctx, LinearLayout sidebar, LinearLayout body, TextView header,
                        ModRegistry registry, PersistHook onPersist) {
        this.ctx = ctx; this.sidebar = sidebar; this.body = body; this.header = header;
        this.registry = registry; this.onPersist = onPersist;
        this.inflater = LayoutInflater.from(ctx);
    }

    public void renderCategories() {
        sidebar.removeAllViews();
        for (final Mod.Category cat : Mod.Category.values()) {
            Button btn = new Button(ctx);
            btn.setText(ctx.getString(cat.titleRes));
            btn.setAllCaps(false);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            lp.topMargin = dp(4); lp.bottomMargin = dp(4);
            btn.setLayoutParams(lp);
            btn.setOnClickListener(v -> { current = cat; renderBody(); });
            sidebar.addView(btn);
        }
        renderBody();
    }

    private void renderBody() {
        body.removeAllViews();
        header.setText(ctx.getString(current.titleRes));

        Map<Mod.Category, List<Mod>> grouped = registry.byCategory();
        List<Mod> mods = grouped.get(current);
        if (mods == null || mods.isEmpty()) {
            TextView tv = new TextView(ctx);
            tv.setText(R.string.no_mods);
            tv.setPadding(dp(16), dp(16), dp(16), dp(16));
            body.addView(tv);
            return;
        }

        for (Mod m : mods) {
            MaterialCardView card = (MaterialCardView) inflater.inflate(R.layout.item_mod_card, body, false);
            TextView label = card.findViewById(R.id.mod_label);
            ViewGroup switchHolder = card.findViewById(R.id.mod_control_switch);
            ViewGroup sliderHolder = card.findViewById(R.id.mod_control_slider);
            ViewGroup actionHolder = card.findViewById(R.id.mod_control_action);
            label.setText(m.label);
            switchHolder.setVisibility(View.GONE);
            sliderHolder.setVisibility(View.GONE);
            actionHolder.setVisibility(View.GONE);

            if (m instanceof ToggleMod) wireToggle((ToggleMod) m, switchHolder);
            else if (m instanceof SliderMod) wireSlider((SliderMod) m, sliderHolder);
            else if (m instanceof ActionMod) wireAction((ActionMod) m, actionHolder);

            body.addView(card);
        }
    }

    private void wireToggle(final ToggleMod mod, ViewGroup holder) {
        holder.setVisibility(View.VISIBLE);
        SwitchMaterial sw = holder.findViewById(R.id.toggle_switch);
        sw.setChecked(mod.defaultValue);
        sw.setOnCheckedChangeListener((btn, v) -> {
            mod.onChange.onChange(v);
            onPersist.save();
        });
    }

    private void wireSlider(final SliderMod mod, ViewGroup holder) {
        holder.setVisibility(View.VISIBLE);
        SeekBar seek = holder.findViewById(R.id.slider_seek);
        final TextView value = holder.findViewById(R.id.slider_value);
        seek.setMax(mod.max - mod.min);
        seek.setProgress(mod.defaultValue - mod.min);
        value.setText(mod.defaultValue + mod.suffix);
        seek.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override public void onProgressChanged(SeekBar sb, int p, boolean fromUser) {
                int v = mod.min + p;
                value.setText(v + mod.suffix);
                if (fromUser) mod.onChange.onChange(v);
            }
            @Override public void onStartTrackingTouch(SeekBar sb) {}
            @Override public void onStopTrackingTouch(SeekBar sb) { onPersist.save(); }
        });
    }

    private void wireAction(final ActionMod mod, ViewGroup holder) {
        holder.setVisibility(View.VISIBLE);
        Button btn = holder.findViewById(R.id.action_btn);
        btn.setText(R.string.action_run);
        btn.setOnClickListener(v -> { mod.onInvoke.invoke(); onPersist.save(); });
    }

    private int dp(int v) { return (int) (v * ctx.getResources().getDisplayMetrics().density); }
}
