/* Shared, side-effect-free catalog and shortlist rules. */
(function (root) {
  'use strict';
  const aliases = {Audi:'奧迪 奥迪',BMW:'寶馬 宝马',Citroën:'雪鐵龍 雪铁龙 Citroen',Fiat:'飛雅特 菲亞特 菲亚特',Ford:'福特',Foton:'福田',Honda:'本田',Hyundai:'現代 现代',Infiniti:'英菲尼迪 無限',Jaguar:'捷豹',Kia:'起亞 起亚', 'Land Rover':'路虎 荒原路華',Lexus:'凌志 雷克薩斯 雷克萨斯',Maserati:'瑪莎拉蒂 玛莎拉蒂',Mazda:'馬自達 马自达','賓士':'Mercedes Benz 奔馳 奔驰',Mitsubishi:'三菱',Nissan:'日產 日产',Peugeot:'寶獅 標緻 标致',Piaggio:'比雅久 偉士牌 Vespa',Porsche:'保時捷 保时捷',Renault:'雷諾 雷诺','Škoda':'Skoda 斯柯達 斯柯达',Subaru:'速霸陸 斯巴魯 斯巴鲁',Suzuki:'鈴木 铃木',Tesla:'特斯拉',Toyota:'豐田 丰田',Volkswagen:'福斯 大眾 大众 VW',Volvo:'富豪 沃爾沃 沃尔沃',Yamaha:'山葉 雅馬哈 雅马哈'};
  const labelAliases={Audi:'奧迪',BMW:'寶馬',Toyota:'豐田',Honda:'本田',Nissan:'日產',Lexus:'凌志',Volkswagen:'福斯',Yamaha:'山葉',Mazda:'馬自達','賓士':'Mercedes-Benz',Porsche:'保時捷',Tesla:'特斯拉',Hyundai:'現代',Kia:'起亞',Ford:'福特',Mitsubishi:'三菱',Suzuki:'鈴木',Subaru:'速霸陸',Volvo:'富豪'};
  const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[\s｜・\-]/g,'');
  const brandLabel = brand => labelAliases[brand] ? `${brand} · ${labelAliases[brand]}` : brand;
  function filter(data, {category='all',brand='',series='',query=''}={}) {
    const terms=query.trim().split(/\s+/).filter(Boolean).map(normalize);
    return data.filter(g=>(category==='all'||g.category===category)&&(!brand||g.brand===brand)&&(!series||g.options.some(p=>p.series===series))&&terms.every(t=>normalize([g.name,g.brand,aliases[g.brand]||'',...g.tags,...g.options.flatMap(p=>[p.series,p.imageColor||''])].join(' ')).includes(t)));
  }
  const accessory=value=>value==='ring'||value==='strap'?value:'';
  const accessoryLabel=value=>({ring:'鑰匙環',strap:'皮繩'})[accessory(value)]||'';
  const validPickupName=value=>typeof value==='string'&&/[\p{L}]/u.test(value.normalize('NFKC'));
  const same = (a,b) => a.group===b.group&&a.option===b.option&&accessory(a.accessory)===accessory(b.accessory);
  function resolve(data,row) {
    if(!row || typeof row!=='object') return null;
    const group=data.find(g=>g.id===row.group), option=group?.options.find(p=>p.id===row.option);
    return option ? {group,option}:null;
  }
  const validQuantity=q=>Number.isInteger(q)&&q>=1&&q<=99;
  function cleanBag(data, saved) {
    if(!Array.isArray(saved))return [];
    const result=[];
    for(const row of saved){
      if(!resolve(data,row)||!validQuantity(row.quantity))continue;
      const match=result.find(x=>same(x,row));
      if(match)match.quantity=Math.min(99,match.quantity+row.quantity);
      else result.push({group:row.group,option:row.option,quantity:row.quantity,...(accessory(row.accessory)?{accessory:accessory(row.accessory)}:{})});
    }
    return result;
  }
  function put(bag,row,editing=-1) {
    if(!validQuantity(row.quantity))return {error:'請輸入 1 至 99 的整數數量'};
    const next=bag.filter((_,i)=>i!==editing).map(x=>({...x})), match=next.find(x=>same(x,row));
    if(match&&match.quantity+row.quantity>99)return {error:'同一選項最多可記錄 99 件，請調整數量'};
    if(match)match.quantity+=row.quantity;else next.splice(editing<0?next.length:Math.min(editing,next.length),0,{...row});
    return {bag:next};
  }
  const prices=new Map([['銀邊',549],['水晶屏',599],['側鑽款',599],['黑白漸變',599]]);
  const accessorySurcharge=value=>accessory(value)==='strap'?50:0;
  const priceAmount=(series,option)=>prices.has(series)?prices.get(series)+accessorySurcharge(option):undefined;
  const priceLabel=(series,option)=>prices.has(series)?'NT$'+priceAmount(series,option)+' / 件':'價格請洽詢';
  function cardPriceLabel(options, series=''){
    const selected=options.filter(p=>!series||p.series===series);
    const amounts=selected.map(p=>prices.get(p.series));
    if(!amounts.length||amounts.some(p=>p===undefined))return '價格請洽詢';
    const min=Math.min(...amounts),max=Math.max(...amounts);
    return min===max?'NT$'+min:'NT$'+min+'–'+max;
  }
  const api={accessorySurcharge,accessory,accessoryLabel,validPickupName,cardPriceLabel,priceLabel,priceAmount,aliases,normalize,brandLabel,filter,same,resolve,validQuantity,cleanBag,put};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ShopCore=api;
})(typeof window!=='undefined'?window:globalThis);
