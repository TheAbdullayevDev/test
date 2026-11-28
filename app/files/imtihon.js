/* =====================================================================================
   imtihon.js — IMTIHONGA TAYYORGARLIK + STATISTIKA / REYTING
   • Bosh sahifada "O‘quv bo‘limlari" ostida yangi bo‘lim: 🎯 Imtihonga tayyorgarlik, 🏆 Statistika.
   • Savollar soni: 10, 20, 50, 100, 150, 200, 300 yoki barchasi. Faqat rasm (video yo‘q).
   • Test boshlanishida ism-familiya so‘raladi. Test davomida to‘g‘ri/xato KO‘RSATILMAYDI —
     faqat oxirida: to‘g‘rilar, xatolar, javobsizlar, vaqt va xatolar ro‘yxati.
   • Natija statistikaga yoziladi. EXE ichida: EXE faylga yozadi va GitHub (yopiq repo) orqali
     boshqa kompyuterlar bilan almashadi. Oddiy brauzerda: shu brauzerning localStorage'iga.
   • Statistikaga faqat shu bo‘limdagi testlar kiradi (o‘quv bo‘limlari hisobga olinmaydi).
   app.js, update-client.js dan KEYIN ulanadi.
   ===================================================================================== */
(function () {
  'use strict';
  if (window.IMTIHON) return;
  const $ = s => document.querySelector(s);
  const isCyr = document.documentElement.dataset.script === 'cyrl';
  const L = s => (isCyr && window.UZ_TRANSLIT?.convert ? window.UZ_TRANSLIT.convert(s).text : s);
  const E = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const U = window.APP_UPDATER;
  const COUNTS = [10, 20, 50, 100, 150, 200, 300];
  const LOCAL_KEY = 'imtihon_natijalar_v1';
  const READY_WINDOW = 200;   // tayyorgarlik — oxirgi 200 ta savol bo'yicha
  const MIN_QUESTIONS = 100;  // bundan kam savol ishlangan bo'lsa foiz kamaytiriladi

  /* ------------------------------------------------------------------ saqlash */
  const Store = {
    host: false, online: false, pcId: '', lastInfo: null,
    async call(cmd, data, ms) {
      if (!U?.hostCall || !U.isHost?.()) return null;
      return Promise.race([U.hostCall(cmd, data), new Promise(r => setTimeout(() => r(null), ms))]);
    },
    async init() {
      const info = await this.call('info', {}, 5000);
      this.host = !!info?.stats; this.online = !!info?.statsOnline; this.pcId = info?.pcId || '';
      if (this.host) { // eski (EXE'siz) natijalar qolgan bo'lsa — EXE ga ko'chiramiz
        const old = this.local();
        if (old.length) {
          for (const a of old) await this.call('stats-add', { attempt: a }, 10000);
          localStorage.removeItem(LOCAL_KEY);
        }
      }
    },
    local() { try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]'); } catch (_) { return []; } },
    async add(a) {
      await ready;
      if (this.host) {
        const r = await this.call('stats-add', { attempt: a }, 15000);
        if (r?.ok) return r;
      }
      const list = this.local();
      if (!list.some(x => x.id === a.id)) list.push({ ...a, pc: 'brauzer' });
      localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
      return { ok: true, message: L('Natija shu kompyuterda saqlandi.') };
    },
    async list(refresh) {
      await ready;
      if (this.host) {
        const r = await this.call('stats-list', { refresh: !!refresh }, refresh ? 35000 : 10000);
        if (r?.ok) { this.lastInfo = r; this.online = !!r.online; return r; }
      }
      const r = { ok: true, online: false, computers: 1, attempts: this.local(),
        message: this.host ? '' : L('Statistika faqat shu kompyuterda saqlanadi (EXE tashqarisida).') };
      this.lastInfo = r; return r;
    }
  };
  const ready = Store.init().catch(() => {});

  /* ------------------------------------------------------------------ hisob-kitob */
  const nameKey = n => String(n || '').toLowerCase().replace(/[‘’ʻʼ`´]/g, "'").replace(/\s+/g, ' ').trim();
  function niceName(n) {
    return String(n || '').replace(/\s+/g, ' ').trim().split(' ')
      .map(w => w ? w.charAt(0).toLocaleUpperCase() + w.slice(1).toLocaleLowerCase() : w).join(' ');
  }
  const dayOf = iso => { const d = new Date(iso); return isNaN(d) ? '' : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  function fmtDur(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    return h ? `${h} ${L('soat')} ${m} ${L('daq')}` : m ? `${m} ${L('daq')} ${s} ${L('son')}` : `${s} ${L('son')}`;
  }
  const clock = sec => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  function fmtDate(iso, withTime) {
    const d = new Date(iso); if (isNaN(d)) return '—';
    const s = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
    return withTime ? `${s} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : s;
  }
  function ago(iso) {
    const d = new Date(iso); if (isNaN(d)) return '—';
    const days = Math.floor((Date.now() - d) / 86400000);
    if (days <= 0) return L('bugun'); if (days === 1) return L('kecha');
    return days < 30 ? `${days} ${L('kun oldin')}` : fmtDate(iso);
  }
  function level(p, enough) {
    if (!enough) return { cls: 'few', icon: '…', text: L('Kam ma’lumot') };
    if (p >= 90) return { cls: 'ok', icon: '✓', text: L('Imtihonga tayyor') };
    if (p >= 80) return { cls: 'near', icon: '◔', text: L('Deyarli tayyor') };
    if (p >= 60) return { cls: 'mid', icon: '!', text: L('Mashq kerak') };
    return { cls: 'low', icon: '✕', text: L('Tayyor emas') };
  }
  /** Har bir o‘quvchi bo‘yicha jamlanma. periodDays — faqat oxirgi N kun (0 = hammasi). */
  function aggregate(attempts, periodDays) {
    const from = periodDays ? Date.now() - periodDays * 86400000 : 0;
    const map = new Map();
    for (const a of attempts || []) {
      const t = new Date(a.end || a.start).getTime();
      if (!a.name || !a.total || isNaN(t) || t < from) continue;
      const k = nameKey(a.name);
      let s = map.get(k);
      if (!s) map.set(k, s = { key: k, name: niceName(a.name), list: [], tests: 0, q: 0, correct: 0, wrong: 0, empty: 0, sec: 0, days: new Set(), pcs: new Set(), first: t, last: t });
      s.list.push(a); s.tests++; s.q += a.total; s.correct += a.correct; s.wrong += a.wrong; s.empty += a.empty; s.sec += a.sec || 0;
      s.days.add(dayOf(a.end || a.start)); if (a.pc) s.pcs.add(a.pc);
      if (t < s.first) s.first = t;
      if (t > s.last) { s.last = t; s.name = niceName(a.name); }
    }
    const rows = [...map.values()];
    for (const s of rows) {
      s.list.sort((a, b) => new Date(b.end || b.start) - new Date(a.end || a.start));
      let tq = 0, tc = 0;
      for (const a of s.list) { tq += a.total; tc += a.correct; if (tq >= READY_WINDOW) break; }
      s.acc = s.q ? s.correct / s.q * 100 : 0;
      s.enough = s.q >= MIN_QUESTIONS;
      s.ready = Math.round((tq ? tc / tq * 100 : 0) * Math.min(1, s.q / MIN_QUESTIONS));
      s.lvl = level(s.ready, s.enough);
    }
    rows.sort((a, b) => b.ready - a.ready || b.q - a.q || b.days.size - a.days.size);
    rows.forEach((s, i) => { s.rank = i + 1; });
    return rows;
  }

  /* ------------------------------------------------------------------ ko‘rinishlar */
  const shell = document.querySelector('.app-shell');
  const footer = shell?.querySelector('footer');
  function addView(id, cls, html) {
    const el = document.createElement('section');
    el.id = id; el.className = 'page-view ' + cls; el.hidden = true; el.innerHTML = html;
    shell.insertBefore(el, footer); return el;
  }
  const pickView = addView('imtPickView', 'option-view imt-view', `
    <div class="option-panel panel imt-pick">
      <div class="home-kicker">${L('IMTIHONGA TAYYORGARLIK')}</div>
      <h1>${L('Savollar sonini tanlang')}</h1>
      <p>${L('Faqat rasmli savollar, video ko‘rsatilmaydi. Test davomida javob to‘g‘ri yoki xatoligi ko‘rinmaydi — natija oxirida chiqadi va statistikaga yoziladi.')}</p>
      <div class="test-count-grid imt-count-grid">
        ${COUNTS.map(n => `<button class="test-count-card" data-imt-count="${n}"><strong>${n}</strong><span>${L('ta savol')}</span></button>`).join('')}
        <button class="test-count-card imt-all" data-imt-count="all"><strong>${L('Barchasi')}</strong><span class="imt-all-n"></span></button>
      </div>
      <button class="nav-btn option-back" data-imt-home>← ${L('Bosh sahifa')}</button>
    </div>`);
  const testView = addView('imtTestView', 'imt-view imt-test', `
    <main class="workspace imt-workspace"><section class="center">
      <div class="quiz-head panel imt-head">
        <div class="imt-who"><span>👤</span><b class="imt-name"></b></div>
        <div class="question-count">${L('Savol')}: <b class="imt-counter">1 / 1</b></div>
        <div class="imt-answered"></div>
        <div class="imt-clock">⏱ <b>00:00</b></div>
        <button type="button" class="next-btn imt-finish">${L('Yakunlash')} ✓</button>
      </div>
      <div class="imt-progress"><i></i></div>
      <article class="question-card panel">
        <div class="question-title imt-q"></div>
        <div class="question-body"><div class="answers imt-answers"></div><div class="main-media imt-media"></div></div>
      </article>
      <div class="quiz-nav panel">
        <button type="button" class="nav-btn imt-prev">← ${L('Oldingi')}</button>
        <div class="numbers imt-numbers"></div>
        <button type="button" class="next-btn imt-next">${L('Keyingi')} →</button>
      </div>
    </section></main>`);
  const resultView = addView('imtResultView', 'result-view imt-view', `<div class="result-card panel imt-result"></div>`);
  const statsView = addView('statsView', 'imt-view imt-stats', `
    <div class="imt-stats-head">
      <div><div class="home-kicker">${L('IMTIHON NATIJALARI')}</div><h1>${L('Statistika va reyting')}</h1>
        <p class="imt-sync" role="status"></p></div>
      <div class="imt-stats-actions">
        <button type="button" class="nav-btn imt-refresh">↻ ${L('Yangilash')}</button>
        <button type="button" class="next-btn" data-imt-start>🎯 ${L('Test topshirish')}</button>
        <button type="button" class="nav-btn" data-imt-home>← ${L('Bosh sahifa')}</button>
      </div>
    </div>
    <div class="imt-podium"></div>
    <div class="imt-filters panel">
      <input type="search" class="search imt-search" placeholder="⌕  ${L('O‘quvchini qidirish...')}">
      <label>${L('Davr')} <select class="imt-period"><option value="0">${L('Hammasi')}</option><option value="30">${L('Oxirgi 30 kun')}</option><option value="7">${L('Oxirgi 7 kun')}</option></select></label>
      <label>${L('Saralash')} <select class="imt-sort">
        <option value="ready">${L('Tayyorgarlik %')}</option><option value="days">${L('Faollik (kunlar)')}</option>
        <option value="q">${L('Ishlangan savollar')}</option><option value="sec">${L('Sarflangan vaqt')}</option><option value="last">${L('Oxirgi faollik')}</option></select></label>
      <span class="imt-count"></span>
    </div>
    <div class="imt-table-wrap panel"><table class="imt-table">
      <thead><tr><th>#</th><th>${L('O‘quvchi')}</th><th>${L('Tayyorgarlik')}</th><th>${L('Testlar')}</th><th>${L('Savollar')}</th><th>${L('To‘g‘ri')}</th><th>${L('Kunlar')}</th><th>${L('Vaqt')}</th><th>${L('Oxirgi')}</th></tr></thead>
      <tbody></tbody></table></div>
    <p class="imt-footnote">${L('Tayyorgarlik — oxirgi 200 ta savoldagi to‘g‘ri javoblar foizi. 100 tadan kam savol ishlagan o‘quvchida foiz shunga mos kamaytiriladi. Imtihonga tayyor: 90% va undan yuqori (haqiqiy imtihonda 20 ta savoldan ko‘pi bilan 2 ta xato).')}</p>`);

  // Bosh sahifa: o‘quv bo‘limlari ostida yangi bo‘lim
  const home = $('#homeView'), menu = home?.querySelector('.home-menu');
  if (menu) {
    const head = document.createElement('div');
    head.className = 'home-section-head imt-home-head';
    head.innerHTML = `<div><h2>${L('Imtihon va reyting')}</h2><p>${L('O‘zingizni sinang — natijalar statistikaga yoziladi.')}</p></div>`;
    const m = document.createElement('div');
    m.className = 'home-menu imt-home-menu';
    m.innerHTML = `
      <button class="home-menu-card imt-card-main" type="button" data-imt-start><span class="home-menu-icon" aria-hidden="true">🎯</span><div><b>${L('Imtihonga tayyorgarlik')}</b><small>${L('10 tadan barcha savollargacha · faqat rasmlar · natija oxirida')}</small></div><span class="home-menu-arrow" aria-hidden="true">→</span></button>
      <button class="home-menu-card" type="button" data-imt-stats><span class="home-menu-icon" aria-hidden="true">🏆</span><div><b>${L('Statistika')}</b><small>${L('O‘quvchilar reytingi, tayyorgarlik % va faollik')}</small></div><span class="home-menu-arrow" aria-hidden="true">→</span></button>`;
    menu.after(head, m);
  }

  /* ------------------------------------------------------------------ showView bilan ulash */
  const VIEWS = { imtpick: pickView, imttest: testView, imtresult: resultView, stats: statsView };
  const baseShowView = window.showView;
  let T = null; // joriy test
  window.showView = showView = function (name) {
    if (T && name !== 'imttest') {
      if (!confirm(L('Test hali yakunlanmagan. Chiqsangiz natija saqlanmaydi. Chiqasizmi?'))) return;
      stopTest();
    }
    Object.values(VIEWS).forEach(v => { v.hidden = true; });
    document.body.classList.remove('view-imtpick', 'view-imttest', 'view-imtresult', 'view-stats');
    if (VIEWS[name]) {
      baseShowView('imt');            // hamma eski bo‘limlarni yashiradi
      document.body.classList.remove('view-imt');
      document.body.classList.add('view-' + name);
      if (name === 'imttest') document.body.classList.add('quiz-style');
      VIEWS[name].hidden = false;
      window.scrollTo({ top: 0 });
      return;
    }
    baseShowView(name);
  };
  document.addEventListener('click', e => {
    if (e.target.closest('[data-imt-home]')) showView('home');
    else if (e.target.closest('[data-imt-start]')) openPick();
    else if (e.target.closest('[data-imt-stats]')) { closeModal(); openStats(); }
  });

  function allQuestions() { return Array.isArray(window.ALL_QUESTIONS) ? window.ALL_QUESTIONS : []; }
  function openPick() {
    const n = allQuestions().length;
    pickView.querySelector('.imt-all-n').textContent = `${n.toLocaleString('uz-UZ')} ${L('ta savol')}`;
    pickView.querySelectorAll('[data-imt-count]').forEach(b => { const c = b.dataset.imtCount; b.disabled = c !== 'all' && Number(c) > n; });
    showView('imtpick');
  }
  pickView.addEventListener('click', e => {
    const b = e.target.closest('[data-imt-count]'); if (!b) return;
    askName(b.dataset.imtCount === 'all' ? 'all' : Number(b.dataset.imtCount));
  });

  /* ------------------------------------------------------------------ oyna (ism / o‘quvchi) */
  const modal = document.createElement('div');
  modal.className = 'imt-modal'; modal.hidden = true;
  document.body.appendChild(modal);
  function closeModal() { modal.hidden = true; modal.innerHTML = ''; }
  modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('[data-imt-close]')) closeModal(); });
  document.addEventListener('keydown', e => { if (!modal.hidden && e.key === 'Escape') closeModal(); });

  async function askName(count) {
    const names = aggregate((await Store.list(false)).attempts).map(s => s.name).sort((a, b) => a.localeCompare(b));
    modal.innerHTML = `
      <form class="imt-dialog panel imt-name-dialog" autocomplete="off">
        <button type="button" class="imt-x" data-imt-close aria-label="${L('Yopish')}">×</button>
        <div class="home-kicker">${count === 'all' ? L('BARCHA SAVOLLAR') : `${count} ${L('TA SAVOL')}`}</div>
        <h2>${L('Ism va familiyangizni kiriting')}</h2>
        <p>${L('Natijangiz shu nom bilan statistikaga yoziladi. Har safar bir xil yozing.')}</p>
        <input class="search imt-name-input" list="imtNames" maxlength="60" placeholder="${L('Masalan: Aliyev Vali')}" required>
        <datalist id="imtNames">${names.map(n => `<option value="${E(n)}">`).join('')}</datalist>
        <div class="imt-name-err" role="alert"></div>
        <div class="imt-dialog-actions"><button type="button" class="nav-btn" data-imt-close>${L('Bekor qilish')}</button><button type="submit" class="next-btn">${L('Testni boshlash')} →</button></div>
      </form>`;
    modal.hidden = false;
    const input = modal.querySelector('input'), err = modal.querySelector('.imt-name-err');
    setTimeout(() => input.focus(), 30);
    modal.querySelector('form').addEventListener('submit', e => {
      e.preventDefault();
      const v = niceName(input.value);
      const words = v.split(' ').filter(w => w.replace(/[^\p{L}]/gu, '').length >= 2);
      if (words.length < 2) { err.textContent = L('Ism va familiyani to‘liq yozing (kamida 2 ta so‘z).'); input.focus(); return; }
      closeModal();
      startTest(v, count);
    });
  }

  /* ------------------------------------------------------------------ test */
  const qText = q => String((typeof localizedPick === 'function' ? localizedPick(q, 'savol', 'question', 'text') : q.savol) || '');
  const optsOf = q => (Array.isArray(q.variantlar) ? q.variantlar : []).map(o => typeof o === 'object' ? (typeof localizedValue === 'function' ? localizedValue(o) : JSON.stringify(o)) : String(o));
  const imgOf = q => { try { return typeof assetFor === 'function' ? assetFor(q.rasm) : q.rasm; } catch (_) { return ''; } };
  const shuffle = a => { const o = [...a]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };

  function startTest(name, count) {
    const src = allQuestions();
    if (!src.length) { alert(L('Savollar bazasi topilmadi.')); return; }
    try { if (typeof ensureBundledProject === 'function') ensureBundledProject(); } catch (_) {}
    const picked = count === 'all' ? shuffle(src) : shuffle(src).slice(0, Math.min(count, src.length));
    const questions = picked.map(s => (typeof toSpecialQuestion === 'function' ? toSpecialQuestion(s) : { ...s, variantlar: s.javob || s.variantlar || [] }));
    T = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), name, mode: String(count), questions,
          answers: Array(questions.length).fill(null), idx: 0, start: new Date(), timer: null };
    testView.querySelector('.imt-name').textContent = name;
    document.body.classList.add('imt-busy');
    T.timer = setInterval(tick, 1000); tick();
    showView('imttest');
    showQ(0);
  }
  function stopTest() {
    if (T?.timer) clearInterval(T.timer);
    T = null; document.body.classList.remove('imt-busy', 'quiz-style');
  }
  function tick() {
    if (!T) return;
    testView.querySelector('.imt-clock b').textContent = clock(Math.floor((Date.now() - T.start) / 1000));
  }
  function showQ(i) {
    if (!T) return;
    T.idx = Math.max(0, Math.min(i, T.questions.length - 1));
    const q = T.questions[T.idx], n = T.questions.length, done = T.answers.filter(x => x !== null).length;
    testView.querySelector('.imt-counter').textContent = `${T.idx + 1} / ${n}`;
    testView.querySelector('.imt-answered').textContent = `${L('Javob berildi')}: ${done} / ${n}`;
    testView.querySelector('.imt-progress i').style.width = (done / n * 100) + '%';
    testView.querySelector('.imt-q').textContent = qText(q);
    const box = testView.querySelector('.imt-answers'); box.innerHTML = '';
    optsOf(q).forEach((label, k) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'answer' + (T.answers[T.idx] === k ? ' imt-selected' : '');
      b.innerHTML = `<span class="key">F${k + 1}</span>${E(label)}`;
      b.onclick = () => choose(k);
      box.appendChild(b);
    });
    const media = testView.querySelector('.imt-media'); media.innerHTML = '';
    const src = imgOf(q);
    if (src) {
      const wrap = document.createElement('div'); wrap.className = 'media-frame';
      const img = document.createElement('img'); img.src = src; img.alt = L('Savol rasmi');
      img.className = 'media-img img-' + (typeof imageSize !== 'undefined' ? imageSize : 'medium');
      img.onclick = () => { try { openMedia(src, 'image'); } catch (_) {} };
      img.onerror = () => wrap.remove();
      wrap.appendChild(img); media.appendChild(wrap);
    }
    testView.querySelector('.imt-prev').disabled = T.idx === 0;
    testView.querySelector('.imt-next').disabled = T.idx >= n - 1;
    renderNums();
  }
  function renderNums() {
    const box = testView.querySelector('.imt-numbers'); box.innerHTML = '';
    const n = T.questions.length, r = 6;
    const a = Math.max(0, Math.min(T.idx - r, n - (2 * r + 1))), b = Math.min(n, a + 2 * r + 1);
    const add = i => { const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'num' + (T.answers[i] !== null ? ' imt-done' : '') + (i === T.idx ? ' active' : ''); btn.textContent = i + 1; btn.onclick = () => showQ(i); box.appendChild(btn); };
    const gap = () => { const s = document.createElement('span'); s.className = 'number-gap'; s.textContent = '…'; box.appendChild(s); };
    if (a > 0) { add(0); if (a > 1) gap(); }
    for (let i = a; i < b; i++) add(i);
    if (b < n) { if (b < n - 1) gap(); add(n - 1); }
  }
  function choose(k) {
    if (!T) return;
    T.answers[T.idx] = k;
    showQ(T.idx);
    // Keyingi javobsiz savolga o‘tamiz (orqaga qaytib javobni o‘zgartirish mumkin).
    const n = T.questions.length, from = T.idx;
    setTimeout(() => {
      if (!T || T.idx !== from) return;
      for (let s = 1; s < n; s++) { const j = (from + s) % n; if (T.answers[j] === null) { showQ(j); return; } }
    }, 250);
  }
  testView.querySelector('.imt-prev').onclick = () => showQ(T.idx - 1);
  testView.querySelector('.imt-next').onclick = () => showQ(T.idx + 1);
  testView.querySelector('.imt-finish').onclick = () => finish();
  document.addEventListener('keydown', e => {
    if (!T || testView.hidden || !modal.hidden || e.target?.closest?.('input,textarea,select')) return;
    const m = /^F([1-6])$/.exec(e.key);
    if (m) { const btn = testView.querySelectorAll('.imt-answers .answer')[Number(m[1]) - 1]; if (btn) { e.preventDefault(); btn.click(); } }
    else if (e.key === 'ArrowRight') showQ(T.idx + 1);
    else if (e.key === 'ArrowLeft') showQ(T.idx - 1);
  });

  async function finish() {
    if (!T) return;
    const empty = T.answers.filter(x => x === null).length;
    if (empty && !confirm(L(`${empty} ta savolga javob berilmagan. Testni yakunlaysizmi? Javobsizlar xato hisoblanadi.`))) return;
    const t = T; stopTest();
    const end = new Date(), sec = Math.round((end - t.start) / 1000);
    let correct = 0, wrong = 0; const wrongIds = [], review = [];
    t.questions.forEach((q, i) => {
      const c = Number(q.togri_javob), a = t.answers[i];
      if (a === c) correct++;
      else { if (a !== null) wrong++; if (q.raqam) wrongIds.push(Number(q.raqam)); review.push({ q, a, c, n: i + 1 }); }
    });
    const attempt = { id: t.id, name: t.name, start: t.start.toISOString(), end: end.toISOString(), sec, total: t.questions.length,
                      correct, wrong, empty, mode: t.mode, wrongIds };
    resultView.querySelector('.imt-result').innerHTML = `<div class="imt-saving">${L('Natija saqlanmoqda…')}</div>`;
    showView('imtresult');
    const saved = await Store.add(attempt);
    const all = await Store.list(false);
    renderResult(attempt, review, saved, all);
  }

  function renderResult(a, review, saved, all) {
    const pct = Math.round(a.correct / a.total * 100);
    const passed = a.total >= 20 ? (a.wrong + a.empty) <= Math.floor(a.total / 10) : pct >= 90;
    const ranking = aggregate(all.attempts), me = ranking.find(s => s.key === nameKey(a.name));
    const box = resultView.querySelector('.imt-result');
    box.innerHTML = `
      <div class="home-kicker">${L('TEST YAKUNLANDI')} · ${E(a.name)}</div>
      <h1>${passed ? L('Ajoyib natija!') : L('Natijangiz')}</h1>
      <div class="result-score ${passed ? 'imt-pass' : 'imt-fail'}">${pct}%</div>
      <p>${a.correct} / ${a.total} ${L('to‘g‘ri')} · ${L('vaqt')}: ${fmtDur(a.sec)} · ${passed ? '✓ ' + L('imtihon mezonidan o‘tdi') : '✕ ' + L('imtihon mezonidan o‘tmadi (90%)')}</p>
      <div class="result-stats">
        <div><b>${a.correct}</b><span>${L('To‘g‘ri')}</span></div>
        <div><b>${a.wrong}</b><span>${L('Xato')}</span></div>
        <div><b>${a.empty}</b><span>${L('Javobsiz')}</span></div>
        <div><b>${a.total}</b><span>${L('Jami')}</span></div>
      </div>
      ${me ? `<div class="imt-me">
        <div><span>${L('Imtihonga tayyorgarlik')}</span><b>${me.ready}%</b><em class="imt-lvl ${me.lvl.cls}">${me.lvl.icon} ${me.lvl.text}</em></div>
        <div><span>${L('Reytingdagi o‘rni')}</span><b>${me.rank} / ${ranking.length}</b></div>
        <div><span>${L('Jami testlar')}</span><b>${me.tests}</b></div>
        <div><span>${L('Kelgan kunlar')}</span><b>${me.days.size}</b></div></div>` : ''}
      <p class="imt-saved">${E(saved?.message || '')}</p>
      <div class="home-actions">
        <button type="button" class="next-btn" data-imt-start>↻ ${L('Yana test')}</button>
        <button type="button" class="nav-btn" data-imt-stats>🏆 ${L('Statistika')}</button>
        <button type="button" class="nav-btn" data-imt-home>← ${L('Bosh sahifa')}</button>
      </div>
      ${review.length ? `<h2 class="imt-review-h">${L('Xatolar va javobsizlar')} (${review.length})</h2>
      <div class="imt-review">${review.map(r => {
        const o = optsOf(r.q), img = imgOf(r.q);
        return `<div class="imt-rev panel">
          ${img ? `<img src="${E(img)}" alt="" loading="lazy" onerror="this.remove()">` : ''}
          <div><b>${r.n}. ${E(qText(r.q))}</b>
          <p class="imt-rev-bad">${r.a === null ? L('Javob berilmagan') : `${L('Sizning javobingiz')}: ${E(o[r.a] ?? '')}`}</p>
          <p class="imt-rev-ok">${L('To‘g‘ri javob')}: ${E(o[r.c] ?? '')}</p></div></div>`;
      }).join('')}</div>` : `<p class="imt-perfect">${L('Birorta ham xato yo‘q!')} 🎉</p>`}`;
  }

  /* ------------------------------------------------------------------ statistika */
  let statsData = { attempts: [] }, rows = [];
  async function openStats() {
    showView('stats');
    paintSync(L('Yuklanmoqda…'));
    statsData = await Store.list(false); drawStats();
    if (Store.host && Store.online) refresh(); else paintSync();
  }
  async function refresh() {
    const btn = statsView.querySelector('.imt-refresh'); btn.disabled = true;
    paintSync(L('GitHub’dan boshqa kompyuterlar natijalari olinmoqda…'));
    statsData = await Store.list(true); btn.disabled = false;
    drawStats(); paintSync();
  }
  function paintSync(text) {
    const el = statsView.querySelector('.imt-sync');
    if (text) { el.textContent = text; el.dataset.type = ''; return; }
    const d = statsData;
    if (d.online) {
      el.textContent = d.message ? '⚠ ' + d.message
        : `✓ ${L('Barcha kompyuterlar')}: ${d.computers || 1} · ${L('yangilangan')}: ${d.synced ? fmtDate(d.synced, true) : '—'}`;
      el.dataset.type = d.message ? 'warn' : 'ok';
    } else { el.textContent = d.message || L('Statistika faqat shu kompyuterda.'); el.dataset.type = 'warn'; }
  }
  statsView.querySelector('.imt-refresh').onclick = () => (Store.host && Store.online ? refresh() : Store.list(false).then(d => { statsData = d; drawStats(); paintSync(); }));
  statsView.querySelector('.imt-search').oninput = () => drawTable();
  statsView.querySelector('.imt-period').onchange = () => drawStats();
  statsView.querySelector('.imt-sort').onchange = () => drawTable();

  function drawStats() {
    rows = aggregate(statsData.attempts, Number(statsView.querySelector('.imt-period').value));
    const medals = ['🥇', '🥈', '🥉'];
    statsView.querySelector('.imt-podium').innerHTML = rows.slice(0, 3).map((s, i) => `
      <button type="button" class="imt-pod panel" data-key="${E(s.key)}"><span class="imt-medal">${medals[i]}</span>
        <b>${E(s.name)}</b><strong>${s.ready}%</strong><small>${s.tests} ${L('test')} · ${s.days.size} ${L('kun')} · ${fmtDur(s.sec)}</small></button>`).join('');
    drawTable();
  }
  function drawTable() {
    const term = nameKey(statsView.querySelector('.imt-search').value);
    const sort = statsView.querySelector('.imt-sort').value;
    const cmp = { ready: (a, b) => a.rank - b.rank, days: (a, b) => b.days.size - a.days.size || a.rank - b.rank, q: (a, b) => b.q - a.q,
                  sec: (a, b) => b.sec - a.sec, last: (a, b) => b.last - a.last }[sort];
    const list = rows.filter(s => !term || s.key.includes(term)).sort(cmp);
    statsView.querySelector('.imt-count').textContent = `${list.length} ${L('ta o‘quvchi')}`;
    statsView.querySelector('tbody').innerHTML = list.length ? list.map(s => `
      <tr data-key="${E(s.key)}" tabindex="0">
        <td class="imt-rank">${s.rank <= 3 ? ['🥇', '🥈', '🥉'][s.rank - 1] : s.rank}</td>
        <td class="imt-n"><b>${E(s.name)}</b></td>
        <td><div class="imt-bar" title="${s.ready}% — ${s.lvl.text}"><i class="${s.lvl.cls}" style="width:${s.ready}%"></i></div><span class="imt-pct">${s.ready}%</span> <em class="imt-lvl ${s.lvl.cls}">${s.lvl.icon} ${s.lvl.text}</em></td>
        <td>${s.tests}</td><td>${s.q.toLocaleString('uz-UZ')}</td><td>${Math.round(s.acc)}%</td><td>${s.days.size}</td><td>${fmtDur(s.sec)}</td><td>${ago(new Date(s.last).toISOString())}</td>
      </tr>`).join('')
      : `<tr><td colspan="9" class="imt-empty">${statsData.attempts?.length ? L('Topilmadi.') : L('Hali natija yo‘q. “Imtihonga tayyorgarlik” bo‘limida test topshiring.')}</td></tr>`;
  }
  statsView.addEventListener('click', e => { const r = e.target.closest('[data-key]'); if (r) openStudent(r.dataset.key); });
  statsView.addEventListener('keydown', e => { const r = e.target.closest?.('tr[data-key]'); if (r && e.key === 'Enter') openStudent(r.dataset.key); });

  function openStudent(key) {
    const s = rows.find(x => x.key === key) || aggregate(statsData.attempts).find(x => x.key === key);
    if (!s) return;
    // So‘nggi 30 kun faolligi (kuniga ishlangan savollar)
    const perDay = new Map(); s.list.forEach(a => { const d = dayOf(a.end || a.start); perDay.set(d, (perDay.get(d) || 0) + a.total); });
    const days = []; for (let i = 29; i >= 0; i--) days.push(dayOf(new Date(Date.now() - i * 86400000).toISOString()));
    const maxDay = Math.max(1, ...days.map(d => perDay.get(d) || 0));
    const chrono = [...s.list].reverse().slice(-40);
    // Ko‘p xato qilingan savollar
    const wc = new Map(); s.list.forEach(a => (a.wrongIds || []).forEach(id => wc.set(id, (wc.get(id) || 0) + 1)));
    const byNum = new Map(allQuestions().map(q => [Number(q.raqam), q]));
    const topWrong = [...wc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    modal.innerHTML = `
      <div class="imt-dialog panel imt-student">
        <button type="button" class="imt-x" data-imt-close aria-label="${L('Yopish')}">×</button>
        <div class="imt-st-head">
          <div><div class="home-kicker">${L('REYTINGDA')} ${s.rank}-${L('O‘RIN')}</div><h2>${E(s.name)}</h2>
            <em class="imt-lvl ${s.lvl.cls}">${s.lvl.icon} ${s.lvl.text}</em></div>
          <div class="imt-big"><b>${s.ready}%</b><span>${L('imtihonga tayyorgarlik')}</span></div>
        </div>
        <div class="imt-tiles">
          <div><b>${s.tests}</b><span>${L('Topshirilgan testlar')}</span></div>
          <div><b>${s.q.toLocaleString('uz-UZ')}</b><span>${L('Ishlangan savollar')}</span></div>
          <div><b>${s.correct.toLocaleString('uz-UZ')}</b><span>${L('To‘g‘ri')} (${Math.round(s.acc)}%)</span></div>
          <div><b>${(s.wrong + s.empty).toLocaleString('uz-UZ')}</b><span>${L('Xato va javobsiz')}</span></div>
          <div><b>${fmtDur(s.sec)}</b><span>${L('Imtihon rejimidagi jami vaqt')}</span></div>
          <div><b>${s.q ? Math.round(s.sec / s.q) : 0} ${L('son')}</b><span>${L('1 ta savolga o‘rtacha')}</span></div>
          <div><b>${s.days.size}</b><span>${L('Kelgan kunlar')}</span></div>
          <div><b>${fmtDate(new Date(s.first).toISOString())}</b><span>${L('Birinchi test')} · ${L('oxirgisi')} ${ago(new Date(s.last).toISOString())}</span></div>
        </div>
        <h3>${L('So‘nggi 30 kun faolligi')} <small>${L('(kuniga ishlangan savollar)')}</small></h3>
        <div class="imt-chart imt-days">${days.map(d => { const v = perDay.get(d) || 0; return `<i style="height:${v ? Math.max(6, v / maxDay * 100) : 0}%" title="${fmtDate(d)}: ${v} ${L('ta savol')}"></i>`; }).join('')}</div>
        <div class="imt-axis"><span>${fmtDate(days[0])}</span><span>${L('bugun')}</span></div>
        <h3>${L('Natijalar dinamikasi')} <small>${L('(har bir test, %; chiziq — 90% imtihon mezoni)')}</small></h3>
        <div class="imt-chart imt-trend">${chrono.map(a => { const p = Math.round(a.correct / a.total * 100); return `<i class="${level(p, true).cls}" style="height:${Math.max(4, p)}%" title="${fmtDate(a.end, true)} · ${a.total} ${L('ta savol')} · ${p}%"></i>`; }).join('')}<span class="imt-line90"></span></div>
        ${topWrong.length ? `<h3>${L('Ko‘p xato qilingan savollar')}</h3><ul class="imt-topwrong">${topWrong.map(([id, c]) => `<li><span>${E(qText(byNum.get(id) || {}) || '#' + id)}</span><b>${c}×</b></li>`).join('')}</ul>` : ''}
        <h3>${L('Barcha testlari')}</h3>
        <div class="imt-table-wrap"><table class="imt-table imt-mini"><thead><tr><th>${L('Sana')}</th><th>${L('Savollar')}</th><th>${L('To‘g‘ri')}</th><th>${L('Xato')}</th><th>${L('Javobsiz')}</th><th>%</th><th>${L('Vaqt')}</th><th>${L('Kompyuter')}</th></tr></thead>
        <tbody>${s.list.map(a => `<tr><td>${fmtDate(a.end, true)}</td><td>${a.total}</td><td>${a.correct}</td><td>${a.wrong}</td><td>${a.empty}</td><td><b>${Math.round(a.correct / a.total * 100)}%</b></td><td>${fmtDur(a.sec)}</td><td>${E(a.pc || '')}</td></tr>`).join('')}</tbody></table></div>
      </div>`;
    modal.hidden = false;
  }

  /* ------------------------------------------------------------------ uslub */
  const css = document.createElement('style');
  css.textContent = `
  .imt-home-head{margin-top:22px}
  .imt-card-main{border-color:#25b76c !important}
  .imt-count-grid{grid-template-columns:repeat(4,minmax(0,1fr)) !important}
  .imt-count-grid .imt-all{border-color:#25b76c}
  .imt-count-grid button:disabled{opacity:.4;cursor:default}
  .imt-head{display:flex !important;align-items:center;gap:18px;flex-wrap:wrap}
  .imt-who{display:flex;gap:8px;align-items:center;font-size:15px}
  .imt-answered{color:#8fa2b8;font-size:13px}
  .imt-clock{margin-left:auto;font-variant-numeric:tabular-nums}
  .imt-progress{height:4px;background:#1b2a3c;border-radius:4px;margin:6px 0 10px;overflow:hidden}
  .imt-progress i{display:block;height:100%;background:#25b76c;transition:width .2s}
  .answer.imt-selected{border-color:#3d8bfd !important;background:#16345e !important;color:#fff !important}
  .answer.imt-selected .key{background:#3d8bfd !important;color:#fff !important}
  body.light .answer.imt-selected{background:#dbe8ff !important;color:#0b2a55 !important}
  .num.imt-done{background:#23466f !important;border-color:#3d8bfd !important;color:#fff !important}
  .imt-modal{position:fixed;inset:0;z-index:9000;background:rgba(3,8,15,.72);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:5vh 16px}
  .imt-modal[hidden]{display:none}
  .imt-dialog{position:relative;width:min(560px,100%);padding:26px 28px !important}
  .imt-dialog h2{margin:6px 0 8px}
  .imt-x{position:absolute;right:12px;top:10px;border:0;background:none;color:inherit;font-size:28px;cursor:pointer;line-height:1}
  .imt-name-input{width:100%;font-size:18px;padding:12px 14px;margin-top:8px;box-sizing:border-box}
  .imt-name-err{color:#ff9a9a;min-height:20px;font-size:13px;margin-top:6px}
  .imt-dialog-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:8px}
  .imt-result{max-width:980px}
  .imt-pass{color:#5fe0a0 !important}.imt-fail{color:#ff9a9a !important}
  .imt-me{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:18px 0}
  .imt-me>div{border:1px solid #26384d;border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:2px;align-items:flex-start}
  .imt-me span{font-size:12px;color:#8fa2b8}.imt-me b{font-size:22px}
  .imt-saved{color:#8fa2b8;font-size:12px}
  .imt-review-h{margin-top:26px;text-align:left}
  .imt-review{display:flex;flex-direction:column;gap:10px;text-align:left}
  .imt-rev{display:flex;gap:14px;padding:12px !important}
  .imt-rev img{width:150px;height:96px;object-fit:contain;background:#0b1520;border-radius:8px;flex:none}
  .imt-rev p{margin:6px 0 0;font-size:14px}
  .imt-rev-bad{color:#ff9a9a}.imt-rev-ok{color:#5fe0a0}
  .imt-perfect{font-size:18px;margin-top:20px}
  .imt-stats{padding:22px 0}
  .imt-stats-head{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;margin-bottom:14px}
  .imt-stats-head h1{margin:4px 0}
  .imt-stats-actions{display:flex;gap:8px;flex-wrap:wrap}
  .imt-sync{margin:4px 0 0;font-size:13px;color:#8fa2b8}
  .imt-sync[data-type=ok]{color:#5fe0a0}.imt-sync[data-type=warn]{color:#e8c23a}
  .imt-podium{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:12px}
  .imt-pod{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;cursor:pointer;color:inherit;font:inherit;padding:14px 16px !important}
  .imt-pod .imt-medal{font-size:26px}.imt-pod strong{font-size:28px}.imt-pod small{color:#8fa2b8}
  .imt-filters{display:flex;gap:14px;align-items:center;flex-wrap:wrap;padding:10px 14px !important;margin-bottom:10px}
  .imt-filters .search{flex:1;min-width:200px;margin:0}
  .imt-filters select{background:#152438;color:inherit;border:1px solid #2a4058;border-radius:6px;padding:6px 8px;font:inherit}
  .imt-count{color:#8fa2b8;font-size:13px}
  .imt-table-wrap{overflow:auto;padding:0 !important}
  .imt-table{width:100%;border-collapse:collapse;font-size:14px}
  .imt-table th{text-align:left;font-weight:600;color:#8fa2b8;font-size:12px;padding:10px 12px;border-bottom:1px solid #26384d;white-space:nowrap}
  .imt-table td{padding:10px 12px;border-bottom:1px solid #1b2a3c;white-space:nowrap;font-variant-numeric:tabular-nums}
  .imt-table tbody tr[data-key]{cursor:pointer}
  .imt-table tbody tr[data-key]:hover,.imt-table tbody tr[data-key]:focus{background:#14263b;outline:none}
  .imt-rank{font-weight:700;width:36px}
  .imt-bar{display:inline-block;width:110px;height:8px;background:#1b2a3c;border-radius:4px;overflow:hidden;vertical-align:middle;margin-right:8px}
  .imt-bar i{display:block;height:100%;border-radius:4px;background:#3d8bfd}
  .imt-pct{font-weight:700;display:inline-block;min-width:40px}
  .imt-lvl{font-style:normal;font-size:12px;padding:2px 8px;border-radius:10px;border:1px solid currentColor;white-space:nowrap}
  .imt-lvl.ok{color:#5fe0a0}.imt-lvl.near{color:#8fd3ff}.imt-lvl.mid{color:#e8c23a}.imt-lvl.low{color:#ff9a9a}.imt-lvl.few{color:#8fa2b8}
  .imt-bar i.ok,.imt-trend i.ok{background:#25b76c}.imt-bar i.near,.imt-trend i.near{background:#3d8bfd}.imt-bar i.mid,.imt-trend i.mid{background:#d4a72c}.imt-bar i.low,.imt-trend i.low{background:#d9534f}.imt-bar i.few{background:#5d6f84}
  .imt-empty{text-align:center;color:#8fa2b8;padding:30px !important}
  .imt-footnote{color:#8fa2b8;font-size:12px;margin-top:10px}
  .imt-student{width:min(980px,100%)}
  .imt-st-head{display:flex;justify-content:space-between;align-items:center;gap:16px;margin-bottom:14px}
  .imt-st-head h2{margin:4px 0 8px;font-size:26px}
  .imt-big{text-align:right}.imt-big b{display:block;font-size:44px;line-height:1}.imt-big span{color:#8fa2b8;font-size:12px}
  .imt-tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
  .imt-tiles>div{border:1px solid #26384d;border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:3px}
  .imt-tiles b{font-size:18px}.imt-tiles span{font-size:12px;color:#8fa2b8}
  .imt-student h3{margin:20px 0 8px;font-size:15px}.imt-student h3 small{color:#8fa2b8;font-weight:400}
  .imt-chart{position:relative;display:flex;align-items:flex-end;gap:2px;height:110px;border-bottom:1px solid #26384d;padding-top:4px}
  .imt-chart i{flex:1;min-width:3px;border-radius:4px 4px 0 0;background:#3d8bfd}
  .imt-chart i:hover{filter:brightness(1.3)}
  .imt-line90{position:absolute;left:0;right:0;bottom:90%;border-top:1px dashed #5fe0a0;opacity:.6;pointer-events:none}
  .imt-axis{display:flex;justify-content:space-between;font-size:11px;color:#8fa2b8;margin-top:4px}
  .imt-topwrong{margin:0;padding-left:20px}.imt-topwrong li{padding:4px 0;border-bottom:1px solid #1b2a3c}
  .imt-topwrong span{display:inline-block;max-width:88%;vertical-align:top}.imt-topwrong b{float:right;color:#ff9a9a}
  .imt-mini td,.imt-mini th{padding:6px 10px;font-size:13px}
  body.light .imt-modal .panel{background:#fff}
  body.light .imt-filters select{background:#fff}
  body.light .imt-table tbody tr[data-key]:hover{background:#eef4fb}
  @media (max-width:900px){.imt-me,.imt-tiles{grid-template-columns:repeat(2,1fr)}.imt-podium{grid-template-columns:1fr}.imt-count-grid{grid-template-columns:repeat(2,1fr) !important}}`;
  document.head.appendChild(css);

  window.IMTIHON = { openPick, openStats, aggregate, store: Store };
})();
