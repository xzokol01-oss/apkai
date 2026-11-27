// App shell: settings, router, UI helpers, prayer engine glue, home, prayer & settings screens.
(function (root) {
  'use strict';
  const { Store, Native, t, lang, esc, num, pad, todayKey } = Core;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));

  // ---------- icons (one consistent 24px line set) ----------
  const P = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    book: '<path d="M12 6c-2-1.5-5-2-8-1.5V19c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5c-3-.5-6 0-8 1.5z"/><path d="M12 6v14.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    beads: '<circle cx="12" cy="5" r="2"/><circle cx="17" cy="8" r="2"/><circle cx="18" cy="14" r="2"/><circle cx="7" cy="8" r="2"/><circle cx="6" cy="14" r="2"/><path d="M12 17v4"/><circle cx="12" cy="17" r="2"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    chart: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.6 1.6 0 00-2.7 1.1V21a2 2 0 11-4 0v-.1a1.6 1.6 0 00-2.7-1.1l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.6 1.6 0 00-1.1-2.7H3a2 2 0 110-4h.1a1.6 1.6 0 001.1-2.7l-.1-.1a2 2 0 112.8-2.8l.1.1A1.6 1.6 0 009.7 4V3a2 2 0 114 0v.1a1.6 1.6 0 002.7 1.1l.1-.1a2 2 0 112.8 2.8l-.1.1a1.6 1.6 0 001.1 2.7H21a2 2 0 110 4h-.1a1.6 1.6 0 00-1.5 1.3z"/>',
    back: '<path d="M15 18l-6-6 6-6"/>', fwd: '<path d="M9 18l6-6-6-6"/>',
    play: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
    next: '<path d="M6 5l9 7-9 7z" fill="currentColor"/><path d="M18 5v14"/>', prev: '<path d="M18 5l-9 7 9 7z" fill="currentColor"/><path d="M6 5v14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', pin: '<path d="M12 21s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    bookmark: '<path d="M6 4h12v17l-6-4-6 4z"/>', share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 11l7.6-3.8M8.2 13l7.6 3.8"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>', bed: '<path d="M3 18V8M21 18v-5a3 3 0 00-3-3H9v8M3 14h18"/><circle cx="6" cy="11" r="1.5"/>',
    sunrise: '<path d="M4 18h16M7 14a5 5 0 0110 0M12 4v4M9 6l3-3 3 3"/>', mosque: '<path d="M4 20h16M6 20v-7a6 6 0 0112 0v7"/><path d="M12 3v4M10 20v-4a2 2 0 014 0v4"/>',
    food: '<path d="M7 3v8M5 3v5a2 2 0 004 0V3M7 11v10M17 3c-2 0-3 3-3 6s1 4 3 4v8"/>', hands: '<path d="M8 13V6a1.5 1.5 0 013 0v5M11 11V4.5a1.5 1.5 0 013 0V11M14 11V6a1.5 1.5 0 013 0v7c0 4-3 7-6 7s-5-2-6-4l-2-4a1.5 1.5 0 012.6-1.5L8 13"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>', bell: '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 21h4"/>',
    repeat: '<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 014-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 01-4 4H4"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>', star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', plus: '<path d="M12 5v14M5 12h14"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', speed: '<path d="M5 18a8 8 0 1114 0"/><path d="M12 14l4-5"/>'
  };
  const ic = (n, cls) => `<svg class="i ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;

  // ---------- settings ----------
  const DEFAULTS = {
    lang: 'ar', theme: 'system', qsize: 28, qfont: 'AmiriQuran',
    loc: null, method: 'UmmAlQura', asr: 'Standard', highLat: 'AngleBased', offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }, dst: 0,
    adhan: { fajr: 'adhan', dhuhr: 'adhan', asr: 'adhan', maghrib: 'adhan', isha: 'adhan', sunrise: 'off' },
    sounds: { all: '', fajr: '' }, soundNames: { all: '', fajr: '' }, volume: 0.9, preAlert: 0,
    rem: { morning: { on: false, at: '06:30' }, evening: { on: false, at: '16:30' }, quran: { on: false, at: '21:00' }, witr: { on: false, at: '22:30' }, events: { on: true, at: '08:00' } },
    custom: [], reciter: 'ar.alafasy', bitrate: 'high', translation: 'en.sahih', tafsir: 'ar.muyassar', showTr: false,
    hijriOffset: 0, haptics: true, tasbihSound: false, tracker: true,
    homeOrder: ['prayers', 'quick', 'player', 'ayah', 'dhikr', 'progress']
  };
  const S = Object.assign({}, DEFAULTS, Store.get('settings', {}));
  for (const k of ['offsets', 'adhan', 'sounds', 'soundNames', 'rem']) S[k] = Object.assign({}, DEFAULTS[k], S[k] || {});
  const save = () => { Store.set('settings', S); };

  // ---------- UI helpers ----------
  function toast(msg) {
    const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; document.body.appendChild(d);
    setTimeout(() => d.remove(), 2400);
  }
  function sheet(title, html, onMount) {
    const s = document.createElement('div'); s.className = 'scrim';
    s.innerHTML = `<div class="sheet" role="dialog" aria-label="${esc(title)}"><div class="grab"></div><h2>${esc(title)}</h2>${html}</div>`;
    s.addEventListener('click', e => { if (e.target === s) close(); });
    const close = () => { s.remove(); sheets = sheets.filter(x => x !== close); };
    sheets.push(close);
    document.body.appendChild(s);
    if (onMount) onMount(s.firstElementChild, close);
    return close;
  }
  let sheets = [];
  function confirmBox(msg, okLabel) {
    return new Promise(res => {
      sheet(t('confirm'), `<p>${esc(msg)}</p><div class="row"><button class="btn grow" data-ok>${esc(okLabel || t('confirm'))}</button><button class="btn ghost grow" data-no>${t('cancel')}</button></div>`,
        (el, close) => { $('[data-ok]', el).onclick = () => { close(); res(true); }; $('[data-no]', el).onclick = () => { close(); res(false); }; });
    });
  }
  const haptic = (ms) => { if (S.haptics) Native.call.vibrate(ms || 12); };
  const share = (text) => { if (Native.available) Native.call.share(text); else if (navigator.share) navigator.share({ text }).catch(() => {}); else copy(text); };
  const copy = (text) => {
    if (Native.available) Native.call.copy(text);
    else if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
    toast(t('copied'));
  };

  // ---------- theme / language ----------
  function applyTheme() {
    const dark = S.theme === 'dark' || (S.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.style.setProperty('--qsize', S.qsize + 'px');
    const fonts = { AmiriQuran: "'AmiriQuran','Scheherazade','NotoNaskh',serif", Scheherazade: "'Scheherazade','AmiriQuran',serif", NotoNaskh: "'NotoNaskh','AmiriQuran',serif" };
    document.documentElement.style.setProperty('--quran-font', fonts[S.qfont] || fonts.AmiriQuran);
    Native.call.setBars(dark ? '#0A1512' : '#0B2A21');
  }
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) {}

  // ---------- prayer engine glue ----------
  const PKEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const Prayer = {
    tz() { return (S.loc && S.loc.tz) || Intl.DateTimeFormat().resolvedOptions().timeZone; },
    partsIn(date) {
      const f = new Intl.DateTimeFormat('en-CA', { timeZone: this.tz(), year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
      return f.split('-').map(Number);
    },
    ramadan(date) { const [y, m, d] = this.partsIn(date); return Hijri.toHijri(new Date(Date.UTC(y, m - 1, d)), S.hijriOffset).m === 9; },
    day(date) {
      if (!S.loc) return null;
      const parts = this.partsIn(date);
      return PrayTime.getTimes(parts, S.loc.lat, S.loc.lng, { method: S.method, asr: S.asr, highLat: S.highLat, offsets: S.offsets, dstHours: S.dst, ramadan: this.ramadan(date) });
    },
    fmt(d) {
      if (!d) return '--:--';
      return new Intl.DateTimeFormat(lang() === 'ar' ? 'ar-u-nu-arab' : 'en', { hour: 'numeric', minute: '2-digit', timeZone: this.tz() }).format(d);
    },
    state(now) {
      now = now || new Date();
      const today = this.day(now); if (!today) return null;
      const tomorrow = this.day(new Date(now.getTime() + 864e5));
      const five = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
      let next = five.find(k => today[k] && today[k] > now), nextAt, nextDay = today;
      if (next) nextAt = today[next]; else { next = 'fajr'; nextAt = tomorrow.fajr; nextDay = tomorrow; }
      let current = null;
      for (const k of five) if (today[k] && today[k] <= now) current = k;
      if (current === 'fajr' && today.sunrise <= now) current = null; // between sunrise and dhuhr
      if (!current && now < today.fajr) current = 'isha';
      const prevAt = current ? (current === 'isha' && now < today.fajr ? this.day(new Date(now.getTime() - 864e5)).isha : today[current]) : today.sunrise;
      return { today, tomorrow, next, nextAt, current, prevAt, nextDay };
    },
    schedule() {
      if (!Native.available || !S.loc) return 0;
      const list = [], now = Date.now();
      const locName = S.loc.name || '';  // notifications are in Arabic
      for (let i = 0; i < 14; i++) {
        const date = new Date(now + i * 864e5), d = this.day(date);
        PKEYS.forEach((k, j) => {
          const mode = S.adhan[k] || 'off'; if (mode === 'off' || !d[k]) return;
          const at = d[k].getTime();
          const sound = k === 'fajr' && S.sounds.fajr ? S.sounds.fajr : S.sounds.all;
          list.push({ id: 1000 + i * 10 + j, at, kind: 'prayer', mode, sound, volume: S.volume,
            title: k === 'sunrise' ? 'وقت الشروق' : `حان الآن موعد صلاة ${I18N_AR[k]}`, body: `${Prayer.fmt(d[k])} — ${locName}` });
          if (S.preAlert > 0 && k !== 'sunrise')
            list.push({ id: 3000 + i * 10 + j, at: at - S.preAlert * 60000, kind: 'reminder', mode: 'beep', title: `اقترب وقت ${I18N_AR[k]}`, body: `بعد ${S.preAlert} دقائق` });
        });
        const local = (hm) => { const [h, m] = hm.split(':').map(Number); const x = new Date(date); x.setHours(h, m, 0, 0); return x.getTime(); };
        const R = [['morning', 'أذكار الصباح', 'وقت أذكار الصباح'], ['evening', 'أذكار المساء', 'وقت أذكار المساء'], ['quran', 'وردك من القرآن', 'حان وقت قراءة وردك اليومي'], ['witr', 'صلاة الوتر', 'لا تنسَ صلاة الوتر قبل الفجر']];
        R.forEach(([k, title, body], j) => { const r = S.rem[k]; if (r && r.on) list.push({ id: 5000 + i * 10 + j, at: local(r.at), kind: 'reminder', mode: 'beep', title, body }); });
        if (S.rem.events.on) {
          const [y, m, dd] = this.partsIn(date);
          const info = Hijri.dayInfo(new Date(Date.UTC(y, m - 1, dd)), S.hijriOffset);
          const tomorrowInfo = Hijri.dayInfo(new Date(Date.UTC(y, m - 1, dd + 1)), S.hijriOffset);
          if (info.events.length) list.push({ id: 6000 + i, at: local(S.rem.events.at), kind: 'reminder', mode: 'beep', title: info.events[0].ar, body: 'مناسبة اليوم' });
          const tf = tomorrowInfo.events.filter(e => e.fast).concat(tomorrowInfo.fasts.filter(f => f.ar === 'الأيام البيض'));
          if (tf.length) list.push({ id: 6500 + i, at: local('20:00'), kind: 'reminder', mode: 'beep', title: 'تذكير بالصيام', body: 'غدًا: ' + tf[0].ar });
        }
        S.custom.forEach((c, j) => {
          if (!c.on) return;
          if (c.date) { if (c.date !== todayKey(date)) return; } else if (c.days && c.days.length && !c.days.includes(date.getDay())) return;
          list.push({ id: 7000 + j * 20 + i, at: local(c.at), kind: 'reminder', mode: 'beep', title: c.title || 'تذكير', body: c.body || '' });
        });
      }
      const future = list.filter(x => x.at > now);
      return Native.call.scheduleAlarms(JSON.stringify(future)) || 0;
    }
  };
  const I18N_AR = Core.I18N.ar;
  const locName = () => S.loc ? (lang() === 'en' && S.loc.nameEn ? S.loc.nameEn : S.loc.name) : '';

  // ---------- location ----------
  function locate() {
    return new Promise((res, rej) => {
      if (!Native.available) {
        if (!navigator.geolocation) return rej('unavailable');
        navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lng: p.coords.longitude }), e => rej(e.code === 1 ? 'denied' : 'unavailable'), { timeout: 20000 });
        return;
      }
      const ok = (lat, lng) => { done(); res({ lat, lng }); }, bad = (c) => { done(); rej(c); };
      const done = () => { Native.off('location', ok); Native.off('locationError', bad); };
      Native.on('location', ok); Native.on('locationError', bad);
      Native.call.requestLocation();
    });
  }
  const LOC_ERR = { denied: 'تم رفض إذن الموقع. يمكنك اختيار مدينة يدويًا أو منح الإذن من إعدادات الجهاز.', disabled: 'خدمة الموقع مطفأة في الجهاز. فعّلها ثم أعد المحاولة.', timeout: 'تعذّر تحديد الموقع في الوقت المحدد. جرّب في مكان مفتوح أو اختر مدينة.', unavailable: 'تحديد الموقع غير متاح على هذا الجهاز.' };
  function nearestCity(lat, lng) {
    let best = null, bd = 1e9;
    for (const c of Data.CITIES) { const d = (c.lat - lat) ** 2 + ((c.lng - lng) * Math.cos(lat * Math.PI / 180)) ** 2; if (d < bd) { bd = d; best = c; } }
    return bd < 1.2 ? best : null; // ~ within 100 km
  }
  async function useGPS(btn) {
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="loader" style="width:18px;height:18px;margin:0;border-width:2px"></span>'; }
    try {
      const p = await locate();
      const c = nearestCity(p.lat, p.lng);
      S.loc = { lat: +p.lat.toFixed(5), lng: +p.lng.toFixed(5), name: c ? c.ar : `${p.lat.toFixed(2)}°, ${p.lng.toFixed(2)}°`, nameEn: c ? c.en : null, tz: null, src: 'gps' };
      if (c && !Store.get('methodChosen', false)) S.method = c.method;
      save(); afterLocationChange(); toast('تم تحديد الموقع');
      return true;
    } catch (e) {
      toast(LOC_ERR[e] || LOC_ERR.unavailable);
      return false;
    } finally { if (btn) { btn.disabled = false; btn.innerHTML = ic('pin') + t('locate'); } }
  }
  function cityPicker(onDone) {
    const render = (q) => {
      let region = '', html = '';
      Data.CITIES.forEach((c, i) => {
        if (q && !Core.normalize(c.ar + ' ' + c.en + ' ' + c.region).includes(Core.normalize(q))) return;
        if (c.region !== region) { region = c.region; html += `<div class="li" style="min-height:0;padding:8px 16px;background:var(--surface-2);font-size:13px;font-weight:700;color:var(--ink-2)">${esc(region)}</div>`; }
        const sel = S.loc && S.loc.lat === c.lat && S.loc.lng === c.lng;
        html += `<button class="li" data-c="${i}">${ic('pin')}<span class="grow">${esc(lang() === 'ar' ? c.ar : c.en)}</span>${sel ? ic('check') : ''}</button>`;
      });
      return html || `<div class="empty-state">${lang() === 'ar' ? 'لا توجد نتائج' : 'No results'}</div>`;
    };
    sheet(t('choose_city'), `<div class="search-box field">${ic('search')}<input type="search" placeholder="${lang() === 'ar' ? 'ابحث عن ولاية أو مدينة (مثل: الرستاق)' : 'Search wilayat or city (e.g. Rustaq)'}" id="cq"></div>
      <div class="list" id="cl">${render('')}</div>
      <details class="card" style="margin-top:12px"><summary>${lang() === 'ar' ? 'إدخال الإحداثيات يدويًا' : 'Enter coordinates manually'}</summary>
        <div class="field" style="margin-top:12px"><label>${lang() === 'ar' ? 'اسم المكان' : 'Place name'}</label><input type="text" id="mn"></div>
        <div class="grid2"><div class="field"><label>Latitude</label><input type="number" step="any" id="mlat" inputmode="decimal"></div><div class="field"><label>Longitude</label><input type="number" step="any" id="mlng" inputmode="decimal"></div></div>
        <button class="btn block" id="msave">${t('save')}</button></details>`, (el, close) => {
      $('#cq', el).oninput = e => { $('#cl', el).innerHTML = render(e.target.value); };
      $('#cl', el).onclick = e => {
        const b = e.target.closest('[data-c]'); if (!b) return;
        const c = Data.CITIES[+b.dataset.c];
        S.loc = { lat: c.lat, lng: c.lng, name: c.ar, nameEn: c.en, tz: c.tz, src: 'city' };
        if (!Store.get('methodChosen', false)) S.method = c.method;
        save(); close(); afterLocationChange(); if (onDone) onDone();
      };
      $('#msave', el).onclick = () => {
        const lat = parseFloat($('#mlat', el).value), lng = parseFloat($('#mlng', el).value);
        if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180) || isNaN(lat) || isNaN(lng)) return toast('إحداثيات غير صحيحة');
        S.loc = { lat, lng, name: $('#mn', el).value.trim() || `${lat.toFixed(2)}°, ${lng.toFixed(2)}°`, tz: null, src: 'manual' };
        save(); close(); afterLocationChange(); if (onDone) onDone();
      };
    });
  }
  function afterLocationChange() { const n = Prayer.schedule(); Store.set('lastSchedule', { at: Date.now(), n }); App.refresh(); }

  // ---------- tracker store ----------
  const Track = {
    get(k) { return Object.assign({ prayers: {}, quran: 0, azkar: {}, fast: false, tasbih: 0 }, Store.get('track.' + (k || todayKey()), {})); },
    set(k, v) { Store.set('track.' + (k || todayKey()), v); },
    update(fn, k) { const v = this.get(k); fn(v); this.set(k, v); return v; }
  };

  // ---------- router ----------
  const views = {};
  let stack = [], current = null;
  const tabs = [['home', 'home'], ['quran', 'book'], ['prayer', 'clock'], ['azkar', 'beads'], ['more', 'grid']];
  function renderNav() {
    const root = stack.length ? stack[0].name : 'home';
    $('#nav').innerHTML = tabs.map(([n, i]) => `<button data-tab="${n}" class="${root === n ? 'on' : ''}" aria-label="${t(n)}">${ic(i)}<span>${t(n)}</span></button>`).join('');
  }
  function show(entry) {
    const v = views[entry.name]; if (!v) return;
    if (current && current.v.unmount) try { current.v.unmount(); } catch (e) {}
    const app = $('#app');
    app.innerHTML = '';
    const el = document.createElement('div'); el.className = 'view';
    const title = typeof v.title === 'function' ? v.title(entry.params) : t(v.title || entry.name);
    const head = stack.length > 1 ? `<button class="icon-btn" data-back aria-label="${t('back')}">${ic('back', 'flip')}</button>` : '';
    el.innerHTML = (v.noHeader ? '' : `<header class="top">${head}<h1>${esc(title)}</h1>${v.actions ? v.actions(entry.params) : ''}</header>`) + v.render(entry.params);
    app.appendChild(el);
    current = { v, el, entry };
    if (v.mount) try { v.mount(el, entry.params || {}); } catch (e) { console.error(e); }
    const back = $('[data-back]', el); if (back) back.onclick = () => App.back();
    renderNav();
    if (!entry.keepScroll) window.scrollTo(0, 0);
  }
  const App = {
    S, save, Prayer, Track, locName, ic, toast, sheet, confirmBox, haptic, share, copy, $, $$, views, cityPicker, useGPS, PKEYS, applyTheme,
    go(name, params) { stack.push({ name, params: params || {} }); show(stack[stack.length - 1]); },
    tab(name) { stack = [{ name, params: {} }]; show(stack[0]); },
    back() {
      if (sheets.length) { sheets[sheets.length - 1](); return true; }
      if (stack.length > 1) { stack.pop(); const e = stack[stack.length - 1]; show(e); return true; }
      if (stack[0] && stack[0].name !== 'home') { App.tab('home'); return true; }
      return false;
    },
    refresh() { if (current) { const y = window.scrollY; current.entry.keepScroll = true; show(current.entry); current.entry.keepScroll = false; window.scrollTo(0, y); } },
    start() {
      applyTheme();
      $('#nav').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { haptic(8); App.tab(b.dataset.tab); } });
      Native.on('resume', () => { App.refresh(); const ls = Store.get('lastSchedule', { at: 0 }); if (Date.now() - ls.at > 6 * 3600e3) afterLocationChange(); });
      App.tab('home');
      if (S.loc) { const ls = Store.get('lastSchedule', { at: 0 }); if (Date.now() - ls.at > 6 * 3600e3) setTimeout(() => { Store.set('lastSchedule', { at: Date.now(), n: Prayer.schedule() }); }, 800); }
      if (root.Quran) root.Quran.init();
    }
  };
  root.App = App;

  // ---------- home ----------
  function greeting() { const h = new Date().getHours(); return h < 12 ? t('morning_greet') : t('evening_greet'); }
  function dateLine() {
    const now = new Date();
    const g = new Intl.DateTimeFormat(lang() === 'ar' ? 'ar-u-nu-arab' : 'en', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now);
    const [y, m, d] = Prayer.partsIn(now);
    const h = Hijri.toHijri(new Date(Date.UTC(y, m - 1, d)), S.hijriOffset);
    const hs = `${num(h.d)} ${lang() === 'ar' ? Hijri.MONTHS_AR[h.m - 1] : Hijri.MONTHS_EN[h.m - 1]} ${num(h.y)}${lang() === 'ar' ? 'هـ' : ' AH'}`;
    return { g, hs };
  }
  const cd = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s % 3600 / 60))}:${pad(s % 60)}`; };

  const homeBlocks = {
    prayers: () => '',
    quick: () => `<div class="section-title">${lang() === 'ar' ? 'وصول سريع' : 'Quick access'}</div><div class="tiles">${[
      ['quran', 'book', t('quran')], ['qibla', 'compass', t('qibla')], ['azkar', 'beads', t('azkar')], ['tasbih', 'beads', t('tasbih')],
      ['calendar', 'cal', t('calendar')], ['tracker', 'chart', lang() === 'ar' ? 'المتابعة' : 'Tracker'], ['search', 'search', t('search')], ['settings', 'gear', t('settings')]
    ].map(([v, i, l]) => `<button class="tile" data-go="${v}"><span class="ic">${ic(i)}</span>${esc(l)}</button>`).join('')}</div>`,
    player: () => {
      const lp = Store.get('lastListen', null), r = Data.RECITERS.find(x => x.id === S.reciter) || Data.RECITERS[0];
      return `<div class="card row" style="margin-top:14px"><button class="btn gold" data-play aria-label="${t('play_quran')}">${ic('play')}</button>
        <div class="grow"><b>${t('play_quran')}</b><div class="muted small">${esc(lang() === 'ar' ? r.ar : r.en)}${lp ? ' · ' + (lang() === 'ar' ? 'متابعة من سورة ' : 'Resume ') + esc(lp.sname || '') : ''}</div></div></div>`;
    },
    ayah: () => {
      const q = root.Quran && root.Quran.ready() ? root.Quran : null;
      const days = Math.floor(Date.now() / 864e5), [s, a] = Data.DAILY_AYAT[days % Data.DAILY_AYAT.length];
      if (!q) return `<div class="section-title">${t('daily_ayah')}</div><div class="card"><div class="loader"></div></div>`;
      const ay = q.ayah(s, a);
      return `<div class="section-title">${t('daily_ayah')}</div><div class="card ayah-card"><div class="qtext">${esc(ay.text)}</div>
        <div class="row" style="margin-top:8px"><span class="ref grow">${esc(q.surah(s).name)} · ${num(a)}</span>
        <button class="icon-btn" data-open-ayah="${s}:${a}" aria-label="فتح">${ic('book')}</button>
        <button class="icon-btn" data-share-ayah="${s}:${a}" aria-label="${t('share')}">${ic('share')}</button></div></div>`;
    },
    dhikr: () => {
      const pool = Azkar.CATS.filter(c => ['morning', 'sunnah-duas', 'prayer'].includes(c.id)).flatMap(c => c.items.filter(i => i.t));
      const z = pool[Math.floor(Date.now() / 864e5) % pool.length];
      return `<div class="section-title">${t('daily_dhikr')}</div><div class="card"><div style="font-size:19px;line-height:1.9">${esc(z.t)}</div><div class="muted small" style="margin-top:6px">${t('source')}: ${esc(z.src)}</div></div>`;
    },
    progress: () => {
      if (!S.tracker) return '';
      const d = Track.get(), five = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
      const items = [five.filter(k => d.prayers[k]).length / 5, d.azkar.morning ? 1 : 0, d.azkar.evening ? 1 : 0, d.quran > 0 ? 1 : 0];
      const pct = Math.round(items.reduce((a, b) => a + b, 0) / items.length * 100);
      return `<div class="section-title"><span>${t('today')}</span><button class="chip" data-go="tracker">${lang() === 'ar' ? 'التفاصيل' : 'Details'}</button></div>
        <div class="card"><div class="row"><b class="grow">${num(pct)}٪</b><span class="muted small">${num(five.filter(k => d.prayers[k]).length)}/${num(5)} ${lang() === 'ar' ? 'صلوات' : 'prayers'}</span></div>
        <div class="progress" style="margin-top:8px"><i style="width:${pct}%"></i></div></div>`;
    }
  };

  views.home = {
    noHeader: true,
    render() {
      const { g, hs } = dateLine(), st = Prayer.state();
      let hero = `<section class="hero"><div class="row"><div class="grow"><div class="greet">${greeting()}</div><div class="dates">${esc(g)}<br>${esc(hs)}</div></div>
        <button class="icon-btn" style="color:var(--ivory)" data-go="settings" aria-label="${t('settings')}">${ic('gear')}</button></div>`;
      if (!st) hero += `<div class="card" style="margin-top:16px;background:rgba(255,255,255,.06);color:inherit;border-color:rgba(255,255,255,.1)">
        <b>${t('set_location')}</b><p class="small" style="opacity:.8;margin:6px 0 12px">${lang() === 'ar' ? 'نحتاج موقعك لحساب مواقيت الصلاة واتجاه القبلة بدقة. لا يُرسل موقعك إلى أي خادم.' : 'Your location is needed to calculate prayer times and Qibla. It never leaves your device.'}</p>
        <div class="row"><button class="btn gold grow" data-gps>${ic('pin')}${t('locate')}</button><button class="btn ghost grow" data-city>${t('choose_city')}</button></div></div>`;
      else {
        hero += `<button class="loc" data-city>${ic('pin')}${esc(locName())}</button>
          <div class="next"><div><div class="name">${t('next')} · ${t(st.next)}</div><div class="time">${esc(Prayer.fmt(st.nextAt))}</div>
          <div class="countdown" id="cd">−${cd(st.nextAt - Date.now())}</div></div>
          <div class="ring"><svg viewBox="0 0 92 92"><circle cx="46" cy="46" r="40" stroke="rgba(255,255,255,.12)" stroke-width="6" fill="none"/>
          <circle id="ringc" cx="46" cy="46" r="40" stroke="#C9A25C" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="251.3" stroke-dashoffset="251.3"/></svg>
          <div class="lbl">${st.current ? (lang() === 'ar' ? 'الوقت الحالي' : 'Now') + '<br><b>' + t(st.current) + '</b>' : ''}</div></div></div>
          <div class="ptimes">${PKEYS.map(k => `<div class="${k === st.next ? 'on' : ''} ${k === st.current ? 'cur' : ''}">${t(k)}<b>${esc(Prayer.fmt(st.today[k]).replace(/\s?[صمAPMapm]+$/, ''))}</b></div>`).join('')}</div>`;
      }
      hero += '</section>';
      const blocks = S.homeOrder.filter(b => homeBlocks[b]).map(b => homeBlocks[b]()).join('');
      return hero + `<div class="wrap">${blocks}</div>`;
    },
    mount(el) {
      el.addEventListener('click', e => {
        const go = e.target.closest('[data-go]'); if (go) return App.go(go.dataset.go);
        if (e.target.closest('[data-gps]')) return useGPS(e.target.closest('[data-gps]'));
        if (e.target.closest('[data-city]')) return cityPicker();
        if (e.target.closest('[data-play]')) return root.Quran && root.Quran.resumeOrStart();
        const oa = e.target.closest('[data-open-ayah]'); if (oa) { const [s, a] = oa.dataset.openAyah.split(':').map(Number); return App.go('reader', { s, a }); }
        const sa = e.target.closest('[data-share-ayah]'); if (sa) { const [s, a] = sa.dataset.shareAyah.split(':').map(Number); return root.Quran.shareAyah(s, a); }
      });
      const tick = () => {
        const st = Prayer.state(); if (!st) return;
        const c = $('#cd', el); if (!c) return;
        const left = st.nextAt - Date.now();
        if (left <= 0) return App.refresh();
        c.textContent = '−' + cd(left);
        const total = st.nextAt - st.prevAt, ring = $('#ringc', el);
        if (ring && total > 0) ring.style.strokeDashoffset = String(251.3 * (left / total));
      };
      tick(); this.timer = setInterval(tick, 1000);
      if (root.Quran && !root.Quran.ready()) root.Quran.whenReady(() => { if (current && current.v === views.home) App.refresh(); });
    },
    unmount() { clearInterval(this.timer); }
  };

  // ---------- prayer screen ----------
  views.prayer = {
    title: 'prayer',
    render() {
      if (!S.loc) return `<div class="wrap"><div class="empty-state">${ic('pin')}<p>${t('no_location')}</p><div class="row"><button class="btn grow" data-gps>${ic('pin')}${t('locate')}</button><button class="btn ghost grow" data-city>${t('choose_city')}</button></div></div></div>`;
      const st = Prayer.state(), m = PrayTime.METHODS[S.method];
      const trk = Track.get();
      const rows = PKEYS.map(k => {
        const mode = S.adhan[k];
        const modeIcon = `<span style="position:relative;display:inline-grid;color:${mode === 'off' ? 'var(--ink-2)' : 'var(--accent)'};opacity:${mode === 'off' ? .45 : 1}">${ic('bell')}${mode === 'adhan' ? '<i style="position:absolute;top:-2px;inset-inline-end:-3px;width:8px;height:8px;border-radius:50%;background:var(--gold)"></i>' : ''}${mode === 'off' ? '<i style="position:absolute;left:2px;right:2px;top:10px;height:2px;background:currentColor;transform:rotate(-40deg)"></i>' : ''}</span>`;
        return `<div class="li ${k === st.next ? '' : ''}" style="${k === st.next ? 'background:rgba(201,162,92,.14)' : ''}">
          <div class="grow"><b>${t(k)}</b>${k === st.next ? ` <span class="chip" style="background:var(--gold);color:#072319">${t('next')}</span>` : k === st.current ? ` <span class="chip">${t('current')}</span>` : ''}</div>
          <b style="direction:ltr">${esc(Prayer.fmt(st.today[k]))}</b>
          <button class="icon-btn" data-mode="${k}" aria-label="تنبيه ${t(k)}" title="${mode}">${modeIcon}</button>
          ${k !== 'sunrise' && S.tracker ? `<button class="icon-btn" data-done="${k}" aria-label="سجّل ${t(k)}" style="color:${trk.prayers[k] ? 'var(--accent)' : 'var(--ink-2)'}">${ic(trk.prayers[k] ? 'check' : 'clock')}</button>` : '<span style="width:44px"></span>'}
        </div>`;
      }).join('');
      const week = [];
      for (let i = 1; i <= 6; i++) { const d = new Date(Date.now() + i * 864e5), x = Prayer.day(d); week.push(`<tr><td>${esc(new Intl.DateTimeFormat(lang() === 'ar' ? 'ar' : 'en', { weekday: 'short', day: 'numeric' }).format(d))}</td>${PKEYS.map(k => `<td style="direction:ltr">${esc(Prayer.fmt(x[k]).replace(/\s?[صمAPMapm]+$/, ''))}</td>`).join('')}</tr>`); }
      const exact = !Native.available || Native.call.exactAlarmsAllowed() !== false;
      const notif = !Native.available || Native.call.notificationsAllowed() !== false;
      return `<div class="wrap">
        <div class="card row">${ic('pin')}<div class="grow"><b>${esc(locName())}</b><div class="muted small">${esc(lang() === 'ar' ? m.ar : m.en)} · ${S.asr === 'Hanafi' ? (lang() === 'ar' ? 'العصر: الحنفي' : 'Asr: Hanafi') : (lang() === 'ar' ? 'العصر: الجمهور' : 'Asr: Standard')}</div></div><button class="chip" data-city>${lang() === 'ar' ? 'تغيير' : 'Change'}</button></div>
        ${!notif ? `<div class="warn" style="margin-top:12px">${lang() === 'ar' ? 'الإشعارات غير مسموحة، لذلك لن يصلك الأذان.' : 'Notifications are not allowed, so the adhan will not reach you.'} <button class="chip" data-perm>${lang() === 'ar' ? 'السماح' : 'Allow'}</button></div>` : ''}
        ${!exact ? `<div class="warn" style="margin-top:12px">${lang() === 'ar' ? 'المنبهات الدقيقة معطلة؛ قد يتأخر الأذان دقائق.' : 'Exact alarms are off; the adhan may be a few minutes late.'} <button class="chip" data-appset>${lang() === 'ar' ? 'الإعدادات' : 'Settings'}</button></div>` : ''}
        <div class="list" style="margin-top:14px">${rows}</div>
        <p class="muted small">${lang() === 'ar' ? 'اضغط أيقونة الجرس لتغيير نوع التنبيه لكل صلاة.' : 'Tap the bell to change the alert for each prayer.'}</p>
        <div class="section-title">${lang() === 'ar' ? 'الأيام القادمة' : 'Upcoming days'}</div>
        <div class="card scroll" style="overflow-x:auto;padding:8px"><table style="width:100%;border-collapse:collapse;font-size:13px;text-align:center"><tr class="muted">${['', ...PKEYS.map(k => t(k))].map(x => `<th style="padding:6px 4px">${x}</th>`).join('')}</tr>${week.join('').replace(/<td/g, '<td style="padding:6px 4px;border-top:1px solid var(--line)"')}</table></div>
        <button class="btn ghost block" style="margin-top:14px" data-go-settings>${ic('gear')}${lang() === 'ar' ? 'إعدادات الحساب والأذان' : 'Calculation & adhan settings'}</button>
      </div>`;
    },
    mount(el) {
      el.addEventListener('click', e => {
        if (e.target.closest('[data-gps]')) return useGPS(e.target.closest('[data-gps]'));
        if (e.target.closest('[data-city]')) return cityPicker();
        if (e.target.closest('[data-perm]')) { Native.on('notifPerm', () => App.refresh()); return Native.call.requestNotifications(); }
        if (e.target.closest('[data-appset]')) return Native.call.openAppSettings();
        if (e.target.closest('[data-go-settings]')) return App.go('settings', { section: 'prayer' });
        const md = e.target.closest('[data-mode]');
        if (md) {
          const k = md.dataset.mode, opts = [['adhan', lang() === 'ar' ? 'الأذان كاملًا' : 'Full adhan'], ['beep', lang() === 'ar' ? 'تنبيه مختصر' : 'Short alert'], ['silent', lang() === 'ar' ? 'إشعار صامت' : 'Silent notification'], ['off', lang() === 'ar' ? 'بدون تنبيه' : 'Off']];
          return sheet(t(k), `<div class="list">${opts.map(([v, l]) => `<button class="li" data-v="${v}"><span class="grow">${l}</span>${S.adhan[k] === v ? ic('check') : ''}</button>`).join('')}</div>`, (s, close) => {
            s.onclick = ev => { const b = ev.target.closest('[data-v]'); if (!b) return; S.adhan[k] = b.dataset.v; save(); close(); afterLocationChange(); maybeAskNotif(); };
          });
        }
        const dn = e.target.closest('[data-done]');
        if (dn) { haptic(); Track.update(v => { v.prayers[dn.dataset.done] = !v.prayers[dn.dataset.done]; }); App.refresh(); }
      });
      maybeAskNotif();
    }
  };
  function maybeAskNotif() {
    if (Native.available && Native.call.notificationsAllowed() === false && !Store.get('askedNotif', false)) { Store.set('askedNotif', true); Native.call.requestNotifications(); }
  }

  // ---------- more ----------
  views.more = {
    title: 'more',
    render() {
      const items = [['qibla', 'compass'], ['calendar', 'cal'], ['tasbih', 'beads'], ['tracker', 'chart'], ['search', 'search'], ['reminders', 'bell'], ['downloads', 'download'], ['settings', 'gear'], ['about', 'info']];
      const L = { reminders: lang() === 'ar' ? 'التذكيرات' : 'Reminders', downloads: lang() === 'ar' ? 'التنزيلات' : 'Downloads', about: lang() === 'ar' ? 'حول التطبيق والمصادر' : 'About & sources' };
      return `<div class="wrap"><div class="list">${items.map(([v, i]) => `<button class="li" data-go="${v}">${ic(i)}<span class="grow">${esc(L[v] || t(v))}</span>${ic('fwd', 'flip')}</button>`).join('')}</div></div>`;
    },
    mount(el) { el.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) App.go(g.dataset.go); }); }
  };

  // ---------- settings ----------
  const seg = (key, opts, val) => `<div class="seg" data-seg="${key}">${opts.map(([v, l]) => `<button data-v="${v}" class="${String(val) === String(v) ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`;
  const sw = (key, on, label, sub) => `<label class="li"><span class="grow">${esc(label)}${sub ? `<div class="muted small">${esc(sub)}</div>` : ''}</span><span class="switch"><input type="checkbox" data-sw="${key}" ${on ? 'checked' : ''}><span></span></span></label>`;
  const AR = lang => lang === 'ar';
  views.settings = {
    title: 'settings',
    render(p) {
      const ar = AR(lang());
      const methods = Object.entries(PrayTime.METHODS).map(([k, m]) => `<option value="${k}" ${S.method === k ? 'selected' : ''}>${esc(ar ? m.ar : m.en)} (${m.fajr}°/${typeof m.isha === 'number' ? m.isha + '°' : m.isha.min + (ar ? ' د' : ' min')})</option>`).join('');
      const offs = PKEYS.map(k => `<div class="field"><label>${t(k)}</label><input type="number" inputmode="numeric" data-off="${k}" value="${S.offsets[k] || 0}" min="-60" max="60"></div>`).join('');
      const reciters = Data.RECITERS.map(r => `<option value="${r.id}" ${S.reciter === r.id ? 'selected' : ''}>${esc(ar ? r.ar : r.en)}</option>`).join('');
      const trs = Data.TRANSLATIONS.map(r => `<option value="${r.id}" ${S.translation === r.id ? 'selected' : ''}>${esc(ar ? r.ar : r.en)}</option>`).join('');
      const tfs = Data.TAFSIR.map(r => `<option value="${r.id}" ${S.tafsir === r.id ? 'selected' : ''}>${esc(ar ? r.ar : r.en)}</option>`).join('');
      const homeNames = { prayers: ar ? 'المواقيت (أعلى الصفحة)' : 'Prayer times (top)', quick: ar ? 'الوصول السريع' : 'Quick access', player: ar ? 'مشغل القرآن' : 'Quran player', ayah: ar ? 'آية اليوم' : 'Verse of the day', dhikr: ar ? 'ذكر اليوم' : 'Dhikr of the day', progress: ar ? 'إنجاز اليوم' : "Today's progress" };
      const order = S.homeOrder.concat(DEFAULTS.homeOrder.filter(x => !S.homeOrder.includes(x)));
      return `<div class="wrap">
        <div class="section-title">${ar ? 'المظهر واللغة' : 'Appearance & language'}</div>
        <div class="card">
          <div class="field"><label>${ar ? 'اللغة' : 'Language'}</label>${seg('lang', [['ar', 'العربية'], ['en', 'English']], S.lang)}</div>
          <div class="field"><label>${ar ? 'المظهر' : 'Theme'}</label>${seg('theme', [['system', t('system')], ['light', t('light')], ['dark', t('dark')]], S.theme)}</div>
          <div class="field"><label>${ar ? 'حجم خط المصحف والأذكار' : 'Quran & adhkar text size'}: <b id="qsv">${S.qsize}</b></label><input type="range" min="20" max="44" value="${S.qsize}" data-range="qsize"></div>
          <div class="field"><label>${ar ? 'الخط القرآني' : 'Quran font'}</label>${seg('qfont', [['AmiriQuran', ar ? 'أميري قرآن' : 'Amiri Quran'], ['Scheherazade', ar ? 'شهرزاد' : 'Scheherazade'], ['NotoNaskh', ar ? 'نسخ' : 'Naskh']], S.qfont)}</div>
        </div>
        <div class="list" style="margin-top:12px">${sw('haptics', S.haptics, ar ? 'الاهتزاز عند الضغط' : 'Haptic feedback')}${sw('tracker', S.tracker, ar ? 'متابعة العبادات' : 'Worship tracker', ar ? 'ميزة اختيارية لتسجيل الإنجاز اليومي' : 'Optional daily log')}</div>

        <div class="section-title">${ar ? 'ترتيب الصفحة الرئيسية' : 'Home layout'}</div>
        <div class="list" id="horder">${order.filter(k => k !== 'prayers').map((k, i, a) => `<div class="li"><label class="switch" style="width:50px"><input type="checkbox" data-hshow="${k}" ${S.homeOrder.includes(k) ? 'checked' : ''}><span></span></label><span class="grow">${homeNames[k]}</span>
          <button class="icon-btn" data-hmove="${k}:-1" ${i === 0 ? 'disabled' : ''} aria-label="أعلى">${ic('up')}</button><button class="icon-btn" data-hmove="${k}:1" ${i === a.length - 1 ? 'disabled' : ''} aria-label="أسفل">${ic('down')}</button></div>`).join('')}</div>

        <div class="section-title" id="sec-prayer">${ar ? 'مواقيت الصلاة' : 'Prayer times'}</div>
        <div class="card">
          <div class="field"><label>${ar ? 'الموقع' : 'Location'}</label><div class="row"><span class="grow">${esc(S.loc ? locName() : t('no_location'))}</span><button class="chip" data-gps>${ic('pin')}GPS</button><button class="chip" data-city>${ar ? 'مدينة' : 'City'}</button></div></div>
          <div class="field"><label>${ar ? 'طريقة الحساب' : 'Calculation method'}</label><select data-sel="method">${methods}</select></div>
          <div class="field"><label>${ar ? 'حساب العصر' : 'Asr calculation'}</label>${seg('asr', [['Standard', ar ? 'الجمهور (الشافعي، المالكي، الحنبلي)' : 'Standard (Shafi, Maliki, Hanbali)'], ['Hanafi', ar ? 'الحنفي' : 'Hanafi']], S.asr)}</div>
          <div class="field"><label>${ar ? 'العروض العليا' : 'High latitude rule'}</label>${seg('highLat', [['AngleBased', ar ? 'نسبة الزاوية' : 'Angle based'], ['MidNight', ar ? 'منتصف الليل' : 'Middle of night'], ['OneSeventh', ar ? 'سُبع الليل' : 'One seventh']], S.highLat)}</div>
          <div class="field"><label>${ar ? 'تعديل التوقيت الصيفي' : 'Daylight saving adjustment'}</label>${seg('dst', [[-1, '−1'], [0, ar ? 'تلقائي' : 'Auto'], [1, '+1']], S.dst)}<span class="muted small">${ar ? 'التوقيت الصيفي يُطبَّق تلقائيًا حسب المنطقة الزمنية؛ استخدم هذا فقط إن كانت المواقيت منحرفة بساعة.' : 'DST is applied automatically by time zone; use this only if times are off by an hour.'}</span></div>
          <details><summary>${ar ? 'فروقات يدوية بالدقائق' : 'Manual offsets (minutes)'}</summary><div class="grid2" style="margin-top:10px">${offs}</div></details>
        </div>

        <div class="section-title">${ar ? 'الأذان والتنبيهات' : 'Adhan & alerts'}</div>
        <div class="card">
          <div class="field"><label>${ar ? 'صوت الأذان' : 'Adhan sound'}</label>
            <div class="muted small">${S.soundNames.all ? esc(S.soundNames.all) : (ar ? 'نغمة المنبه في الجهاز (لم يُختر ملف أذان)' : 'Device alarm tone (no adhan file chosen)')}</div>
            <div class="row"><label class="btn ghost grow">${ar ? 'اختر ملف أذان (MP3)' : 'Choose adhan file (MP3)'}<input type="file" accept="audio/*" data-sound="all" hidden></label>${S.sounds.all ? `<button class="btn ghost" data-clearsound="all">${ic('trash')}</button>` : ''}</div></div>
          <div class="field"><label>${ar ? 'أذان الفجر (اختياري)' : 'Fajr adhan (optional)'}</label>
            <div class="muted small">${S.soundNames.fajr ? esc(S.soundNames.fajr) : (ar ? 'نفس صوت الأذان العام' : 'Same as general adhan')}</div>
            <div class="row"><label class="btn ghost grow">${ar ? 'اختر ملفًا لأذان الفجر' : 'Choose Fajr file'}<input type="file" accept="audio/*" data-sound="fajr" hidden></label>${S.sounds.fajr ? `<button class="btn ghost" data-clearsound="fajr">${ic('trash')}</button>` : ''}</div></div>
          <div class="field"><label>${ar ? 'مستوى الصوت' : 'Volume'}: <b id="volv">${Math.round(S.volume * 100)}%</b></label><input type="range" min="10" max="100" value="${Math.round(S.volume * 100)}" data-range="volume"></div>
          <div class="field"><label>${ar ? 'تنبيه قبل الصلاة' : 'Alert before prayer'}</label>${seg('preAlert', [[0, ar ? 'بدون' : 'None'], [5, '5'], [10, '10'], [15, '15'], [30, '30']], S.preAlert)}</div>
          <div class="row"><button class="btn grow" data-test="adhan">${ic('play')}${ar ? 'تجربة الأذان' : 'Test adhan'}</button><button class="btn ghost grow" data-test="beep">${ar ? 'تجربة التنبيه المختصر' : 'Test short alert'}</button></div>
          <p class="muted small">${ar ? 'لا يحتوي التطبيق على تسجيل أذان مرفق لتجنب مشاكل حقوق النشر؛ اختر ملف أذان تملكه من جهازك. بدون ملف تُستخدم نغمة منبه الجهاز.' : 'No adhan recording is bundled (licensing). Pick an adhan file you own; otherwise the device alarm tone is used.'}</p>
        </div>
        <div class="list" style="margin-top:12px"><button class="li" data-go="reminders">${ic('bell')}<span class="grow">${ar ? 'التذكيرات (الأذكار، القرآن، الوتر، المناسبات)' : 'Reminders'}</span>${ic('fwd', 'flip')}</button>
          <button class="li" data-battery>${ic('info')}<span class="grow">${ar ? 'استثناء التطبيق من توفير البطارية' : 'Exclude from battery optimisation'}<div class="muted small">${ar ? 'يحسّن وصول الأذان في بعض الأجهزة' : 'Improves adhan reliability on some phones'}</div></span></button></div>

        <div class="section-title">${ar ? 'القرآن الكريم' : 'Quran'}</div>
        <div class="card">
          <div class="field"><label>${ar ? 'القارئ' : 'Reciter'}</label><select data-sel="reciter">${reciters}</select></div>
          <div class="field"><label>${ar ? 'جودة الصوت' : 'Audio quality'}</label>${seg('bitrate', [['high', ar ? 'عالية' : 'High'], ['low', ar ? 'موفرة للبيانات' : 'Data saver']], S.bitrate)}</div>
          <div class="field"><label>${ar ? 'التفسير' : 'Tafsir'}</label><select data-sel="tafsir">${tfs}</select></div>
          <div class="field"><label>${ar ? 'ترجمة المعاني' : 'Translation'}</label><select data-sel="translation">${trs}</select></div>
        </div>
        <div class="list" style="margin-top:12px"><button class="li" data-go="downloads">${ic('download')}<span class="grow">${ar ? 'إدارة التنزيلات' : 'Manage downloads'}</span>${ic('fwd', 'flip')}</button></div>

        <div class="section-title">${ar ? 'التقويم' : 'Calendar'}</div>
        <div class="card"><div class="field"><label>${ar ? 'تصحيح التاريخ الهجري (أيام)' : 'Hijri date correction (days)'}</label>${seg('hijriOffset', [[-2, '−2'], [-1, '−1'], [0, '0'], [1, '+1'], [2, '+2']], S.hijriOffset)}<span class="muted small">${ar ? 'التقويم المعتمد: أم القرى. قد يختلف بدء الشهر في بلدك حسب رؤية الهلال.' : 'Base calendar: Umm al-Qura. Month start in your country may differ by moon sighting.'}</span></div></div>

        <div class="section-title">${ar ? 'النسخ الاحتياطي والخصوصية' : 'Backup & privacy'}</div>
        <div class="card">
          <div class="row"><button class="btn grow" data-backup>${ic('download')}${ar ? 'نسخ احتياطي' : 'Back up'}</button><label class="btn ghost grow">${ar ? 'استعادة' : 'Restore'}<input type="file" accept="application/json,.json,text/plain" data-restore hidden></label></div>
          <p class="muted small">${ar ? 'كل بياناتك (الإعدادات، العلامات، السجل، المسبحة) محفوظة على جهازك فقط. لا حسابات ولا تتبع ولا إعلانات. يُستخدم الإنترنت فقط لتشغيل التلاوات وتنزيلها وجلب التفسير والترجمة. النسخة الاحتياطية تُحفظ في مجلد التنزيلات.' : 'All data stays on your device. No accounts, tracking or ads. Internet is used only for recitations, tafsir and translations. Backups are saved to Downloads.'}</p>
          <button class="btn ghost block" data-wipe style="color:#b3261e">${ar ? 'حذف كل البيانات' : 'Erase all data'}</button>
        </div>
      </div>`;
    },
    mount(el, p) {
      if (p.section === 'prayer') setTimeout(() => { const s = $('#sec-prayer', el); if (s) s.scrollIntoView(); }, 50);
      const reschedule = () => afterLocationChange();
      el.addEventListener('click', async e => {
        const sg = e.target.closest('[data-seg] button');
        if (sg) {
          const key = sg.parentElement.dataset.seg; let v = sg.dataset.v;
          if (['dst', 'preAlert', 'hijriOffset'].includes(key)) v = +v;
          S[key] = v; save();
          if (['lang', 'theme', 'qfont'].includes(key)) applyTheme();
          if (['asr', 'highLat', 'dst', 'preAlert', 'hijriOffset'].includes(key)) reschedule(); else App.refresh();
          return;
        }
        if (e.target.closest('[data-gps]')) return useGPS();
        if (e.target.closest('[data-city]')) return cityPicker();
        const g = e.target.closest('[data-go]'); if (g) return App.go(g.dataset.go);
        const hm = e.target.closest('[data-hmove]');
        if (hm) {
          const [k, d] = hm.dataset.hmove.split(':'); const order = S.homeOrder.concat(DEFAULTS.homeOrder.filter(x => !S.homeOrder.includes(x))).filter(x => x !== 'prayers');
          const i = order.indexOf(k), j = i + +d; if (j < 0 || j >= order.length) return;
          [order[i], order[j]] = [order[j], order[i]];
          S.homeOrder = ['prayers'].concat(order.filter(x => S.homeOrder.includes(x))); save(); return App.refresh();
        }
        const ts = e.target.closest('[data-test]');
        if (ts) { if (!Native.available) return toast(t('needs_net')); Native.call.testAlert(ts.dataset.test, S.sounds.all, S.volume); return toast(ts.dataset.test === 'adhan' ? 'يُشغَّل الآن… أوقفه من الإشعار' : 'تم إرسال تنبيه تجريبي'); }
        const cs = e.target.closest('[data-clearsound]');
        if (cs) { const k = cs.dataset.clearsound; if (S.sounds[k]) Native.call.deleteAudio(S.sounds[k]); S.sounds[k] = ''; S.soundNames[k] = ''; save(); reschedule(); return; }
        if (e.target.closest('[data-battery]')) return Native.call.openBatterySettings();
        if (e.target.closest('[data-backup]')) {
          const data = JSON.stringify({ app: 'noor', v: 1, at: new Date().toISOString(), data: Store.all() });
          const name = `noor-backup-${todayKey()}.json`;
          const r = Native.available ? Native.call.saveBackup(name, data) : '';
          if (r) toast(r === 'shared' ? 'تمت المشاركة' : 'حُفظت في ' + r); else { copy(data); toast('تم نسخ النسخة الاحتياطية'); }
          return;
        }
        if (e.target.closest('[data-wipe]')) {
          if (await confirmBox('سيتم حذف جميع الإعدادات والسجل والعلامات نهائيًا من هذا الجهاز. هل أنت متأكد؟', 'حذف')) {
            Object.keys(Store.all()).forEach(k => Store.del(k)); Core.DB.clear(); Native.call.scheduleAlarms('[]'); location.reload();
          }
        }
      });
      el.addEventListener('change', e => {
        const s = e.target;
        if (s.dataset.sel) { S[s.dataset.sel] = s.value; if (s.dataset.sel === 'method') Store.set('methodChosen', true); save(); if (s.dataset.sel === 'method') reschedule(); if (s.dataset.sel === 'reciter' && root.Quran) root.Quran.player.reciterChanged(); return; }
        if (s.dataset.off) { S.offsets[s.dataset.off] = Math.max(-60, Math.min(60, parseInt(s.value, 10) || 0)); save(); reschedule(); return; }
        if (s.dataset.sw) { S[s.dataset.sw] = s.checked; save(); return; }
        if (s.dataset.hshow) { const k = s.dataset.hshow; S.homeOrder = s.checked ? S.homeOrder.concat([k]) : S.homeOrder.filter(x => x !== k); if (!S.homeOrder.includes('prayers')) S.homeOrder.unshift('prayers'); save(); return; }
        if (s.dataset.range) { S[s.dataset.range] = s.dataset.range === 'volume' ? (+s.value) / 100 : +s.value; save(); applyTheme(); if (s.dataset.range === 'volume') reschedule(); return; }
        if (s.dataset.sound !== undefined && s.files && s.files[0]) {
          const f = s.files[0], k = s.dataset.sound;
          if (f.size > 15 * 1024 * 1024) return toast('الملف كبير جدًا (الحد 15 ميجابايت)');
          const r = new FileReader();
          r.onload = () => {
            const b64 = String(r.result).split(',')[1];
            const path = Native.call.saveAudio(`adhan_${k}_${Date.now()}.${(f.name.split('.').pop() || 'mp3').slice(0, 5)}`, b64);
            if (!path) return toast('تعذّر حفظ الملف');
            if (S.sounds[k]) Native.call.deleteAudio(S.sounds[k]);
            S.sounds[k] = path; S.soundNames[k] = f.name; save(); reschedule(); toast('تم اختيار صوت الأذان');
          };
          r.readAsDataURL(f);
          return;
        }
        if (s.dataset.restore !== undefined && s.files && s.files[0]) {
          const r = new FileReader();
          r.onload = async () => {
            try {
              const j = JSON.parse(r.result);
              if (j.app !== 'noor' || typeof j.data !== 'object') throw new Error('bad');
              if (!(await confirmBox('ستُستبدل بياناتك الحالية بالنسخة الاحتياطية. متابعة؟', 'استعادة'))) return;
              Object.keys(Store.all()).forEach(k => Store.del(k));
              Object.entries(j.data).forEach(([k, v]) => Store.set(k, v));
              Store.set('lastSchedule', { at: 0 }); location.reload();
            } catch (err) { toast('ملف النسخة الاحتياطية غير صالح'); }
          };
          r.readAsText(s.files[0]);
        }
      });
      el.addEventListener('input', e => {
        const s = e.target;
        if (s.dataset.range === 'qsize') { $('#qsv', el).textContent = s.value; document.documentElement.style.setProperty('--qsize', s.value + 'px'); }
        if (s.dataset.range === 'volume') $('#volv', el).textContent = s.value + '%';
      });
    }
  };

  // ---------- reminders ----------
  views.reminders = {
    title: () => lang() === 'ar' ? 'التذكيرات' : 'Reminders',
    render() {
      const ar = lang() === 'ar';
      const fixed = [['morning', ar ? 'أذكار الصباح' : 'Morning adhkar'], ['evening', ar ? 'أذكار المساء' : 'Evening adhkar'], ['quran', ar ? 'قراءة القرآن' : 'Quran reading'], ['witr', ar ? 'صلاة الوتر' : 'Witr prayer'], ['events', ar ? 'المناسبات الإسلامية والصيام المستحب' : 'Islamic occasions & recommended fasts']];
      const days = ar ? ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      return `<div class="wrap"><div class="list">${fixed.map(([k, l]) => `<div class="li"><span class="grow">${esc(l)}</span><input type="time" style="width:120px" data-rt="${k}" value="${S.rem[k].at}"><span class="switch"><input type="checkbox" data-ron="${k}" ${S.rem[k].on ? 'checked' : ''}><span></span></span></div>`).join('')}</div>
        <div class="section-title"><span>${ar ? 'تذكيرات مخصصة' : 'Custom reminders'}</span><button class="chip" data-add>${ic('plus')}${ar ? 'إضافة' : 'Add'}</button></div>
        ${S.custom.length ? `<div class="list">${S.custom.map((c, i) => `<div class="li"><div class="grow"><b>${esc(c.title)}</b><div class="muted small">${esc(c.at)} · ${c.date ? esc(c.date) : (c.days && c.days.length ? c.days.map(d => days[d]).join('، ') : (ar ? 'يوميًا' : 'Daily'))}</div></div><span class="switch"><input type="checkbox" data-con="${i}" ${c.on ? 'checked' : ''}><span></span></span><button class="icon-btn" data-del="${i}" aria-label="حذف">${ic('trash')}</button></div>`).join('')}</div>`
          : `<div class="empty-state">${ic('bell')}<p>${ar ? 'لا توجد تذكيرات مخصصة بعد' : 'No custom reminders yet'}</p></div>`}
        <p class="muted small">${ar ? 'تُجدول التذكيرات لمدة 14 يومًا وتتجدد تلقائيًا كلما فتحت التطبيق وبعد إعادة تشغيل الجهاز.' : 'Reminders are scheduled 14 days ahead and renewed whenever you open the app and after reboot.'}</p></div>`;
    },
    mount(el) {
      const resched = () => { const n = Prayer.schedule(); Store.set('lastSchedule', { at: Date.now(), n }); };
      el.addEventListener('change', e => {
        const s = e.target;
        if (s.dataset.rt) { S.rem[s.dataset.rt] = Object.assign({}, S.rem[s.dataset.rt], { at: s.value }); save(); resched(); }
        if (s.dataset.ron) { S.rem[s.dataset.ron] = Object.assign({}, S.rem[s.dataset.ron], { on: s.checked }); save(); resched(); if (s.checked) maybeAskNotif(); }
        if (s.dataset.con) { S.custom[+s.dataset.con].on = s.checked; save(); resched(); }
      });
      el.addEventListener('click', e => {
        const d = e.target.closest('[data-del]'); if (d) { S.custom.splice(+d.dataset.del, 1); save(); resched(); return App.refresh(); }
        if (e.target.closest('[data-add]')) App.views.reminders.editor();
      });
    },
    editor(preset) {
      const ar = lang() === 'ar', days = ar ? ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      preset = preset || {};
      sheet(ar ? 'تذكير جديد' : 'New reminder', `<div class="field"><label>${ar ? 'العنوان' : 'Title'}</label><input type="text" id="rt" value="${esc(preset.title || '')}" maxlength="80"></div>
        <div class="field"><label>${ar ? 'الوقت' : 'Time'}</label><input type="time" id="ra" value="09:00"></div>
        ${preset.date ? `<p class="muted small">${ar ? 'التاريخ' : 'Date'}: ${esc(preset.date)}</p>` : `<div class="field"><label>${ar ? 'الأيام (اتركها فارغة ليكون يوميًا)' : 'Days (empty = daily)'}</label><div class="seg" id="rd">${days.map((d, i) => `<button data-d="${i}">${d}</button>`).join('')}</div></div>`}
        <button class="btn block" id="rs">${t('save')}</button>`, (s, close) => {
        const sel = new Set();
        const rd = $('#rd', s); if (rd) rd.onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; const d = +b.dataset.d; sel.has(d) ? sel.delete(d) : sel.add(d); b.classList.toggle('on'); };
        $('#rs', s).onclick = () => {
          const title = $('#rt', s).value.trim(); if (!title) return toast(ar ? 'اكتب عنوانًا' : 'Enter a title');
          S.custom.push({ title, at: $('#ra', s).value || '09:00', days: [...sel], date: preset.date || null, on: true }); save();
          Store.set('lastSchedule', { at: Date.now(), n: Prayer.schedule() }); close(); maybeAskNotif(); App.refresh(); toast(ar ? 'تم حفظ التذكير' : 'Reminder saved');
        };
      });
    }
  };
})(this);
