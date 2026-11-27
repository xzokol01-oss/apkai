package com.tyz.vanta.mods;

public class ActionMod extends Mod {
    public final Action onInvoke;

    public ActionMod(String id, String label, Category category, Action onInvoke) {
        super(id, label, category);
        this.onInvoke = onInvoke;
    }
}
