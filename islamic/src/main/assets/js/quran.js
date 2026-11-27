// Quran: bundled Tanzil text, index, reader, tafsir/translation, player, downloads.
(function (root) {
  'use strict';
  const { Store, DB, Native, t, lang, esc, num, xhrJSON, normalize } = Core;
  const { S, ic, toast, sheet, $, $$, views } = App;

  let Q = null, waiting = [], loadError = null;
  const byGlobal = [];  // global ayah number -> [surahIdx, ayahIdx]

  function index(data) {
    Q = data;
    Q.surahs.forEach((s, si) => s.ayahs.forEach((a, ai) => { byGlobal[a[5]] = [si, ai]; }));
    Q.norm = null;
    waiting.splice(0).forEach(f => { try { f(); } catch (e) {} });
  }
  async function load() {
    try { index(await xhrJSON('data/quran.json')); return; } catch (e) { /* not bundled */ }
    const cached = await DB.get('quran-uthmani'); if (cached) { index(cached); return; }
    try {
      const r = await fetch('https://api.alquran.cloud/v1/quran/quran-uthmani').then(x => x.json());
      const data = { source: 'Tanzil Project via api.alquran.cloud', surahs: r.data.surahs.map(s => ({ n: s.number, name: s.name, en: s.englishName, tr: s.englishNameTranslation, type: s.revelationType,
        ayahs: s.ayahs.map(a => [a.text, a.juz, a.page, a.hizbQuarter, a.sajda ? 1 : 0, a.number]) })) };
      const count = data.surahs.reduce((n, s) => n + s.ayahs.length, 0);
      if (data.surahs.length !== 114 || count !== 6236) throw new Error('incomplete');
      await DB.set('quran-uthmani', data); index(data);
    } catch (e) { loadError = e; waiting.splice(0).forEach(f => { try { f(); } catch (x) {} }); }
  }

  const Quran = {
    init() { load(); },
    ready: () => !!Q,
    failed: () => !Q && !!loadError,
    whenReady(f) { if (Q) f(); else waiting.push(f); },
    surah: n => Q.surahs[n - 1],
    ayah(s, a) { const r = Q.surahs[s - 1].ayahs[a - 1]; return { s, a, text: r[0], juz: r[1], page: r[2], hq: r[3], sajda: r[4], g: r[5] }; },
    fromGlobal(g) { const p = byGlobal[g]; return p ? Quran.ayah(p[0] + 1, p[1] + 1) : null; },
    pageStart(page) { for (const s of Q.surahs) for (let i = 0; i < s.ayahs.length; i++) if (s.ayahs[i][2] === page) return { s: s.n, a: i + 1 }; return null; },
    juzStart(j) { for (const s of Q.surahs) for (let i = 0; i < s.ayahs.length; i++) if (s.ayahs[i][1] === j) return { s: s.n, a: i + 1 }; return null; },
    hizbStart(h) { const q = (h - 1) * 4 + 1; for (const s of Q.surahs) for (let i = 0; i < s.ayahs.length; i++) if (s.ayahs[i][3] === q) return { s: s.n, a: i + 1 }; return null; },
    text(s, from, to) { const out = []; for (let a = from; a <= to; a++) out.push(Quran.ayah(s, a).text + ' ﴿' + num(a) + '﴾'); return out.join(' '); },
    shareAyah(s, a) {
      const ay = Quran.ayah(s, a), sn = Quran.surah(s).name;
      App.share(`﴿${ay.text}﴾\n[${sn}: ${a}]\n\n— تطبيق نور`);
    },
    search(q, limit) {
      if (!Q) return [];
      if (!Q.norm) Q.norm = Q.surahs.map(s => s.ayahs.map(a => normalize(a[0])));
      const nq = normalize(q); if (nq.length < 2) return [];
      const res = [];
      for (let si = 0; si < 114 && res.length < (limit || 50); si++) Q.norm[si].forEach((x, ai) => { if (res.length < (limit || 50) && x.includes(nq)) res.push({ s: si + 1, a: ai + 1 }); });
      return res;
    },
    async edition(ed, s) {
      const key = `ed:${ed}:${s}`;
      let v = await DB.get(key);
      if (v) return v;
      const r = await fetch(`https://api.alquran.cloud/v1/surah/${s}/${ed}`).then(x => { if (!x.ok) throw new Error('http'); return x.json(); });
      v = r.data.ayahs.map(a => a.text);
      await DB.set(key, v);
      return v;
    }
  };
  root.Quran = Quran;

  // ---------- bookmarks & last read ----------
  const Marks = {
    all: () => Store.get('bookmarks', []),
    has: (s, a) => Marks.all().some(m => m.s === s && m.a === a),
    toggle(s, a) { let l = Marks.all(); if (Marks.has(s, a)) l = l.filter(m => !(m.s === s && m.a === a)); else l.unshift({ s, a, at: Date.now() }); Store.set('bookmarks', l); return Marks.has(s, a); }
  };
  Quran.Marks = Marks;

  // ---------- player ----------
  const audio = document.getElementById('audio');
  const player = {
    queue: null, // {s, from, to, repeatAyah, repeatRange, continuous}
    cur: null, rep: 0, rangeRep: 0, sleepAt: 0, sleepTimer: null, speed: Store.get('speed', 1), brIdx: 0,
    reciter() { return Data.RECITERS.find(r => r.id === S.reciter) || Data.RECITERS[0]; },
    bitrates() { const b = this.reciter().br.slice(); return S.bitrate === 'low' ? b.reverse() : b; },
    src(g) {
      const r = this.reciter(), a = Quran.fromGlobal(g);
      const local = Native.available ? Native.call.localFile(`audio/${r.id}/${a.s}/${a.a}.mp3`) : '';
      if (local) return local;
      return Data.audioUrl(r.id, g, this.bitrates()[this.brIdx] || 64);
    },
    play(s, from, opts) {
      opts = opts || {};
      const sur = Quran.surah(s);
      this.queue = { s, from: from || 1, to: opts.to || sur.ayahs.length, repeatAyah: opts.repeatAyah || 1, repeatRange: opts.repeatRange || 1, continuous: opts.continuous !== false && !opts.to };
      this.rep = 0; this.rangeRep = 0;
      this.load(s, from || 1);
    },
    load(s, a) {
      const ay = Quran.ayah(s, a);
      this.cur = ay; this.brIdx = 0;
      audio.src = this.src(ay.g);
      audio.playbackRate = this.speed;
      const p = audio.play(); if (p && p.catch) p.catch(() => {});
      Store.set('lastListen', { s, a, sname: Quran.surah(s).name, reciter: S.reciter });
      this.ui(); highlight();
    },
    toggle() { if (!this.cur) return Quran.resumeOrStart(); if (audio.paused) audio.play().catch(() => {}); else audio.pause(); this.ui(); },
    stop() { audio.pause(); audio.removeAttribute('src'); this.cur = null; this.queue = null; this.ui(); highlight(); },
    nextAyah(manual) {
      const q = this.queue, c = this.cur; if (!q || !c) return;
      if (!manual && ++this.rep < q.repeatAyah) return this.load(c.s, c.a);
      this.rep = 0;
      if (c.a < q.to) return this.load(c.s, c.a + 1);
      if (!manual && ++this.rangeRep < q.repeatRange) return this.load(c.s, q.from);
      this.rangeRep = 0;
      if (q.continuous && c.s < 114) { this.queue = Object.assign({}, q, { s: c.s + 1, from: 1, to: Quran.surah(c.s + 1).ayahs.length }); return this.load(c.s + 1, 1); }
      audio.pause(); this.ui();
    },
    prevAyah() { const c = this.cur; if (!c) return; if (c.a > 1) this.load(c.s, c.a - 1); else if (c.s > 1) { const n = Quran.surah(c.s - 1).ayahs.length; this.queue = Object.assign({}, this.queue, { s: c.s - 1, from: 1, to: n }); this.load(c.s - 1, n); } },
    setSpeed(v) { this.speed = v; Store.set('speed', v); audio.playbackRate = v; },
    setSleep(min) {
      clearTimeout(this.sleepTimer); this.sleepAt = 0;
      if (min > 0) { this.sleepAt = Date.now() + min * 60000; this.sleepTimer = setTimeout(() => { audio.pause(); this.sleepAt = 0; this.ui(); toast('أُوقف التشغيل بالمؤقت'); }, min * 60000); }
      this.ui();
    },
    reciterChanged() { if (this.cur) { const c = this.cur, was = !audio.paused; this.load(c.s, c.a); if (!was) audio.pause(); } },
    ui() {
      const m = document.getElementById('mini');
      if (!this.cur) { m.classList.remove('show'); return; }
      const r = this.reciter();
      m.classList.add('show');
      m.innerHTML = `<button class="icon-btn" data-p="toggle" aria-label="${audio.paused ? t('play') : t('pause')}">${ic(audio.paused ? 'play' : 'pause')}</button>
        <button class="icon-btn" data-p="next" aria-label="التالي">${ic('next', 'flip')}</button>
        <button class="ttl" data-p="open" style="text-align:start"><b>${esc(Quran.surah(this.cur.s).name)} · ${t('ayah')} ${num(this.cur.a)}</b><span style="opacity:.75">${esc(lang() === 'ar' ? r.ar : r.en)}${this.sleepAt ? ' · ⏲' : ''}</span></button>
        <button class="icon-btn" data-p="more" aria-label="خيارات">${ic('list')}</button>
        <button class="icon-btn" data-p="close" aria-label="${t('close')}">${ic('x')}</button><div class="bar"><i id="pbar"></i></div>`;
    }
  };
  Quran.player = player;
  audio.addEventListener('ended', () => player.nextAyah(false));
  audio.addEventListener('play', () => player.ui());
  audio.addEventListener('pause', () => player.ui());
  audio.addEventListener('timeupdate', () => { const b = document.getElementById('pbar'); if (b && audio.duration) b.style.width = (audio.currentTime / audio.duration * 100) + '%'; });
  audio.addEventListener('error', () => {
    if (!player.cur) return;
    const local = audio.src.startsWith('file:');
    if (!local && player.brIdx < player.bitrates().length - 1) { player.brIdx++; audio.src = player.src(player.cur.g); audio.play().catch(() => {}); return; }
    toast(navigator.onLine ? 'تعذّر تشغيل التلاوة من المصدر' : 'لا يوجد اتصال بالإنترنت. نزّل السورة للاستماع دون اتصال.');
    audio.pause(); player.ui();
  });
  document.getElementById('mini').addEventListener('click', e => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    const a = b.dataset.p;
    if (a === 'toggle') player.toggle();
    else if (a === 'next') player.nextAyah(true);
    else if (a === 'prev') player.prevAyah();
    else if (a === 'close') player.stop();
    else if (a === 'open' && player.cur) App.go('reader', { s: player.cur.s, a: player.cur.a });
    else if (a === 'more') playerOptions();
  });
  function playerOptions() {
    const ar = lang() === 'ar', q = player.queue || {};
    sheet(ar ? 'خيارات التشغيل' : 'Playback options', `
      <div class="field"><label>${ar ? 'القارئ' : 'Reciter'}</label><select id="po-r">${Data.RECITERS.map(r => `<option value="${r.id}" ${S.reciter === r.id ? 'selected' : ''}>${esc(ar ? r.ar : r.en)}</option>`).join('')}</select></div>
      <div class="field"><label>${ar ? 'السرعة' : 'Speed'}</label><div class="seg" id="po-s">${[0.75, 1, 1.25, 1.5].map(v => `<button data-v="${v}" class="${player.speed === v ? 'on' : ''}">${v}×</button>`).join('')}</div></div>
      <div class="field"><label>${ar ? 'تكرار كل آية' : 'Repeat each ayah'}</label><div class="seg" id="po-ra">${[1, 2, 3, 5, 10].map(v => `<button data-v="${v}" class="${(q.repeatAyah || 1) === v ? 'on' : ''}">${num(v)}</button>`).join('')}</div></div>
      <div class="field"><label>${ar ? 'مؤقت الإيقاف' : 'Sleep timer'}</label><div class="seg" id="po-t">${[0, 10, 20, 30, 60].map(v => `<button data-v="${v}">${v ? num(v) + (ar ? ' د' : ' min') : (ar ? 'إيقاف' : 'Off')}</button>`).join('')}</div></div>
      <label class="li" style="padding-inline:0"><span class="grow">${ar ? 'التشغيل المتواصل بين السور' : 'Continue to next surah'}</span><span class="switch"><input type="checkbox" id="po-c" ${q.continuous ? 'checked' : ''}><span></span></span></label>`, (s) => {
      $('#po-r', s).onchange = e => { S.reciter = e.target.value; App.save(); player.reciterChanged(); };
      $('#po-s', s).onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; player.setSpeed(+b.dataset.v); $$('#po-s button', s).forEach(x => x.classList.toggle('on', x === b)); };
      $('#po-ra', s).onclick = e => { const b = e.target.closest('[data-v]'); if (!b || !player.queue) return; player.queue.repeatAyah = +b.dataset.v; $$('#po-ra button', s).forEach(x => x.classList.toggle('on', x === b)); };
      $('#po-t', s).onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; player.setSleep(+b.dataset.v); $$('#po-t button', s).forEach(x => x.classList.toggle('on', x === b)); };
      $('#po-c', s).onchange = e => { if (player.queue) player.queue.continuous = e.target.checked; };
    });
  }
  Quran.resumeOrStart = () => {
    if (!Q) return toast('جارٍ تحميل المصحف…');
    const lp = Store.get('lastListen', null);
    if (lp) player.play(lp.s, lp.a); else player.play(1, 1);
  };
  function highlight() {
    $$('.ayah.hl').forEach(x => x.classList.remove('hl'));
    if (!player.cur) return;
    const el = document.getElementById(`a${player.cur.s}-${player.cur.a}`);
    if (el) { el.classList.add('hl'); if (!player.noScroll) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  }

  // ---------- Quran index ----------
  const notReady = () => Quran.failed()
    ? `<div class="wrap"><div class="empty-state">${ic('book')}<p>تعذّر تحميل نص المصحف. يلزم اتصال بالإنترنت لأول مرة فقط إن لم يكن النص مضمنًا.</p><button class="btn" onclick="location.reload()">إعادة المحاولة</button></div></div>`
    : `<div class="loader"></div>`;
  views.quran = {
    title: 'quran',
    actions: () => `<button class="icon-btn" data-gopage aria-label="${t('go_page')}">${ic('list')}</button><button class="icon-btn" data-search aria-label="${t('search')}">${ic('search')}</button>`,
    render(p) {
      if (!Q) return notReady();
      const tab = p.tab || 'surahs', ar = lang() === 'ar';
      const last = Store.get('lastRead', null);
      let body = '';
      if (tab === 'surahs') body = `<div class="list">${Q.surahs.map(s => `<button class="li" data-s="${s.n}"><span class="badge"><span>${num(s.n)}</span></span>
          <span class="grow"><span class="sname">${esc(s.name)}</span><div class="muted small">${esc(s.en)} · ${s.type === 'Meccan' ? t('makki') : t('madani')} · ${num(s.ayahs.length)} ${ar ? 'آية' : 'ayahs'}</div></span>
          <span class="muted small">${t('page')} ${num(s.ayahs[0][2])}</span></button>`).join('')}</div>`;
      else if (tab === 'juz') body = `<div class="list">${Array.from({ length: 30 }, (_, i) => { const st = Quran.juzStart(i + 1), a = Quran.ayah(st.s, st.a);
          return `<button class="li" data-s="${st.s}" data-a="${st.a}"><span class="badge"><span>${num(i + 1)}</span></span><span class="grow"><b>${ar ? 'الجزء' : 'Juz'} ${num(i + 1)}</b>
          <div class="muted small">${esc(Quran.surah(st.s).name)} ${num(st.a)} · ${ar ? 'الحزب' : 'Hizb'} ${num(i * 2 + 1)}–${num(i * 2 + 2)}</div></span><span class="muted small">${t('page')} ${num(a.page)}</span></button>`; }).join('')}</div>`;
      else {
        const ms = Marks.all();
        body = ms.length ? `<div class="list">${ms.map(m => { const a = Quran.ayah(m.s, m.a); return `<button class="li" data-s="${m.s}" data-a="${m.a}">${ic('bookmark')}<span class="grow"><b>${esc(Quran.surah(m.s).name)} · ${num(m.a)}</b><div class="muted small" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(a.text.slice(0, 70))}</div></span></button>`; }).join('')}</div>`
          : `<div class="empty-state">${ic('bookmark')}<p>${ar ? 'اضغط مطولًا على أي آية أثناء القراءة لإضافة علامة' : 'Long-press any ayah while reading to bookmark it'}</p></div>`;
      }
      return `<div class="wrap">${last ? `<button class="card row" style="width:100%;margin-bottom:14px;text-align:start" data-s="${last.s}" data-a="${last.a}">${ic('book')}<span class="grow"><b>${t('last_read')}</b><div class="muted small">${esc(Quran.surah(last.s).name)} · ${t('ayah')} ${num(last.a)} · ${t('page')} ${num(Quran.ayah(last.s, last.a).page)}</div></span>${ic('fwd', 'flip')}</button>` : ''}
        <div class="tabs">${['surahs', 'juz', 'bookmarks'].map(x => `<button data-tab-q="${x}" class="${tab === x ? 'on' : ''}">${t(x)}</button>`).join('')}</div>${body}</div>`;
    },
    mount(el, p) {
      if (!Q) { Quran.whenReady(() => App.refresh()); return; }
      el.addEventListener('click', e => {
        const tb = e.target.closest('[data-tab-q]'); if (tb) { p.tab = tb.dataset.tabQ; return App.refresh(); }
        if (e.target.closest('[data-search]')) return App.go('search');
        if (e.target.closest('[data-gopage]')) return gotoSheet();
        const b = e.target.closest('[data-s]'); if (b) App.go('reader', { s: +b.dataset.s, a: +(b.dataset.a || 1) });
      });
    }
  };
  function gotoSheet() {
    const ar = lang() === 'ar';
    sheet(t('go_page'), `<div class="grid2"><div class="field"><label>${t('page')} (1–604)</label><input type="number" id="gp" min="1" max="604" inputmode="numeric"></div>
      <div class="field"><label>${ar ? 'الحزب' : 'Hizb'} (1–60)</label><input type="number" id="gh" min="1" max="60" inputmode="numeric"></div></div>
      <div class="grid2"><div class="field"><label>${ar ? 'السورة' : 'Surah'} (1–114)</label><input type="number" id="gs" min="1" max="114" inputmode="numeric"></div>
      <div class="field"><label>${t('ayah')}</label><input type="number" id="ga" min="1" inputmode="numeric"></div></div>
      <button class="btn block" id="gg">${ar ? 'انتقال' : 'Go'}</button>`, (s, close) => {
      $('#gg', s).onclick = () => {
        const pg = +$('#gp', s).value, hz = +$('#gh', s).value, sn = +$('#gs', s).value, an = +$('#ga', s).value || 1;
        let target = null;
        if (pg >= 1 && pg <= 604) target = Quran.pageStart(pg);
        else if (hz >= 1 && hz <= 60) target = Quran.hizbStart(hz);
        else if (sn >= 1 && sn <= 114) target = { s: sn, a: Math.min(Math.max(1, an), Quran.surah(sn).ayahs.length) };
        if (!target) return toast(ar ? 'أدخل رقمًا صحيحًا' : 'Enter a valid number');
        close(); App.go('reader', target);
      };
    });
  }

  // ---------- reader ----------
  views.reader = {
    title: p => Q ? Quran.surah(p.s).name : t('quran'),
    actions: () => `<button class="icon-btn" data-rd="tr" aria-label="${t('translation')}">${ic('info')}</button><button class="icon-btn" data-rd="play" aria-label="${t('play')}">${ic('play')}</button><button class="icon-btn" data-rd="menu" aria-label="خيارات">${ic('list')}</button>`,
    render(p) {
      if (!Q) return notReady();
      const s = Quran.surah(p.s), ar = lang() === 'ar';
      let html = `<div class="reader"><div class="surah-head"><div class="sname">${esc(s.name)}</div><div class="muted small">${esc(s.en)} — ${esc(s.tr)} · ${s.type === 'Meccan' ? t('makki') : t('madani')} · ${num(s.ayahs.length)} ${ar ? 'آية' : 'ayahs'}</div></div>`;
      let lastPage = 0, lastJuz = 0;
      s.ayahs.forEach((r, i) => {
        const a = i + 1;
        if (r[2] !== lastPage) { html += `<div class="pagebreak">${t('page')} ${num(r[2])}${r[1] !== lastJuz ? ` · ${ar ? 'الجزء' : 'Juz'} ${num(r[1])}` : ''}</div>`; lastPage = r[2]; lastJuz = r[1]; }
        html += `<div class="ayah ${Marks.has(p.s, a) ? 'mark' : ''}" id="a${p.s}-${a}" data-a="${a}"><span class="qtext">${esc(r[0])}</span> <span class="anum">${num(a)}</span>${r[4] ? ` <span class="chip" title="سجدة">۩</span>` : ''}<div class="extra" id="x${a}"></div></div>`;
      });
      html += `<div class="row" style="margin-top:24px">${p.s > 1 ? `<button class="btn ghost grow" data-nav="${p.s - 1}">${ic('back', 'flip')}${esc(Quran.surah(p.s - 1).name)}</button>` : ''}${p.s < 114 ? `<button class="btn ghost grow" data-nav="${p.s + 1}">${esc(Quran.surah(p.s + 1).name)}${ic('fwd', 'flip')}</button>` : ''}</div></div>`;
      return html;
    },
    mount(el, p) {
      if (!Q) { Quran.whenReady(() => App.refresh()); return; }
      const target = document.getElementById(`a${p.s}-${p.a || 1}`);
      if (p.a > 1 && target) setTimeout(() => target.scrollIntoView({ block: 'center' }), 30);
      highlight();
      if (S.showTr) loadExtras(p.s, el);
      // remember position while scrolling
      let ticking = false;
      this.onScroll = () => {
        if (ticking) return; ticking = true;
        setTimeout(() => {
          ticking = false;
          const mid = window.innerHeight / 3;
          const vis = $$('.ayah', el).find(x => x.getBoundingClientRect().bottom > mid);
          if (vis) Store.set('lastRead', { s: p.s, a: +vis.dataset.a, at: Date.now() });
        }, 400);
      };
      window.addEventListener('scroll', this.onScroll, { passive: true });
      Store.set('lastRead', { s: p.s, a: p.a || 1, at: Date.now() });
      if (S.tracker) App.Track.update(v => { v.quranSurahs = v.quranSurahs || []; if (!v.quranSurahs.includes(p.s)) v.quranSurahs.push(p.s); v.quran = v.quranSurahs.length; });
      let press = null;
      el.addEventListener('pointerdown', e => { const a = e.target.closest('.ayah'); if (!a) return; press = setTimeout(() => { press = 'fired'; ayahMenu(p.s, +a.dataset.a); }, 550); });
      ['pointerup', 'pointercancel', 'pointermove'].forEach(ev => el.addEventListener(ev, e => { if (ev === 'pointermove' && press && press !== 'fired' && Math.abs(e.movementY) < 3) return; if (press && press !== 'fired') clearTimeout(press); if (ev !== 'pointermove') setTimeout(() => { press = null; }, 0); }));
      el.addEventListener('click', e => {
        if (press === 'fired') return;
        const rd = e.target.closest('[data-rd]');
        if (rd) {
          if (rd.dataset.rd === 'play') return player.play(p.s, player.cur && player.cur.s === p.s ? player.cur.a : 1);
          if (rd.dataset.rd === 'tr') { S.showTr = !S.showTr; App.save(); if (S.showTr) loadExtras(p.s, el); else $$('.extra', el).forEach(x => { x.innerHTML = ''; }); return; }
          if (rd.dataset.rd === 'menu') return surahMenu(p.s);
        }
        const nv = e.target.closest('[data-nav]'); if (nv) { App.back(); return App.go('reader', { s: +nv.dataset.nav, a: 1 }); }
        const a = e.target.closest('.anum'); if (a) return ayahMenu(p.s, +a.closest('.ayah').dataset.a);
      });
    },
    unmount() { window.removeEventListener('scroll', this.onScroll); }
  };
  async function loadExtras(s, el) {
    const box = $$('.extra', el);
    try {
      const tr = await Quran.edition(S.translation, s);
      tr.forEach((x, i) => { if (box[i]) box[i].innerHTML = `<div class="ainfo" dir="${/^(ur|ar)/.test(S.translation) ? 'rtl' : 'ltr'}">${esc(x)}</div>`; });
    } catch (e) { toast(t('needs_net') + ' — ' + t('translation')); S.showTr = false; App.save(); }
  }
  function ayahMenu(s, a) {
    const ar = lang() === 'ar', ay = Quran.ayah(s, a), marked = Marks.has(s, a);
    App.haptic(15);
    sheet(`${Quran.surah(s).name} · ${num(a)}`, `<div class="card"><div class="qtext" style="font-size:calc(var(--qsize)*.85)">${esc(ay.text)}</div></div>
      <div class="list" style="margin-top:12px">
        <button class="li" data-m="play">${ic('play')}<span class="grow">${ar ? 'تشغيل من هذه الآية' : 'Play from here'}</span></button>
        <button class="li" data-m="one">${ic('repeat')}<span class="grow">${ar ? 'تكرار هذه الآية' : 'Repeat this ayah'}</span></button>
        <button class="li" data-m="range">${ic('repeat')}<span class="grow">${ar ? 'تكرار مجموعة آيات…' : 'Repeat a range…'}</span></button>
        <button class="li" data-m="tafsir">${ic('book')}<span class="grow">${t('tafsir')}</span></button>
        <button class="li" data-m="mark">${ic('bookmark')}<span class="grow">${marked ? (ar ? 'إزالة العلامة' : 'Remove bookmark') : (ar ? 'إضافة علامة' : 'Bookmark')}</span></button>
        <button class="li" data-m="copy">${ic('copy')}<span class="grow">${t('copy')}</span></button>
        <button class="li" data-m="share">${ic('share')}<span class="grow">${t('share')}</span></button>
      </div><div id="tf"></div>`, (el, close) => {
      el.addEventListener('click', async e => {
        const b = e.target.closest('[data-m]'); if (!b) return;
        const m = b.dataset.m;
        if (m === 'play') { close(); player.play(s, a); }
        if (m === 'one') { close(); player.play(s, a, { to: a, repeatAyah: 1000 }); }
        if (m === 'range') {
          const n = Quran.surah(s).ayahs.length;
          $('#tf', el).innerHTML = `<div class="card" style="margin-top:12px"><div class="grid2"><div class="field"><label>${ar ? 'من' : 'From'}</label><input type="number" id="rf" value="${a}" min="1" max="${n}"></div><div class="field"><label>${ar ? 'إلى' : 'To'}</label><input type="number" id="rto" value="${Math.min(n, a + 4)}" min="1" max="${n}"></div></div>
            <div class="grid2"><div class="field"><label>${ar ? 'تكرار كل آية' : 'Each ayah ×'}</label><input type="number" id="rea" value="1" min="1" max="50"></div><div class="field"><label>${ar ? 'تكرار المجموعة' : 'Range ×'}</label><input type="number" id="rer" value="3" min="1" max="100"></div></div>
            <button class="btn block" id="rgo">${t('play')}</button></div>`;
          $('#rgo', el).onclick = () => { const f = Math.max(1, +$('#rf', el).value), to = Math.min(n, Math.max(f, +$('#rto', el).value)); close(); player.play(s, f, { to, repeatAyah: Math.max(1, +$('#rea', el).value), repeatRange: Math.max(1, +$('#rer', el).value) }); };
        }
        if (m === 'mark') { const on = Marks.toggle(s, a); const node = document.getElementById(`a${s}-${a}`); if (node) node.classList.toggle('mark', on); close(); toast(on ? (ar ? 'أُضيفت العلامة' : 'Bookmarked') : (ar ? 'أُزيلت العلامة' : 'Removed')); }
        if (m === 'copy') { App.copy(`﴿${ay.text}﴾ [${Quran.surah(s).name}: ${a}]`); close(); }
        if (m === 'share') { close(); Quran.shareAyah(s, a); }
        if (m === 'tafsir') {
          const box = $('#tf', el); box.innerHTML = '<div class="loader"></div>';
          try {
            const [tf, tr] = await Promise.all([Quran.edition(S.tafsir, s), Quran.edition(S.translation, s).catch(() => null)]);
            const tfn = Data.TAFSIR.find(x => x.id === S.tafsir), trn = Data.TRANSLATIONS.find(x => x.id === S.translation);
            box.innerHTML = `<div class="section-title">${esc(ar ? tfn.ar : tfn.en)}</div><div class="ainfo">${esc(tf[a - 1])}</div>` +
              (tr ? `<div class="section-title">${esc(ar ? trn.ar : trn.en)}</div><div class="ainfo" dir="${/^ur/.test(S.translation) ? 'rtl' : 'ltr'}">${esc(tr[a - 1])}</div>` : '');
          } catch (err) { box.innerHTML = `<div class="warn" style="margin-top:12px">${t('needs_net')}. ${ar ? 'يُحفظ التفسير تلقائيًا بعد أول تحميل للسورة.' : 'Tafsir is cached after the first load.'}</div>`; }
        }
      });
    });
  }
  function surahMenu(s) {
    const ar = lang() === 'ar', r = player.reciter(), n = Quran.surah(s).ayahs.length;
    const have = Native.available ? Native.call.countFiles(`audio/${r.id}/${s}`) : 0;
    sheet(Quran.surah(s).name, `<div class="list">
      <button class="li" data-m="play">${ic('play')}<span class="grow">${ar ? 'تشغيل السورة كاملة' : 'Play whole surah'}</span></button>
      <button class="li" data-m="dl">${ic('download')}<span class="grow">${ar ? 'تنزيل للاستماع دون إنترنت' : 'Download for offline'}<div class="muted small">${esc(ar ? r.ar : r.en)} · ${num(have)}/${num(n)}</div></span></button>
      <button class="li" data-m="fav">${ic('heart')}<span class="grow">${(Store.get('favSurahs', []).includes(s)) ? (ar ? 'إزالة من المفضلة' : 'Remove from favorites') : (ar ? 'إضافة للمفضلة' : 'Add to favorites')}</span></button>
      <button class="li" data-m="size">${ic('info')}<span class="grow">${ar ? 'حجم الخط' : 'Text size'}</span><button class="chip" data-z="-2">A−</button><button class="chip" data-z="2">A+</button></button>
    </div>`, (el, close) => {
      el.addEventListener('click', e => {
        const z = e.target.closest('[data-z]'); if (z) { S.qsize = Math.max(20, Math.min(44, S.qsize + +z.dataset.z)); App.save(); App.applyTheme(); return; }
        const b = e.target.closest('[data-m]'); if (!b) return;
        if (b.dataset.m === 'play') { close(); player.play(s, 1); }
        if (b.dataset.m === 'dl') { close(); downloadSurah(s); }
        if (b.dataset.m === 'fav') { let f = Store.get('favSurahs', []); f = f.includes(s) ? f.filter(x => x !== s) : f.concat([s]); Store.set('favSurahs', f); close(); toast(ar ? 'تم' : 'Done'); }
      });
    });
  }
  function downloadSurah(s, reciterId) {
    if (!Native.available) return toast('التنزيل متاح في تطبيق أندرويد فقط');
    const r = Data.RECITERS.find(x => x.id === (reciterId || S.reciter)), sur = Quran.surah(s);
    const br = (S.bitrate === 'low' ? r.br.slice().reverse() : r.br)[0];
    let fails = 0;
    sur.ayahs.forEach((a, i) => { if (Native.call.download(Data.audioUrl(r.id, a[5], br), `audio/${r.id}/${s}/${i + 1}.mp3`) < 0) fails++; });
    const dl = Store.get('downloads', []); if (!dl.some(d => d.r === r.id && d.s === s)) { dl.push({ r: r.id, s }); Store.set('downloads', dl); }
    toast(fails ? 'تعذّر بدء بعض التنزيلات' : `بدأ تنزيل ${sur.name} (${num(sur.ayahs.length)} ملف)`);
  }
  Quran.downloadSurah = downloadSurah;

  views.downloads = {
    title: () => lang() === 'ar' ? 'التنزيلات' : 'Downloads',
    render() {
      const ar = lang() === 'ar';
      if (!Native.available) return `<div class="wrap"><div class="empty-state">${ic('download')}<p>التنزيل متاح في تطبيق أندرويد.</p></div></div>`;
      if (!Q) return notReady();
      const dl = Store.get('downloads', []);
      const used = Native.call.storageUsed() || 0;
      return `<div class="wrap"><div class="card row">${ic('download')}<span class="grow">${ar ? 'المساحة المستخدمة' : 'Storage used'}</span><b style="direction:ltr">${(used / 1048576).toFixed(1)} MB</b></div>
        ${dl.length ? `<div class="list" style="margin-top:12px">${dl.map((d, i) => { const r = Data.RECITERS.find(x => x.id === d.r) || { ar: d.r, en: d.r }, n = Quran.surah(d.s).ayahs.length, have = Native.call.countFiles(`audio/${d.r}/${d.s}`);
          return `<div class="li"><div class="grow"><b class="sname" style="font-size:19px">${esc(Quran.surah(d.s).name)}</b><div class="muted small">${esc(ar ? r.ar : r.en)} · ${num(have)}/${num(n)} ${have >= n ? '✓' : ''}</div><div class="progress" style="margin-top:6px"><i style="width:${Math.round(have / n * 100)}%"></i></div></div>
          ${have < n ? `<button class="icon-btn" data-retry="${i}" aria-label="استكمال">${ic('download')}</button>` : ''}<button class="icon-btn" data-del="${i}" aria-label="حذف">${ic('trash')}</button></div>`; }).join('')}</div>`
          : `<div class="empty-state">${ic('download')}<p>${ar ? 'لا توجد تلاوات منزّلة. افتح أي سورة واختر «تنزيل» من قائمة الخيارات.' : 'No downloads yet. Open a surah and choose Download from its menu.'}</p></div>`}
        <button class="btn ghost block" style="margin-top:14px" data-refresh>${ar ? 'تحديث الحالة' : 'Refresh'}</button></div>`;
    },
    mount(el) {
      el.addEventListener('click', e => {
        const dl = Store.get('downloads', []);
        const d = e.target.closest('[data-del]'); if (d) { const x = dl[+d.dataset.del]; Native.call.deleteDir(`audio/${x.r}/${x.s}`); dl.splice(+d.dataset.del, 1); Store.set('downloads', dl); return App.refresh(); }
        const r = e.target.closest('[data-retry]'); if (r) { const x = dl[+r.dataset.retry]; downloadSurah(x.s, x.r); return; }
        if (e.target.closest('[data-refresh]')) App.refresh();
      });
      this.timer = setInterval(() => App.refresh(), 5000);
    },
    unmount() { clearInterval(this.timer); }
  };
})(this);
