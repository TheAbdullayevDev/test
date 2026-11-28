/* =====================================================================================
   elonlar.js — E'LONLAR (bosh sahifada o'quvchilarga ko'rinadigan xabarlar)

   Qanday ishlaydi:
     Dasturchi rejimi → "📢 E'lonlar" → e'lon yoziladi → "💾 Saqlash".
     E'lonlar savollar paketiga (content-update.json → "announcements") qo'shiladi:
       • EXE ichida — darhol vault ichiga saqlanadi (yopib-ochilganda ham turadi);
       • GitHub'ga joylansa — 30 ta kompyuter savollar bilan birga oladi.
     Bosh sahifada muddati kelgan e'lonlar chiqadi; muddati o'tsa o'zi yo'qoladi.

   E'lon tuzilishi:
     { "id": "e1", "matn": "Ertaga imtihon soat 9:00 da", "matnKiril": "" (bo'sh — avtomatik o'giriladi),
       "tur": "info" | "muhim" | "ogohlantirish", "boshlanish": "2026-11-28", "tugash": "2026-11-30",
       "yopsaBoladi": true }
   ===================================================================================== */
(function () {
  'use strict';
  const DEMO_KEY = 'elon_sinov_v1';          // faqat brauzer sinovi: E_LON_YOZISH.html shu yerga yozadi
  const CLOSED_KEY = 'elon_yopilgan_v1';     // shu kompyuterda ✕ bilan yopilgan e'lonlar
  const isCyr = document.documentElement.dataset.script === 'cyrl';
  const L = (lat, cyr) => (isCyr ? cyr : lat);
  let fromPayload = null;                    // savollar paketidan (vault / GitHub) — asosiy manba
  let fromDemo = null;

  const TYPES = {
    info:          { icon: 'ℹ️', cls: 'elon-info', uz: 'E’lon',         cy: 'Эълон' },
    muhim:         { icon: '📢', cls: 'elon-muhim', uz: 'Muhim',         cy: 'Муҳим' },
    ogohlantirish: { icon: '⚠️', cls: 'elon-ogoh',  uz: 'Ogohlantirish', cy: 'Огоҳлантириш' }
  };

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // mahalliy sana (UTC emas — Toshkent vaqti bilan)
  const today = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const closed = () => { try { return new Set(JSON.parse(localStorage.getItem(CLOSED_KEY) || '[]')); } catch (_) { return new Set(); } };
  const toCyr = s => { try { return window.UZ_TRANSLIT?.convert ? window.UZ_TRANSLIT.convert(s || '').text : s; } catch (_) { return s; } };
  const current = () => fromPayload ?? fromDemo ?? [];
  const isLive = a => { const d = today(); return (!a.boshlanish || a.boshlanish <= d) && (!a.tugash || a.tugash >= d); };

  function textOf(a) {
    if (!isCyr) return a.matn || '';
    return a.matnKiril || toCyr(a.matn);
  }

  function active() {
    const shut = closed();
    return current().filter(a => a && (a.matn || a.matnKiril) && !shut.has(a.id) && isLive(a));
  }

  // ------------------------------------------------------------------ bosh sahifa
  function render() {
    const home = document.getElementById('homeView');
    if (!home) return;
    let box = document.getElementById('announcements');
    if (!box) {
      box = document.createElement('div');
      box.id = 'announcements';
      home.insertBefore(box, home.firstChild);
    }
    const items = active();
    box.hidden = items.length === 0;
    box.innerHTML = items.map(a => {
      const t = TYPES[a.tur] || TYPES.info;
      const until = a.tugash ? L(`${a.tugash} gacha`, `${a.tugash} гача`) : '';
      return `<div class="elon ${t.cls}" data-id="${esc(a.id)}" role="status">
        <span class="elon-icon" aria-hidden="true">${t.icon}</span>
        <div class="elon-body"><b>${isCyr ? t.cy : t.uz}</b><small>${esc(until)}</small><p>${esc(textOf(a)).replace(/\n/g, '<br>')}</p></div>
        ${a.yopsaBoladi === false ? '' : `<button type="button" class="elon-close" title="${L('Yopish', 'Ёпиш')}" aria-label="${L('Yopish', 'Ёпиш')}">✕</button>`}
      </div>`;
    }).join('');
    box.querySelectorAll('.elon-close').forEach(btn => btn.addEventListener('click', () => {
      const shut = closed(); shut.add(btn.closest('.elon').dataset.id);
      localStorage.setItem(CLOSED_KEY, JSON.stringify([...shut]));
      render();
    }));
  }

  // ------------------------------------------------------------------ manbalar
  function takePayload(p) { if (p && Array.isArray(p.announcements)) { fromPayload = p.announcements.map(x => ({ ...x })); render(); } }
  window.APP_UPDATE_READY?.then(takePayload).catch(() => {});
  if (typeof window.applyAppContentUpdate === 'function') {
    const prev = window.applyAppContentUpdate;
    window.applyAppContentUpdate = function (payload) { const r = prev.apply(this, arguments); takePayload(payload); return r; };
  }
  function readDemo() {
    try {
      const raw = localStorage.getItem(DEMO_KEY);
      const next = raw ? JSON.parse(raw) : null;
      if (JSON.stringify(next) !== JSON.stringify(fromDemo)) { fromDemo = next; render(); }
    } catch (_) { /* e'tiborsiz */ }
  }
  window.addEventListener('storage', e => { if (e.key === DEMO_KEY || e.key === CLOSED_KEY) { readDemo(); render(); } });
  setInterval(readDemo, 3000);

  // ------------------------------------------------------------------ dasturchi oynasi
  /* openEditor({ onChange }) — dasturchi rejimidagi "📢 E'lonlar" tugmasi chaqiradi.
     O'zgarish darhol bosh sahifada ko'rinadi; doimiy saqlash — dasturchi panelidagi "💾 Saqlash". */
  function openEditor(opts = {}) {
    document.getElementById('elonEditor')?.remove();
    let list = current().map(x => ({ ...x }));
    let editing = null;
    const m = document.createElement('div');
    m.id = 'elonEditor';
    m.className = 'dev-ui elon-modal';
    m.innerHTML = `
      <div class="elon-dialog" role="dialog" aria-label="E'lonlar">
        <div class="elon-head"><b>📢 E’lonlar</b><span>Bosh sahifada o‘quvchilarga ko‘rinadi. Doimiy saqlash — pastki paneldagi <b>💾 Saqlash</b>.</span>
          <button type="button" class="elon-x" data-a="close" title="Yopish">✕</button></div>
        <div class="elon-grid">
          <form class="elon-form" autocomplete="off">
            <b class="ef-title">Yangi e’lon</b>
            <label>Matn (lotin)<textarea name="matn" rows="4" placeholder="Masalan: Ertaga imtihon soat 9:00 da boshlanadi."></textarea></label>
            <label>Kirill ko‘rinishi (avtomatik)<div class="ef-cyr"></div></label>
            <label class="ef-check"><input type="checkbox" name="qolda"> Kirill matnni qo‘lda yozaman</label>
            <textarea name="matnKiril" rows="3" hidden placeholder="Кирилл матн"></textarea>
            <label>Turi<select name="tur"><option value="info">ℹ️ E’lon (ko‘k)</option><option value="muhim">📢 Muhim (yashil)</option><option value="ogohlantirish">⚠️ Ogohlantirish (sariq)</option></select></label>
            <div class="ef-row"><label>Boshlanadi<input type="date" name="boshlanish"></label><label>Tugaydi<input type="date" name="tugash"></label></div>
            <label class="ef-check"><input type="checkbox" name="yopsaBoladi" checked> O‘quvchi ✕ bilan yopa oladi</label>
            <div class="ef-btns"><button type="submit" class="dev-btn primary">＋ Qo‘shish</button><button type="button" class="dev-btn" data-a="cancel" hidden>Bekor qilish</button></div>
          </form>
          <div class="elon-list"></div>
        </div>
      </div>`;
    document.body.appendChild(m);
    const f = m.querySelector('form');
    const cyrBox = m.querySelector('.ef-cyr');
    const preview = () => { cyrBox.textContent = f.qolda.checked ? L('(qo‘lda yoziladi)', '(қўлда ёзилади)') : toCyr(f.matn.value); };
    const reset = () => {
      editing = null; f.reset(); f.boshlanish.value = today(); f.matnKiril.hidden = true;
      m.querySelector('.ef-title').textContent = 'Yangi e’lon';
      f.querySelector('[type=submit]').textContent = '＋ Qo‘shish';
      m.querySelector('[data-a=cancel]').hidden = true;
      preview();
    };
    const commit = () => { fromPayload = list.map(x => ({ ...x })); render(); drawList(); opts.onChange?.(); };
    function drawList() {
      const box = m.querySelector('.elon-list');
      box.innerHTML = list.length === 0 ? '<p class="ef-empty">Hali e’lon yo‘q.</p>' : list.map(a => `
        <div class="el-item ${(TYPES[a.tur] || TYPES.info).cls}">
          <div><b>${(TYPES[a.tur] || TYPES.info).icon} ${esc(a.matn)}</b>
            <small>${esc(a.boshlanish || '—')} → ${esc(a.tugash || '∞')} · ${isLive(a) ? '● ko‘rinmoqda' : (a.boshlanish > today() ? '⏳ kutilmoqda' : 'muddati o‘tgan')}${a.yopsaBoladi === false ? ' · yopilmaydi' : ''}</small></div>
          <span><button type="button" class="dev-btn" data-edit="${esc(a.id)}">✎</button><button type="button" class="dev-btn" data-del="${esc(a.id)}">✕</button></span>
        </div>`).join('');
      box.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
        if (!confirm('E’lon o‘chirilsinmi?')) return;
        list = list.filter(x => x.id !== b.dataset.del); commit();
      });
      box.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => {
        const a = list.find(x => x.id === b.dataset.edit); if (!a) return;
        editing = a.id;
        f.matn.value = a.matn || ''; f.tur.value = a.tur || 'info'; f.boshlanish.value = a.boshlanish || ''; f.tugash.value = a.tugash || '';
        f.yopsaBoladi.checked = a.yopsaBoladi !== false; f.qolda.checked = !!a.matnKiril; f.matnKiril.hidden = !a.matnKiril; f.matnKiril.value = a.matnKiril || '';
        m.querySelector('.ef-title').textContent = 'E’lonni tahrirlash';
        f.querySelector('[type=submit]').textContent = '✓ O‘zgarishni qo‘llash';
        m.querySelector('[data-a=cancel]').hidden = false;
        preview(); f.matn.focus();
      });
    }
    f.matn.addEventListener('input', preview);
    f.qolda.addEventListener('change', () => { f.matnKiril.hidden = !f.qolda.checked; if (f.qolda.checked && !f.matnKiril.value) f.matnKiril.value = toCyr(f.matn.value); preview(); });
    f.addEventListener('submit', e => {
      e.preventDefault();
      const matn = f.matn.value.trim();
      if (!matn) { f.matn.focus(); return; }
      if (f.tugash.value && f.boshlanish.value && f.tugash.value < f.boshlanish.value) { alert('Tugash sanasi boshlanishdan oldin bo‘lmasin.'); return; }
      const item = {
        id: editing || ('e' + Date.now().toString(36)), matn,
        matnKiril: f.qolda.checked ? f.matnKiril.value.trim() : '',
        tur: f.tur.value, boshlanish: f.boshlanish.value || '', tugash: f.tugash.value || '',
        yopsaBoladi: f.yopsaBoladi.checked
      };
      const i = list.findIndex(x => x.id === item.id);
      if (i >= 0) list[i] = item; else list.unshift(item);
      commit(); reset();
    });
    m.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'close' || e.target === m) m.remove();
      if (a === 'cancel') reset();
    });
    reset(); drawList(); f.matn.focus();
  }

  // ------------------------------------------------------------------ ko'rinish
  const css = document.createElement('style');
  css.textContent = `
    #announcements{display:flex;flex-direction:column;gap:10px;margin:0 0 18px}
    .elon{display:grid;grid-template-columns:34px 1fr auto;gap:12px;align-items:start;padding:14px 16px;border-radius:12px;border:1px solid;animation:elonIn .35s ease}
    .elon-icon{font-size:22px;line-height:1.2}
    .elon-body b{font-size:13px;letter-spacing:.3px;text-transform:uppercase;margin-right:8px}
    .elon-body small{opacity:.75;font-size:12px}
    .elon-body p{margin:4px 0 0;font-size:16px;line-height:1.45}
    .elon-close{background:transparent;border:0;color:inherit;opacity:.7;font-size:16px;cursor:pointer;padding:2px 6px;border-radius:6px}
    .elon-close:hover{opacity:1;background:rgba(255,255,255,.12)}
    .elon-info{background:#0f2740;border-color:#2b5d8f;color:#dcebfb}
    .elon-muhim{background:#173a29;border-color:#25b76c;color:#dcf7e8}
    .elon-ogoh{background:#3a2a0d;border-color:#e8c23a;color:#fbefc8}
    body.light .elon-info{background:#e6f1fc;color:#0d3b66}
    body.light .elon-muhim{background:#e3f7ec;color:#0b5a31}
    body.light .elon-ogoh{background:#fdf5d8;color:#6b4e00}
    @keyframes elonIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
    .elon-modal{position:fixed;inset:0;background:rgba(3,8,15,.7);z-index:100500;display:grid;place-items:center;padding:20px}
    .elon-dialog{width:min(980px,100%);max-height:calc(100vh - 40px);overflow:auto;background:#101b2a;border:1px solid #26384d;border-radius:14px;color:#edf4fb;box-shadow:0 20px 60px rgba(0,0,0,.5)}
    .elon-head{display:flex;gap:12px;align-items:center;padding:14px 18px;border-bottom:1px solid #26384d}
    .elon-head span{color:#8fa2b8;font-size:12px;flex:1}
    .elon-x{background:transparent;border:0;color:#edf4fb;font-size:18px;cursor:pointer}
    .elon-grid{display:grid;grid-template-columns:360px 1fr;gap:18px;padding:18px}
    .elon-form label{display:block;color:#8fa2b8;font-size:12px;margin-top:10px}
    .elon-form textarea,.elon-form input[type=date],.elon-form select{display:block;width:100%;margin-top:5px;background:#0b1624;border:1px solid #26384d;border-radius:7px;color:#edf4fb;padding:8px 9px;font:inherit}
    .elon-form .ef-check{display:flex;gap:8px;align-items:center;color:#b9c6d4}
    .ef-cyr{margin-top:5px;background:#0b1624;border:1px dashed #26384d;border-radius:7px;padding:8px 9px;color:#cfe0f1;min-height:34px;white-space:pre-wrap}
    .ef-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}
    .ef-btns{display:flex;gap:8px;margin-top:14px}
    .elon-list{display:flex;flex-direction:column;gap:8px;min-width:0}
    .el-item{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:10px 12px;border-radius:9px;border:1px solid}
    .el-item b{display:block;font-weight:600;overflow-wrap:anywhere}
    .el-item small{opacity:.75;font-size:12px}
    .el-item span{display:flex;gap:6px;flex-shrink:0}
    .ef-empty{color:#8fa2b8}`;
  document.head.appendChild(css);

  readDemo();
  render();
  window.ELONLAR = { render, active, openEditor, list: () => current().map(x => ({ ...x })) };
})();
