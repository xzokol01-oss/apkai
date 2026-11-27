package com.tyz.vanta.mods;

import com.tyz.vanta.R;

/** Base contract for every mod option in the menu. */
public abstract class Mod {
    public final String id;
    public final String label;
    public final Category category;

    protected Mod(String id, String label, Category category) {
        this.id = id; this.label = label; this.category = category;
    }

    public enum Category {
        PLAYER(R.string.cat_player),
        VISUALS(R.string.cat_visuals),
        GAME(R.string.cat_game),
        QOL(R.string.cat_qol),
        ADVANCED(R.string.cat_advanced),
        SETTINGS(R.string.cat_settings);

        public final int titleRes;
        Category(int titleRes) { this.titleRes = titleRes; }
    }

    public interface BoolChange { void onChange(boolean value); }
    public interface IntChange { void onChange(int value); }
    public interface Action { void invoke(); }
}
