package com.tyz.vanta.mods;

public class ToggleMod extends Mod {
    public final boolean defaultValue;
    public final BoolChange onChange;

    public ToggleMod(String id, String label, Category category, boolean defaultValue, BoolChange onChange) {
        super(id, label, category);
        this.defaultValue = defaultValue;
        this.onChange = onChange;
    }
}
