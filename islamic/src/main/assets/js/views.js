// Screens: adhkar, qibla, calendar, tasbih, tracker, search, about.
(function (root) {
  'use strict';
  const { Store, Native, t, lang, esc, num, pad, normalize, todayKey } = Core;
  const { S, ic, toast, sheet, confirmBox, haptic, $, $$, views, Track, Prayer } = App;
  const ar = () => lang() === 'ar';

  // ---------- adhkar ----------
  const zText = it => it.q ? (Quran.ready() ? Quran.text(it.q[0], it.q[1], it.q[2]) : '…') : it.t;
  const zTitle = it => it.q ? `${Quran.ready() ? Quran.surah(it.q[0]).name : ''} ${it.q[1] === it.q[2] ? num(it.q[1]) : num(it.q[1]) + '–' + num(it.q[2])}` : '';
  const zKey = cat => 'azkar.' + cat + '.' + todayKey();
  views.azkar = {
    title: 'azkar',
    render() {
      const favs = Store.get('favAzkar', []);
      return `<div class="wrap"><div class="tiles" style="grid-template-columns:repeat(2,minmax(0,1fr))">${Azkar.CATS.map(c => {
        const prog = Store.get(zKey(c.id), {}), done = c.items.filter(it => (prog[it.id] || 0) >= it.n).length;
        return `<button class="tile" data-cat="${c.id}" style="align-items:flex-start;padding:14px;text-align:start"><span class="ic">${ic(c.icon)}</span><span>${esc(ar() ? c.ar : c.en)}</span>
          <span class="muted small" style="font-weight:400">${num(done)}/${num(c.items.length)}</span><span class="progress" style="width:100%"><i style="width:${Math.round(done / c.items.length * 100)}%"></i></span></button>`;
      }).join('')}</div>
      <button class="card row" style="width:100%;margin-top:14px;text-align:start" data-cat="__fav">${ic('heart')}<span class="grow"><b>${t('favorites')}</b><div class="muted small">${num(favs.length)}</div></span>${ic('fwd', 'flip')}</button></div>`;
    },
    mount(el) { el.addEventListener('click', e => { const c = e.target.closest('[data-cat]'); if (c) App.go('azkarList', { cat: c.dataset.cat }); }); }
  };
  views.azkarList = {
    title: p => p.cat === '__fav' ? t('favorites') : (ar() ? Azkar.CATS.find(c => c.id === p.cat).ar : Azkar.CATS.find(c => c.id === p.cat).en),
    actions: p => p.cat !== '__fav' ? `<button class="icon-btn" data-focus aria-label="وضع الإكمال">${ic('timer')}</button><button class="icon-btn" data-resetall aria-label="${t('reset')}">${ic('repeat')}</button>` : '',
    items(p) {
      if (p.cat !== '__fav') { const c = Azkar.CATS.find(x => x.id === p.cat); return c.items.map(it => ({ it, cat: c.id })); }
      const favs = Store.get('favAzkar', []);
      return Azkar.CATS.flatMap(c => c.items.filter(it => favs.includes(it.id)).map(it => ({ it, cat: c.id })));
    },
    render(p) {
      const list = this.items(p), favs = Store.get('favAzkar', []);
      if (!list.length) return `<div class="wrap"><div class="empty-state">${ic('heart')}<p>${ar() ? 'اضغط على القلب بجانب أي ذكر لإضافته هنا' : 'Tap the heart on any dhikr to add it here'}</p></div></div>`;
      const cat = Azkar.CATS.find(c => c.id === p.cat);
      const total = list.length, prog = id => (Store.get(zKey(list.find(x => x.it.id === id).cat), {})[id] || 0);
      const done = list.filter(x => prog(x.it.id) >= x.it.n).length;
      return `<div class="wrap">${cat && cat.when ? `<p class="muted small" style="margin-top:0">${esc(cat.when)}</p>` : ''}
        <div class="card" style="margin-bottom:12px"><div class="row"><span class="grow">${ar() ? 'الإنجاز' : 'Progress'}</span><b id="zp">${num(done)}/${num(total)}</b></div><div class="progress" style="margin-top:8px"><i id="zpb" style="width:${done / total * 100}%"></i></div></div>
        ${list.map(({ it }) => { const c = prog(it.id), d = c >= it.n;
          return `<div class="card zikr ${it.q ? 'qq' : ''} ${d ? 'done' : ''}" id="z-${it.id}" data-z="${it.id}">
            ${it.q ? `<div class="ref" style="margin-bottom:4px">${esc(zTitle(it))}</div>` : ''}<div class="txt">${esc(zText(it))}</div>
            ${it.note ? `<div class="note">${esc(it.note)}</div>` : ''}
            <div class="muted small" style="margin-top:8px">${t('source')}: ${esc(it.src)}</div>
            <div class="foot"><button class="icon-btn" data-fav="${it.id}" aria-label="${t('favorites')}" style="color:${favs.includes(it.id) ? '#c0392b' : 'var(--ink-2)'}">${ic('heart')}</button>
            <button class="icon-btn" data-share="${it.id}" aria-label="${t('share')}">${ic('share')}</button>
            <span class="muted small">${ar() ? 'التكرار' : 'Repeat'}: ${num(it.n)}</span>
            <button class="counter-btn" data-count="${it.id}">${d ? ic('check') : ''}<span>${num(Math.min(c, it.n))}/${num(it.n)}</span></button></div></div>`; }).join('')}</div>`;
    },
    mount(el, p) {
      const list = this.items(p);
      const find = id => list.find(x => x.it.id === id);
      const updateProgress = () => {
        const done = list.filter(x => (Store.get(zKey(x.cat), {})[x.it.id] || 0) >= x.it.n).length;
        const zp = $('#zp', el), zb = $('#zpb', el); if (zp) zp.textContent = `${num(done)}/${num(list.length)}`; if (zb) zb.style.width = (done / list.length * 100) + '%';
        if (p.cat === 'morning' || p.cat === 'evening') { if (done === list.length) Track.update(v => { v.azkar[p.cat] = true; }); }
        return done;
      };
      el.addEventListener('click', e => {
        const c = e.target.closest('[data-count]');
        if (c) {
          const x = find(c.dataset.count), key = zKey(x.cat), pr = Store.get(key, {});
          if ((pr[x.it.id] || 0) >= x.it.n) return;
          pr[x.it.id] = (pr[x.it.id] || 0) + 1; Store.set(key, pr); haptic(10);
          const n = pr[x.it.id], card = $('#z-' + CSS.escape(x.it.id), el);
          c.innerHTML = (n >= x.it.n ? ic('check') : '') + `<span>${num(n)}/${num(x.it.n)}</span>`;
          if (n >= x.it.n) {
            card.classList.add('done'); haptic(40);
            const done = updateProgress();
            const nextCard = card.nextElementSibling;
            if (nextCard && nextCard.classList.contains('zikr')) setTimeout(() => nextCard.scrollIntoView({ behavior: 'smooth', block: 'center' }), 250);
            else if (done === list.length) toast(ar() ? 'أتممت الأذكار، تقبّل الله منك' : 'Completed — may Allah accept');
          }
          return;
        }
        const f = e.target.closest('[data-fav]');
        if (f) { let fv = Store.get('favAzkar', []); const on = !fv.includes(f.dataset.fav); fv = on ? fv.concat([f.dataset.fav]) : fv.filter(x => x !== f.dataset.fav); Store.set('favAzkar', fv); f.style.color = on ? '#c0392b' : 'var(--ink-2)'; return; }
        const sh = e.target.closest('[data-share]');
        if (sh) { const x = find(sh.dataset.share); return App.share(`${zText(x.it)}\n\n${t('source')}: ${x.it.src}${x.it.n > 1 ? `\n(${num(x.it.n)} ${ar() ? 'مرات' : 'times'})` : ''}`); }
        if (e.target.closest('[data-resetall]')) {
          return confirmBox(ar() ? 'تصفير عدّادات هذا القسم لليوم؟' : 'Reset today\'s counters for this section?', t('reset')).then(ok => { if (ok) { Store.del(zKey(p.cat)); App.refresh(); } });
        }
        if (e.target.closest('[data-focus]')) return focusMode(p.cat);
      });
      if (!Quran.ready()) Quran.whenReady(() => App.refresh());
    }
  };
  // Focus mode: one dhikr at a time, tap anywhere to count.
  function focusMode(catId) {
    const cat = Azkar.CATS.find(c => c.id === catId), key = zKey(catId);
    let i = cat.items.findIndex(it => (Store.get(key, {})[it.id] || 0) < it.n); if (i < 0) i = 0;
    const draw = (el) => {
      const it = cat.items[i], c = Store.get(key, {})[it.id] || 0;
      el.querySelector('#fm').innerHTML = `<div class="muted small">${num(i + 1)}/${num(cat.items.length)} · ${t('source')}: ${esc(it.src)}</div>
        <div class="zikr ${it.q ? 'qq' : ''}" style="margin:14px 0"><div class="txt" style="text-align:center">${esc(zText(it))}</div></div>
        <button class="bead" id="fmtap" style="width:150px;margin:0 auto;display:grid"><span><b style="font-size:40px">${num(c)}</b><span class="small">/${num(it.n)}</span></span></button>
        <div class="row" style="margin-top:16px"><button class="btn ghost grow" id="fmprev" ${i === 0 ? 'disabled' : ''}>${ar() ? 'السابق' : 'Previous'}</button><button class="btn ghost grow" id="fmnext">${i === cat.items.length - 1 ? t('done') : (ar() ? 'التالي' : 'Next')}</button></div>`;
    };
    sheet(ar() ? cat.ar : cat.en, '<div id="fm" style="text-align:center"></div>', (el, close) => {
      draw(el);
      el.addEventListener('click', e => {
        if (e.target.closest('#fmtap')) {
          const it = cat.items[i], pr = Store.get(key, {}); pr[it.id] = Math.min(it.n, (pr[it.id] || 0) + 1); Store.set(key, pr); haptic(10);
          if (pr[it.id] >= it.n) { haptic(40); if (i < cat.items.length - 1) i++; else { close(); App.refresh(); return toast(ar() ? 'أتممت الأذكار، تقبّل الله منك' : 'Completed'); } }
          return draw(el);
        }
        if (e.target.closest('#fmprev')) { i = Math.max(0, i - 1); return draw(el); }
        if (e.target.closest('#fmnext')) { if (i < cat.items.length - 1) { i++; draw(el); } else { close(); App.refresh(); } }
      });
    });
  }

  // ---------- qibla ----------
  views.qibla = {
    title: 'qibla',
    render() {
      if (!S.loc) return `<div class="wrap"><div class="empty-state">${ic('compass')}<p>${ar() ? 'لا يمكن تحديد القبلة دون معرفة موقعك.' : 'Qibla needs your location.'}</p><div class="row"><button class="btn grow" data-gps>${ic('pin')}${t('locate')}</button><button class="btn ghost grow" data-city>${t('choose_city')}</button></div></div></div>`;
      const q = PrayTime.qibla(S.loc.lat, S.loc.lng), dist = PrayTime.distanceKm(S.loc.lat, S.loc.lng);
      const ticks = Array.from({ length: 72 }, (_, i) => { const a = i * 5, long = a % 30 === 0; return `<line x1="150" y1="${long ? 14 : 18}" x2="150" y2="26" stroke="currentColor" stroke-opacity="${long ? .7 : .3}" stroke-width="${long ? 2 : 1}" transform="rotate(${a} 150 150)"/>`; }).join('');
      const labels = [['N', 0], ['E', 90], ['S', 180], ['W', 270]].map(([l, a]) => `<text x="150" y="44" text-anchor="middle" font-size="15" font-weight="700" fill="${l === 'N' ? '#c0392b' : 'currentColor'}" transform="rotate(${a} 150 150)">${ar() ? { N: 'ش', E: 'ق', S: 'ج', W: 'غ' }[l] : l}</text>`).join('');
      return `<div class="wrap" style="text-align:center">
        <div class="card"><div class="muted small">${ar() ? 'اتجاه القبلة من الشمال الجغرافي' : 'Qibla bearing from true north'}</div><div style="font-size:38px;font-weight:700;direction:ltr">${q.toFixed(1)}°</div>
        <div class="muted small">${esc(App.locName())} · ${ar() ? 'المسافة إلى الكعبة' : 'Distance to the Kaaba'} ${num(Math.round(dist).toLocaleString('en'))} ${ar() ? 'كم' : 'km'}</div></div>
        <div class="compass"><svg class="dial" id="dial" viewBox="0 0 300 300" style="color:var(--ink)">
          <circle cx="150" cy="150" r="146" fill="var(--surface)" stroke="var(--line)" stroke-width="2"/>${ticks}${labels}
          <g transform="rotate(${q} 150 150)"><line x1="150" y1="150" x2="150" y2="62" stroke="var(--gold)" stroke-width="4" stroke-linecap="round"/>
          <g transform="translate(150 54)"><rect x="-13" y="-13" width="26" height="26" rx="3" fill="#111"/><rect x="-13" y="-7" width="26" height="3" fill="var(--gold)"/></g></g>
          <circle cx="150" cy="150" r="7" fill="var(--gold)"/></svg>
          <svg class="needle" viewBox="0 0 300 300"><path d="M150 0 l10 18 h-20z" fill="var(--accent)"/></svg></div>
        <div id="qstat" class="muted"></div>
        <div id="qwarn"></div>
        <p class="muted small" style="margin-top:14px">${ar() ? 'ضع الهاتف أفقيًا بعيدًا عن المعادن والأجهزة. عندما يتطابق رمز الكعبة مع السهم العلوي فأنت تتجه نحو القبلة.' : 'Hold the phone flat away from metal. When the Kaaba marker meets the top arrow you are facing the Qibla.'}</p>
      </div>`;
    },
    mount(el) {
      el.addEventListener('click', e => { if (e.target.closest('[data-gps]')) App.useGPS(); if (e.target.closest('[data-city]')) App.cityPicker(); });
      if (!S.loc) return;
      const q = PrayTime.qibla(S.loc.lat, S.loc.lng), dial = $('#dial', el), stat = $('#qstat', el), warn = $('#qwarn', el);
      let got = false, last = null;
      const onH = (h, acc) => {
        got = true;
        // smooth wrap-around rotation
        if (last !== null) { let d = h - last; if (d > 180) h -= 360; else if (d < -180) h += 360; }
        last = h;
        dial.style.transform = `rotate(${-h}deg)`;
        const diff = Math.abs((((q - h) % 360) + 540) % 360 - 180);
        stat.innerHTML = diff < 4 ? `<b style="color:var(--accent);font-size:18px">${ar() ? 'أنت تتجه نحو القبلة ✓' : 'Facing the Qibla ✓'}</b>` : `${ar() ? 'اتجاه الهاتف' : 'Heading'}: <b style="direction:ltr">${(((h % 360) + 360) % 360).toFixed(0)}°</b>`;
        if (diff < 4 && !this.buzzed) { haptic(30); this.buzzed = true; } else if (diff > 8) this.buzzed = false;
        warn.innerHTML = acc <= 1 ? `<div class="warn" style="margin-top:10px">${ar() ? 'دقة البوصلة منخفضة. حرّك الهاتف على شكل الرقم 8 عدة مرات لمعايرتها.' : 'Low compass accuracy. Move the phone in a figure-8 to calibrate.'}</div>` : '';
      };
      const onNo = () => { warn.innerHTML = `<div class="warn">${ar() ? 'جهازك لا يحتوي على مستشعر بوصلة. استخدم الزاوية أعلاه مع بوصلة خارجية أو معلم معروف.' : 'No compass sensor on this device. Use the bearing above with another compass.'}</div>`; stat.textContent = ''; };
      this.h = onH; this.n = onNo;
      Native.on('heading', onH); Native.on('compassUnavailable', onNo);
      if (Native.available) Native.call.startCompass(S.loc.lat, S.loc.lng);
      else {
        this.dev = e => { const h = e.webkitCompassHeading != null ? e.webkitCompassHeading : (e.absolute && e.alpha != null ? 360 - e.alpha : null); if (h != null) onH(h, 3); };
        window.addEventListener('deviceorientationabsolute', this.dev); window.addEventListener('deviceorientation', this.dev);
      }
      this.to = setTimeout(() => { if (!got) { stat.textContent = ''; warn.innerHTML = `<div class="warn">${ar() ? 'لم تصل قراءات من البوصلة بعد. تأكد أن جهازك يدعم مستشعر الاتجاه؛ لا يُعرض اتجاه تقديري.' : 'No compass readings yet. No estimated direction is shown.'}</div>`; } }, 4000);
      stat.textContent = ar() ? 'جارٍ قراءة البوصلة…' : 'Reading compass…';
    },
    unmount() {
      Native.off('heading', this.h); Native.off('compassUnavailable', this.n); clearTimeout(this.to);
      Native.call.stopCompass();
      if (this.dev) { window.removeEventListener('deviceorientationabsolute', this.dev); window.removeEventListener('deviceorientation', this.dev); }
    }
  };

  // ---------- calendar ----------
  views.calendar = {
    title: 'calendar',
    render(p) {
      const base = p.month ? new Date(p.month[0], p.month[1], 1) : new Date();
      const y = base.getFullYear(), m = base.getMonth(), first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate();
      const sel = p.sel || todayKey();
      const wd = ar() ? ['أحد', 'اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const cells = [];
      for (let i = 0; i < first.getDay(); i++) cells.push('<span class="empty"></span>');
      const hm = new Set();
      for (let d = 1; d <= days; d++) {
        const info = Hijri.dayInfo(new Date(Date.UTC(y, m, d)), S.hijriOffset), key = `${y}-${pad(m + 1)}-${pad(d)}`;
        hm.add(`${ar() ? Hijri.MONTHS_AR[info.hijri.m - 1] : Hijri.MONTHS_EN[info.hijri.m - 1]} ${num(info.hijri.y)}`);
        const hasRem = S.custom.some(c => c.date === key);
        cells.push(`<button data-d="${key}" class="${key === todayKey() ? 'today' : ''} ${key === sel ? 'sel' : ''}">${num(d)}<small>${num(info.hijri.d)}</small><span class="dots">${info.events.length ? '<i></i>' : ''}${info.fasts.length || info.events.some(e => e.fast) ? '<i class="f"></i>' : ''}${hasRem ? '<i style="background:#c0392b"></i>' : ''}</span></button>`);
      }
      const [sy, sm, sd] = sel.split('-').map(Number), si = Hijri.dayInfo(new Date(Date.UTC(sy, sm - 1, sd)), S.hijriOffset);
      const gName = new Intl.DateTimeFormat(ar() ? 'ar' : 'en', { month: 'long', year: 'numeric' }).format(first);
      const rems = S.custom.filter(c => c.date === sel);
      return `<div class="wrap">
        <div class="row" style="margin-bottom:10px"><button class="icon-btn" data-mv="-1" aria-label="الشهر السابق">${ic('back', 'flip')}</button><div class="grow" style="text-align:center"><b>${esc(gName)}</b><div class="muted small">${esc([...hm].join(' — '))}</div></div><button class="icon-btn" data-mv="1" aria-label="الشهر التالي">${ic('fwd', 'flip')}</button></div>
        <div class="cal">${wd.map(w => `<span class="h">${w}</span>`).join('')}${cells.join('')}</div>
        <div class="row small muted" style="margin-top:8px;gap:14px;flex-wrap:wrap"><span><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--gold)"></i> ${ar() ? 'مناسبة' : 'Occasion'}</span><span><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--emerald-500)"></i> ${ar() ? 'صيام مستحب' : 'Recommended fast'}</span><span><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#c0392b"></i> ${ar() ? 'تذكير' : 'Reminder'}</span></div>
        <div class="card" style="margin-top:14px"><b>${num(si.hijri.d)} ${esc(ar() ? Hijri.MONTHS_AR[si.hijri.m - 1] : Hijri.MONTHS_EN[si.hijri.m - 1])} ${num(si.hijri.y)}${ar() ? 'هـ' : ' AH'}</b>
          <div class="muted small">${esc(new Intl.DateTimeFormat(ar() ? 'ar' : 'en', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(sy, sm - 1, sd)))}</div>
          ${si.events.map(e => `<div class="chip" style="margin-top:8px;background:rgba(201,162,92,.2)">${esc(ar() ? e.ar : e.en)}</div>`).join(' ')}
          ${si.fasts.map(f => `<div class="chip" style="margin-top:8px">${esc(ar() ? f.ar : f.en)}</div>`).join(' ')}
          ${si.ramadan ? `<div class="chip" style="margin-top:8px">${ar() ? 'شهر رمضان' : 'Ramadan'}</div>` : ''}
          ${rems.map(r => `<div class="row" style="margin-top:8px">${ic('bell')}<span class="grow">${esc(r.title)} · ${esc(r.at)}</span></div>`).join('')}
          <button class="btn ghost block" style="margin-top:12px" data-addrem>${ic('plus')}${ar() ? 'إضافة تذكير لهذا اليوم' : 'Add reminder on this day'}</button></div>
        <div class="section-title">${ar() ? 'المناسبات القادمة' : 'Upcoming occasions'}</div><div class="list">${upcoming().map(u => `<div class="li"><span class="grow"><b>${esc(ar() ? u.e.ar : u.e.en)}</b><div class="muted small">${esc(new Intl.DateTimeFormat(ar() ? 'ar' : 'en', { day: 'numeric', month: 'long', year: 'numeric' }).format(u.d))}</div></span><span class="chip">${u.days === 0 ? (ar() ? 'اليوم' : 'Today') : (ar() ? 'بعد ' + num(u.days) + ' يوم' : 'in ' + u.days + ' d')}</span></div>`).join('')}</div>
        <p class="muted small">${ar() ? 'التقويم مبني على أم القرى، وقد يختلف يوم أو يومين حسب الرؤية في بلدك؛ يمكنك التصحيح من الإعدادات.' : 'Based on Umm al-Qura; may differ by a day or two locally. Adjust in settings.'}</p></div>`;
    },
    mount(el, p) {
      el.addEventListener('click', e => {
        const mv = e.target.closest('[data-mv]');
        if (mv) { const b = p.month ? new Date(p.month[0], p.month[1], 1) : new Date(); const n = new Date(b.getFullYear(), b.getMonth() + +mv.dataset.mv, 1); p.month = [n.getFullYear(), n.getMonth()]; return App.refresh(); }
        const d = e.target.closest('[data-d]'); if (d) { p.sel = d.dataset.d; return App.refresh(); }
        if (e.target.closest('[data-addrem]')) App.views.reminders.editor({ date: p.sel || todayKey() });
      });
    }
  };
  function upcoming() {
    const out = [], seen = new Set();
    for (let i = 0; i < 400 && out.length < 6; i++) {
      const d = new Date(Date.now() + i * 864e5), info = Hijri.dayInfo(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), S.hijriOffset);
      info.events.forEach(e => { if (!seen.has(e.ar)) { seen.add(e.ar); out.push({ e, d, days: i }); } });
    }
    return out;
  }

  // ---------- tasbih ----------
  let actx = null;
  const click = () => { try { actx = actx || new (root.AudioContext || root.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.08, actx.currentTime); g.gain.exponentialRampToValueAtTime(.0001, actx.currentTime + .08); o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + .09); } catch (e) {} };
  views.tasbih = {
    title: 'tasbih',
    list() { return Azkar.TASBIH.concat(Store.get('customTasbih', [])); },
    render() {
      const st = Store.get('tasbih', { sel: 'subhan', goal: 33, counts: {} }), list = this.list();
      const cur = list.find(x => x.id === st.sel) || list[0], c = st.counts[cur.id] || 0;
      const hist = Store.get('tasbihHist', {}), today = hist[todayKey()] || 0, total = Object.values(hist).reduce((a, b) => a + b, 0);
      const last7 = Array.from({ length: 7 }, (_, i) => { const d = new Date(Date.now() - (6 - i) * 864e5); return { d, v: hist[todayKey(d)] || 0 }; }), mx = Math.max(1, ...last7.map(x => x.v));
      return `<div class="wrap">
        <div class="seg" id="tl">${list.map(x => `<button data-sel="${x.id}" class="${x.id === cur.id ? 'on' : ''}">${esc(x.t)}</button>`).join('')}<button data-addt>${ic('plus')}</button></div>
        <div class="bead-wrap"><button class="bead" id="bead" aria-label="سبّح"><span><span style="font-size:17px;opacity:.9">${esc(cur.t)}</span><b id="bc">${num(c)}</b><span class="small" style="opacity:.8">${st.goal ? (ar() ? 'الهدف ' : 'Goal ') + num(st.goal) : ''}</span></span></button></div>
        ${st.goal ? `<div class="progress"><i id="tg" style="width:${Math.min(100, c / st.goal * 100)}%"></i></div>` : ''}
        <div class="field" style="margin-top:14px"><label>${ar() ? 'الهدف' : 'Goal'}</label><div class="seg" id="tgl">${[0, 33, 99, 100, 500, 1000].map(v => `<button data-g="${v}" class="${st.goal === v ? 'on' : ''}">${v ? num(v) : (ar() ? 'مفتوح' : 'Open')}</button>`).join('')}</div></div>
        <div class="list">${App.$ ? '' : ''}<label class="li"><span class="grow">${ar() ? 'الاهتزاز' : 'Vibration'}</span><span class="switch"><input type="checkbox" data-tsw="haptics" ${S.haptics ? 'checked' : ''}><span></span></span></label>
          <label class="li"><span class="grow">${ar() ? 'صوت عند الضغط' : 'Click sound'}</span><span class="switch"><input type="checkbox" data-tsw="tasbihSound" ${S.tasbihSound ? 'checked' : ''}><span></span></span></label></div>
        <button class="btn ghost block" style="margin-top:12px" data-treset>${ic('repeat')}${t('reset')}</button>
        <div class="section-title">${ar() ? 'الإحصائيات' : 'Statistics'}</div>
        <div class="stats"><div class="stat"><span class="muted small">${ar() ? 'اليوم' : 'Today'}</span><b>${num(today)}</b></div><div class="stat"><span class="muted small">${ar() ? 'الإجمالي' : 'All time'}</span><b>${num(total)}</b></div></div>
        <div class="card" style="margin-top:10px"><div class="bars">${last7.map(x => `<div><i style="height:${x.v / mx * 100}%"></i>${esc(new Intl.DateTimeFormat(ar() ? 'ar' : 'en', { weekday: 'narrow' }).format(x.d))}</div>`).join('')}</div></div>
        ${Store.get('customTasbih', []).length ? `<div class="section-title">${ar() ? 'تسبيحات مخصصة' : 'Custom'}</div><div class="list">${Store.get('customTasbih', []).map(x => `<div class="li"><span class="grow">${esc(x.t)}</span><button class="icon-btn" data-delt="${x.id}">${ic('trash')}</button></div>`).join('')}</div>` : ''}
      </div>`;
    },
    mount(el) {
      const get = () => Store.get('tasbih', { sel: 'subhan', goal: 33, counts: {} });
      el.addEventListener('click', async e => {
        if (e.target.closest('#bead')) {
          const st = get(), list = this.list(), cur = list.find(x => x.id === st.sel) || list[0];
          st.counts[cur.id] = (st.counts[cur.id] || 0) + 1; Store.set('tasbih', st);
          const h = Store.get('tasbihHist', {}); h[todayKey()] = (h[todayKey()] || 0) + 1; Store.set('tasbihHist', h);
          Track.update(v => { v.tasbih = (v.tasbih || 0) + 1; });
          const c = st.counts[cur.id]; $('#bc', el).textContent = num(c);
          const g = $('#tg', el); if (g) g.style.width = Math.min(100, c / st.goal * 100) + '%';
          if (S.tasbihSound) click();
          if (st.goal && c % st.goal === 0) { haptic(120); toast(ar() ? `أتممت ${num(st.goal)}` : `Reached ${st.goal}`); } else haptic(12);
          return;
        }
        const s = e.target.closest('[data-sel]'); if (s) { const st = get(); st.sel = s.dataset.sel; Store.set('tasbih', st); return App.refresh(); }
        const g = e.target.closest('[data-g]'); if (g) { const st = get(); st.goal = +g.dataset.g; Store.set('tasbih', st); return App.refresh(); }
        if (e.target.closest('[data-treset]')) { if (await confirmBox(ar() ? 'تصفير العداد الحالي؟ (تبقى الإحصائيات محفوظة)' : 'Reset current counter? (stats are kept)', t('reset'))) { const st = get(); st.counts[st.sel] = 0; Store.set('tasbih', st); App.refresh(); } return; }
        const dt = e.target.closest('[data-delt]'); if (dt) { Store.set('customTasbih', Store.get('customTasbih', []).filter(x => x.id !== dt.dataset.delt)); const st = get(); if (st.sel === dt.dataset.delt) st.sel = 'subhan'; Store.set('tasbih', st); return App.refresh(); }
        if (e.target.closest('[data-addt]')) {
          sheet(ar() ? 'تسبيحة مخصصة' : 'Custom dhikr', `<div class="field"><label>${ar() ? 'نص الذكر' : 'Text'}</label><input type="text" id="ct" maxlength="120"></div><button class="btn block" id="cts">${t('save')}</button>`, (s, close) => {
            $('#cts', s).onclick = () => { const v = $('#ct', s).value.trim(); if (!v) return; const l = Store.get('customTasbih', []), id = 'c' + Date.now(); l.push({ id, t: v }); Store.set('customTasbih', l); const st = get(); st.sel = id; Store.set('tasbih', st); close(); App.refresh(); };
          });
        }
      });
      el.addEventListener('change', e => { const k = e.target.dataset.tsw; if (k) { S[k] = e.target.checked; App.save(); } });
    }
  };

  // ---------- tracker ----------
  views.tracker = {
    title: 'tracker',
    render(p) {
      if (!S.tracker) return `<div class="wrap"><div class="empty-state">${ic('chart')}<p>${ar() ? 'متابعة العبادات متوقفة. يمكنك تفعيلها من الإعدادات.' : 'The tracker is off. Enable it in settings.'}</p><button class="btn" data-enable>${ar() ? 'تفعيل' : 'Enable'}</button></div></div>`;
      const key = p.day || todayKey(), d = Track.get(key), five = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
      const goals = Store.get('goals', { quranDaily: 1, tasbihDaily: 100, weeklyFasts: 2 });
      const days = Array.from({ length: 7 }, (_, i) => { const dt = new Date(Date.now() - (6 - i) * 864e5), k = todayKey(dt), v = Track.get(k); return { dt, k, n: five.filter(x => v.prayers[x]).length, v }; });
      const weekFasts = days.filter(x => x.v.fast).length;
      const chk = (attr, on, label) => `<button class="check ${on ? 'on' : ''}" ${attr}><span class="box">${on ? ic('check') : ''}</span>${esc(label)}</button>`;
      return `<div class="wrap">
        <div class="row" style="overflow-x:auto;gap:6px;padding-bottom:4px">${days.map(x => `<button class="chip" data-day="${x.k}" style="${x.k === key ? 'background:var(--accent);color:#fff' : ''};flex:none">${esc(new Intl.DateTimeFormat(ar() ? 'ar' : 'en', { weekday: 'short', day: 'numeric' }).format(x.dt))}</button>`).join('')}</div>
        <div class="section-title">${ar() ? 'الصلوات' : 'Prayers'}</div><div class="grid2">${five.map(k => chk(`data-p="${k}"`, d.prayers[k], t(k))).join('')}</div>
        <div class="section-title">${ar() ? 'الأذكار والصيام' : 'Adhkar & fasting'}</div><div class="grid2">${chk('data-az="morning"', d.azkar.morning, ar() ? 'أذكار الصباح' : 'Morning adhkar')}${chk('data-az="evening"', d.azkar.evening, ar() ? 'أذكار المساء' : 'Evening adhkar')}${chk('data-fast', d.fast, ar() ? 'صيام' : 'Fasting')}</div>
        <div class="section-title">${ar() ? 'القرآن والتسبيح' : 'Quran & tasbih'}</div>
        <div class="card"><div class="row"><span class="grow">${ar() ? 'مقدار القراءة (أجزاء/سور/صفحات حسب هدفك)' : 'Quran reading units'}</span><button class="icon-btn" data-q="-1">−</button><b>${num(d.quran || 0)}</b><button class="icon-btn" data-q="1">+</button></div>
          <div class="muted small">${ar() ? 'الهدف اليومي' : 'Daily goal'}: ${num(goals.quranDaily)}</div><div class="progress" style="margin-top:6px"><i style="width:${Math.min(100, (d.quran || 0) / goals.quranDaily * 100)}%"></i></div>
          <div class="row" style="margin-top:12px"><span class="grow">${ar() ? 'التسبيح' : 'Tasbih'}</span><b>${num(d.tasbih || 0)}</b><span class="muted small">/ ${num(goals.tasbihDaily)}</span></div><div class="progress" style="margin-top:6px"><i style="width:${Math.min(100, (d.tasbih || 0) / goals.tasbihDaily * 100)}%"></i></div></div>
        <div class="section-title">${ar() ? 'آخر 7 أيام' : 'Last 7 days'}</div>
        <div class="card"><div class="bars">${days.map(x => `<div><i style="height:${x.n / 5 * 100}%"></i>${esc(new Intl.DateTimeFormat(ar() ? 'ar' : 'en', { weekday: 'narrow' }).format(x.dt))}</div>`).join('')}</div>
          <div class="stats" style="margin-top:12px"><div class="stat"><span class="muted small">${ar() ? 'صلوات مسجلة' : 'Prayers logged'}</span><b>${num(days.reduce((a, x) => a + x.n, 0))}/${num(35)}</b></div><div class="stat"><span class="muted small">${ar() ? 'أيام الصيام' : 'Fasting days'}</span><b>${num(weekFasts)}/${num(goals.weeklyFasts)}</b></div></div></div>
        <div class="section-title">${ar() ? 'الأهداف' : 'Goals'}</div>
        <div class="card grid2"><div class="field"><label>${ar() ? 'القرآن يوميًا' : 'Quran daily'}</label><input type="number" min="1" data-goal="quranDaily" value="${goals.quranDaily}"></div><div class="field"><label>${ar() ? 'التسبيح يوميًا' : 'Tasbih daily'}</label><input type="number" min="1" data-goal="tasbihDaily" value="${goals.tasbihDaily}"></div><div class="field"><label>${ar() ? 'الصيام أسبوعيًا' : 'Weekly fasts'}</label><input type="number" min="0" max="7" data-goal="weeklyFasts" value="${goals.weeklyFasts}"></div></div>
        <p class="muted small">${ar() ? 'هذه أداة شخصية لمساعدتك، لا تقييم فيها ولا أحكام. ما يُسجَّل يبقى على جهازك.' : 'A private helper — no judgement, nothing leaves your device.'}</p></div>`;
    },
    mount(el, p) {
      const key = () => p.day || todayKey();
      el.addEventListener('click', e => {
        if (e.target.closest('[data-enable]')) { S.tracker = true; App.save(); return App.refresh(); }
        const dy = e.target.closest('[data-day]'); if (dy) { p.day = dy.dataset.day; return App.refresh(); }
        const pr = e.target.closest('[data-p]'); if (pr) { Track.update(v => { v.prayers[pr.dataset.p] = !v.prayers[pr.dataset.p]; }, key()); haptic(); return App.refresh(); }
        const az = e.target.closest('[data-az]'); if (az) { Track.update(v => { v.azkar[az.dataset.az] = !v.azkar[az.dataset.az]; }, key()); haptic(); return App.refresh(); }
        if (e.target.closest('[data-fast]')) { Track.update(v => { v.fast = !v.fast; }, key()); haptic(); return App.refresh(); }
        const q = e.target.closest('[data-q]'); if (q) { Track.update(v => { v.quran = Math.max(0, (v.quran || 0) + +q.dataset.q); }, key()); return App.refresh(); }
      });
      el.addEventListener('change', e => { const g = e.target.dataset.goal; if (g) { const goals = Store.get('goals', { quranDaily: 1, tasbihDaily: 100, weeklyFasts: 2 }); goals[g] = Math.max(g === 'weeklyFasts' ? 0 : 1, parseInt(e.target.value, 10) || 1); Store.set('goals', goals); App.refresh(); } });
    }
  };

  // ---------- search ----------
  views.search = {
    title: 'search',
    render(p) {
      return `<div class="wrap"><div class="search-box">${ic('search')}<input type="search" id="sq" value="${esc(p.q || '')}" placeholder="${ar() ? 'سورة، آية، ذكر، دعاء، قارئ، تفسير…' : 'Surah, ayah, dhikr, reciter, tafsir…'}" autofocus></div><div id="sr" style="margin-top:14px"></div></div>`;
    },
    mount(el, p) {
      const input = $('#sq', el), out = $('#sr', el);
      let timer = null;
      const run = async () => {
        const q = input.value.trim(); p.q = q;
        if (q.length < 2) { out.innerHTML = `<p class="muted small">${ar() ? 'اكتب حرفين على الأقل. البحث في الآيات يتجاهل التشكيل.' : 'Type at least 2 letters. Ayah search ignores diacritics.'}</p>`; return; }
        const nq = normalize(q), sec = [];
        if (Quran.ready()) {
          const ss = Array.from({ length: 114 }, (_, i) => Quran.surah(i + 1)).filter(s => normalize(s.name).includes(nq) || normalize(s.en).includes(nq) || String(s.n) === q);
          if (ss.length) sec.push(`<div class="section-title">${t('surahs')}</div><div class="list">${ss.map(s => `<button class="li" data-s="${s.n}" data-a="1"><span class="badge"><span>${num(s.n)}</span></span><span class="grow sname">${esc(s.name)}</span><span class="muted small">${esc(s.en)}</span></button>`).join('')}</div>`);
          const m = /^(\d{1,3})[:\s.](\d{1,3})$/.exec(q);
          if (m && +m[1] >= 1 && +m[1] <= 114 && +m[2] >= 1 && +m[2] <= Quran.surah(+m[1]).ayahs.length) sec.push(`<div class="list"><button class="li" data-s="${m[1]}" data-a="${m[2]}">${ic('book')}<span class="grow">${esc(Quran.surah(+m[1]).name)} ${num(m[2])}</span></button></div>`);
          const ay = Quran.search(q, 40);
          if (ay.length) sec.push(`<div class="section-title">${ar() ? 'الآيات' : 'Ayahs'} (${num(ay.length)}${ay.length >= 40 ? '+' : ''})</div><div class="list">${ay.map(r => `<button class="li" data-s="${r.s}" data-a="${r.a}"><span class="grow"><span class="qtext" style="font-size:20px;line-height:1.9">${esc(Quran.ayah(r.s, r.a).text)}</span><div class="ref">${esc(Quran.surah(r.s).name)} · ${num(r.a)}</div></span></button>`).join('')}</div>`);
        }
        const zs = Azkar.CATS.flatMap(c => c.items.filter(it => it.t && normalize(it.t + ' ' + it.src).includes(nq)).map(it => ({ c, it }))).slice(0, 30);
        const cats = Azkar.CATS.filter(c => normalize(c.ar + ' ' + c.en).includes(nq));
        if (cats.length || zs.length) sec.push(`<div class="section-title">${ar() ? 'الأذكار والأدعية' : 'Adhkar & duas'}</div><div class="list">${cats.map(c => `<button class="li" data-cat="${c.id}">${ic(c.icon)}<span class="grow"><b>${esc(ar() ? c.ar : c.en)}</b></span></button>`).join('')}${zs.map(({ c, it }) => `<button class="li" data-cat="${c.id}"><span class="grow">${esc(it.t.length > 110 ? it.t.slice(0, 110) + '…' : it.t)}<div class="muted small">${esc(ar() ? c.ar : c.en)} · ${esc(it.src)}</div></span></button>`).join('')}</div>`);
        const rs = Data.RECITERS.filter(r => normalize(r.ar + ' ' + r.en).includes(nq));
        if (rs.length) sec.push(`<div class="section-title">${ar() ? 'القرّاء' : 'Reciters'}</div><div class="list">${rs.map(r => `<button class="li" data-rec="${r.id}">${ic('play')}<span class="grow">${esc(ar() ? r.ar : r.en)}</span>${S.reciter === r.id ? ic('check') : ''}</button>`).join('')}</div>`);
        // tafsir search over what has been cached on this device
        const keys = (await Core.DB.keys()).filter(k => String(k).startsWith('ed:' + S.tafsir + ':'));
        const tf = [];
        for (const k of keys) { if (tf.length >= 15) break; const s = +String(k).split(':')[2], arr = await Core.DB.get(k); (arr || []).forEach((x, i) => { if (tf.length < 15 && normalize(x).includes(nq)) tf.push({ s, a: i + 1, x }); }); }
        if (tf.length) sec.push(`<div class="section-title">${t('tafsir')}</div><div class="list">${tf.map(r => `<button class="li" data-s="${r.s}" data-a="${r.a}"><span class="grow">${esc(r.x.slice(0, 140))}…<div class="ref">${esc(Quran.surah(r.s).name)} · ${num(r.a)}</div></span></button>`).join('')}</div><p class="muted small">${ar() ? 'يشمل البحث التفاسير المحفوظة على جهازك فقط.' : 'Covers tafsir already cached on this device.'}</p>`);
        if (input.value.trim() !== q) return;
        out.innerHTML = sec.join('') || `<div class="empty-state">${ic('search')}<p>${ar() ? 'لا توجد نتائج' : 'No results'}</p></div>`;
      };
      input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 220); });
      out.addEventListener('click', e => {
        const s = e.target.closest('[data-s]'); if (s) return App.go('reader', { s: +s.dataset.s, a: +s.dataset.a });
        const c = e.target.closest('[data-cat]'); if (c) return App.go('azkarList', { cat: c.dataset.cat });
        const r = e.target.closest('[data-rec]'); if (r) { S.reciter = r.dataset.rec; App.save(); Quran.player.reciterChanged(); toast(ar() ? 'تم اختيار القارئ' : 'Reciter selected'); run(); }
      });
      run(); setTimeout(() => input.focus(), 100);
      if (!Quran.ready()) Quran.whenReady(run);
    }
  };

  // ---------- about ----------
  views.about = {
    title: () => ar() ? 'حول التطبيق والمصادر' : 'About & sources',
    render() {
      return `<div class="wrap"><div class="card" style="text-align:center"><svg viewBox="0 0 108 108" width="72" height="72"><circle cx="54" cy="54" r="54" fill="#0B3D2E"/><path fill="#D4AF6A" d="M60 24a30 30 0 1024 46 24 24 0 11-24-46z"/><path fill="#F7F2E7" d="M70 38l3 7.5 8 .6-6.1 5.2 1.9 7.8-6.8-4.2-6.8 4.2 1.9-7.8-6.1-5.2 8-.6z"/></svg>
        <h2 style="margin:8px 0 0">نور</h2><div class="muted small">${ar() ? 'الإصدار' : 'Version'} ${esc(Native.call.version() || '1.0.0')}</div></div>
        <div class="section-title">${ar() ? 'مصادر المحتوى' : 'Content sources'}</div>
        <div class="list">
          <div class="li"><span class="grow"><b>${ar() ? 'النص القرآني' : 'Quran text'}</b><div class="muted small">Tanzil Project — Uthmani text (tanzil.net)، عبر api.alquran.cloud. يُنزَّل عند بناء التطبيق ويُتحقق من اكتماله (114 سورة، 6236 آية، 604 صفحات) ولا يُعدَّل.</div></span></div>
          <div class="li"><span class="grow"><b>${ar() ? 'التلاوات' : 'Recitations'}</b><div class="muted small">Islamic Network CDN (cdn.islamic.network) — ملف لكل آية.</div></span></div>
          <div class="li"><span class="grow"><b>${ar() ? 'التفسير والترجمة' : 'Tafsir & translation'}</b><div class="muted small">api.alquran.cloud — ${Data.TAFSIR.map(x => x.ar).join('، ')}؛ وترجمات معتمدة منشورة.</div></span></div>
          <div class="li"><span class="grow"><b>${ar() ? 'الأذكار والأدعية' : 'Adhkar'}</b><div class="muted small">حصن المسلم (سعيد بن وهف القحطاني) مع عزو كل ذكر إلى مصدره في كتب السنة. الآيات تُعرض من النص القرآني نفسه.</div></span></div>
          <div class="li"><span class="grow"><b>${ar() ? 'مواقيت الصلاة' : 'Prayer times'}</b><div class="muted small">حساب فلكي على الجهاز (خوارزمية PrayTimes.org / Jean Meeus) بطرق الهيئات المعتمدة. قد تختلف دقيقة أو دقيقتين عن التقويم الرسمي لبلدك؛ استخدم الفروقات اليدوية للمطابقة.</div></span></div>
          <div class="li"><span class="grow"><b>${ar() ? 'التقويم الهجري' : 'Hijri calendar'}</b><div class="muted small">تقويم أم القرى المضمّن في النظام، مع إمكانية التصحيح اليدوي.</div></span></div>
          <div class="li"><span class="grow"><b>${ar() ? 'الخطوط' : 'Fonts'}</b><div class="muted small">Amiri Quran، Scheherazade New، Noto Naskh Arabic، IBM Plex Sans Arabic — رخصة OFL.</div></span></div>
        </div>
        <div class="section-title">${ar() ? 'حدود معروفة' : 'Known limitations'}</div>
        <div class="card small"><ul style="margin:0;padding-inline-start:18px;line-height:1.9">
          <li>${ar() ? 'لا يتضمن التطبيق تسجيل أذان (حقوق النشر)؛ اختر ملف أذان من جهازك، وإلا تُستخدم نغمة المنبه.' : 'No bundled adhan recording; choose your own file.'}</li>
          <li>${ar() ? 'بعض الشركات المصنّعة توقف التطبيقات في الخلفية بقوة؛ استثنِ التطبيق من توفير البطارية لضمان الأذان.' : 'Some manufacturers kill background apps; exclude Noor from battery optimisation.'}</li>
          <li>${ar() ? 'الاستماع في الخلفية يعمل ما دام التطبيق مفتوحًا في الخلفية، ولا توجد أزرار تحكم في شاشة القفل في هذا الإصدار.' : 'Background listening works while the app stays in the background; no lock-screen controls yet.'}</li>
          <li>${ar() ? 'التلاوات والتفسير والترجمة تحتاج إنترنت أول مرة؛ ما نُزّل أو حُفظ يعمل دون اتصال.' : 'Recitations, tafsir and translations need internet the first time.'}</li>
          <li>${ar() ? 'عرض المصحف نصي مع أرقام الصفحات والأجزاء والأحزاب، وليس صور صفحات مصحف المدينة.' : 'Text-based mushaf with page/juz/hizb markers, not page images.'}</li>
        </ul></div>
        <p class="muted small" style="text-align:center;margin-top:18px">${ar() ? 'لا إعلانات · لا تتبع · بياناتك على جهازك' : 'No ads · no tracking · your data stays on your device'}</p></div>`;
    }
  };
})(this);
