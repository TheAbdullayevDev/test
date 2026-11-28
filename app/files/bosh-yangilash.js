/* =====================================================================================
   bosh-yangilash.js — SOZLAMALAR ICHIDAGI "YANGILANISH" PANELI
   Dastur (html/css/js) va savollar versiyasini ko'rsatadi, ikkita tugma:
     ↻ Dasturni yangilash — GitHub'dagi app/ papkasidan (imzolangan) yangi kod → EXE uni vault ichiga
                            yozadi va sahifani o'zi qayta yuklaydi. Faqat EXE ichida ishlaydi.
     ↻ Savollarni yangilash — GitHub'dagi version.json / content-update.json dan.
   update-client.js va auto-update.js dan KEYIN ulanadi.
   ===================================================================================== */
(function () {
  'use strict';
  const settings = document.querySelector('#settingsView .settings-panel');
  const U = window.APP_UPDATER;
  if (!settings || !U || document.getElementById('homeUpdateStrip')) return;
  const isCyr = document.documentElement.dataset.script === 'cyrl';
  const L = (lat, cyr) => (isCyr ? cyr : lat);
  const host = !!U.isHost?.();

  const box = document.createElement('div');
  box.id = 'homeUpdateStrip';
  box.innerHTML = `
    <span class="hu-icon" aria-hidden="true">🔄</span>
    <div class="hu-text"><b>${L('Yangilanishlar', 'Янгиланишлар')}</b><small class="hu-ver"></small><span class="hu-status" role="status"></span></div>
    <button type="button" class="hu-btn hu-app">${L('↻ Dasturni yangilash', '↻ Дастурни янгилаш')}</button>
    <button type="button" class="hu-btn hu-q">${L('↻ Savollarni yangilash', '↻ Саволларни янгилаш')}</button>`;
  // Sozlamalar: "Dastur versiyasi va yangilanish" kartasidan oldin (bo'lmasa — oxirida).
  const anchor = settings.querySelector('.update-settings-card') || settings.querySelector('.option-back');
  settings.insertBefore(box, anchor || null);

  const ver = box.querySelector('.hu-ver'), st = box.querySelector('.hu-status');
  const appBtn = box.querySelector('.hu-app'), qBtn = box.querySelector('.hu-q');
  const show = (text, type) => { st.textContent = text || ''; st.dataset.type = type || ''; };

  async function paint() {
    const info = host ? await U.hostInfo() : null;
    const app = host ? (info?.appVersion ? 'v' + info.appVersion : L('import qilingan', 'импорт қилинган')) : L('faqat EXE ichida', 'фақат EXE ичида');
    ver.textContent = `${L('Dastur', 'Дастур')}: ${app} · ${L('Savollar', 'Саволлар')}: v${U.getVersion()}`;
  }
  window.APP_UPDATE_READY?.then(paint);
  paint();

  if (!host) { appBtn.disabled = true; appBtn.title = L('Dasturni yangilash faqat EXE (Secure Media Vault) ichida ishlaydi', 'Фақат EXE ичида ишлайди'); }

  appBtn.addEventListener('click', async () => {
    appBtn.disabled = true; show(L('GitHub tekshirilmoqda…', 'GitHub текширилмоқда…'));
    try {
      const r = await U.checkApp();
      if (!r?.ok) show(r?.message || 'Xato', 'error');
      else if (r.updated) show(L(`Yangilandi: v${r.version}. Sahifa qayta yuklanmoqda…`, `Янгиланди: v${r.version}. Саҳифа қайта юкланмоқда…`), 'ok');
      else show(r.message || L('Eng so‘nggi versiya o‘rnatilgan.', 'Энг сўнгги версия ўрнатилган.'), 'ok');
    } catch (e) { show(e?.message || 'Xato', 'error'); }
    finally { appBtn.disabled = !host; paint(); }
  });
  qBtn.addEventListener('click', async () => {
    qBtn.disabled = true; show(L('Tekshirilmoqda…', 'Текширилмоқда…'));
    try {
      await window.APP_UPDATE_READY;
      const r = await U.checkGithub();
      show(r?.message || '', r?.ok ? 'ok' : 'error');
    } catch (e) { show(e?.message || 'Xato', 'error'); }
    finally { qBtn.disabled = false; paint(); }
  });
  // Jarayon xabarlari (necha MB, qaysi fayl) shu yerda ham ko'rinadi.
  window.addEventListener('app-host-status', e => show(e.detail?.message, e.detail?.level));
  window.addEventListener('app-update-status', e => { if (U.isBusy?.()) show(e.detail?.message, e.detail?.type); });

  const css = document.createElement('style');
  css.textContent = `
    #homeUpdateStrip{display:flex;align-items:center;gap:14px;margin:16px 0 4px;padding:12px 16px;border:1px solid #26384d;border-radius:12px;background:#0f1b2a}
    #homeUpdateStrip .hu-icon{font-size:22px}
    #homeUpdateStrip .hu-text{flex:1;min-width:0}
    #homeUpdateStrip .hu-text b{display:block;font-size:14px}
    #homeUpdateStrip .hu-ver{color:#8fa2b8;font-size:12px;margin-right:10px}
    #homeUpdateStrip .hu-status{font-size:12px;color:#cfe0f1}
    #homeUpdateStrip .hu-status[data-type=error]{color:#ff9a9a}
    #homeUpdateStrip .hu-status[data-type=warning]{color:#e8c23a}
    #homeUpdateStrip .hu-status[data-type=ok]{color:#5fe0a0}
    #homeUpdateStrip .hu-btn{border:1px solid #25b76c;background:#168b4f;color:#fff;padding:8px 14px;border-radius:7px;cursor:pointer;font:inherit;white-space:nowrap}
    #homeUpdateStrip .hu-btn.hu-q{background:#152438;border-color:#2a4058}
    #homeUpdateStrip .hu-btn:disabled{opacity:.5;cursor:default}
    body.light #homeUpdateStrip{background:#fff;border-color:#d6dee8}
    body.light #homeUpdateStrip .hu-status{color:#334}`;
  document.head.appendChild(css);
})();
