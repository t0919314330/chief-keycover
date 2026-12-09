/* CHIEF orders - load AFTER app.js and improvements.js.
   Order submit, stock display, last-5 form and order lookup, backed by the Google Apps Script web app.
   Remove this file's <script> tag to return to the copy-to-LINE flow. */
(function () {
  'use strict';
  if (typeof render !== 'function' || typeof renderBag !== 'function') return;
  const API = 'https://script.google.com/macros/s/AKfycbxnyawaECVaP9VwJU5dVSiL8kfd-cwMZUq93eW4MXTMTI7F63aWKGmZ-b-6TEwkgDrzBQ/exec';
  const BANK_TEXT = ''; // 例如「國泰世華 013 / 帳號 000000000000」；留空則提示到 LINE 查詢
  const LINE_URL = 'https://page.line.me/230ztbvb';
  const q = (s, r = document) => r.querySelector(s);
  const LS = 'chief-last-order';
  let stock = {};            // optionId -> remaining (null = 未盤點)
  let stockLoaded = false;

  const store = {
    get() { try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { return null; } },
    set(v) { try { localStorage.setItem(LS, JSON.stringify(v)); } catch (e) {} }
  };
  const post = body => fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
    .then(r => r.json());

  /* ---------- stock ---------- */
  function applyStock() {
    document.querySelectorAll('#grid .card[data-product]').forEach(card => {
      card.querySelectorAll('.sold-out-tag').forEach(n => n.remove());
      const g = data.find(x => x.id === card.dataset.product);
      if (g && g.options.length && g.options.every(p => stock[p.id] === 0)) {
        const t = document.createElement('span');
        t.className = 'sold-out-tag'; t.textContent = '缺貨';
        (card.querySelector('.card-photo') || card).appendChild(t);
      }
    });
    syncProductStock();
  }
  function syncProductStock() {
    if (typeof option === 'undefined' || !option || !q('#add')) return;
    const left = stock[option.id], add = q('#add'), bar = q('#add-bar');
    let note = q('#stock-note');
    if (!note) {
      note = document.createElement('p'); note.id = 'stock-note'; note.className = 'stock-note'; note.setAttribute('role', 'status');
      const anchor = q('#selection-label'); if (anchor) anchor.after(note);
    }
    const out = left === 0;
    note.textContent = out ? '此款目前缺貨，暫時無法加入清單。' : (left !== null && left !== undefined && left <= 3 ? '僅剩 ' + left + ' 件' : '');
    note.className = 'stock-note' + (out ? ' is-out' : '');
    [add, bar].forEach(b => { if (!b) return; b.disabled = out; b.setAttribute('aria-disabled', out ? 'true' : 'false'); });
    if (out && add) add.dataset.outLabel = '1';
  }
  function loadStock() {
    return fetch(API + '?action=stock').then(r => r.json()).then(m => { stock = m || {}; stockLoaded = true; applyStock(); })
      .catch(() => {});
  }
  const baseRender = window.render;
  window.render = function () { const r = baseRender.apply(this, arguments); applyStock(); return r; };
  const baseSel = window.renderSelection;
  window.renderSelection = function () { const r = baseSel.apply(this, arguments); syncProductStock(); return r; };
  const baseProd = window.renderProduct;
  window.renderProduct = function () { const r = baseProd.apply(this, arguments); syncProductStock(); return r; };

  /* ---------- order dialog (success view, lookup, last-5) ---------- */
  const dlg = document.createElement('dialog');
  dlg.id = 'order-dialog'; dlg.setAttribute('aria-labelledby', 'order-title');
  dlg.innerHTML = '<button class="close" data-close-order aria-label="關閉">×</button><div class="bag-content" id="order-body"></div>';
  document.body.appendChild(dlg);
  dlg.addEventListener('click', e => { if (e.target.closest('[data-close-order]') || e.target === dlg) dlg.close(); });
  const esc2 = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function openDialog() { if (!dlg.open) dlg.showModal(); }
  function statusText(s) {
    return ({ '待確認': '等待匯款確認', '已付款': '已確認收款，備貨中', '已寄出': '已寄出，到店後會通知', '已到店': '已到店，請盡快取貨', '已取貨': '已完成取貨', '已取消': '訂單已取消' })[s] || s;
  }
  function last5Form(id, phone) {
    return '<form id="last5-form" class="order-form"><label for="last5">匯款帳號末 5 碼<input id="last5" inputmode="numeric" pattern="[0-9]{5}" maxlength="5" required placeholder="例如 12345" autocomplete="off"></label>' +
      '<button class="primary checkout-primary" type="submit">送出末 5 碼</button><p id="last5-msg" role="status"></p></form>';
  }
  function bindLast5(id, phone) {
    const f = q('#last5-form'); if (!f) return;
    f.onsubmit = async e => {
      e.preventDefault();
      const msg = q('#last5-msg'), btn = f.querySelector('button');
      btn.disabled = true; msg.textContent = '送出中…';
      try {
        const r = await post({ action: 'last5', id, phone, last5: q('#last5').value });
        msg.textContent = r.ok ? '已收到末 5 碼，店家核對入帳後會處理並通知你。' : (r.error || '送出失敗，請稍後再試');
        if (r.ok) f.querySelector('input').disabled = true; else btn.disabled = false;
      } catch (err) { msg.textContent = '網路異常，請稍後再試'; btn.disabled = false; }
    };
  }
  function showCreated(id, phone) {
    q('#order-body').innerHTML =
      '<span class="eyebrow">ORDER</span><h2 id="order-title">訂單已建立</h2>' +
      '<p class="order-id">訂單編號 <strong id="oid">' + esc2(id) + '</strong> <button class="outline" type="button" id="copy-oid">複製</button></p>' +
      '<ol class="order-steps">' +
      '<li><strong>匯款</strong>：' + (BANK_TEXT ? esc2(BANK_TEXT) : '轉帳帳號請查看官方 LINE 的回覆') + '，金額以訂單為準。</li>' +
      '<li><strong>填末 5 碼</strong>：匯款後在下方填入匯款帳號末 5 碼。</li>' +
      '<li><strong>綁定通知</strong>：到官方 LINE 傳送訂單編號 <strong>' + esc2(id) + '</strong>，出貨與到店就會通知你。</li></ol>' +
      last5Form(id, phone) +
      '<p><a class="primary checkout-primary" href="' + LINE_URL + '">前往官方 LINE 傳訂單編號</a></p>' +
      '<p class="fineprint">之後可用右上角「查訂單」，輸入訂單編號與手機查看進度。</p>';
    q('#copy-oid').onclick = async () => { try { await navigator.clipboard.writeText(id); toast('已複製訂單編號'); } catch (e) { toast('請手動記下訂單編號'); } };
    bindLast5(id, phone);
    openDialog();
  }
  function showLookup(prefill) {
    const last = prefill || store.get() || {};
    q('#order-body').innerHTML =
      '<span class="eyebrow">ORDER STATUS</span><h2 id="order-title">查詢訂單</h2>' +
      '<form id="lookup-form" class="order-form"><label for="lk-id">訂單編號<input id="lk-id" required placeholder="CH-20261209-001" value="' + esc2(last.id || '') + '" autocomplete="off"></label>' +
      '<label for="lk-phone">下單時的手機<input id="lk-phone" type="tel" inputmode="tel" required placeholder="09xxxxxxxx" value="' + esc2(last.phone || '') + '"></label>' +
      '<button class="primary checkout-primary" type="submit">查詢</button></form><div id="lookup-result" role="status"></div>';
    q('#lookup-form').onsubmit = async e => {
      e.preventDefault();
      const id = q('#lk-id').value.trim().toUpperCase(), phone = q('#lk-phone').value.replace(/\D/g, ''), out = q('#lookup-result');
      out.textContent = '查詢中…';
      try {
        const r = await fetch(API + '?action=order&id=' + encodeURIComponent(id) + '&phone=' + encodeURIComponent(phone)).then(x => x.json());
        if (!r.ok) { out.textContent = '查無訂單，請確認編號與手機。'; return; }
        store.set({ id, phone });
        out.innerHTML = '<p><strong>' + esc2(r.id) + '</strong>｜' + esc2(statusText(r.status)) + '</p><p class="fineprint">' + esc2(r.summary) + '</p>' +
          (r.lineBound ? '' : '<p class="fineprint">尚未綁定 LINE 通知：請到官方 LINE 傳送訂單編號。</p>') +
          (r.status === '待確認' ? last5Form(id, phone) : '');
        bindLast5(id, phone);
      } catch (err) { out.textContent = '網路異常，請稍後再試'; }
    };
    openDialog();
  }
  const btn = document.createElement('button');
  btn.className = 'bag-button'; btn.id = 'open-lookup'; btn.type = 'button'; btn.textContent = '查訂單';
  const bagBtn = q('#open-bag'); if (bagBtn) bagBtn.before(btn);
  btn.onclick = () => showLookup();

  /* ---------- submit order ---------- */
  const submit = q('#submit-order');
  if (submit) submit.onclick = async () => {
    const status = q('#checkout-status'), vals = ['store-name', 'store-number', 'pickup-name', 'pickup-phone'].map(id => q('#' + id).value.trim());
    const rows = bag.map(r => ({ id: r.option, qty: r.quantity, acc: r.accessory || '' }));
    if (!rows.length) return;
    const last = Number(sessionStorage.getItem('chief-last-submit') || 0);
    if (Date.now() - last < 20000) { status.textContent = '請稍候幾秒再送出。'; return; }
    submit.disabled = true; status.textContent = '送出中…';
    try {
      const addr = (typeof chosenStore !== 'undefined' && chosenStore && chosenStore.address) ? '｜' + chosenStore.address : '';
      const r = await post({
        action: 'create', hp: (q('#hp-field') || {}).value || '',
        name: vals[2], phone: vals[3], store: vals[0] + '（' + vals[1] + '）' + addr,
        total: estimate(checkoutRows()), items: rows
      });
      if (!r.ok) { status.textContent = r.error || '送出失敗，請稍後再試'; submit.disabled = false; return; }
      sessionStorage.setItem('chief-last-submit', String(Date.now()));
      store.set({ id: r.orderId, phone: vals[3] });
      bag = []; save(); renderBag();
      const bd = q('#bag-dialog'); if (bd.open) bd.close();
      loadStock();
      showCreated(r.orderId, vals[3]);
    } catch (err) {
      status.textContent = '網路異常，訂單可能尚未送出。請稍後再試，或複製訂單資料傳到官方 LINE。';
    } finally { submit.disabled = false; }
  };

  loadStock();
  const bagOpen = window.openBag; // refresh stock whenever the list is opened
  if (typeof bagOpen === 'function') window.openBag = function () { loadStock(); return bagOpen.apply(this, arguments); };
})();
