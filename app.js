'use strict';
const data=window.CATALOG, core=window.ShopCore, $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lineProfile='https://page.line.me/230ztbvb';
function productInquiry(g,p){
  const message=`您好，我想詢問鑰匙套。\n款式：${g.name}\n系列：${p.series}\n想確認是否適用，我會附上原鑰匙正反面照片。`;
  return message;
}
const categories={all:'全部',europe:'歐系',japan:'日系',korea:'韓系',usa:'美系',motorcycle:'機車',other:'其他'};
const arrow='<svg class="arrow-icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 16 16 4M4 4h12v12"/></svg>';
const storageKey='chief-private-shortlist-v2', drafts=new Map();
let lastRemoved=null;
let category='all',limit=24,bag=[],current=null,option=null,editing=-1,storageFailed=false;
try { bag=core.cleanBag(data,JSON.parse(localStorage.getItem(storageKey)||localStorage.getItem('chief-private-shortlist-v1')||'[]')); } catch { storageFailed=true; }
function save(){
  try{localStorage.setItem(storageKey,JSON.stringify(bag));storageFailed=false;}catch{storageFailed=true;}
  $('#bag-count').textContent=bag.reduce((n,x)=>n+x.quantity,0);
  $('#open-bag').setAttribute('aria-label',`查看選款清單，共 ${bag.reduce((n,x)=>n+x.quantity,0)} 件`);
  $('#storage-status').hidden=!storageFailed;
  $('#storage-status').textContent='此瀏覽器無法儲存清單。選款只保留到本次頁面關閉，請先記下需要的款式。';
}
function toast(message){
  const node=$('#toast');node.textContent=message;node.classList.add('visible');
  clearTimeout(toast.timer);toast.timer=setTimeout(()=>node.classList.remove('visible'),3500);
}
function filters(){return {category,brand:$('#brand').value,query:$('#search').value};}
function brands(){
  const previous=$('#brand').value, values=[...new Set(data.filter(g=>category==='all'||g.category===category).map(g=>g.brand))].sort();
  $('#brand').innerHTML='<option value="">所有品牌</option>'+values.map(b=>`<option value="${esc(b)}">${esc(core.brandLabel(b))}</option>`).join('');
  $('#brand').value=values.includes(previous)?previous:'';
}
function render(){
  const state=filters(),items=core.filter(data,state);
  $('#result-count').textContent=`${items.length} 組選款 · 已顯示 ${Math.min(limit,items.length)} 組`;
  document.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.category===category));
  const active=[['category',category==='all'?'':categories[category]],['brand',state.brand&&core.brandLabel(state.brand)],['query',state.query.trim()]];
  $('#active-filters').innerHTML=active.filter(([,v])=>v).map(([k,v])=>`<button data-filter="${k}" aria-label="移除篩選：${esc(v)}">${esc(v)} <span aria-hidden="true">×</span></button>`).join('');
  $('#active-filters').hidden=!active.some(([,v])=>v);
  $('#reset').hidden=!active.some(([,v])=>v);
  $('#grid').innerHTML=items.slice(0,limit).map(g=>`<button class="card" data-product="${g.id}" aria-label="查看 ${esc(g.name)} 的圖片款式"><div class="card-photo">${g.keyImage?`<img src="${g.keyImage}" alt="${esc(g.name)} 原鑰匙比對照片" loading="lazy">`:'<p class="empty">原鑰匙圖片待確認</p>'}<span aria-hidden="true">${arrow}</span></div><p class="brand">${esc(core.brandLabel(g.brand))} / 原鑰匙</p><h3>${esc(g.name)}</h3><div class="tags">${g.tags.map(t=>`<span>${esc(t)}</span>`).join('')}</div><p class="meta">${[...new Set(g.options.map(p=>p.series))].map(esc).join(' · ')}</p><p class="price"><strong>${esc(core.cardPriceLabel(g.options))}</strong> <span class="meta">含環原價 · 含運 · 供貨待確認</span></p></button>`).join('')||'<div class="empty"><span class="eyebrow">NO MATCH YET</span><h3>換個條件，再找找。</h3><p>目前沒有符合所有條件的款式。<br>可以移除上方篩選，或試試品牌與按鍵數。</p><button class="outline" id="empty-reset">清除篩選，查看全部款式</button><p><a class="line-link" href="'+lineProfile+'">用官方 LINE 詢問</a></p></div>';
  $('#load-more').hidden=items.length<=limit;
  if($('#empty-reset'))$('#empty-reset').onclick=reset;
}
function reset(){category='all';$('#search').value=$('#brand').value='';brands();limit=24;render();$('#search').focus({preventScroll:true});}
$('#categories').innerHTML=Object.entries(categories).map(([k,v])=>`<button data-category="${k}" aria-pressed="${k==='all'}">${v}</button>`).join('');
for(const id of ['search','brand'])$('#'+id).addEventListener(id==='search'?'input':'change',()=>{limit=24;render();});
$('#categories').onclick=e=>{const b=e.target.closest('[data-category]');if(!b)return;category=b.dataset.category;brands();limit=24;render();};
$('#active-filters').onclick=e=>{const b=e.target.closest('[data-filter]');if(!b)return;const name=b.dataset.filter;if(name==='category'){category='all';brands();}else $('#'+(name==='query'?'search':name)).value='';limit=24;render();$('#reset').hidden?$('#search').focus():$('#reset').focus();};
$('#reset').onclick=reset;
$('#load-more').onclick=()=>{const old=limit;limit+=24;render();$('#grid').children[old]?.focus({preventScroll:true});};
function show(dialog){
  if(!dialog.open)dialog.showModal();
  dialog.appendChild($('#toast'));document.body.classList.add('modal-open');dialog.scrollTop=0;
  dialog.querySelector('[data-close]').focus({preventScroll:true});
}
for(const dialog of document.querySelectorAll('dialog')){
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{if(!document.querySelector('dialog[open]')){document.body.classList.remove('modal-open');document.body.appendChild($('#toast'));}else document.querySelector('dialog[open]').appendChild($('#toast'));});
  dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();});
}
$('#grid').onclick=e=>{const b=e.target.closest('[data-product]');if(b)openProduct(b.dataset.product);};
function draft(){if(!drafts.has(current.id))drafts.set(current.id,{option:null,accessory:'',quantity:1});return drafts.get(current.id);}
function openProduct(id,rowIndex=-1){
  current=data.find(g=>g.id===id);editing=rowIndex;const d=draft();
  if(editing>=0){const row=bag[editing];d.option=row.option;d.quantity=row.quantity;d.accessory=core.accessory(row.accessory);}
  const saved=current.options.find(p=>p.id===d.option);
  option=saved||current.options[0];
  renderProduct();show($('#product-dialog'));
}
const keyPhoto=g=>g.keyOriginal||g.keyImage;
function photoLabel(p){return `${p.series} · ${p.imageColor?'照片顏色：'+p.imageColor:'圖片款式'}`;}
function photoStatus(){
  const node=$('#photo-status');if(!node)return;
  if($('#main-photo').src.endsWith(keyPhoto(current))){node.textContent='原鑰匙外形比對，非皮套配色預覽。';return;}
  const shown=current.options.find(p=>$('#main-photo').src.endsWith(p.image));
  if(!shown){node.textContent='';return;}
  node.textContent=shown.id!==option.id?'正在比較其他款式照片，目前選款不變。':'款式與顏色依這張圖片，不另選色。';
}
function renderProduct(){
  const g=current, initial=option.image||keyPhoto(g), label=option.image?photoLabel(option):'原鑰匙比對照片';
  $('#product-content').innerHTML=`<div class="product-layout"><div class="gallery"><span class="eyebrow">COMPARE THE SHAPE</span><button type="button" id="zoom-photo" class="photo-stage" aria-label="點擊放大商品圖片"><img id="main-photo" class="main-photo" src="${initial}" alt="${esc(g.name+' '+label)}"><span class="zoom-hint">點擊放大 ＋</span></button><div class="photo-tools"><p id="photo-label" class="photo-label">${esc(label)}</p><a id="open-photo" class="text-link" href="${initial}" target="_blank" rel="noopener">查看原圖 ↗</a></div><p id="photo-quality" class="photo-quality"></p><div class="gallery-tabs">${g.keyImage?`<button data-image="${keyPhoto(g)}" data-label="原鑰匙比對照片" aria-pressed="true"><img src="${g.keyImage}" alt="">原鑰匙</button>`:''}${g.options.filter(p=>p.image).map(p=>`<button data-photo-option="${p.id}" data-image="${p.image}" data-label="${esc(photoLabel(p))}" aria-pressed="false"><img src="${p.thumbnail||p.image}" alt="">${esc(p.series)}${p.imageColor?'<small>'+esc(p.imageColor)+'實拍</small>':''}</button>`).join('')}</div><p id="photo-status" class="photo-status" role="status"></p><p class="fineprint">點選皮套縮圖即可選擇該款；原鑰匙照片僅供外形比對。<br>每款僅提供圖片所示配色，不另選色。</p></div><div class="detail"><span class="eyebrow">${esc(core.brandLabel(g.brand))} / KEY COVER</span><h2 id="product-title">${esc(g.name)}</h2><div class="tags">${g.tags.map(t=>`<span>${esc(t)}</span>`).join('')}</div><p class="availability"><strong id="selected-price" aria-live="polite"></strong> <span>／ 供貨待確認</span></p><p class="fineprint">鑰匙環含在原價；選皮繩每件加 NT$50（不另附環）。含盒裝及台灣本島超商運費。</p><fieldset><legend>01 / 選擇圖片款式</legend><div class="choices" id="option-choices">${g.options.map(p=>`<button data-option="${p.id}" aria-pressed="${p.id===option.id}">${esc(p.series)}</button>`).join('')}</div></fieldset><p id="selection-label" class="selection-label" aria-live="polite"></p><fieldset id="accessory-choices" class="accessory-options"><legend>02 / 配件二選一</legend><div class="accessory-grid"><button type="button" id="accessory-ring" class="accessory-card" data-accessory="ring" aria-pressed="${draft().accessory==='ring'}"><img src="media/accessory-ring-excel.webp" alt="銀白色馬蹄款鑰匙環" width="560" height="560"><span><strong>鑰匙環</strong><small>含在原價</small></span></button><button type="button" id="accessory-strap" class="accessory-card" data-accessory="strap" aria-pressed="${draft().accessory==='strap'}"><img src="media/accessory-strap-excel.webp" alt="白色鑽扣皮繩" width="560" height="560"><span><strong>皮繩</strong><small>每件＋NT$50</small></span></button></div><select id="pick-accessory" hidden aria-hidden="true"><option value="">未選</option><option value="ring"${draft().accessory==='ring'?' selected':''}>鑰匙環</option><option value="strap"${draft().accessory==='strap'?' selected':''}>皮繩</option></select><p class="fineprint">皮繩照片為白色款示意。</p></fieldset><p class="fineprint">同一款皮套想搭不同配件，可分兩次加入。</p><label class="quantity-label" for="quantity">03 / 預計數量</label><input id="quantity" type="number" inputmode="numeric" min="1" max="99" step="1" value="${esc(draft().quantity)}"><p class="notice">請核對原鑰匙的尺寸、輪廓與按鍵配置。${esc(g.fitNote)} 圖片相似不代表適用；各系列開孔仍需確認。<br><a class="line-link" id="product-line" href="${lineProfile}">不確定？用 LINE 詢問</a> <button type="button" class="text-link" id="copy-product-inquiry">複製詢問內容</button><br><small>若未開啟聊天室，請在 LINE 搜尋 @carkeyhelp。</small></p><p id="product-error" class="form-error" role="alert" hidden></p><button class="primary" id="add">${editing>=0?'儲存選款變更':'加入選款清單'} <span>＋</span></button><div id="added-confirmation" class="added-confirmation" hidden><p id="added-message" role="status"></p><div><button class="outline" id="view-bag">查看清單</button><button class="text-link" id="continue">繼續挑選</button></div></div><p class="fineprint">選款只儲存在目前瀏覽器。可在清單整理門市資料，實際供貨與付款須經官方 LINE 確認。</p></div></div>`;
  renderSelection();setPhoto(initial,label);$('#zoom-photo').onclick=openZoom;
  $('#pick-accessory').value=draft().accessory;
  $('#pick-accessory').onchange=()=>{draft().accessory=core.accessory($('#pick-accessory').value);document.querySelectorAll('[data-accessory]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.accessory===draft().accessory));renderSelection();clearFeedback();};
  $('#accessory-choices').onclick=e=>{const b=e.target.closest('[data-accessory]');if(!b||!core.accessory(b.dataset.accessory))return;$('#pick-accessory').value=b.dataset.accessory;$('#pick-accessory').onchange();};
  $('#quantity').oninput=()=>{draft().quantity=$('#quantity').value;clearFeedback();};
  $('#option-choices').onclick=e=>{const b=e.target.closest('[data-option]');if(!b)return;option=current.options.find(p=>p.id===b.dataset.option);draft().option=option.id;document.querySelectorAll('[data-option]').forEach(x=>x.setAttribute('aria-pressed',x===b));renderSelection();clearFeedback();if(option.image)setPhoto(option.image,photoLabel(option));};
  $('.gallery-tabs').onclick=e=>{const b=e.target.closest('[data-image]');if(!b)return;if(b.dataset.photoOption){option=current.options.find(p=>p.id===b.dataset.photoOption);draft().option=option.id;document.querySelectorAll('[data-option]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.option===option.id));renderSelection();clearFeedback();}setPhoto(b.dataset.image,b.dataset.label);};
  $('#copy-product-inquiry').onclick=async()=>{
    const message=productInquiry(current,option);
    try { await navigator.clipboard.writeText(message); toast('已複製款式。開啟官方 LINE 後可貼上。'); }
    catch { toast('無法複製。請在 LINE 搜尋 @carkeyhelp，並傳送款式名稱或截圖。'); }
  };
  $('#view-bag').onclick=openBag;
  $('#continue').onclick=()=>$('#product-dialog').close();
  $('#add').onclick=addSelection;
}
function clearFeedback(){$('#added-confirmation').hidden=true;$('#product-error').hidden=true;}
function productError(message,target){$('#product-error').textContent=message;$('#product-error').hidden=false;target?.focus();}
function addSelection(){
  const quantity=Number($('#quantity').value), accessory=core.accessory($('#pick-accessory').value);
  if(!accessory){productError('請選擇鑰匙環或皮繩。',$('#accessory-ring'));return;}
  const row={group:current.id,option:option.id,accessory,quantity};
  const result=core.put(bag,row,editing);
  if(result.error){productError(result.error,$('#quantity'));return;}
  const wasEditing=editing>=0;bag=result.bag;save();editing=-1;draft().option=option.id;draft().quantity=quantity;draft().accessory=accessory;
  $('#product-error').hidden=true;$('#added-message').textContent=`${wasEditing?'已更新':'已加入'}：${current.name} · ${option.series} · ${core.accessoryLabel(accessory)} · ${quantity} 件。${storageFailed?'此瀏覽器無法儲存，關閉頁面後清單將遺失。':'尚未下單。'}`;
  $('#added-confirmation').hidden=false;$('#add').textContent='再次加入選款清單 ＋';$('#view-bag').focus({preventScroll:true});$('#added-confirmation').scrollIntoView({block:'nearest',behavior:'auto'});
}
function fitPhoto(){const img=$('#main-photo');if(!img.naturalWidth)return;img.style.maxWidth='100%';$('#photo-quality').textContent=img.naturalWidth<400?`目前顯示圖片為 ${img.naturalWidth} × ${img.naturalHeight} 像素；按鍵與材質細節仍以實物確認。`:`圖片 ${img.naturalWidth} × ${img.naturalHeight} 像素。點擊可手動放大，或開啟原圖。`;}
function setPhoto(src,label){$('#main-photo').onload=fitPhoto;$('#main-photo').src=src;$('#open-photo').href=src;$('#photo-quality').textContent='';fitPhoto();$('#main-photo').alt=current.name+' '+label;$('#photo-label').textContent=label;document.querySelectorAll('[data-image]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.image===src));photoStatus();}
function renderSelection(){
  $('#selected-price').textContent=core.priceLabel(option.series,draft().accessory);
  $('#selection-label').textContent=`目前選擇：${option.series}${option.imageColor?' · '+option.imageColor:''} · 依圖片款式，不另選色`;
}
function renderBag(){
  $('#bag-items').innerHTML=bag.map((row,i)=>{const {group:g,option:p}=core.resolve(data,row);return `<div class="bag-row"><img src="${p.thumbnail||p.image||g.keyImage}" alt="${esc(g.name)} ${esc(photoLabel(p))}"><div><h3>${esc(g.name)}</h3><p>${esc(p.series)} · ${esc(core.accessoryLabel(row.accessory)||'尚未選配件')}</p><p class="fineprint">${p.imageColor?'照片顏色：'+esc(p.imageColor):'顏色依圖片款式'}<br>${esc(core.priceLabel(p.series,row.accessory))} ／ 供貨待確認</p><div class="bag-actions"><label>數量 <input type="number" inputmode="numeric" min="1" max="99" step="1" value="${row.quantity}" data-quantity="${i}" aria-label="${esc(g.name+' '+p.series)} 的數量"></label><button data-edit="${i}">編輯選款</button><button data-remove="${i}" aria-label="移除 ${esc(g.name+' '+p.series)}">移除</button></div></div></div>`;}).join('')||'<div class="empty"><h3>喜歡的款式，先放這裡。</h3><p>清單還是空的。從原鑰匙照片開始，<br>慢慢找到適合的圖片款式。</p><button class="outline" id="browse">開始選款</button></div>';
  $('#clear-bag').hidden=!bag.length;
  renderCheckoutEntry();
  if($('#browse'))$('#browse').onclick=()=>{$('#bag-dialog').close();$('#collection').scrollIntoView();$('#search').focus({preventScroll:true});};
}
function openBag(){if($('#product-dialog').open)$('#product-dialog').close();checkoutScreen('bag');renderBag();show($('#bag-dialog'));}
$('#open-bag').onclick=openBag;
$('#bag-items').onchange=e=>{
  const input=e.target.closest('[data-quantity]');if(!input)return;const i=Number(input.dataset.quantity),value=Number(input.value);
  if(!core.validQuantity(value)){input.value=bag[i].quantity;toast('數量須為 1 至 99 的整數，已還原原數量。');return;}
  bag[i].quantity=value;save();renderCheckoutEntry();toast('已更新數量，尚未下單。');
};
$('#bag-items').onclick=e=>{
  const remove=e.target.closest('[data-remove]'),edit=e.target.closest('[data-edit]');
  if(remove){const i=Number(remove.dataset.remove);bag.splice(i,1);save();renderBag();const next=$(`[data-remove="${Math.min(i,bag.length-1)}"]`)||$('#browse');next?.focus({preventScroll:true});toast('已移除選款。');}
  if(edit){const i=Number(edit.dataset.edit);$('#bag-dialog').close();openProduct(bag[i].group,i);}
};
$('#clear-bag').onclick=()=>{lastRemoved=bag.map(r=>({...r}));bag=[];save();renderBag();$('#undo-clear').hidden=false;$('#undo-clear').focus({preventScroll:true});toast('已清空。可按「復原清單」取消這次清空。');};
$('#undo-clear').onclick=()=>{if(lastRemoved){bag=core.cleanBag(data,[...lastRemoved,...bag]);lastRemoved=null;save();renderBag();}$('#undo-clear').hidden=true;$('#clear-bag').focus({preventScroll:true});toast('已復原選款清單。');};


const mainlandCities=['基隆市','台北市','新北市','桃園市','新竹市','新竹縣','苗栗縣','台中市','彰化縣','南投縣','雲林縣','嘉義市','嘉義縣','台南市','高雄市','屏東縣','宜蘭縣','花蓮縣','台東縣'];
function pickupDistrict(address){
  const area=address.slice(3);
  return area.match(/^(平鎮區|前鎮區|左鎮區|新市區|[^\d\s]{1,5}?[鄉鎮市區])/)?.[1]||'';
}
const pickupStores=(window.CHIEF_PICKUP_STORES||[]).map(([id,name,address])=>({id,name,address,city:address.slice(0,3),district:pickupDistrict(address)}));
const districtSets=new Map(mainlandCities.map(city=>[city,new Set()]));
for(const s of pickupStores)if(s.district)districtSets.get(s.city)?.add(s.district);
function renderDistricts(city){
  const control=$('#store-district'), districts=[...districtSets.get(city)||[]].sort((a,b)=>a.localeCompare(b,'zh-Hant-TW'));
  control.innerHTML='<option value="">'+(city?'所有鄉鎮市區':'請先選縣市')+'</option>'+districts.map(d=>`<option value="${esc(d)}">${esc(d)}</option>`).join('');
  control.value='';
  control.disabled=!city;
}
const pickupById=new Map(pickupStores.map(s=>[s.id,s]));
const storeKey=v=>String(v).normalize('NFKC').replace(/臺/g,'台').toLowerCase().trim();
let chosenStore=null,manualPickup=false,storeLimit=12;
$('#store-city').innerHTML='<option value="">所有縣市</option>'+mainlandCities.map(city=>`<option value="${city}">${city}</option>`).join('');
function findPickup(city,query,district){
  const terms=storeKey(query).split(/\s+/).filter(Boolean);
  if(!city&&!terms.length)return [];
  return pickupStores.filter(s=>(!city||s.city===city)&&(!district||s.district===district)&&terms.every(term=>[s.id,s.name,s.address].some(v=>storeKey(v).includes(term))));
}
function renderPickup(){
  const city=$('#store-city').value,query=$('#store-query').value.trim();
  const rows=findPickup(city,query,$('#store-district').value);
  $('#store-results').innerHTML=rows.slice(0,storeLimit).map(s=>`<button type="button" class="store-result" data-store-id="${esc(s.id)}"><strong>${esc(s.name)}門市</strong> · ${esc(s.id)}<small>${esc(s.address)}</small></button>`).join('');
  $('#more-stores').hidden=rows.length<=storeLimit;
  $('#store-status').textContent=rows.length?`找到 ${rows.length} 間門市，請點選一間。`:city||query?'找不到符合的門市，試試店名或路名。':'請選縣市，或輸入店名、路名或店號。';
}
function manualMode(on){
  manualPickup=on;
  $('#manual-fields').hidden=!on;
  for(const id of ['store-name','store-number']){$('#'+id).disabled=!on;$('#'+id).required=on;}
}
function selectPickup(id){
  const store=pickupById.get(id);
  if(!store)return;
  chosenStore=store;
  manualMode(false);
  $('#store-name').value=store.name;
  $('#store-number').value=store.id;
  $('#store-selected').textContent=`已選：${store.name}門市（${store.id}）｜${store.address}`;
  $('#store-selected').hidden=false;
}
$('#store-city').onchange=()=>{renderDistricts($('#store-city').value);storeLimit=12;renderPickup();};
$('#store-district').onchange=$('#store-query').oninput=()=>{storeLimit=12;renderPickup();};
$('#more-stores').onclick=()=>{storeLimit+=12;renderPickup();};
$('#store-results').onclick=e=>{const button=e.target.closest('[data-store-id]');if(button)selectPickup(button.dataset.storeId);};
$('#manual-store').onclick=()=>{chosenStore=null;manualMode(true);$('#store-selected').hidden=true;$('#store-name').value='';$('#store-number').value='';$('#store-name').focus();};
const checkoutInputs=['store-name','store-number','pickup-name','pickup-phone'];
const money=n=>'NT$'+n.toLocaleString('en-US');
function checkoutRows(){
  return bag.map(row=>{const {group,option}=core.resolve(data,row);return {name:group.name,series:option.series,accessory:core.accessoryLabel(row.accessory),surcharge:core.accessorySurcharge(row.accessory),quantity:row.quantity,unit:core.priceAmount(option.series,row.accessory)};});
}
function estimate(rows){return rows.every(row=>Number.isFinite(row.unit))?rows.reduce((total,row)=>total+row.unit*row.quantity,0):null;}
function estimateLabel(rows){const total=estimate(rows);return total===null?'待官方 LINE 確認':money(total);}
function renderCheckoutEntry(){
  $('#checkout-entry').hidden=!bag.length;
  $('#bag-total').textContent=estimateLabel(checkoutRows());
}
function checkoutScreen(step){
  $('#bag-view').hidden=step!=='bag';
  $('#checkout-view').hidden=step==='bag';
  $('#checkout-delivery').hidden=step!=='delivery';
  $('#checkout-payment').hidden=step!=='payment';
  $('#bag-dialog').setAttribute('aria-labelledby',step==='payment'?'payment-title':step==='delivery'?'checkout-title':'bag-title');
}
function checkoutDraft(rows,[store,number,name,phone],address){
  const lines=rows.map(row=>`・${row.name}｜${row.series} × ${row.quantity}（配件：${row.accessory}${row.surcharge?'，每件加 NT$'+row.surcharge:''}）`);
  return ['您好，我想確認以下鑰匙套的供貨與轉帳資訊。',...lines,`預估總額：${estimateLabel(rows)}（以店家確認為準）`,`7-ELEVEN 取貨門市：${store}（${number}）`,...(address?[`門市地址：${address}`]:[]),`取件人：${name}`,`手機：${phone}`,'請先確認款式、供貨、金額及轉帳方式，謝謝。'].join('\n');
}
function clearCheckout(){
  chosenStore=null;manualMode(false);storeLimit=12;
  $('#store-city').value='';renderDistricts('');$('#store-query').value='';$('#store-fallback').open=false;
  $('#store-selected').hidden=true;$('#store-selected').textContent='';renderPickup();
  for(const id of checkoutInputs)$('#'+id).value='';
  $('#checkout-draft').value='';
  $('#checkout-store').textContent='';
  $('#checkout-status').textContent='';
}
function focusCheckout(id,step){
  checkoutScreen(step);
  $('#bag-dialog').scrollTop=0;
  $('#'+id).focus({preventScroll:true});
}
$('#open-checkout').onclick=()=>{if(!bag.length)return;if(bag.some(row=>!core.accessory(row.accessory))){toast('請先編輯清單，為每件皮套選一款配件。');$('[data-edit]')?.focus();return;}focusCheckout('checkout-title','delivery');};
$('#back-bag').onclick=()=>focusCheckout('open-checkout','bag');
$('#edit-delivery').onclick=()=>focusCheckout('checkout-title','delivery');
$('#bag-dialog').addEventListener('close',()=>{clearCheckout();checkoutScreen('bag');});
$('#checkout-form').onsubmit=e=>{
  e.preventDefault();
  if(!bag.length)return;
  if(!chosenStore&&!manualPickup){toast('請先選擇一間取貨門市。');$('#store-query').focus();return;}
  const fields=checkoutInputs.map(id=>$('#'+id).value.trim().replace(/[\r\n]+/g,' '));
  if(!core.validPickupName(fields[2])){toast('請輸入與取件證件相符的姓名，不能只填數字或符號。');$('#pickup-name').focus();return;}
  if(!fields[0]||!/^\d{6}$/.test(fields[1])||!/^09\d{8}$/.test(fields[3])){
    toast('請確認門市名稱、6 碼店號、取件姓名和手機。');
    return;
  }
  const rows=checkoutRows();
  const address=chosenStore?.address;
  $('#checkout-store').textContent=`${fields[0]}（${fields[1]}）${address?'｜'+address:''}`;
  $('#checkout-estimate').textContent=estimateLabel(rows);
  $('#checkout-draft').value=checkoutDraft(rows,fields,address);
  $('#checkout-status').textContent='';
  focusCheckout('payment-title','payment');
};
$('#checkout-copy').onclick=async()=>{
  const field=$('#checkout-draft');
  if(!field.value)return;
  try{
    await navigator.clipboard.writeText(field.value);
    $('#checkout-status').textContent='已複製。請前往官方 LINE，貼上並送出以確認訂單。';
  }catch{
    field.focus();field.select();
    $('#checkout-status').textContent='請手動複製反白的資料，再貼到官方 LINE。';
  }
};

brands();save();render();

// Zoom changes viewing size only: no image reconstruction or product changes.
let zoomLevel=100,zoomBase=1,pan=null;
function applyZoom(value){
  zoomLevel=Math.max(100,Math.min(400,Math.round(Number(value)/25)*25||100));
  $('#zoom-range').value=zoomLevel;$('#zoom-value').textContent=zoomLevel+'%';
  $('#zoom-image').style.width=Math.round(zoomBase*zoomLevel/100)+'px';
  $('#zoom-out').disabled=zoomLevel===100;$('#zoom-in').disabled=zoomLevel===400;
}
function fitZoom(){
  const img=$('#zoom-image'),v=$('#zoom-viewport');if(!img.naturalWidth)return;
  zoomBase=Math.max(1,Math.min(v.clientWidth-32,(v.clientHeight-32)*img.naturalWidth/img.naturalHeight));
  applyZoom(100);v.scrollLeft=0;v.scrollTop=0;
  $('#zoom-note').textContent='100%為適合視窗。按＋或拖曳滑桿放大；放大後可拖動圖片，手機可滑動查看。'+` 圖片 ${img.naturalWidth} × ${img.naturalHeight} 像素，超過原始尺寸不會增加細節。`;
}
function openZoom(){
  const src=$('#main-photo');$('#zoom-caption').textContent=src.alt;
  const img=$('#zoom-image');img.onload=fitZoom;img.alt=src.alt;img.src=src.src;
  show($('#zoom-dialog'));fitZoom();
}
$('#zoom-in').onclick=()=>applyZoom(zoomLevel+25);
$('#zoom-out').onclick=()=>applyZoom(zoomLevel-25);
$('#zoom-range').oninput=e=>applyZoom(e.target.value);
$('#zoom-reset').onclick=fitZoom;
$('#close-zoom').onclick=()=>$('#zoom-dialog').close();
$('#zoom-dialog').addEventListener('close',()=>{pan=null;$('#zoom-photo')?.focus({preventScroll:true});});
$('#zoom-viewport').addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0||zoomLevel===100)return;const v=$('#zoom-viewport');pan={x:e.clientX,y:e.clientY,left:v.scrollLeft,top:v.scrollTop};v.setPointerCapture(e.pointerId);});
$('#zoom-viewport').addEventListener('pointermove',e=>{if(!pan)return;const v=$('#zoom-viewport');v.scrollLeft=pan.left-(e.clientX-pan.x);v.scrollTop=pan.top-(e.clientY-pan.y);});
for(const type of ['pointerup','pointercancel','lostpointercapture'])$('#zoom-viewport').addEventListener(type,()=>{pan=null;});
