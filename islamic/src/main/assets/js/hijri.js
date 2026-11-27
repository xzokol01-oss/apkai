// Hijri calendar helpers based on the Umm al-Qura calendar shipped with the system (ICU via Intl).
(function (root) {
  'use strict';
  const MONTHS_AR = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
  const MONTHS_EN = ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Akhir', 'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhu al-Qadah', 'Dhu al-Hijjah'];

  let fmt = null, supported = true;
  try {
    fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
    const p = fmt.formatToParts(new Date(Date.UTC(2024, 2, 11)));
    if (!p.find(x => x.type === 'month') || +p.find(x => x.type === 'month').value !== 9) supported = false;
  } catch (e) { supported = false; }

  // Fallback: tabular (arithmetical) Islamic calendar, Kuwaiti algorithm.
  function tabular(date) {
    const jd = Math.floor(date.getTime() / 86400000) + 2440588; // JDN at UTC noon-ish
    let l = jd - 1948440 + 10632;
    const n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    const j = Math.floor((10985 - l) / 5316) * Math.floor(50 * l / 17719) + Math.floor(l / 5670) * Math.floor(43 * l / 15238);
    l = l - Math.floor((30 - j) / 15) * Math.floor(17719 * j / 50) - Math.floor(j / 16) * Math.floor(15238 * j / 43) + 29;
    const m = Math.floor(24 * l / 709), d = l - Math.floor(709 * m / 24), y = 30 * n + j - 30;
    return { y, m, d };
  }

  // date: a Date whose UTC Y/M/D is the civil day in question. offsetDays: manual correction.
  function toHijri(date, offsetDays) {
    const d = new Date(date.getTime() + (offsetDays || 0) * 86400000);
    if (!supported) return tabular(d);
    const p = fmt.formatToParts(d);
    const g = t => parseInt(p.find(x => x.type === t).value, 10);
    return { y: g('year'), m: g('month'), d: g('day') };
  }

  // Occasions and recommended fasts. Only widely agreed occasions are included.
  const OCCASIONS = [
    { m: 1, d: 1, ar: 'رأس السنة الهجرية', en: 'Islamic New Year' },
    { m: 1, d: 9, ar: 'تاسوعاء (صيام مستحب)', en: 'Tasu\'a (recommended fast)', fast: true },
    { m: 1, d: 10, ar: 'يوم عاشوراء (صيام مستحب)', en: 'Day of Ashura (recommended fast)', fast: true },
    { m: 9, d: 1, ar: 'بداية شهر رمضان', en: 'Start of Ramadan' },
    { m: 10, d: 1, ar: 'عيد الفطر', en: 'Eid al-Fitr', noFast: true },
    { m: 12, d: 8, ar: 'يوم التروية', en: 'Day of Tarwiyah' },
    { m: 12, d: 9, ar: 'يوم عرفة (صيامه مستحب لغير الحاج)', en: 'Day of Arafah (fast recommended for non-pilgrims)', fast: true },
    { m: 12, d: 10, ar: 'عيد الأضحى', en: 'Eid al-Adha', noFast: true },
    { m: 12, d: 11, ar: 'أيام التشريق', en: 'Days of Tashreeq', noFast: true },
    { m: 12, d: 12, ar: 'أيام التشريق', en: 'Days of Tashreeq', noFast: true },
    { m: 12, d: 13, ar: 'أيام التشريق', en: 'Days of Tashreeq', noFast: true }
  ];

  function dayInfo(date, offsetDays) {
    const h = toHijri(date, offsetDays);
    const wd = date.getUTCDay(); // 1 = Monday, 4 = Thursday
    const events = OCCASIONS.filter(o => o.m === h.m && o.d === h.d);
    const forbidden = events.some(e => e.noFast);
    const fasts = [];
    if (!forbidden) {
      if (h.d >= 13 && h.d <= 15) fasts.push({ ar: 'الأيام البيض', en: 'White days' });
      if (wd === 1) fasts.push({ ar: 'صيام الاثنين', en: 'Monday fast' });
      if (wd === 4) fasts.push({ ar: 'صيام الخميس', en: 'Thursday fast' });
      if (h.m === 10 && h.d >= 2) fasts.push({ ar: 'من الست من شوال', en: 'Six days of Shawwal' });
      if (h.m === 9) fasts.length = 0; // Ramadan fast is obligatory
    }
    return { hijri: h, events, fasts, ramadan: h.m === 9 };
  }

  const api = { toHijri, dayInfo, MONTHS_AR, MONTHS_EN, OCCASIONS, supported: () => supported };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Hijri = api;
})(this);
