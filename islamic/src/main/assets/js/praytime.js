// Prayer times engine — astronomical calculation (algorithm after PrayTimes.org / Jean Meeus).
// Works in UTC instants, so any time zone and daylight saving are handled by the formatter.
(function (root) {
  'use strict';
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const sin = d => Math.sin(d * D2R), cos = d => Math.cos(d * D2R), tan = d => Math.tan(d * D2R);
  const asin = x => R2D * Math.asin(x), acos = x => R2D * Math.acos(x), atan2 = (y, x) => R2D * Math.atan2(y, x);
  const acot = x => R2D * Math.atan(1 / x);
  const fix = (a, b) => { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };

  // fajr/isha angles in degrees; isha as {min:N} means N minutes after maghrib.
  const METHODS = {
    UmmAlQura: { ar: 'أم القرى (مكة)', en: 'Umm al-Qura, Makkah', fajr: 18.5, isha: { min: 90 }, ramadanIsha: 120 },
    MWL:       { ar: 'رابطة العالم الإسلامي', en: 'Muslim World League', fajr: 18, isha: 17 },
    Egypt:     { ar: 'الهيئة المصرية العامة للمساحة', en: 'Egyptian General Authority', fajr: 19.5, isha: 17.5 },
    Karachi:   { ar: 'جامعة العلوم الإسلامية، كراتشي', en: 'University of Islamic Sciences, Karachi', fajr: 18, isha: 18 },
    ISNA:      { ar: 'الجمعية الإسلامية لأمريكا الشمالية', en: 'ISNA (North America)', fajr: 15, isha: 15 },
    Gulf:      { ar: 'منطقة الخليج', en: 'Gulf region', fajr: 19.5, isha: { min: 90 } },
    Kuwait:    { ar: 'الكويت', en: 'Kuwait', fajr: 18, isha: 17.5 },
    Qatar:     { ar: 'قطر', en: 'Qatar', fajr: 18, isha: { min: 90 } },
    Dubai:     { ar: 'دبي (الإمارات)', en: 'Dubai (UAE)', fajr: 18.2, isha: 18.2 },
    Oman:      { ar: 'عُمان', en: 'Oman', fajr: 18, isha: 18 },
    Singapore: { ar: 'سنغافورة', en: 'Singapore (MUIS)', fajr: 20, isha: 18 },
    Turkey:    { ar: 'تركيا (ديانت) — تقريبي', en: 'Turkey (Diyanet) — approx.', fajr: 18, isha: 17 },
    Tehran:    { ar: 'معهد الجيوفيزياء، طهران', en: 'Institute of Geophysics, Tehran', fajr: 17.7, isha: 14, maghrib: 4.5, midnight: 'Jafari' },
    Jafari:    { ar: 'الجعفري (مؤسسة ليفا، قم)', en: 'Shia Ithna-Ashari (Leva, Qum)', fajr: 16, isha: 14, maghrib: 4, midnight: 'Jafari' }
  };

  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }

  function sunPosition(jd) {
    const D = jd - 2451545.0;
    const g = fix(357.529 + 0.98560028 * D, 360);
    const q = fix(280.459 + 0.98564736 * D, 360);
    const L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360);
    const e = 23.439 - 0.00000036 * D;
    const RA = fix(atan2(cos(e) * sin(L), cos(L)) / 15, 24);
    return { declination: asin(sin(e) * sin(L)), equation: q / 15 - RA };
  }

  // Returns times as UTC hours (may be <0 or >24) for the given civil date at the location.
  function computeUTC(y, m, d, lat, lng, cfg) {
    const jd0 = julian(y, m, d) - lng / (15 * 24);
    const midDay = t => { const eqt = sunPosition(jd0 + t / 24).equation; return fix(12 - eqt, 24); };
    // angle below horizon (positive number), direction: -1 = before noon, +1 = after
    const sunAngleTime = (angle, t, dir) => {
      const decl = sunPosition(jd0 + t / 24).declination, noon = midDay(t);
      const c = (-sin(angle) - sin(decl) * sin(lat)) / (cos(decl) * cos(lat));
      if (c > 1 || c < -1) return NaN;
      return noon + dir * acos(c) / 15;
    };
    const asrTime = (factor, t) => {
      const decl = sunPosition(jd0 + t / 24).declination;
      const angle = -acot(factor + tan(Math.abs(lat - decl)));
      return sunAngleTime(angle, t, 1);
    };
    const riseSetAngle = 0.833; // refraction + sun radius
    // first guesses in local solar hours
    let t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, sunset: 18, maghrib: 18, isha: 18 };
    for (let i = 0; i < 2; i++) {
      t = {
        fajr: sunAngleTime(cfg.fajr, t.fajr, -1),
        sunrise: sunAngleTime(riseSetAngle, t.sunrise, -1),
        dhuhr: midDay(t.dhuhr),
        asr: asrTime(cfg.asrFactor, t.asr),
        sunset: sunAngleTime(riseSetAngle, t.sunset, 1),
        maghrib: cfg.maghrib ? sunAngleTime(cfg.maghrib, t.maghrib, 1) : sunAngleTime(riseSetAngle, t.maghrib, 1),
        isha: typeof cfg.isha === 'number' ? sunAngleTime(cfg.isha, t.isha, 1) : sunAngleTime(riseSetAngle, t.isha, 1)
      };
      // keep guesses usable for the next iteration
      for (const k in t) if (isNaN(t[k])) t[k] = { fajr: 5, sunrise: 6, asr: 15, sunset: 18, maghrib: 18, isha: 20 }[k];
    }
    if (typeof cfg.isha !== 'number') t.isha = t.maghrib + cfg.isha.min / 60;

    // high latitude adjustment
    const night = fix(t.sunrise - t.sunset, 24);
    const portion = angle => cfg.highLat === 'OneSeventh' ? night / 7 : cfg.highLat === 'MidNight' ? night / 2 : angle / 60 * night;
    const fajrRaw = sunAngleTime(cfg.fajr, 5, -1);
    const fp = portion(cfg.fajr);
    if (isNaN(fajrRaw) || fix(t.sunrise - fajrRaw, 24) > fp) t.fajr = t.sunrise - fp;
    if (typeof cfg.isha === 'number') {
      const ip = portion(cfg.isha);
      const ishaRaw = sunAngleTime(cfg.isha, 20, 1);
      if (isNaN(ishaRaw) || fix(ishaRaw - t.sunset, 24) > ip) t.isha = t.sunset + ip;
    }
    // midnight
    t.midnight = cfg.midnight === 'Jafari' ? t.sunset + fix(t.fajr - t.sunset + 24, 24) / 2 : t.sunset + night / 2;
    // local solar hours -> UTC hours
    for (const k in t) t[k] -= lng / 15;
    return t;
  }

  const KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

  // options: {method, asr:'Standard'|'Hanafi', highLat, offsets:{fajr:min,...}, dstHours, ramadan:bool}
  function getTimes(dateParts, lat, lng, options) {
    const o = options || {};
    const base = METHODS[o.method] || METHODS.MWL;
    const cfg = {
      fajr: base.fajr, isha: base.isha, maghrib: base.maghrib, midnight: base.midnight,
      asrFactor: o.asr === 'Hanafi' ? 2 : 1, highLat: o.highLat || 'AngleBased'
    };
    if (o.ramadan && base.ramadanIsha) cfg.isha = { min: base.ramadanIsha };
    const [y, m, d] = dateParts;
    const t = computeUTC(y, m, d, lat, lng, cfg);
    const dayStart = Date.UTC(y, m - 1, d);
    const out = {};
    const offs = o.offsets || {};
    const dst = (o.dstHours || 0) * 60;
    for (const k of KEYS.concat(['sunset', 'midnight'])) {
      if (isNaN(t[k])) { out[k] = null; continue; }
      let mins = t[k] * 60 + (offs[k] || 0) + dst;
      // rounding to the nearest minute (Dhuhr shown a minute after zenith is common practice)
      out[k] = new Date(dayStart + Math.round(mins) * 60000);
    }
    return out;
  }

  // Qibla bearing from true north, degrees clockwise.
  const KAABA = { lat: 21.422487, lng: 39.826206 };
  function qibla(lat, lng) {
    const dl = KAABA.lng - lng;
    const b = atan2(sin(dl), cos(lat) * tan(KAABA.lat) - sin(lat) * cos(dl));
    return fix(b, 360);
  }
  function distanceKm(lat, lng) {
    const dLat = (KAABA.lat - lat) * D2R, dLng = (KAABA.lng - lng) * D2R;
    const a = Math.sin(dLat / 2) ** 2 + cos(lat) * cos(KAABA.lat) * Math.sin(dLng / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  const api = { METHODS, KEYS, getTimes, qibla, distanceKm, KAABA, _computeUTC: computeUTC, _julian: julian };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PrayTime = api;
})(this);
