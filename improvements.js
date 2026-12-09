/* CHIEF improvements - load AFTER app.js (see index.html).
   Layers UX fixes on top of the existing shop without editing app.js / core.js.
   Remove this file (and its <script> tag) to get the original behaviour back. */
(function () {
  'use strict';
  if (!window.ShopCore || typeof render !== 'function' || typeof renderProduct !== 'function') return;
  const SC = window.ShopCore;
  const q = (s, r = document) => r.querySelector(s);

  /* ---------- 1. Search: Chinese numerals, category words, natural order, brand names ---------- */
  const catWords = { europe: '歐系 歐洲', japan: '日系 日本', korea: '韓系 韓國', usa: '美系 美國', motorcycle: '機車 摩托車 重機', other: '其他' };
  const numerals = { '一': 1, '二': 2, '兩': 2, '三': 3, '四': 4, '五': 5, '六': 6 };
  const norm = v => SC.normalize(String(v).normalize('NFKC').replace(/键/g, '鍵').replace(/([一二兩三四五六])\s*鍵/g, (_, n) => numerals[n] + '鍵'));

  Object.assign(SC.aliases, { MG: '名爵' });
  const extraLabels = { 'Citroën': '雪鐵龍', Fiat: '飛雅特', Foton: '福田', Infiniti: '英菲尼迪', Jaguar: '捷豹', 'Land Rover': '荒原路華', Maserati: '瑪莎拉蒂', MG: '名爵', Peugeot: '寶獅', Piaggio: '比雅久', Renault: '雷諾', 'Škoda': '斯柯達' };
  const baseLabel = SC.brandLabel;
  SC.brandLabel = b => (extraLabels[b] ? `${b} · ${extraLabels[b]}` : baseLabel(b));

  const prefixOf = g => g.name.replace(/\s*\d+\s*$/, '');
  const numOf = g => { const m = g.name.match(/(\d+)\s*$/); return m ? Number(m[1]) : 0; };
  // Keep the shop's brand and series order, but put 01, 02 ... 15 in numeric order.
  function tidy(items) {
    const brandRank = new Map(), prefixRank = new Map();
    items.forEach(g => {
      if (!brandRank.has(g.brand)) brandRank.set(g.brand, brandRank.size);
      const k = g.brand + '|' + prefixOf(g);
      if (!prefixRank.has(k)) prefixRank.set(k, prefixRank.size);
    });
    return items.map((g, i) => [g, i]).sort((a, b) =>
      brandRank.get(a[0].brand) - brandRank.get(b[0].brand) ||
      prefixRank.get(a[0].brand + '|' + prefixOf(a[0])) - prefixRank.get(b[0].brand + '|' + prefixOf(b[0])) ||
      numOf(a[0]) - numOf(b[0]) || a[1] - b[1]).map(x => x[0]);
  }
  const baseFilter = SC.filter;
  SC.filter = function (rows, opts = {}) {
    const found = baseFilter(rows, { ...opts, query: '' });
    const terms = String(opts.query || '').trim().split(/\s+/).filter(Boolean).map(norm);
    const hit = terms.length ? found.filter(g => {
      const hay = norm([g.name, g.brand, SC.aliases[g.brand] || '', catWords[g.category] || '', ...g.tags, ...g.options.flatMap(p => [p.series, p.imageColor || ''])].join(' '));
      return terms.every(t => hay.includes(t));
    }) : found;
    return tidy(hit);
  };

  /* ---------- 2. Motorcycle keys are labelled ---------- */
  const motoTag = () => { const s = document.createElement('span'); s.className = 'moto-tag'; s.textContent = '機車鑰匙'; return s; };
  function markCards() {
    document.querySelectorAll('#grid .card[data-product]').forEach(card => {
      if (card.querySelector('.moto-tag')) return;
      const g = data.find(x => x.id === card.dataset.product);
      if (g && g.category === 'motorcycle') (card.querySelector('.tags') || card).prepend(motoTag());
    });
  }
  const baseRender = window.render;
  window.render = function () { const r = baseRender.apply(this, arguments); markCards(); return r; };

  const baseRows = window.checkoutRows;
  window.checkoutRows = function () {
    return baseRows.apply(this, arguments).map((row, i) => {
      const hit = SC.resolve(data, bag[i]);
      return hit && hit.group.category === 'motorcycle' ? { ...row, name: row.name + '（機車）' } : row;
    });
  };

  /* ---------- 3. Product dialog: preselected key ring, photo placeholder, sticky add bar ---------- */
  function syncBar() {
    const bar = q('#mobile-add-bar'), add = q('#add');
    if (!bar || !add) return;
    q('#add-bar').textContent = add.textContent.replace(/\s*＋\s*$/, '').trim();
    const acc = q('#pick-accessory'), label = SC.accessoryLabel(acc ? acc.value : '');
    q('#bar-summary').innerHTML = `<strong>${esc(q('#selected-price') ? q('#selected-price').textContent : '')}</strong><span>${esc(option.series)}${label ? ' · ' + esc(label) : ''}</span>`;
  }
  function buildBar() {
    const layout = q('#product-content .product-layout');
    if (!layout || q('#mobile-add-bar')) return;
    const bar = document.createElement('div');
    bar.id = 'mobile-add-bar'; bar.className = 'mobile-add-bar';
    bar.innerHTML = '<p id="bar-summary" aria-live="polite"></p><button type="button" class="primary" id="add-bar"></button>';
    layout.appendChild(bar);
    q('#add-bar').onclick = () => q('#add').click();
    syncBar();
  }
  const baseRenderProduct = window.renderProduct;
  window.renderProduct = function () {
    const r = baseRenderProduct.apply(this, arguments);
    const tags = q('#product-content .detail .tags');
    if (tags && current && current.category === 'motorcycle') tags.prepend(motoTag());
    const sel = q('#pick-accessory');
    if (sel && !sel.value) { sel.value = 'ring'; if (sel.onchange) sel.onchange(); }
    const legend = q('#accessory-choices legend');
    if (legend) legend.textContent = '02 / 配件二選一（已預選鑰匙環，可改選皮繩）';
    buildBar();
    return r;
  };
  const baseSelection = window.renderSelection;
  window.renderSelection = function () { const r = baseSelection.apply(this, arguments); syncBar(); return r; };
  const baseAdd = window.addSelection;
  window.addSelection = function () { const r = baseAdd.apply(this, arguments); syncBar(); return r; };

  const basePhoto = window.setPhoto;
  window.setPhoto = function () {
    const r = basePhoto.apply(this, arguments);
    const img = q('#main-photo'), stage = img && img.closest('.photo-stage');
    if (!img || !stage) return r;
    if (img.complete && img.naturalWidth) { stage.classList.remove('is-loading'); return r; }
    stage.classList.add('is-loading');
    img.addEventListener('load', () => stage.classList.remove('is-loading'), { once: true });
    img.addEventListener('error', () => {
      stage.classList.remove('is-loading');
      const note = q('#photo-quality');
      if (note) note.textContent = '圖片載入失敗，請稍後再試，或點「查看原圖」。';
    }, { once: true });
    return r;
  };

  /* ---------- 4. Checkout: inline errors, stricter name, phone cleanup, friendlier store search ---------- */
  const FIELDS = ['store-query', 'store-name', 'store-number', 'pickup-name', 'pickup-phone'];
  function fieldError(id, message) {
    const el = q('#' + id);
    if (!el) return;
    if (el.dataset.baseDesc === undefined) el.dataset.baseDesc = el.getAttribute('aria-describedby') || '';
    let note = q('#err-' + id);
    if (!message) {
      if (note) note.remove();
      el.removeAttribute('aria-invalid');
      if (el.dataset.baseDesc) el.setAttribute('aria-describedby', el.dataset.baseDesc); else el.removeAttribute('aria-describedby');
      return;
    }
    if (!note) {
      note = document.createElement('small');
      note.id = 'err-' + id; note.className = 'field-error'; note.setAttribute('role', 'alert');
      (el.closest('label') || el.parentElement).appendChild(note);
    }
    note.textContent = message;
    el.setAttribute('aria-invalid', 'true');
    el.setAttribute('aria-describedby', (el.dataset.baseDesc + ' ' + note.id).trim());
  }
  SC.validPickupName = v => typeof v === 'string' && (v.normalize('NFKC').match(/\p{L}/gu) || []).length >= 2;
  function validateCheckout() {
    if (!bag.length) return true;
    const val = id => String(q('#' + id).value || '').trim();
    FIELDS.forEach(id => fieldError(id, ''));
    let first = '';
    const bad = (id, msg) => { fieldError(id, msg); first = first || id; };
    if (!chosenStore && !manualPickup) bad('store-query', '請先選縣市或輸入店名，再從清單點選一間取貨門市；找不到時可用「手動填寫門市」。');
    if (manualPickup) {
      if (!val('store-name')) bad('store-name', '請填寫門市名稱。');
      if (!/^\d{6}$/.test(val('store-number'))) bad('store-number', '店號為 6 碼數字。');
    }
    const name = val('pickup-name');
    if (!name) bad('pickup-name', '請填寫取件人姓名。');
    else if (!SC.validPickupName(name)) bad('pickup-name', '請填寫與取件證件相符的姓名（至少 2 個字），不能只填數字或符號。');
    const phone = val('pickup-phone');
    if (!phone) bad('pickup-phone', '請填寫手機號碼。');
    else if (!/^09\d{8}$/.test(phone)) bad('pickup-phone', '手機須為 09 開頭的 10 碼數字，例如 0912345678。');
    if (first) { q('#' + first).focus(); return false; }
    return true;
  }
  const form = q('#checkout-form');
  if (form) {
    form.noValidate = true;
    const baseSubmit = form.onsubmit;
    form.onsubmit = e => {
      if (!validateCheckout()) { e.preventDefault(); return false; }
      return baseSubmit ? baseSubmit.call(form, e) : undefined;
    };
    FIELDS.forEach(id => { const el = q('#' + id); if (el) el.addEventListener('input', () => fieldError(id, '')); });
  }
  const baseSelect = window.selectPickup;
  window.selectPickup = function () { const r = baseSelect.apply(this, arguments); fieldError('store-query', ''); return r; };
  const baseClear = window.clearCheckout;
  window.clearCheckout = function () { const r = baseClear.apply(this, arguments); FIELDS.forEach(id => fieldError(id, '')); return r; };

  const phone = q('#pickup-phone');
  if (phone) {
    phone.removeAttribute('maxlength');
    phone.addEventListener('input', () => { const d = phone.value.replace(/\D/g, '').slice(0, 10); if (d !== phone.value) phone.value = d; });
  }

  // "庚院門市", "7-ELEVEN 龜山" and similar now find stores instead of returning nothing.
  const storeNoise = /7-?eleven|7-?11|統一超商|超商|門市|門巿|分店/gi;
  window.findPickup = function (city, query, district) {
    const terms = storeKey(String(query).replace(storeNoise, ' ')).split(/\s+/).filter(Boolean);
    if (!city && !terms.length) return [];
    return pickupStores.filter(s => (!city || s.city === city) && (!district || s.district === district) && terms.every(t => [s.id, s.name, s.address].some(v => storeKey(v).includes(t))));
  };

  /* ---------- start: rebuild brand list (new labels) and the grid ---------- */
  brands();
  window.render();
})();
