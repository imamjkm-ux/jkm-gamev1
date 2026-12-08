/* =========================================================
   JKM Adventure — features.js
   Tahap A: ekonomi, shop, koleksi karakter, dan item pendukung.
   Modul ini terpisah dari fisika/gameplay inti.
   ========================================================= */
(() => {
  'use strict';

  const KEY = 'jkm_meta_v1';
  const $ = id => document.getElementById(id);
  const CATALOG = [
    {id:'skin_ember', type:'skin', name:'Ember Knight', icon:'🔥', desc:'Warna merah menyala.', gold:180, diamond:0, filter:'hue-rotate(325deg) saturate(1.5)'},
    {id:'skin_ocean', type:'skin', name:'Ocean Hero', icon:'🌊', desc:'Nuansa biru lautan.', gold:180, diamond:0, filter:'hue-rotate(150deg) saturate(1.4)'},
    {id:'skin_shadow', type:'skin', name:'Shadow Ninja', icon:'🥷', desc:'Tampilan gelap misterius.', gold:0, diamond:4, filter:'grayscale(.8) brightness(.72)'},
    {id:'skin_sun', type:'skin', name:'Golden Star', icon:'⭐', desc:'Kilau emas untuk petualang.', gold:350, diamond:0, filter:'sepia(.8) saturate(1.8)'},
    {id:'skin_mint', type:'skin', name:'Mint Legend', icon:'🍃', desc:'Warna hijau segar.', gold:0, diamond:6, filter:'hue-rotate(75deg) saturate(1.3)'},
    {id:'fx_aqua', type:'effect', name:'Aqua Aura', icon:'💠', desc:'Aura biru di sekitar karakter.', gold:120, diamond:0, color:'#55d9ff'},
    {id:'fx_flame', type:'effect', name:'Flame Aura', icon:'🔥', desc:'Aura merah-oranye.', gold:220, diamond:0, color:'#ff7043'},
    {id:'fx_nature', type:'effect', name:'Nature Aura', icon:'🌿', desc:'Aura hijau alami.', gold:180, diamond:0, color:'#78e08f'},
    {id:'fx_purple', type:'effect', name:'Galaxy Aura', icon:'🌌', desc:'Aura ungu kosmik.', gold:0, diamond:3, color:'#bd8cff'},
    {id:'fx_gold', type:'effect', name:'Golden Aura', icon:'✨', desc:'Aura emas langka.', gold:0, diamond:5, color:'#ffd166'},
    {id:'pet_fox', type:'pet', name:'Fire Fox', icon:'🦊', desc:'Teman kecil berwarna jingga.', gold:250, diamond:0, color:'#ff914d'},
    {id:'pet_slime', type:'pet', name:'Mini Slime', icon:'🟢', desc:'Slime kecil yang setia.', gold:300, diamond:0, color:'#63d69a'},
    {id:'pet_star', type:'pet', name:'Star Spirit', icon:'🌟', desc:'Roh bintang yang langka.', gold:0, diamond:7, color:'#ffe27a'},
    {id:'item_magnet', type:'support', name:'Coin Magnet', icon:'🧲', desc:'Koin lebih mudah terjangkau.', gold:220, diamond:0, passive:'magnet'},
    {id:'item_booster', type:'support', name:'Gold Booster', icon:'💰', desc:'Bonus +1 Gold setiap koin.', gold:350, diamond:0, passive:'booster'},
    {id:'item_heart', type:'support', name:'Heart Charm', icon:'❤️', desc:'Mulai level dengan 1 nyawa ekstra.', gold:0, diamond:4, passive:'heart'}
  ];

  const defaults = () => ({
    version:1, gold:0, diamond:0,
    owned:['skin_default'], equipped:{skin:'skin_default',effect:null,pet:null},
    stats:{coins:0, levels:0}, purchases:[], completed:[]
  });

  function validId(id, allowed) { return typeof id === 'string' && allowed.includes(id); }
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      const d = JSON.parse(raw), def = defaults();
      if (!d || typeof d !== 'object' || Array.isArray(d)) return def;
      const ids = CATALOG.map(x => x.id).concat(['skin_default']);
      const owned = Array.isArray(d.owned) ? d.owned.filter(x => validId(x, ids)) : def.owned;
      if (!owned.includes('skin_default')) owned.unshift('skin_default');
      const equipped = d.equipped && typeof d.equipped === 'object' ? d.equipped : {};
      const stats = d.stats && typeof d.stats === 'object' ? d.stats : {};
      return {
        version:1,
        gold:Number.isSafeInteger(d.gold) && d.gold >= 0 ? Math.min(d.gold, 999999999) : 0,
        diamond:Number.isSafeInteger(d.diamond) && d.diamond >= 0 ? Math.min(d.diamond, 999999) : 0,
        owned:[...new Set(owned)],
        equipped:{
          skin:owned.includes(equipped.skin) && (equipped.skin === 'skin_default' || equipped.skin.startsWith('skin_')) ? equipped.skin : 'skin_default',
          effect:owned.includes(equipped.effect) && typeof equipped.effect === 'string' && equipped.effect.startsWith('fx_') ? equipped.effect : null,
          pet:owned.includes(equipped.pet) && typeof equipped.pet === 'string' && equipped.pet.startsWith('pet_') ? equipped.pet : null
        },
        stats:{
          coins:Number.isSafeInteger(stats.coins) && stats.coins >= 0 ? stats.coins : 0,
          levels:Number.isSafeInteger(stats.levels) && stats.levels >= 0 ? stats.levels : 0
        },
        purchases:Array.isArray(d.purchases) ? d.purchases.filter(x => typeof x === 'string' && ids.includes(x)) : [],
        completed:Array.isArray(d.completed) ? d.completed.filter(x => typeof x === 'string' && /^level_\d+$/.test(x)).slice(0,300) : []
      };
    } catch (_) { return defaults(); }
  }

  let data = load(), activeTab = 'all', fromCharacter = false;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (_) { setMessage('Penyimpanan penuh. Kosongkan ruang browser lalu coba lagi.'); } };
  const owned = id => data.owned.includes(id);
  const itemById = id => CATALOG.find(x => x.id === id);
  function refreshWallet() {
    ['menuGold','shopGold'].forEach(id => { const e=$(id); if(e) e.textContent=data.gold.toLocaleString('id-ID'); });
    ['menuDiamond','shopDiamond'].forEach(id => { const e=$(id); if(e) e.textContent=data.diamond.toLocaleString('id-ID'); });
  }
  function setMessage(msg) { const e=$('shopMessage'); if(e) e.textContent=msg; }
  function openShop(tab='all', character=false) {
    fromCharacter = character;
    activeTab = character ? 'skin' : tab;
    document.querySelectorAll('.screen').forEach(x=>x.classList.remove('active'));
    $('shop').classList.add('active');
    $('shopHeading').textContent = character ? 'Character Collection' : 'JKM Shop';
    renderShop(); refreshWallet();
  }
  function back() {
    $('shop').classList.remove('active');
    $('menu').classList.add('active');
  }
  function renderShop() {
    const root=$('shopItems'); if(!root) return;
    root.innerHTML='';
    const list=CATALOG.filter(x=>activeTab==='all'||x.type===activeTab);
    list.forEach(item=>{
      const has=owned(item.id), equipped=Object.values(data.equipped).includes(item.id);
      const card=document.createElement('article'); card.className='shop-card';
      const art=document.createElement('div'); art.className='shop-art'; art.textContent=item.icon;
      const name=document.createElement('strong'); name.textContent=item.name;
      const desc=document.createElement('small'); desc.textContent=item.desc;
      const price=document.createElement('div'); price.className='shop-price';
      price.textContent=item.diamond ? `💎 ${item.diamond}` : `🪙 ${item.gold}`;
      const btn=document.createElement('button'); btn.className='btn';
      if(has && item.type!=='support') {
        btn.textContent=equipped?'Digunakan':'Gunakan';
        btn.disabled=equipped;
        btn.addEventListener('click',()=>equip(item));
      } else if(has) {
        btn.textContent='Dimiliki'; btn.disabled=true;
      } else {
        btn.textContent='Beli';
        btn.addEventListener('click',()=>buy(item));
      }
      card.append(art,name,desc,price,btn); root.append(card);
    });
    document.querySelectorAll('[data-shop-tab]').forEach(b=>b.classList.toggle('active',b.dataset.shopTab===activeTab));
  }
  function buy(item) {
    if(owned(item.id)) return setMessage('Item ini sudah kamu miliki.');
    if(item.gold>data.gold || item.diamond>data.diamond) return setMessage('Saldo tidak cukup untuk membeli '+item.name+'.');
    data.gold-=item.gold; data.diamond-=item.diamond; data.owned.push(item.id); data.purchases.push(item.id);
    save(); refreshWallet(); setMessage(item.name+' berhasil dibeli!');
    renderShop();
    if(item.type!=='support') equip(item, true);
  }
  function equip(item, quiet=false) {
    if(!owned(item.id)) return;
    if(item.type==='skin') data.equipped.skin=item.id;
    if(item.type==='effect') data.equipped.effect=item.id;
    if(item.type==='pet') data.equipped.pet=item.id;
    save(); renderShop();
    if(!quiet) setMessage(item.name+' berhasil digunakan.');
  }
  function addGold(amount) {
    const n=Number.isFinite(amount)?Math.max(0,Math.floor(amount)):0;
    if(!n) return;
    data.gold=Math.min(999999999,data.gold+n); save(); refreshWallet();
  }
  function addDiamond(amount) {
    const n=Number.isFinite(amount)?Math.max(0,Math.floor(amount)):0;
    if(!n) return;
    data.diamond=Math.min(999999,data.diamond+n); save(); refreshWallet();
  }
  function onCoinCollected() {
    data.stats.coins++;
    addGold(1 + (owned('item_booster')?1:0));
    save();
  }
  function onLevelComplete(levelIndex) {
    addGold(25);
    const key='level_'+levelIndex;
    const completed=Array.isArray(data.completed)?data.completed:[];
    if(!completed.includes(key)) { completed.push(key); data.completed=completed; addDiamond(1); }
    data.stats.levels++;
    save();
  }
  function reset() { data=defaults(); save(); refreshWallet(); }
  function getCoinRadius() { return owned('item_magnet') ? 32 : 15; }
  function getBonusLives() { return owned('item_heart') ? 1 : 0; }
  function getSkinFilter() { const x=itemById(data.equipped.skin); return x&&x.filter?x.filter:'none'; }
  function getEffectColor() { const x=itemById(data.equipped.effect); return x&&x.color?x.color:null; }
  function getPetColor() { const x=itemById(data.equipped.pet); return x&&x.color?x.color:null; }

  document.addEventListener('click',e=>{
    const feature=e.target.closest('[data-feature-act]');
    if(feature) {
      const act=feature.dataset.featureAct;
      if(act==='shop') openShop('all',false);
      else if(act==='character') openShop('skin',true);
      else if(act==='back') back();
    }
    const tab=e.target.closest('[data-shop-tab]');
    if(tab) { activeTab=tab.dataset.shopTab; renderShop(); }
  });
  refreshWallet();
  window.JKMFeatures = {
    addGold, addDiamond, onCoinCollected, onLevelComplete,
    getCoinRadius, getBonusLives, getSkinFilter, getEffectColor, getPetColor,
    reset, getBalance:()=>({gold:data.gold,diamond:data.diamond}),
    getData:()=>JSON.parse(JSON.stringify(data))
  };
})();
