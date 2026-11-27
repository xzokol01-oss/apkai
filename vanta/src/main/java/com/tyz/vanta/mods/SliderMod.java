package com.tyz.vanta.mods;

public class SliderMod extends Mod {
    public final int min, max, defaultValue;
    public final String suffix;
    public final IntChange onChange;

    public SliderMod(String id, String label, Category category,
                     int min, int max, int defaultValue, String suffix, IntChange onChange) {
        super(id, label, category);
        this.min = min; this.max = max; this.defaultValue = defaultValue;
        this.suffix = suffix; this.onChange = onChange;
    }
}
