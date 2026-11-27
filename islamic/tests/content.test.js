const assert = require('assert');
const A = require('../src/main/assets/js/azkar.js');
// Standard ayah counts per surah (Hafs / Kufan count), used to validate Quran references.
const COUNTS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
assert.strictEqual(COUNTS.reduce((a, b) => a + b), 6236);
let n = 0; const ids = new Set();
for (const c of A.CATS) {
  assert(c.ar && c.en && c.items.length, c.id);
  for (const it of c.items) {
    assert(!ids.has(it.id), 'dup id ' + it.id); ids.add(it.id);
    assert(Number.isInteger(it.n) && it.n > 0, it.id + ' count');
    assert(it.src && it.src.length > 3, it.id + ' source');
    if (it.q) {
      const [s, a, b] = it.q;
      assert(s >= 1 && s <= 114 && a >= 1 && b >= a && b <= COUNTS[s - 1], it.id + ' bad ref');
    } else {
      assert(typeof it.t === 'string' && /[؀-ۿ]/.test(it.t), it.id + ' text');
      assert(!/[a-zA-Z]/.test(it.t), it.id + ' latin chars in text');
    }
    n++;
  }
}
for (const t of A.TASBIH) assert(t.id && t.t);
module.exports = { COUNTS };
console.log(`ok - ${n} azkar items validated across ${A.CATS.length} categories`);
