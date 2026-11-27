package com.tyz.vanta;

import com.tyz.vanta.mods.ActionMod;
import com.tyz.vanta.mods.Mod;
import com.tyz.vanta.mods.SliderMod;
import com.tyz.vanta.mods.ToggleMod;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Central list of every mod shown in the menu, grouped by category.
 * Defaults flip booleans in ConfigStore + log — safe demo shell.
 * Replace onChange/onInvoke bodies with real game-specific logic for
 * projects you own.
 */
public class ModRegistry {

    public final List<Mod> all;

    private ModRegistry(List<Mod> all) { this.all = all; }

    public Map<Mod.Category, List<Mod>> byCategory() {
        Map<Mod.Category, List<Mod>> out = new EnumMap<>(Mod.Category.class);
        for (Mod.Category c : Mod.Category.values()) out.put(c, new ArrayList<>());
        for (Mod m : all) out.get(m.category).add(m);
        return out;
    }

    public static ModRegistry defaults(final ConfigStore config) {
        List<Mod> m = new ArrayList<>();

        // PLAYER
        m.add(new ToggleMod("player.hud", "Show player HUD", Mod.Category.PLAYER,
            config.getBool("player.hud", true),
            v -> { config.putBool("player.hud", v); Logger.i("mod", "player.hud=" + v); }));
        m.add(new SliderMod("player.sens", "Camera sensitivity", Mod.Category.PLAYER,
            1, 200, config.getInt("player.sens", 100), "%",
            v -> { config.putInt("player.sens", v); Logger.i("mod", "player.sens=" + v); }));

        // VISUALS
        m.add(new ToggleMod("vis.fps", "Show FPS counter", Mod.Category.VISUALS,
            config.getBool("vis.fps", false),
            v -> config.putBool("vis.fps", v)));
        m.add(new SliderMod("vis.ui_scale", "UI scale", Mod.Category.VISUALS,
            50, 200, config.getInt("vis.ui_scale", 100), "%",
            v -> config.putInt("vis.ui_scale", v)));

        // GAME
        m.add(new ToggleMod("game.pause_on_bg", "Pause when minimized", Mod.Category.GAME,
            config.getBool("game.pause_on_bg", true),
            v -> config.putBool("game.pause_on_bg", v)));

        // QOL
        m.add(new ToggleMod("qol.autosave", "Autosave config on exit", Mod.Category.QOL,
            config.getBool("qol.autosave", true),
            v -> config.putBool("qol.autosave", v)));

        // ADVANCED
        m.add(new ToggleMod("adv.verbose_log", "Verbose logging", Mod.Category.ADVANCED,
            config.getBool("adv.verbose_log", false),
            v -> config.putBool("adv.verbose_log", v)));

        // SETTINGS
        m.add(new SliderMod("set.menu_alpha", "Menu transparency", Mod.Category.SETTINGS,
            20, 100, config.getInt("set.menu_alpha", 95), "%",
            v -> config.putInt("set.menu_alpha", v)));
        m.add(new SliderMod("set.menu_scale", "Menu scale", Mod.Category.SETTINGS,
            75, 125, config.getInt("set.menu_scale", 100), "%",
            v -> config.putInt("set.menu_scale", v)));
        m.add(new ActionMod("set.reset", "Reset configuration", Mod.Category.SETTINGS,
            () -> { config.resetAll(); Logger.i("mod", "config reset"); }));

        return new ModRegistry(m);
    }
}
