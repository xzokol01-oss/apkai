# apkai

Two Android apps, built automatically by GitHub Actions on every push.

| App | Folder | APK artifact |
|---|---|---|
| **نور (Noor)**: Islamic app (adhan, Quran, adhkar, qibla…) | `islamic/` | `noor-islamic-apk` |
| Tap counter | `app/` | `counter-apk` |
| **VANTA Mod Menu**: floating overlay bubble + dark Material menu, extensible via a central `ModRegistry` (framework shell — add your own hooks for projects you own) | `vanta/` | `vanta-mod-menu-apk` |
| **كاميرا وهمية (CamMask)**: acts as an `ACTION_IMAGE_CAPTURE` handler — when any app asks for a camera picture, returns a chosen image from the gallery instead. Intent-based; does not intercept Camera2/video calls (that needs root). | `cammask/` | `cammask-apk` |
| **وكيل الجوال (Phone Agent)**: Arabic chat front end for Claude Code + [phone-harness](https://github.com/ShawnPana/phone-harness) running in Termux. Starts a local bridge (`phoneagent/termux/bridge.js`) through Termux's RUN_COMMAND intent. One-time setup: `curl -fsSL https://raw.githubusercontent.com/xzokol01-oss/apkai/main/phoneagent/termux/setup.sh \| bash` | `phoneagent/` | `phone-agent-apk` |

## Get the APK
1. Open the **Actions** tab, then the latest **Build APK** run.
2. Download **noor-islamic-apk** from Artifacts and unzip it.
3. Install `islamic-debug.apk` (allow installs from unknown sources).

## Noor: what's inside
- **Prayer times**: calculated on the device (PrayTimes.org / Meeus algorithm), 14 methods, Standard/Hanafi Asr, high-latitude rules, per-prayer offsets, DST override, GPS or 50 cities or manual coordinates.
- **Adhan**: AlarmManager exact alarms, scheduled 14 days ahead, re-scheduled after reboot, time or time-zone change, and app update. Per prayer: full adhan / short alert / silent / off. Separate Fajr sound, volume, test button. Plays from a foreground service with a Stop action. **No adhan recording is bundled** (licensing). The user picks an audio file; otherwise the device alarm tone plays.
- **Quran**: full Tanzil Uthmani text, downloaded at build time and checked (114 surahs / 6236 ayahs / 604 pages). Juz, hizb, page jump, search without diacritics, bookmarks, last position, font and size, tafsir (Muyassar, Jalalayn), 7 translations (online, cached after first load), copy and share.
- **Player**: 12 reciters (Islamic Network CDN, one file per ayah), current-ayah highlighting, ayah and range repeat, continuous play across surahs, speed, sleep timer, mini player, per-surah offline download.
- **Adhkar**: 11 categories, 101 items, each with a hadith reference. Quranic items are rendered from the Quran text itself, never retyped. Counters, progress, favourites, share, focus mode.
- **Qibla**: great-circle bearing plus rotation-vector compass with magnetic-declination correction, accuracy and calibration warning. No direction is shown without real sensor data.
- **Hijri calendar** (Umm al-Qura via ICU, manual correction), occasions, recommended fasts, personal reminders.
- **Tasbih**, **worship tracker** (optional, non-judgemental), **search**, **settings**, **backup/restore** to Downloads, Arabic/English, light/dark.

## Known limitations (honest list)
- No lock-screen media controls. Recitation keeps playing while the app is in the background but is not a media service.
- Text mushaf with page markers, not Madinah page images.
- Tafsir, translations and streaming need internet the first time.
- Some OEMs kill background apps aggressively. The app links to battery-optimisation settings.
- `USE_EXACT_ALARM` is declared; Google Play requires a justification for it if you publish there.

## Tests
`node islamic/tests/core.test.js` checks prayer times, Qibla and Hijri dates. `node islamic/tests/content.test.js` validates every adhkar item and Quran reference. Both run in CI before the build.
