// Core: storage, i18n, native bridge, helpers.
(function (root) {
  'use strict';
  const PREFIX = 'noor.';
  const Store = {
    get(k, def) {
      try { const v = localStorage.getItem(PREFIX + k); return v === null ? def : JSON.parse(v); } catch (e) { return def; }
    },
    set(k, v) { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(PREFIX + k); } catch (e) {} },
    all() {
      const o = {};
      try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(PREFIX)) o[k.slice(PREFIX.length)] = JSON.parse(localStorage.getItem(k)); } } catch (e) {}
      return o;
    }
  };

  // IndexedDB key-value cache (tafsir, translations, downloaded Quran fallback)
  const DB = (() => {
    let dbp = null;
    const open = () => dbp || (dbp = new Promise((res, rej) => {
      try {
        const r = indexedDB.open('noor', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      } catch (e) { rej(e); }
    }));
    const tx = (mode, fn) => open().then(db => new Promise((res, rej) => {
      const t = db.transaction('kv', mode), s = t.objectStore('kv'), q = fn(s);
      t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error);
    }));
    return {
      get: k => tx('readonly', s => s.get(k)).catch(() => undefined),
      set: (k, v) => tx('readwrite', s => s.put(v, k)).catch(() => undefined),
      keys: () => tx('readonly', s => s.getAllKeys()).catch(() => []),
      del: k => tx('readwrite', s => s.delete(k)).catch(() => undefined),
      clear: () => tx('readwrite', s => s.clear()).catch(() => undefined)
    };
  })();

  // Native bridge with safe fallbacks for running in a normal browser.
  const has = typeof root.Android !== 'undefined';
  const N = new Proxy({}, {
    get(_, name) {
      return (...args) => {
        try { if (has && typeof root.Android[name] === 'function') return root.Android[name](...args); } catch (e) { console.warn('native', name, e); }
        return undefined;
      };
    }
  });
  const Native = {
    available: has,
    call: N,
    listeners: {},
    on(ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); },
    off(ev, fn) { this.listeners[ev] = (this.listeners[ev] || []).filter(f => f !== fn); },
    emit(ev, ...a) { (this.listeners[ev] || []).forEach(f => { try { f(...a); } catch (e) { console.error(e); } }); },
    onLocation(lat, lng, acc) { this.emit('location', lat, lng, acc); },
    onLocationError(code) { this.emit('locationError', code); },
    onHeading(h, acc) { this.emit('heading', h, acc); },
    onCompassUnavailable() { this.emit('compassUnavailable'); },
    onNotificationPermission(ok) { this.emit('notifPerm', ok); },
    onResume() { this.emit('resume'); }
  };

  const I18N = {
    ar: {
      home: 'الرئيسية', quran: 'المصحف', prayer: 'الصلاة', azkar: 'الأذكار', more: 'المزيد',
      qibla: 'القبلة', calendar: 'التقويم', tasbih: 'المسبحة', tracker: 'متابعة العبادات', search: 'البحث', settings: 'الإعدادات',
      fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء',
      next: 'الصلاة القادمة', current: 'الوقت الحالي', remaining: 'متبقٍ', morning_greet: 'صباح الخير', evening_greet: 'مساء الخير',
      play_quran: 'استمع للقرآن', daily_ayah: 'آية اليوم', daily_dhikr: 'ذكر اليوم', today: 'إنجاز اليوم',
      set_location: 'حدد موقعك', no_location: 'لم يُحدَّد الموقع بعد', locate: 'استخدم موقعي', choose_city: 'اختر مدينة',
      back: 'رجوع', close: 'إغلاق', save: 'حفظ', cancel: 'إلغاء', reset: 'تصفير', confirm: 'تأكيد', share: 'مشاركة', copy: 'نسخ', copied: 'تم النسخ',
      surahs: 'السور', juz: 'الأجزاء', bookmarks: 'العلامات', page: 'صفحة', ayah: 'آية', makki: 'مكية', madani: 'مدنية',
      tafsir: 'التفسير', translation: 'الترجمة', play: 'تشغيل', pause: 'إيقاف مؤقت', repeat: 'تكرار', download: 'تنزيل',
      last_read: 'متابعة القراءة', go_page: 'انتقل إلى صفحة', offline: 'غير متصل بالإنترنت', needs_net: 'يحتاج اتصالاً بالإنترنت',
      done: 'تم', of: 'من', favorites: 'المفضلة', source: 'المصدر', light: 'فاتح', dark: 'داكن', system: 'حسب النظام'
    },
    en: {
      home: 'Home', quran: 'Quran', prayer: 'Prayer', azkar: 'Adhkar', more: 'More',
      qibla: 'Qibla', calendar: 'Calendar', tasbih: 'Tasbih', tracker: 'Worship tracker', search: 'Search', settings: 'Settings',
      fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha',
      next: 'Next prayer', current: 'Current', remaining: 'remaining', morning_greet: 'Good morning', evening_greet: 'Good evening',
      play_quran: 'Listen to Quran', daily_ayah: 'Verse of the day', daily_dhikr: 'Dhikr of the day', today: "Today's progress",
      set_location: 'Set your location', no_location: 'Location not set yet', locate: 'Use my location', choose_city: 'Choose a city',
      back: 'Back', close: 'Close', save: 'Save', cancel: 'Cancel', reset: 'Reset', confirm: 'Confirm', share: 'Share', copy: 'Copy', copied: 'Copied',
      surahs: 'Surahs', juz: 'Juz', bookmarks: 'Bookmarks', page: 'Page', ayah: 'Ayah', makki: 'Meccan', madani: 'Medinan',
      tafsir: 'Tafsir', translation: 'Translation', play: 'Play', pause: 'Pause', repeat: 'Repeat', download: 'Download',
      last_read: 'Continue reading', go_page: 'Go to page', offline: 'You are offline', needs_net: 'Needs an internet connection',
      done: 'Done', of: 'of', favorites: 'Favorites', source: 'Source', light: 'Light', dark: 'Dark', system: 'System'
    }
  };
  const lang = () => Store.get('settings', {}).lang || 'ar';
  const t = (k) => (I18N[lang()] && I18N[lang()][k]) || I18N.ar[k] || k;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  const num = (n) => lang() === 'ar' ? String(n).replace(/\d/g, d => AR_DIGITS[d]) : String(n);
  const pad = n => String(n).padStart(2, '0');

  // Arabic normalisation for search (removes diacritics & Quranic marks, unifies letters).
  const normalize = s => String(s || '')
    .replace(/[ؐ-ًؚ-ٰٟۖ-ۭ࣓-ࣿـ]/g, '')
    .replace(/[ٱأإآا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ').trim().toLowerCase();

  const todayKey = (d) => { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };

  const xhrJSON = (url) => new Promise((res, rej) => {
    const x = new XMLHttpRequest();
    x.open('GET', url);
    x.timeout = 60000;
    x.onload = () => {
      if (x.status === 0 || (x.status >= 200 && x.status < 300)) { try { res(JSON.parse(x.responseText)); } catch (e) { rej(e); } }
      else rej(new Error('HTTP ' + x.status));
    };
    x.onerror = () => rej(new Error('network'));
    x.ontimeout = () => rej(new Error('timeout'));
    x.send();
  });

  root.Core = { Store, DB, Native, I18N, t, lang, esc, num, pad, normalize, todayKey, xhrJSON };
  root.Native = Native;
})(this);
