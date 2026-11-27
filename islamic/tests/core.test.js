const assert = require('assert');
const P = require('../src/main/assets/js/praytime.js');
const H = require('../src/main/assets/js/hijri.js');
const fmt = (d, tz) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz });
let pass = 0;
const t = (name, fn) => { fn(); pass++; console.log('ok -', name); };

const cities = [
  ['Muscat', 23.588, 58.3829, 'Asia/Muscat', 'Oman'],
  ['Makkah', 21.4225, 39.8262, 'Asia/Riyadh', 'UmmAlQura'],
  ['Cairo', 30.0444, 31.2357, 'Africa/Cairo', 'Egypt'],
  ['London', 51.5074, -0.1278, 'Europe/London', 'MWL'],
  ['New York', 40.7128, -74.006, 'America/New_York', 'ISNA'],
  ['Jakarta', -6.2088, 106.8456, 'Asia/Jakarta', 'Singapore'],
  ['Oslo', 59.9139, 10.7522, 'Europe/Oslo', 'MWL']
];
for (const [name, lat, lng, tz, method] of cities) {
  for (const date of [[2026, 6, 21], [2026, 11, 27], [2026, 3, 20]]) {
    const r = P.getTimes(date, lat, lng, { method });
    t(`${name} ${date.join('-')} ordered`, () => {
      const seq = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map(k => r[k].getTime());
      for (let i = 1; i < seq.length; i++) assert(seq[i] > seq[i - 1], name + ' order ' + i);
    });
    console.log('   ', name, date.join('-'), ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map(k => k + ' ' + fmt(r[k], tz)).join('  '));
  }
}
t('Makkah equinox dhuhr ~12:2x local', () => {
  const r = P.getTimes([2026, 3, 20], 21.4225, 39.8262, { method: 'UmmAlQura' });
  const s = fmt(r.dhuhr, 'Asia/Riyadh'); assert(s >= '12:20' && s <= '12:32', s);
});
t('Umm al-Qura isha = maghrib + 90', () => {
  const r = P.getTimes([2026, 11, 27], 21.4225, 39.8262, { method: 'UmmAlQura' });
  assert.strictEqual((r.isha - r.maghrib) / 60000, 90);
  const rr = P.getTimes([2026, 11, 27], 21.4225, 39.8262, { method: 'UmmAlQura', ramadan: true });
  assert.strictEqual((rr.isha - rr.maghrib) / 60000, 120);
});
t('Hanafi asr later than standard', () => {
  const a = P.getTimes([2026, 11, 27], 23.588, 58.3829, { method: 'Oman' });
  const b = P.getTimes([2026, 11, 27], 23.588, 58.3829, { method: 'Oman', asr: 'Hanafi' });
  assert(b.asr > a.asr);
});
t('offsets and dst applied', () => {
  const a = P.getTimes([2026, 11, 27], 23.588, 58.3829, { method: 'Oman' });
  const b = P.getTimes([2026, 11, 27], 23.588, 58.3829, { method: 'Oman', offsets: { fajr: 3 }, dstHours: 1 });
  assert.strictEqual((b.fajr - a.fajr) / 60000, 63);
});
t('Muscat sunrise matches NOAA within 3 min (27 Nov 2026 ≈ 06:29)', () => {
  const r = P.getTimes([2026, 11, 27], 23.588, 58.3829, { method: 'Oman' });
  const [h, m] = fmt(r.sunrise, 'Asia/Muscat').split(':').map(Number);
  assert(Math.abs(h * 60 + m - (6 * 60 + 29)) <= 3, fmt(r.sunrise, 'Asia/Muscat'));
});
t('qibla Muscat ≈ 266°, London ≈ 119°, NY ≈ 58°', () => {
  assert(Math.abs(P.qibla(23.588, 58.3829) - 266) < 1.5, P.qibla(23.588, 58.3829));
  assert(Math.abs(P.qibla(51.5074, -0.1278) - 119) < 1.5, P.qibla(51.5074, -0.1278));
  assert(Math.abs(P.qibla(40.7128, -74.006) - 58.5) < 1.5, P.qibla(40.7128, -74.006));
});
t('hijri: 11 Mar 2024 = 1 Ramadan 1445', () => {
  const h = H.toHijri(new Date(Date.UTC(2024, 2, 11)));
  assert.deepStrictEqual(h, { y: 1445, m: 9, d: 1 });
});
t('hijri: Eid al-Adha 1447 has no fast', () => {
  let d = new Date(Date.UTC(2026, 4, 20));
  for (let i = 0; i < 20; i++, d = new Date(d.getTime() + 864e5)) {
    const info = H.dayInfo(d);
    if (info.hijri.m === 12 && info.hijri.d === 10) { assert(info.events[0].en === 'Eid al-Adha'); assert.strictEqual(info.fasts.length, 0); return; }
  }
  assert.fail('not found');
});
console.log(`\n${pass} tests passed`);
