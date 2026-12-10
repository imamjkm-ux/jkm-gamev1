/* =========================================================
   JKM Adventure — game.js
   JKM Game Studio · versi 1.3 (Level System 5 dunia x 6 level + Boss Battle)
   Semua grafis (sprite pixel art), level, dan audio dibuat dari kode,
   jadi tidak ada file aset yang bisa hilang.
   Daftar isi:
     1. Konfigurasi        5. Level & dunia        9. Update (logika)
     2. Data level         6. Latar belakang       10. Render
     3. Sprite pixel art   7. Partikel             11. Alur game & menu
     4. Audio              8. Input                12. Mulai
   ========================================================= */
(() => {
  'use strict';

  /* ================= 1. KONFIGURASI ================= */
  const T = 24;                    // ukuran satu tile (piksel dunia)
  const ROWS = 12;                 // jumlah baris peta
  const H = T * ROWS;              // tinggi dunia = 288
  const GROUND_ROW = 9;            // baris pertama tanah
  const STEP = 1 / 60;             // langkah fisika tetap
  const TAU = Math.PI * 2;
  const GRAV = 1500, JUMP_V = 520, MAX_FALL = 620;
  const WALK = 120, RUN = 200;     // kecepatan jalan & lari
  const START_LIVES = 3;
  const LAYER_W = 480;             // lebar satu lapis latar yang diulang

  const clamp = (v, a, b) => (v < a ? a : (v > b ? b : v));
  const mod = (a, n) => ((a % n) + n) % n;
  const $ = id => document.getElementById(id);

  /* ================= 2. DUNIA, TEMA, LEVEL & BOSS ================= */
  // Urutan tema = urutan dunia
  const THEMES = [
    /* 0 Green Forest */ { sky: ['#4db8ff', '#dff4ff'], far: '#9cc3ea', mid: '#6fcf7f', cloud: '#ffffff', sun: '#fff1a0', stars: false, deco: 0,
      grass: '#46b04a', grassHi: '#86e36a', dirt: '#8a5a2e', dirtDk: '#6b4222', brick: '#c9643c', brickHi: '#e98e63', mortar: '#7d3b22' },
    /* 1 Dark Cave */ { sky: ['#0a0a28', '#40336e'], far: '#2e2b6b', mid: '#1d5565', cloud: '#55509a', sun: '#e9e9ff', stars: true, deco: 2,
      grass: '#2fa59a', grassHi: '#5fe0cf', dirt: '#3b3a6e', dirtDk: '#2a2950', brick: '#5a4fa8', brickHi: '#8a7fe0', mortar: '#2a2358' },
    /* 2 Snow Mountain */ { sky: ['#8fc9f5', '#f2fbff'], far: '#b9d3ea', mid: '#e4f1fa', cloud: '#ffffff', sun: '#ffffff', stars: false, deco: 3,
      grass: '#f4fbff', grassHi: '#ffffff', dirt: '#7b92ad', dirtDk: '#5f7692', brick: '#6c8ebf', brickHi: '#a3bfe6', mortar: '#3d5a80' },
    /* 3 Desert Kingdom */ { sky: ['#ff7e5f', '#ffe9a6'], far: '#c85a8a', mid: '#e0a050', cloud: '#ffd6b8', sun: '#fff6d0', stars: false, deco: 1,
      grass: '#c9a43e', grassHi: '#efd46a', dirt: '#b0743a', dirtDk: '#8a5628', brick: '#8d5a97', brickHi: '#b985c4', mortar: '#4d2d55' },
    /* 4 Ancient Castle */ { sky: ['#240d1c', '#8a3f4e'], far: '#3b2035', mid: '#52304a', cloud: '#6e3b52', sun: '#ffb26b', stars: false, deco: 4,
      grass: '#8b8d9c', grassHi: '#b3b6c6', dirt: '#4d4f60', dirtDk: '#383a49', brick: '#9094a8', brickHi: '#c3c7da', mortar: '#4a4e63' }
  ];

  const LEVELS_PER_WORLD = 6;
  const WORLDS = [
    { id: 'forest', name: 'Green Forest', theme: 0, music: 'l1', speed: 35, ice: false, boss: 'guardian' },
    { id: 'cave', name: 'Dark Cave', theme: 1, music: 'l3', speed: 42, ice: false, boss: 'golem' },
    { id: 'snow', name: 'Snow Mountain', theme: 2, music: 'l4', speed: 40, ice: true, boss: 'frost' },
    { id: 'desert', name: 'Desert Kingdom', theme: 3, music: 'l2', speed: 46, ice: false, boss: 'titan' },
    { id: 'castle', name: 'Ancient Castle', theme: 4, music: 'l5', speed: 50, ice: false, boss: 'king' }
  ];

  /* Level ditulis sebagai RESEP singkat; dikompilasi oleh compileLevel() menjadi peta.
     Setiap token membawa tanah pengantar & penutup sendiri, jadi rintangan selalu adil
     (jarak aman dari jurang, tidak ada jebakan lompat).
       f<n>  tanah datar n kolom              g<n>  jurang n kolom (3-4)
       s<n>  duri selebar n                   b<n>  blok setinggi n (1-2)
       m<n>  n slime (jalan)                  j<n>  n musuh pelompat
       c<n>  n musuh penyerbu (mengejar)      t<n>  n meriam (menembak api)
       p<n>  jalur platform (1-3)             h<n>  tangga blok (1-2)
       r<n>  jembatan platform melintasi jurang (n platform)
       tanda ! di belakang p/r = ada kelelawar penjaga
       bendera tujuan ditambahkan otomatis di akhir.                                   */
  const LEVEL_DEFS = [
    // ---- Dunia 1: Green Forest ----
    ['Forest Beginning', 'f8 m1 g3 s1 g3 p1 m2 h'],
    ['Wooden Bridge', 'f8 r2 m1 s1 r3 b1 p1 g3'],
    ['Deep Forest', 'f6 m2 s2 g3 p2 m1 b2 g3 s1 p3'],
    ['Hidden Cave', 'p2! g3 h m2 s2 r2 b1 g3 p3 m1'],
    ['Forest Challenge', 'f6 s2 g3 m2 b2 r3 s1 p2! g3 m2 h2'],
    ['Forest Boss', 'BOSS'],
    // ---- Dunia 2: Dark Cave ----
    ['Cave Entrance', 'f8 m2 g3 s1 j1 p1! g4 b1 m1'],
    ['Dark Tunnel', 'f6 j1 s2 g4 m1 b2 p2 g3 j2 s1'],
    ['Crystal Path', 'p3 g4 s2 j1 r2! m1 b1 g4 p2! h'],
    ['Underground River', 'r2 f6 j1 r3! s1 b2 r2 m2 g4 p3'],
    ['Dangerous Cave', 's2 j2 g4 b2 p2! r3! j1 s2 g4 m2 h2 p3!'],
    ['Cave Boss', 'BOSS'],
    // ---- Dunia 3: Snow Mountain (lantai es licin) ----
    ['Snowy Trail', 'f8 m2 g3 c1 s1 p2 g4 b1 m1'],
    ['Frozen Lake', 'r2 f6 c1 r3 s2 g3 m1 r2! c1'],
    ['Ice Cliffs', 'p3 g4 c1 h2 s1 p2! g4 m2 b2 p3'],
    ['Blizzard Pass', 'c2 s2 g4 m1 b2 p2! r3 c1 s2 g4 c1 h'],
    ['Mountain Summit', 'h2 c1 g4 p3! s2 c2 r3! b2 g4 m2 p2 h2'],
    ['Snow Boss', 'BOSS'],
    // ---- Dunia 4: Desert Kingdom ----
    ['Desert Gate', 'f8 j1 s2 g3 m2 b1 p1 g4 j1'],
    ['Sand Dunes', 'h2 j1 s2 h j2 g4 b2 p2! r2 j1 s1'],
    ['Oasis Ruins', 'p2 g4 j1 s2 r3 m1 h2 b1 p3! g4 j2'],
    ['Scorpion Pass', 'j2 s2 g4 j1 b2 p2! j2 s2 r3! j1 g4 h2 s1'],
    ['Pyramid Climb', 'h2 j1 p3 s2 h2 g4 j2 b2 p3! r3 s2 j1 h2 g4'],
    ['Desert Boss', 'BOSS'],
    // ---- Dunia 5: Ancient Castle (meriam & penyerbu) ----
    ['Castle Gate', 'f8 m2 t1 g3 s2 c1 p2 g4 b2 t1'],
    ['Great Hall', 't1 s1 c1 g4 b2 p2! t1 s2 r2 c1 h'],
    ['Dungeon Run', 's2 t1 g4 c1 b2 m2 s2 r3! t1 g4 c2 p3'],
    ['Tower Stairs', 'h2 t1 c1 h2 s2 g4 p3! t2 b2 g4 h2 c1 s2'],
    ['Throne Approach', 'c2 t1 s2 g4 b2 r3! t1 c1 s2 g4 p3! t2 h2 s1 g4 c2'],
    ['Castle Boss', 'BOSS']
  ];

  /* Format hasil kompilasi (satuan KOLOM / BARIS, 1 kolom = 24 px):
     ground [mulai, akhir) | plats [kol, baris, panjang] (bisa ditembus dari bawah) | blocks [kol, baris, lebar, tinggi]
     spikes [kol, panjang] | slimes/jumpers/chargers/turrets [kol] | bats [kol, baris]
     coinRows [kol, baris, jumlah] | arcs [kol, baris, jumlah] | flag kolom bendera                                */
  function compileLevel(name, rec, w, k) {
    const W0 = WORLDS[w];
    const s = { name: name, world: w, index: w * LEVELS_PER_WORLD + k, theme: W0.theme, music: W0.music, ice: W0.ice, slimeSpeed: W0.speed,
      ground: [], plats: [], blocks: [], spikes: [], slimes: [], bats: [], jumpers: [], chargers: [], turrets: [],
      coinRows: [], arcs: [], flag: 0, cols: 0, boss: null };
    if (rec === 'BOSS') { s.boss = W0.boss; return s; }          // arena dibuat saat level dimuat (lebarnya mengikuti layar)
    let x = 0, prevPit = true;
    const gnd = len => {
      const st = x, last = s.ground[s.ground.length - 1];
      if (last && last[1] === x) last[1] = x + len; else s.ground.push([x, x + len]);
      x += len; prevPit = false; return st;
    };
    const pit = n => {
      if (prevPit) throw new Error('Resep "' + name + '": dua jurang berurutan');
      const st = x; x += n; prevPit = true; return st;
    };
    ('f10 ' + rec + ' e').split(' ').forEach(tk => {
      const m = /^([a-z])(\d*)(!?)$/.exec(tk);
      if (!m) throw new Error('Resep "' + name + '": token salah "' + tk + '"');
      const t = m[1], n = m[2] === '' ? 1 : +m[2], bat = m[3] === '!';
      let g0;
      switch (t) {
        case 'f': g0 = gnd(n); if (n >= 10) s.coinRows.push([g0 + 3, 8, 3]); break;
        case 'g': if (n < 3 || n > 4) throw new Error('Resep "' + name + '": lebar jurang 3-4'); g0 = pit(n); s.arcs.push([g0, 7, n]); break;
        case 'r':                                             // jembatan: n platform (3 kolom) berjarak 2 kolom
          g0 = pit(5 * n);
          for (let i = 0; i < n; i++) { s.plats.push([g0 + 1 + 5 * i, 6, 3]); s.coinRows.push([g0 + 1 + 5 * i, 5, 3]); }
          if (bat) s.bats.push([g0 + Math.floor(5 * n / 2), 2]);
          break;
        case 's': g0 = gnd(4 + n + 6); s.spikes.push([g0 + 4, n]); s.arcs.push([g0 + 3, 7, n + 2]); break;
        case 'b': g0 = gnd(11); s.blocks.push([g0 + 4, 9 - n, 1, n]); s.arcs.push([g0 + 3, 7, 3]); break;
        case 'm': case 'j': case 'c':
          g0 = gnd(10 + 6 * (n - 1));
          for (let i = 0; i < n; i++) (t === 'm' ? s.slimes : t === 'j' ? s.jumpers : s.chargers).push(g0 + 5 + 6 * i);
          s.coinRows.push([g0 + 1, 8, 3]);
          break;
        case 't':
          g0 = gnd(16 + 12 * (n - 1));
          for (let i = 0; i < n; i++) s.turrets.push(g0 + 9 + 12 * i);
          s.coinRows.push([g0 + 2, 8, 3]);
          break;
        case 'p':
          if (n === 1) {
            g0 = gnd(14); s.plats.push([g0 + 4, 6, 5]); s.coinRows.push([g0 + 4, 5, 5]);
            if (bat) s.bats.push([g0 + 6, 2]);
          } else if (n === 2) {
            g0 = gnd(18); s.plats.push([g0 + 4, 6, 4], [g0 + 10, 4, 4]); s.coinRows.push([g0 + 4, 5, 4], [g0 + 10, 3, 4]);
            if (bat) s.bats.push([g0 + 10, 2]);
          } else {
            g0 = gnd(22); s.plats.push([g0 + 3, 6, 3], [g0 + 8, 4, 3], [g0 + 13, 6, 3]);
            s.coinRows.push([g0 + 3, 5, 3], [g0 + 8, 3, 3], [g0 + 13, 5, 3]);
            if (bat) s.bats.push([g0 + 9, 2]);
          }
          break;
        case 'h':
          g0 = gnd(n >= 2 ? 14 : 12);
          s.blocks.push([g0 + 4, 8, 1, 1], [g0 + 5, 7, 1, 2]);
          s.coinRows.push([g0 + 4, 7, 1], [g0 + 5, 6, 1]);
          if (n >= 2) { s.blocks.push([g0 + 6, 6, 1, 3]); s.coinRows.push([g0 + 6, 5, 1]); }
          break;
        case 'e': g0 = gnd(12); s.flag = g0 + 6; s.coinRows.push([g0 + 1, 8, 3]); break;
        default: throw new Error('Resep "' + name + '": token tidak dikenal "' + tk + '"');
      }
    });
    s.cols = x;
    return s;
  }
  const LEVELS = LEVEL_DEFS.map((d, i) => compileLevel(d[0], d[1], Math.floor(i / LEVELS_PER_WORLD), i % LEVELS_PER_WORLD));

  /* ---- Boss ---- */
  // hp = nyawa boss; p2 = fase 2 dimulai saat HP <= p2
  const BOSS_DEFS = {
    guardian: { name: 'Forest Guardian', hp: 4, w: 48, h: 56, p2: 2 },
    golem: { name: 'Shadow Golem', hp: 5, w: 52, h: 52, p2: 2 },
    frost: { name: 'Frost Beast', hp: 6, w: 56, h: 36, p2: 3 },
    titan: { name: 'Sand Titan', hp: 6, w: 56, h: 56, p2: 3 },
    king: { name: 'Ancient King', hp: 8, w: 40, h: 60, p2: 4 }
  };
  // Hadiah kemenangan PERTAMA saja (indeks = dunia)
  const BOSS_REWARDS = [
    { gold: 120, diamond: 3, skin: 'rimba', items: { perisai: 1 } },
    { gold: 160, diamond: 3, skin: 'kristal', items: { nyawa: 1 } },
    { gold: 200, diamond: 4, skin: 'beku', items: { perisai: 2 } },
    { gold: 260, diamond: 4, skin: 'gurun', items: { nyawa: 2 } },
    { gold: 400, diamond: 6, skin: 'raja', items: { nyawa: 2, perisai: 2 } }
  ];

  /* ---- Dunia terbuka: tiap dunia punya peta jelajah ----
     Karakter berjalan bebas, menemukan gerbang (portal) menuju tiap level, lorong dungeon
     tempat boss, peti harta tersembunyi (di platform tinggi), dan gerbang ke wilayah berikutnya
     yang baru terbuka setelah boss dikalahkan. Tekan LOMPAT di depan gerbang untuk masuk. */
  const HUB_CHEST = w => ({ gold: 40 + 20 * w, diamond: 1 });
  function hubSpec(w) {
    const W0 = WORLDS[w], cols = 134;
    const s = { name: W0.name + ' (Jelajah)', world: w, index: -1, theme: W0.theme, music: W0.music, ice: W0.ice, slimeSpeed: 0, hub: true,
      ground: [[0, cols]], plats: [[20, 6, 3], [40, 6, 4], [45, 4, 4], [50, 2, 4], [60, 6, 3]], blocks: [[102, 0, 32, 2]],
      spikes: [], slimes: [], bats: [], jumpers: [], chargers: [], turrets: [],
      coinRows: [[6, 8, 3], [20, 5, 3], [36, 8, 3], [40, 5, 4], [45, 3, 4], [60, 5, 3], [75, 8, 3], [106, 8, 3], [124, 8, 3]],
      arcs: [], flag: -1, cols: cols, boss: null, chest: { col: 52, row: 1 }, portals: [] };
    [12, 28, 68, 82, 94].forEach((c, k) => s.portals.push({ kind: k === 3 ? 'cave' : 'door', col: c, level: w * LEVELS_PER_WORLD + k, label: k + 1 }));
    s.portals.push({ kind: 'dungeon', col: 116, level: w * LEVELS_PER_WORLD + 5, label: 'B' });     // lokasi boss
    s.portals.push({ kind: 'gate', col: 130, level: -1, label: '>' });                               // wilayah berikutnya
    return s;
  }
  const HUBS = WORLDS.map((_, w) => hubSpec(w));
  const hubCoinCount = sp => sp.coinRows.reduce((a, q) => a + q[2], 0) + sp.arcs.reduce((a, q) => a + q[2], 0);

  /* ================= 3. SPRITE PIXEL ART ================= */
  // Setiap huruf = satu piksel; '.' = transparan. Mudah diedit lewat Acode.
  const PAL_PLAYER = { o: '#1b1b2f', s: '#f2c59a', h: '#ef476f', b: '#2a9df4', p: '#3b3b98', y: '#ffd166', k: '#1b1b2f', w: '#ffffff' };
  const PLAYER_FRAMES = {
    idle: [
      '...hhhhh....', '..hhhhhhh...', '..hhhhhhhhh.', '..ssssssss..', '..ssksskss..', '..ssssssss..',
      '...ssssss...', '..bbbbbbbb..', '.sbbbbbbbbs.', '.sbbbbbbbbs.', '..bbbbbbbb..', '..pppppppp..',
      '..pppppppp..', '..pp....pp..', '..pp....pp..', '.yyy....yyy.'],
    walk1: [
      '...hhhhh....', '..hhhhhhh...', '..hhhhhhhhh.', '..ssssssss..', '..ssksskss..', '..ssssssss..',
      '...ssssss...', '..bbbbbbbb..', '.sbbbbbbbbs.', '.sbbbbbbbbs.', '..bbbbbbbb..', '..pppppppp..',
      '..pppppppp..', '...ppp.pp...', '...pp...pp..', '..yyy..yyy..'],
    walk2: [
      '...hhhhh....', '..hhhhhhh...', '..hhhhhhhhh.', '..ssssssss..', '..ssksskss..', '..ssssssss..',
      '...ssssss...', '..bbbbbbbb..', '.sbbbbbbbbs.', '.sbbbbbbbbs.', '..bbbbbbbb..', '..pppppppp..',
      '..pppppppp..', '....pppp....', '....pppp....', '....yyyy....'],
    jump: [
      '...hhhhh....', '..hhhhhhh...', '..hhhhhhhhh.', '..ssssssss..', '..ssksskss..', '..ssssssss..',
      '...ssssss...', 's.bbbbbbbb.s', 's.bbbbbbbb.s', '.sbbbbbbbbs.', '..bbbbbbbb..', '..pppppppp..',
      '..pppppppp..', '..pp.....pp.', '.pp.......pp', '.yy.......yy'],
    run1: [
      '...hhhhh....', '..hhhhhhh...', '..hhhhhhhhh.', '..ssssssss..', '..ssksskss..', '..ssssssss..',
      '...ssssss...', '..bbbbbbbb..', '.sbbbbbbbbs.', '.sbbbbbbbbs.', '..bbbbbbbb..', '..pppppppp..',
      '..pppppppp..', '.ppp....pp..', 'ppp......pp.', 'yyy......yy.'],
    run2: [
      '...hhhhh....', '..hhhhhhh...', '..hhhhhhhhh.', '..ssssssss..', '..ssksskss..', '..ssssssss..',
      '...ssssss...', '..bbbbbbbb..', '.sbbbbbbbbs.', '.sbbbbbbbbs.', '..bbbbbbbb..', '..pppppppp..',
      '..pppppppp..', '..pp....ppp.', '.pp......ppp', '.yy......yyy'],
    fall: [
      '...hhhhh....', '..hhhhhhh...', '..hhhhhhhhh.', '..ssssssss..', '..ssksskss..', '..ssssssss..',
      '...ssssss...', 's.bbbbbbbb.s', 's.bbbbbbbb.s', '.sbbbbbbbbs.', '..bbbbbbbb..', '..pppppppp..',
      '..pppppppp..', '...pp..pp...', '...pp..pp...', '..yy....yy..'],
    hurt: [
      '...hhhhh....', '..hhhhhhh...', '..hhhhhhhhh.', '..ssssssss..', '..sskkkkss..', '..ssssssss..',
      '...sskkss...', 's.bbbbbbbb.s', 's.bbbbbbbb.s', '.sbbbbbbbbs.', '..bbbbbbbb..', '..pppppppp..',
      '..pppppppp..', '..pp.....pp.', '.pp.......pp', '.yy.......yy']
  };

  const PAL_SLIME = { g: '#52b788', d: '#2d6a4f', l: '#b7e4c7', k: '#1b1b2f', w: '#ffffff' };
  const SLIME_FRAMES = [
    ['....gggggg....', '..gggggggggg..', '.ggllgggggggg.', '.ggwkggggwkgg.', '.gggggggggggg.',
     'ggggggkkgggggg', 'gggggggggggggg', 'gggggggggggggg', 'dddddddddddddd', '.dd.dd..dd.dd.'],
    ['..............', '....gggggg....', '..gggggggggg..', '.ggllgggggggg.', '.ggwkggggwkgg.',
     '.gggggggggggg.', 'ggggggkkgggggg', 'gggggggggggggg', 'gggggggggggggg', 'dddddddddddddd']
  ];

  const PAL_BAT = { v: '#7b2cbf', d: '#3c096c', r: '#e63946', w: '#ffffff' };
  const BAT_FRAMES = [
    ['d..............d', 'dd....vvvv....dd', 'ddd..vvvvvv..ddd', 'dddd.vwvvwv.dddd', '.ddd.vrvvrv.ddd.',
     '..dd.vvvvvv.dd..', '...d..vvvv..d...', '......v..v......', '................', '................'],
    ['................', '................', '......vvvv......', '..dd.vwvvwv.dd..', 'dddd.vrvvrv.dddd',
     'ddd..vvvvvv..ddd', 'dd....vvvv....dd', 'd.....v..v.....d', '................', '................']
  ];

  const PAL_COIN = { o: '#b8860b', y: '#ffc300', Y: '#fff3b0' };
  const COIN_FRAMES = [
    ['..oooo..', '.oyYyyo.', 'oyYyyyyo', 'oyyyyyyo', 'oyyyyyyo', 'oyyyyyyo', '.oyyyyo.', '..oooo..'],
    ['...oo...', '..oyYo..', '..oyyo..', '..oyyo..', '..oyyo..', '..oyyo..', '..oyyo..', '...oo...'],
    ['........', '...oo...', '...oo...', '...oo...', '...oo...', '...oo...', '...oo...', '........'],
    ['...oo...', '..oyYo..', '..oyyo..', '..oyyo..', '..oyyo..', '..oyyo..', '..oyyo..', '...oo...']
  ];

  const SUN_ROWS = ['...yyyy...', '..yyyyyy..', '.yyyyyyyy.', 'yyyyyyyyyy', 'yyyyyyyyyy', 'yyyyyyyyyy', 'yyyyyyyyyy', '.yyyyyyyy.', '..yyyyyy..', '...yyyy...'];
  const CLOUD_ROWS = ['....cccc......', '..cccccccc....', '.cccccccccccc.', 'cccccccccccccc', '.cccccccccccc.'];

  const DIRT_ROWS = ['dddddddd', 'dDdddddd', 'dddddDdd', 'dddddddd', 'dddDdddd', 'dddddddd', 'dDddddDd', 'dddddddd'];
  const GRASS_ROWS = ['gggggggg', 'GgggGggg', 'dgddgddg', 'dddddddd', 'dDdddddd', 'dddddDdd', 'dddddddd', 'dddDdddd'];
  const BRICK_ROWS = ['mmmmmmmm', 'hbbbmhbb', 'bbbbmbbb', 'bbbbmbbb', 'mmmmmmmm', 'bbmhbbbb', 'bbmbbbbb', 'bbmbbbbb'];
  const PLAT_ROWS = ['hhhhhhhh', 'bbbbmbbb', 'bbbbmbbb', 'mmmmmmmm', '........', '........', '........', '........'];
  const SPIKE_ROWS = ['........', '.s...s..', '.s...s..', 'ss..ss..', 'ss..ss..', 'sss.sss.', 'sSs.sSs.', 'SSSSSSSS'];

  // Membuat canvas kecil dari data huruf; s = skala piksel
  function mkSprite(rows, pal, s) {
    const w = rows[0].length, h = rows.length;
    const cv = document.createElement('canvas');
    cv.width = w * s; cv.height = h * s;
    const x = cv.getContext('2d');
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const ch = rows[j][i];
        if (ch === '.') continue;
        x.fillStyle = pal[ch];
        x.fillRect(i * s, j * s, s, s);
      }
    }
    return cv;
  }
  function flipH(cv) {
    const o = document.createElement('canvas');
    o.width = cv.width; o.height = cv.height;
    const x = o.getContext('2d');
    x.translate(cv.width, 0); x.scale(-1, 1); x.drawImage(cv, 0, 0);
    return o;
  }

  // Sprite dibuat sekali di awal (hemat memori & CPU)
  const SPR = { slime: [], slimeL: [], bat: [], coin: [], pet: {} };
  SLIME_FRAMES.forEach(f => { const c = mkSprite(f, PAL_SLIME, 2); SPR.slime.push(c); SPR.slimeL.push(flipH(c)); });
  BAT_FRAMES.forEach(f => SPR.bat.push(mkSprite(f, PAL_BAT, 2)));
  COIN_FRAMES.forEach(f => SPR.coin.push(mkSprite(f, PAL_COIN, 2)));

  // Pet pendamping (2 frame animasi, menghadap kanan; versi kiri dibalik)
  const PET_DEFS = {
    burung: { pal: { b: '#4cc9f0', d: '#3a86ff', o: '#ffd166', k: '#1b1b2f', w: '#ffffff' },
      rows: [
        ['..d.......', '.ddd......', '..bbbbb...', '.bbbbbkbo.', '.bbbbbbbbo', '..bwwwbb..', '...bbbb...', '...o..o...'],
        ['..........', '..........', '..bbbbb...', '.bbbbbkbo.', '.bbbbbbbbo', 'dddbwwwbb.', '.dd.bbbb..', '...o..o...']] },
    kucing: { pal: { c: '#f4a261', k: '#1b1b2f', w: '#ffffff' },
      rows: [
        ['..c....c..', '..cc..cc..', '..cccccc..', '..ckcckc..', '..cccccc..', '..cwwwwc..', '.cccccccc.', '.cc.cc.cc.'],
        ['..c....c..', '..cc..cc..', '..cccccc..', '..ckcckc..', '..cccccc..', '..cwwwwc..', '.cccccccc.', 'cc..cc..cc']] },
    naga: { pal: { g: '#80ed99', d: '#38a3a5', y: '#ffd166', k: '#1b1b2f' },
      rows: [
        ['...y.y....', '..gggg....', '.ggkgggg..', '.ggggggggg', 'dggggggg..', 'ddgggddg..', '.dgggggg..', '..g.g.g...'],
        ['...y.y....', '..gggg....', '.ggkgggg..', '.ggggggggg', 'ddgggggg..', '.dgggddg..', '..gggggg..', '.g.g.g....']] }
  };
  Object.keys(PET_DEFS).forEach(k => {
    const f = PET_DEFS[k].rows.map(r => mkSprite(r, PET_DEFS[k].pal, 2));
    SPR.pet[k] = { r: f, l: f.map(flipH) };
  });
  // Musuh punya warna berbeda tiap dunia; jenis penyerbu punya bentuk bertanduk
  const CHARGER_FRAMES = [
    ['dd..........dd', '.dd.gggggg.dd.', '..gggggggggg..', '.ggwkggggwkgg.', '.gggggggggggg.',
     'gggwwgwwgwwggg', 'gggggggggggggg', 'gggggggggggggg', 'dddddddddddddd', '.dd.dd..dd.dd.'],
    ['..............', 'dd..........dd', '.dd.gggggg.dd.', '..gggggggggg..', '.ggwkggggwkgg.',
     '.gggggggggggg.', 'gggwwgwwgwwggg', 'gggggggggggggg', 'gggggggggggggg', 'dddddddddddddd']
  ];
  const sp = (g, d, l) => ({ g: g, d: d, l: l, k: '#1b1b2f', w: '#ffffff' });
  const bp = (v, d) => ({ v: v, d: d, r: '#e63946', w: '#ffffff' });
  const ENEMY_PAL = [
    { w: sp('#52b788', '#2d6a4f', '#b7e4c7'), j: sp('#f4a261', '#b5651d', '#ffd8a8'), c: sp('#d62828', '#6a040f', '#ff8a8a'), b: bp('#7b2cbf', '#3c096c') },
    { w: sp('#8a63c9', '#4a2d7d', '#d9c8f5'), j: sp('#2dc9a5', '#127a63', '#a8f0de'), c: sp('#c1121f', '#6a040f', '#ff8a8a'), b: bp('#5a189a', '#240046') },
    { w: sp('#8ecae6', '#3a7ca5', '#e0f4ff'), j: sp('#a8dadc', '#457b9d', '#f1faee'), c: sp('#6fa8d4', '#25496b', '#cfe8fa'), b: bp('#a2d2ff', '#5390d9') },
    { w: sp('#e9c46a', '#b07d2b', '#fff0c0'), j: sp('#e76f51', '#9c2f1b', '#ffc9b9'), c: sp('#bc6c25', '#603808', '#e9b57a'), b: bp('#d4a373', '#9c6644') },
    { w: sp('#8d99ae', '#4a5568', '#d0d6e2'), j: sp('#adb5bd', '#495057', '#e9ecef'), c: sp('#c1121f', '#590d22', '#ff8fa3'), b: bp('#e5383b', '#660708') }
  ];
  const ESET = {};
  function enemySet(w) {
    if (ESET[w]) return ESET[w];
    const P = ENEMY_PAL[w];
    const two = (rows, pal) => { const f = rows.map(r => mkSprite(r, pal, 2)); return { r: f, l: f.map(flipH) }; };
    ESET[w] = { walk: two(SLIME_FRAMES, P.w), jump: two(SLIME_FRAMES, P.j), charge: two(CHARGER_FRAMES, P.c), bat: BAT_FRAMES.map(r => mkSprite(r, P.b, 2)) };
    return ESET[w];
  }

  // Ikon item toko
  SPR.iconLife = mkSprite(['.rr..rr.', 'rwrrrrrr', 'rrrrrrrr', 'rrrrrrrr', '.rrrrrr.', '..rrrr..', '...rr...'], { r: '#ef476f', w: '#ffb3c1' }, 4);
  SPR.iconShield = mkSprite(['dddddddd', 'dsswsssd', 'dsswsssd', 'dssssssd', '.dssssd.', '..dssd..', '...dd...'], { d: '#1d7fa6', s: '#4cc9f0', w: '#ffffff' }, 4);

  // Sprite karakter dibuat per skin (sekali, lalu disimpan)
  const SKIN_CACHE = {};
  function skinSet(id) {
    if (SKIN_CACHE[id]) return SKIN_CACHE[id];
    const it = findItem('skin', id) || CATALOG.skin[0];
    const pal = Object.assign({}, PAL_PLAYER, it.pal || {});
    const r = {}, l = {};
    Object.keys(PLAYER_FRAMES).forEach(k => { r[k] = mkSprite(PLAYER_FRAMES[k], pal, 2); l[k] = flipH(r[k]); });
    SKIN_CACHE[id] = { r: r, l: l };
    return SKIN_CACHE[id];
  }

  /* ================= 4. AUDIO (WebAudio, tanpa file) ================= */
  const cfg = loadJSON('jkm_cfg', { music: 0.7, sfx: 0.8, mute: false });
  const A = { ac: null, master: null, mus: null, sfx: null };
  const M = { track: null, step: 0, next: 0, timer: 0, want: null };

  function loadJSON(key, def) {
    try { const v = localStorage.getItem(key); return v ? Object.assign({}, def, JSON.parse(v)) : def; } catch (e) { return def; }
  }
  function saveJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* abaikan */ } }

  function applyVolumes() {
    if (!A.ac) return;
    A.master.gain.value = cfg.mute ? 0 : 1;
    A.mus.gain.value = cfg.music * 0.5;
    A.sfx.gain.value = cfg.sfx;
  }
  function audioInit() {           // harus dipanggil dari sentuhan pertama pengguna
    if (!A.ac) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        A.ac = new AC();
        A.master = A.ac.createGain(); A.mus = A.ac.createGain(); A.sfx = A.ac.createGain();
        A.mus.connect(A.master); A.sfx.connect(A.master); A.master.connect(A.ac.destination);
        applyVolumes();
      } catch (e) { A.ac = null; return; }
    }
    if (A.ac.state === 'suspended') A.ac.resume();
    if (M.want && !M.track) musicStart(M.want);
  }
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  function tone(freq, t, dur, type, vol, dest) {
    const o = A.ac.createOscillator(), g = A.ac.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function sweep(f1, f2, dur, type, vol, delay) {
    if (!A.ac || cfg.mute) return;
    try {
      const t = A.ac.currentTime + (delay || 0);
      const o = A.ac.createOscillator(), g = A.ac.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(f1, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(f2, 30), t + dur);
      g.gain.setValueAtTime(vol || 0.12, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(A.sfx);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* abaikan */ }
  }
  const SFX = {
    click: () => sweep(600, 900, 0.07, 'square', 0.08),
    buy: () => { sweep(784, 784, 0.08, 'square', 0.10); sweep(1175, 1175, 0.08, 'square', 0.10, 0.08); sweep(1568, 1568, 0.18, 'square', 0.10, 0.16); },
    no: () => sweep(220, 110, 0.18, 'square', 0.12),
    shield: () => sweep(500, 1400, 0.22, 'triangle', 0.14),
    shot: () => sweep(700, 300, 0.12, 'square', 0.07),
    slam: () => sweep(180, 40, 0.3, 'sawtooth', 0.16),
    roar: () => { sweep(140, 60, 0.6, 'sawtooth', 0.14); sweep(90, 40, 0.7, 'square', 0.08, 0.1); },
    bosshit: () => { sweep(320, 80, 0.18, 'square', 0.14); sweep(900, 500, 0.1, 'triangle', 0.1, 0.04); },
    jump: () => sweep(300, 640, 0.16, 'square', 0.10),
    coin: () => { sweep(988, 988, 0.07, 'square', 0.10); sweep(1319, 1319, 0.16, 'square', 0.10, 0.07); },
    stomp: () => sweep(260, 90, 0.16, 'square', 0.14),
    hurt: () => sweep(330, 60, 0.35, 'sawtooth', 0.14),
    win: () => { [523, 659, 784, 1047].forEach((f, i) => sweep(f, f, 0.2, 'triangle', 0.16, i * 0.12)); },
    lose: () => { [392, 330, 262, 196].forEach((f, i) => sweep(f, f * 0.98, 0.25, 'triangle', 0.16, i * 0.16)); }
  };

  // Musik: 0 = jeda. Setiap langkah = not 1/8.
  const TRACKS = {
    menu: { bpm: 100,
      lead: [72, 0, 76, 0, 79, 0, 76, 0, 74, 0, 77, 0, 81, 0, 77, 0, 72, 0, 76, 0, 79, 0, 84, 0, 83, 0, 79, 0, 76, 0, 74, 0],
      bass: [48, 0, 48, 0, 55, 0, 55, 0, 53, 0, 53, 0, 50, 0, 50, 0] },
    l1: { bpm: 132,
      lead: [72, 74, 76, 79, 76, 74, 72, 0, 69, 71, 72, 76, 74, 72, 71, 0, 72, 74, 76, 79, 81, 79, 76, 0, 74, 76, 77, 74, 72, 0, 0, 0],
      bass: [48, 0, 55, 0, 48, 0, 55, 0, 53, 0, 60, 0, 55, 0, 50, 0] },
    l2: { bpm: 140,
      lead: [69, 72, 76, 72, 74, 71, 67, 0, 69, 72, 76, 81, 79, 76, 72, 0, 77, 76, 74, 72, 71, 74, 76, 0, 69, 0, 72, 0, 71, 0, 69, 0],
      bass: [45, 0, 45, 0, 52, 0, 52, 0, 43, 0, 43, 0, 50, 0, 50, 0] },
    l4: { bpm: 112,
      lead: [76, 0, 79, 0, 81, 0, 79, 0, 74, 0, 76, 0, 79, 0, 76, 0, 72, 0, 74, 0, 76, 0, 74, 0, 71, 0, 72, 0, 74, 0, 0, 0],
      bass: [45, 0, 0, 0, 52, 0, 0, 0, 43, 0, 0, 0, 50, 0, 0, 0] },
    l5: { bpm: 138,
      lead: [62, 0, 65, 62, 69, 0, 65, 0, 67, 0, 70, 67, 74, 0, 70, 0, 62, 0, 65, 62, 69, 72, 69, 65, 67, 70, 74, 70, 69, 0, 0, 0],
      bass: [38, 0, 38, 0, 45, 0, 45, 0, 36, 0, 36, 0, 43, 0, 43, 0] },
    boss: { bpm: 168,
      lead: [64, 64, 0, 67, 64, 0, 71, 0, 70, 70, 0, 67, 64, 0, 62, 0, 64, 64, 0, 67, 64, 0, 71, 72, 71, 0, 67, 0, 64, 0, 0, 0],
      bass: [40, 40, 0, 40, 40, 0, 47, 0, 38, 38, 0, 38, 38, 0, 45, 0] },
    l3: { bpm: 150,
      lead: [62, 65, 69, 74, 72, 69, 65, 0, 62, 65, 70, 74, 73, 70, 65, 0, 65, 69, 72, 77, 76, 72, 69, 0, 74, 72, 70, 69, 67, 0, 65, 0],
      bass: [38, 0, 38, 0, 45, 0, 45, 0, 34, 0, 34, 0, 41, 0, 41, 0] }
  };

  function musicTick() {
    if (!M.track || !A.ac) return;
    const d = 60 / M.track.bpm / 2;
    while (M.next < A.ac.currentTime + 0.25) {
      const l = M.track.lead[M.step % M.track.lead.length];
      const b = M.track.bass[M.step % M.track.bass.length];
      if (l) tone(mtof(l), M.next, d * 0.9, 'square', 0.07, A.mus);
      if (b) tone(mtof(b), M.next, d * 1.8, 'triangle', 0.14, A.mus);
      M.step++; M.next += d;
    }
    M.timer = setTimeout(musicTick, 80);
  }
  function musicStart(name) {
    M.want = name;
    if (!A.ac || !TRACKS[name]) return;
    clearTimeout(M.timer);
    M.track = TRACKS[name]; M.step = 0; M.next = A.ac.currentTime + 0.08;
    musicTick();
  }
  function musicStop() { M.want = null; M.track = null; clearTimeout(M.timer); }
  function musicPause() { clearTimeout(M.timer); }
  function musicResume() { if (M.track && A.ac) { M.next = A.ac.currentTime + 0.05; clearTimeout(M.timer); musicTick(); } }

  /* ================= 5. LEVEL & DUNIA ================= */

  /* ================= 5A. EKONOMI, KATALOG TOKO & SAVE v2 ================= */
  // cur: 'gold' atau 'diamond'. Item pertama tiap kategori = bawaan (gratis, sudah dimiliki).
  const CATALOG = {
    skin: [
      { id: 'biru', name: 'Petualang', free: true, pal: {} },
      { id: 'api', name: 'Api', cur: 'gold', price: 150, pal: { h: '#ff6b35', b: '#e63946', p: '#4a1c1c', y: '#ffd166' } },
      { id: 'hutan', name: 'Hutan', cur: 'gold', price: 150, pal: { h: '#2d6a4f', b: '#52b788', p: '#3b5d3a', y: '#8d5524' } },
      { id: 'salju', name: 'Salju', cur: 'gold', price: 200, pal: { h: '#a8dadc', b: '#f1faee', p: '#457b9d', y: '#1d3557' } },
      { id: 'emas', name: 'Emas', cur: 'diamond', price: 6, pal: { h: '#ffd166', b: '#ffb703', p: '#8d6e00', y: '#fff3b0' } },
      { id: 'bayangan', name: 'Bayangan', cur: 'diamond', price: 8, pal: { h: '#6c757d', b: '#343a40', p: '#212529', y: '#ef476f' } },
      // Skin eksklusif: hanya didapat dari mengalahkan boss (boss = indeks dunia), tidak dijual
      { id: 'rimba', name: 'Penjaga Rimba', boss: 0, pal: { h: '#38b000', b: '#70e000', p: '#7f5539', y: '#ccff33' } },
      { id: 'kristal', name: 'Kristal Gua', boss: 1, pal: { h: '#9d4edd', b: '#c77dff', p: '#3c096c', y: '#80ffdb' } },
      { id: 'beku', name: 'Es Abadi', boss: 2, pal: { h: '#caf0f8', b: '#90e0ef', p: '#0077b6', y: '#ffffff' } },
      { id: 'gurun', name: 'Raja Gurun', boss: 3, pal: { h: '#e9c46a', b: '#f4a261', p: '#9c6644', y: '#e76f51' } },
      { id: 'raja', name: 'Raja Kuno', boss: 4, pal: { h: '#ffd700', b: '#7b2cbf', p: '#c1121f', y: '#ffd700' } }
    ],
    fx: [
      { id: 'none', name: 'Tanpa Efek', free: true },
      { id: 'bintang', name: 'Jejak Bintang', cur: 'gold', price: 100, colors: ['#ffd166', '#fff3b0', '#ffffff'] },
      { id: 'api', name: 'Jejak Api', cur: 'gold', price: 120, colors: ['#ff6b35', '#ffb703', '#e63946'] },
      { id: 'es', name: 'Jejak Es', cur: 'gold', price: 120, colors: ['#a8dadc', '#ffffff', '#4cc9f0'] },
      { id: 'daun', name: 'Jejak Daun', cur: 'gold', price: 150, colors: ['#52b788', '#95d5b2', '#2d6a4f'] },
      { id: 'pelangi', name: 'Pelangi', cur: 'diamond', price: 5, colors: ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#9b5de5'] }
    ],
    pet: [
      { id: 'none', name: 'Tanpa Pet', free: true },
      { id: 'burung', name: 'Burung Biru', cur: 'gold', price: 200 },
      { id: 'kucing', name: 'Kucing Oranye', cur: 'gold', price: 300 },
      { id: 'naga', name: 'Naga Mini', cur: 'diamond', price: 8 }
    ],
    item: [
      { id: 'nyawa', name: 'Nyawa Cadangan', cur: 'gold', price: 60, desc: '+1 nyawa di awal level (otomatis dipakai)' },
      { id: 'perisai', name: 'Perisai', cur: 'gold', price: 90, desc: 'Menahan 1 serangan musuh atau duri' }
    ]
  };
  const CATS = ['skin', 'fx', 'pet'];                 // kategori yang bisa dipakai/dilepas
  const ITEM_IDS = ['nyawa', 'perisai'];              // item habis-pakai
  function findItem(cat, id) {
    const list = Object.prototype.hasOwnProperty.call(CATALOG, cat) ? CATALOG[cat] : null;
    if (!list) return null;
    for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function defaultSave() {
    const d = { v: 3, gold: 0, diamond: 0, unlocked: 0, worlds: 1, best: [], stars: [], boss: [], owned: {}, equip: {}, items: { nyawa: 0, perisai: 0 } };
    for (let i = 0; i < LEVELS.length; i++) { d.best.push(0); d.stars.push(0); }
    for (let w = 0; w < WORLDS.length; w++) d.boss.push(false);
    d.lastWorld = 0; d.lastPortal = 0; d.hub = [];
    for (let w = 0; w < WORLDS.length; w++) { const c = []; for (let i = 0; i < hubCoinCount(HUBS[w]); i++) c.push(0); d.hub.push({ coins: c, chest: 0 }); }
    CATS.forEach(c => { const def = CATALOG[c][0].id; d.owned[c] = [def]; d.equip[c] = def; });
    return d;
  }
  const toNum = (v, max) => { v = Math.floor(Number(v)); return (isFinite(v) && v > 0) ? Math.min(v, max) : 0; };

  // Validasi: apa pun isi penyimpanan, hasilnya selalu data yang utuh dan aman dipakai
  function sanitizeSave(raw) {
    const d = defaultSave();
    if (!raw || typeof raw !== 'object') return d;
    d.gold = toNum(raw.gold, 999999);
    d.diamond = toNum(raw.diamond, 99999);
    d.unlocked = Math.min(toNum(raw.unlocked, 9999), LEVELS.length - 1);
    for (let i = 0; i < LEVELS.length; i++) {
      d.best[i] = Array.isArray(raw.best) ? toNum(raw.best[i], 99999999) : 0;
      d.stars[i] = Array.isArray(raw.stars) ? Math.min(toNum(raw.stars[i], 3), 3) : 0;
      if (d.best[i] > 0 && d.stars[i] === 0) d.stars[i] = 1;            // data lama: level selesai = minimal 1 bintang
    }
    for (let w = 0; w < WORLDS.length; w++) d.boss[w] = Array.isArray(raw.boss) && raw.boss[w] === true;
    d.lastWorld = Math.min(toNum(raw.lastWorld, 4), WORLDS.length - 1);
    d.lastPortal = Math.min(toNum(raw.lastPortal, 999), LEVELS.length - 1);
    for (let w = 0; w < WORLDS.length; w++) {                          // koin & peti jelajah yang sudah diambil
      const rh = (Array.isArray(raw.hub) && raw.hub[w] && typeof raw.hub[w] === 'object') ? raw.hub[w] : null;
      for (let i = 0; i < d.hub[w].coins.length; i++) d.hub[w].coins[i] = (rh && Array.isArray(rh.coins) && rh.coins[i] === 1) ? 1 : 0;
      d.hub[w].chest = (rh && rh.chest === 1) ? 1 : 0;
    }
    CATS.forEach(c => {
      const def = CATALOG[c][0].id;
      const list = (raw.owned && Array.isArray(raw.owned[c])) ? raw.owned[c] : [];
      d.owned[c] = [];
      [def].concat(list).forEach(id => {
        if (typeof id === 'string' && findItem(c, id) && d.owned[c].indexOf(id) < 0) d.owned[c].push(id);
      });
      const eq = raw.equip ? raw.equip[c] : null;
      d.equip[c] = (typeof eq === 'string' && d.owned[c].indexOf(eq) >= 0) ? eq : def;
    });
    ITEM_IDS.forEach(k => { d.items[k] = (raw.items && typeof raw.items === 'object') ? toNum(raw.items[k], 99) : 0; });
    for (let w = 0; w < WORLDS.length; w++) if (d.boss[w]) {              // boss yang sudah kalah: pastikan skin & progres konsisten
      const sk = BOSS_REWARDS[w].skin;
      if (d.owned.skin.indexOf(sk) < 0) d.owned.skin.push(sk);
      if (d.stars[w * LEVELS_PER_WORLD + 5] === 0) d.stars[w * LEVELS_PER_WORLD + 5] = 1;
    }
    for (let i = 0; i < LEVELS.length; i++) if (d.stars[i] > 0) d.unlocked = Math.max(d.unlocked, Math.min(i + 1, LEVELS.length - 1));
    d.worlds = Math.floor(d.unlocked / LEVELS_PER_WORLD) + 1;
    d.lastWorld = Math.min(d.lastWorld, d.worlds - 1);
    return d;
  }
  function readKey(key) { try { const t = localStorage.getItem(key); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
  function loadSave() {                 // utama rusak -> coba cadangan -> terakhir data baru
    let raw = readKey('jkm_save');
    if (!raw || typeof raw !== 'object') raw = readKey('jkm_save_bak');
    return sanitizeSave(raw);
  }
  function persist() {                  // simpan + cadangan (versi sebelumnya)
    try {
      const t = JSON.stringify(save);
      const prev = localStorage.getItem('jkm_save');
      localStorage.setItem('jkm_save_bak', prev || t);
      localStorage.setItem('jkm_save', t);
    } catch (e) { /* abaikan */ }
  }
  const save = loadSave();
  persist();                            // memigrasi data v1.1 ke format baru
  const isOwned = (cat, id) => save.owned[cat].indexOf(id) >= 0;

  function buyItem(cat, id) {
    const it = findItem(cat, id);
    if (!it || it.free || it.boss !== undefined) return { ok: false, msg: 'Item tidak ditemukan' };
    const consumable = cat === 'item';
    if (!consumable && isOwned(cat, id)) return { ok: false, msg: 'Sudah dimiliki' };
    if (consumable && save.items[id] >= 99) return { ok: false, msg: 'Stok sudah penuh' };
    if (save[it.cur] < it.price) return { ok: false, msg: (it.cur === 'gold' ? 'Gold' : 'Diamond') + ' tidak cukup' };
    save[it.cur] -= it.price;
    if (consumable) save.items[id]++; else save.owned[cat].push(id);
    persist();
    return { ok: true, msg: it.name + ' dibeli!' };
  }
  function equipItem(cat, id) {
    if (CATS.indexOf(cat) < 0 || !isOwned(cat, id)) return false;
    save.equip[cat] = id;
    persist();
    return true;
  }
  let lv = null;            // level yang sedang aktif
  let curLevel = 0;
  let W = 480, camX = 0, camLook = 0, tNow = 0;
  let state = 'menu';       // menu | play | pause | win | over
  let score = 0, baseScore = 0, lives = START_LIVES, coinsGot = 0;
  const tiles = {};
  let skyCv = null, farCv = null, midCv = null, sunCv = null, cloudCv = null, stars = [];

  const p = { x: 0, y: 0, w: 16, h: 28, vx: 0, vy: 0, prevBottom: 0, onGround: false, face: 1,
              coyote: 0, buffer: 0, inv: 0, stun: 0, runT: 0, runDir: 0, landT: 0, shield: false, hitX: false, hitY: 0 };
  const safe = { x: 0, y: 0, t: 0 };
  const inp = { left: false, right: false, jump: false, jumpPressed: false };

  function tileAt(c, r) {
    if (c < 0 || c >= lv.cols) return 1;          // dinding di kiri & kanan peta
    if (r < 0 || r >= ROWS) return 0;
    return lv.grid[r * lv.cols + c];
  }
  function solid(c, r) { const t = tileAt(c, r); return t === 1 || t === 2; }
  function support(c, r) { const t = tileAt(c, r); return t === 1 || t === 2 || t === 4; }

  // Arena boss: lebar menyesuaikan layar, tanah rata + platform untuk menghindar
  function arenaSpec(s) {
    const cols = Math.max(26, Math.ceil(W / T) + 1);
    const at = f => Math.round(cols * f);
    const a = Object.assign({}, s, { cols: cols, ground: [[0, cols]], plats: [], blocks: [], spikes: [], slimes: [], bats: [],
      jumpers: [], chargers: [], turrets: [], coinRows: [], arcs: [], flag: -1 });
    const layout = {
      guardian: [[0.12, 6, 4], [0.72, 6, 4], [0.42, 4, 4]],
      golem: [[0.08, 6, 5], [0.76, 6, 5], [0.42, 6, 4]],
      frost: [[0.1, 6, 4], [0.42, 6, 4], [0.74, 6, 4]],
      titan: [[0.1, 6, 4], [0.45, 4, 4], [0.8, 6, 4]],
      king: [[0.08, 6, 4], [0.45, 4, 4], [0.8, 6, 4]]
    }[s.boss];
    layout.forEach(q => { const c = at(q[0]); a.plats.push([c, q[1], q[2]]); a.coinRows.push([c, q[1] - 1, q[2]]); });
    return a;
  }
  // t: 0 slime, 2 pelompat, 3 penyerbu, 4 meriam
  function groundEnemy(t, c, n, s) {
    const h = t === 4 ? 24 : 18, w = t === 4 ? 22 : 24;
    return { t: t, w: w, h: h, x: c * T + (t === 4 ? 1 : 0), y: GROUND_ROW * T - h, by: GROUND_ROW * T - h, dir: (n % 2) ? 1 : -1,
      sp: t === 3 ? s.slimeSpeed * 0.9 : s.slimeSpeed, s: 0, dead: 0, ph: n * 0.6, ox: 0, oy: 0, range: 0,
      vy: 0, air: false, jt: 0.8 + n * 0.35, alert: 0, charging: 0, shootT: 1.0, fdir: -1, glow: false };
  }
  function createBoss(id, cols) {
    const def = BOSS_DEFS[id];
    return { id: id, def: def, x: cols * T - 4 * T - def.w, y: -def.h - 30, w: def.w, h: def.h, hp: def.hp, maxHp: def.hp,
      st: 'wait', t: 0, face: -1, dir: -1, vx: 0, vy: 0, vuln: false, invT: 0, hurtT: 0, n: 0, k: 0, rx: [],
      p2: false, hidden: false, dead: false, dt2: 0, seed: 12345 + def.hp };
  }

  function buildRuntime(i) { buildFromSpec(LEVELS[i].boss ? arenaSpec(LEVELS[i]) : LEVELS[i]); }
  function buildFromSpec(s) {
    const grid = new Uint8Array(s.cols * ROWS);
    const set = (c, r, v) => { if (c >= 0 && c < s.cols && r >= 0 && r < ROWS) grid[r * s.cols + c] = v; };
    s.ground.forEach(g => { for (let c = g[0]; c < g[1]; c++) for (let r = GROUND_ROW; r < ROWS; r++) set(c, r, 1); });
    s.plats.forEach(q => { for (let k = 0; k < q[2]; k++) set(q[0] + k, q[1], 4); });
    s.blocks.forEach(q => { for (let x = 0; x < q[2]; x++) for (let y = 0; y < q[3]; y++) set(q[0] + x, q[1] + y, 2); });
    s.spikes.forEach(q => { for (let k = 0; k < q[1]; k++) set(q[0] + k, GROUND_ROW - 1, 3); });

    const coins = [];
    const addCoin = (c, r, dy) => coins.push({ x: c * T + T / 2, y: r * T + T / 2 + (dy || 0), got: false, id: coins.length, ph: coins.length * 0.37 });
    s.coinRows.forEach(q => { for (let k = 0; k < q[2]; k++) addCoin(q[0] + k, q[1]); });
    s.arcs.forEach(q => { for (let k = 0; k < q[2]; k++) addCoin(q[0] + k, q[1], (k > 0 && k < q[2] - 1) ? -T : 0); });

    const enemies = [];
    s.slimes.forEach((c, n) => enemies.push(groundEnemy(0, c, n, s)));
    s.jumpers.forEach((c, n) => enemies.push(groundEnemy(2, c, n, s)));
    s.chargers.forEach((c, n) => enemies.push(groundEnemy(3, c, n, s)));
    s.turrets.forEach((c, n) => enemies.push(groundEnemy(4, c, n, s)));
    s.bats.forEach((q, n) => enemies.push({ t: 1, w: 26, h: 16, x: q[0] * T, y: q[1] * T, dir: 1,
      sp: 50, s: 0, dead: 0, ph: n * 1.3, ox: q[0] * T, oy: q[1] * T, range: 72 }));

    const pits = [];                         // jurang = celah antar tanah (digambar gelap agar jelas berbahaya)
    for (let i2 = 0; i2 < s.ground.length - 1; i2++) pits.push([s.ground[i2][1] * T, s.ground[i2 + 1][0] * T]);
    lv = { spec: s, cols: s.cols, grid: grid, coins: coins, enemies: enemies, coinsTotal: coins.length, pits: pits,
           boss: s.boss ? createBoss(s.boss, s.cols) : null, hub: !!s.hub, portals: s.portals || [], near: null };
    if (s.hub) { const hc = save.hub[s.world].coins; lv.coins.forEach(c => { if (hc[c.id] === 1) c.got = true; }); }
  }
  const maxCam = () => Math.max(0, lv.cols * T - W);

  /* ================= 6. LATAR BELAKANG & TILE ================= */
  function hex2rgb(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function lerpHex(a, b, t) {
    const A1 = hex2rgb(a), B1 = hex2rgb(b);
    return 'rgb(' + Math.round(A1[0] + (B1[0] - A1[0]) * t) + ',' + Math.round(A1[1] + (B1[1] - A1[1]) * t) + ',' + Math.round(A1[2] + (B1[2] - A1[2]) * t) + ')';
  }
  function newCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  function mkLayer(color, base, a1, a2, f1, f2, deco, decoX) {
    const cv = newCanvas(LAYER_W, H), x = cv.getContext('2d');
    x.fillStyle = color;
    const top = GROUND_ROW * T + 6;
    for (let px = 0; px < LAYER_W; px += 6) {
      let h = base + a1 * Math.sin(px / LAYER_W * TAU * f1) + a2 * Math.sin(px / LAYER_W * TAU * f2 + 1);
      h = Math.round(h / 6) * 6;
      x.fillRect(px, top - h, 6, H - (top - h));
    }
    if (decoX) {
      const g = GROUND_ROW * T;
      decoX.forEach(px => {
        if (deco === 0) {                       // pohon
          x.fillStyle = '#6b4222'; x.fillRect(px + 8, g - 22, 6, 22);
          x.fillStyle = '#2f9e55'; x.fillRect(px, g - 46, 22, 24); x.fillRect(px + 4, g - 54, 14, 10);
          x.fillStyle = '#58c97a'; x.fillRect(px + 3, g - 44, 6, 4);
        } else if (deco === 1) {                // kaktus
          x.fillStyle = '#4f8f3e'; x.fillRect(px + 8, g - 40, 6, 40); x.fillRect(px, g - 28, 8, 5); x.fillRect(px, g - 36, 5, 13); x.fillRect(px + 14, g - 24, 8, 5); x.fillRect(px + 17, g - 32, 5, 13);
          x.fillStyle = '#7ec062'; x.fillRect(px + 9, g - 38, 2, 30);
        } else if (deco === 3) {                // pinus bersalju
          x.fillStyle = '#5b4636'; x.fillRect(px + 9, g - 12, 5, 12);
          x.fillStyle = '#2d6a4f'; x.fillRect(px + 2, g - 26, 19, 14); x.fillRect(px + 5, g - 38, 13, 12); x.fillRect(px + 8, g - 48, 7, 10);
          x.fillStyle = '#ffffff'; x.fillRect(px + 2, g - 26, 19, 4); x.fillRect(px + 5, g - 38, 13, 4); x.fillRect(px + 8, g - 48, 7, 4);
        } else if (deco === 4) {                // pilar kastil + obor
          x.fillStyle = '#5a5d70'; x.fillRect(px + 4, g - 54, 14, 54);
          x.fillStyle = '#7a7e94'; x.fillRect(px + 2, g - 58, 18, 6); x.fillRect(px + 2, g - 6, 18, 6);
          x.fillStyle = '#ff9f1c'; x.fillRect(px + 9, g - 40, 4, 7); x.fillStyle = '#ffd166'; x.fillRect(px + 10, g - 38, 2, 3);
        } else {                                // kristal
          x.fillStyle = '#5fe0cf'; x.fillRect(px + 6, g - 30, 6, 30); x.fillRect(px, g - 18, 5, 18); x.fillRect(px + 13, g - 22, 5, 22);
          x.fillStyle = '#c9fff7'; x.fillRect(px + 7, g - 28, 2, 12);
        }
      });
    }
    return cv;
  }

  function buildTheme(th) {
    const mk = (rows, pal) => mkSprite(rows, pal, 3);
    tiles.dirt = mk(DIRT_ROWS, { d: th.dirt, D: th.dirtDk });
    tiles.grass = mk(GRASS_ROWS, { g: th.grass, G: th.grassHi, d: th.dirt, D: th.dirtDk });
    tiles.brick = mk(BRICK_ROWS, { b: th.brick, h: th.brickHi, m: th.mortar });
    tiles.plat = mk(PLAT_ROWS, { b: th.brick, h: th.brickHi, m: th.mortar });
    tiles.spike = mk(SPIKE_ROWS, { s: '#e6e9f0', S: '#8d99ae' });

    skyCv = newCanvas(1, 16);
    const sx = skyCv.getContext('2d');
    for (let i = 0; i < 16; i++) { sx.fillStyle = lerpHex(th.sky[0], th.sky[1], i / 15); sx.fillRect(0, i, 1, 1); }

    farCv = mkLayer(th.far, 70, 38, 22, 2, 5, 0, null);
    midCv = mkLayer(th.mid, 28, 16, 10, 3, 7, th.deco, [30, 150, 250, 380]);
    sunCv = mkSprite(SUN_ROWS, { y: th.sun }, 4);
    cloudCv = mkSprite(CLOUD_ROWS, { c: th.cloud }, 4);

    stars = [];
    if (th.stars) for (let i = 0; i < 40; i++) stars.push({ x: Math.random() * 700, y: Math.random() * 150, ph: Math.random() * 5 });
  }

  function prepareLevel(i) {
    buildRuntime(i);
    buildTheme(THEMES[LEVELS[i].theme]);
  }
  function prepareHub(w) {
    buildFromSpec(HUBS[w]);
    buildTheme(THEMES[WORLDS[w].theme]);
  }

  /* ================= 7. PARTIKEL & TEKS MENGAMBANG (pool tetap) ================= */
  const PN = 48, parts = [];
  for (let i = 0; i < PN; i++) parts.push({ a: 0, x: 0, y: 0, vx: 0, vy: 0, t: 0, c: '#fff', g: 600 });
  const texts = [];
  for (let i = 0; i < 8; i++) texts.push({ a: 0, x: 0, y: 0, t: 0, s: '', c: '#fff' });

  function burst(x, y, color, n) {
    let k = 0;
    for (let i = 0; i < PN && k < n; i++) {
      const q = parts[i];
      if (q.a) continue;
      q.a = 1; q.x = x; q.y = y; q.vx = (Math.random() - 0.5) * 170; q.vy = -Math.random() * 150 - 30; q.t = 0.5; q.c = color; q.g = 600; k++;
    }
  }
  function floatText(x, y, s, c) {
    for (let i = 0; i < texts.length; i++) {
      const q = texts[i];
      if (q.a) continue;
      q.a = 1; q.x = x; q.y = y; q.t = 0.8; q.s = s; q.c = c; return;
    }
  }
  function trailDot(x, y, color) {          // partikel jejak efek visual (tanpa gravitasi)
    for (let i = 0; i < PN; i++) {
      const q = parts[i];
      if (q.a) continue;
      q.a = 1; q.x = x; q.y = y; q.vx = (Math.random() - 0.5) * 24; q.vy = -8 - Math.random() * 22; q.t = 0.42; q.c = color; q.g = 0;
      return;
    }
  }
  function clearFx() { parts.forEach(q => { q.a = 0; }); texts.forEach(q => { q.a = 0; }); }
  function updateFx(dt) {
    for (let i = 0; i < PN; i++) {
      const q = parts[i];
      if (!q.a) continue;
      q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.t -= dt;
      if (q.t <= 0) q.a = 0;
    }
    for (let i = 0; i < texts.length; i++) {
      const q = texts[i];
      if (!q.a) continue;
      q.y -= 30 * dt; q.t -= dt;
      if (q.t <= 0) q.a = 0;
    }
  }

  /* ================= 8. INPUT ================= */
  const releasers = [];
  function releaseAll() {
    inp.left = inp.right = inp.jump = inp.jumpPressed = false;
    releasers.forEach(f => f());
  }

  // Tombol layar: tiap jari dicatat; dilepas = langsung berhenti (tidak macet)
  function hold(id, key) {
    const b = $(id), ids = new Set();
    const sync = () => { inp[key] = ids.size > 0; b.classList.toggle('down', ids.size > 0); };
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      try { b.setPointerCapture(e.pointerId); } catch (x) { /* abaikan */ }
      ids.add(e.pointerId);
      if (key === 'jump') inp.jumpPressed = true;
      sync();
      audioInit();
    });
    const up = e => { ids.delete(e.pointerId); sync(); };
    ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave'].forEach(n => b.addEventListener(n, up));
    b.addEventListener('contextmenu', e => e.preventDefault());
    releasers.push(() => { ids.clear(); sync(); });
  }
  hold('btnLeft', 'left');
  hold('btnRight', 'right');
  hold('btnJump', 'jump');

  // Pengaman tambahan: jika semua jari terangkat, lepaskan semua tombol
  const safeRelease = e => { if (!e.touches || e.touches.length === 0) releaseAll(); };
  window.addEventListener('touchend', safeRelease);
  window.addEventListener('touchcancel', safeRelease);
  window.addEventListener('blur', releaseAll);

  // Keyboard (hanya untuk uji di komputer; game tetap penuh bisa dimainkan tanpa keyboard)
  const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump' };
  window.addEventListener('keydown', e => {
    audioInit();
    const k = KEYS[e.code];
    if (k) {
      e.preventDefault();
      if (k === 'jump' && !inp.jump) inp.jumpPressed = true;
      inp[k] = true;
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      if (state === 'play') pauseGame(); else resumeGame();
    }
  });
  window.addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) inp[k] = false; });

  /* ================= 9. UPDATE (LOGIKA) ================= */
  function moveBody(b, dt) {
    b.hitX = false; b.hitY = 0;
    const pb = b.y + b.h;                 // posisi kaki sebelum bergerak (untuk platform satu arah)
    b.x += b.vx * dt;
    let c0 = Math.floor(b.x / T), c1 = Math.floor((b.x + b.w - 0.01) / T);
    let r0 = Math.floor(b.y / T), r1 = Math.floor((b.y + b.h - 0.01) / T);
    outerX:
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (solid(c, r)) {
          if (b.vx > 0) b.x = c * T - b.w; else if (b.vx < 0) b.x = (c + 1) * T;
          b.vx = 0; b.hitX = true;
          break outerX;
        }
      }
    }
    b.y += b.vy * dt;
    c0 = Math.floor(b.x / T); c1 = Math.floor((b.x + b.w - 0.01) / T);
    r0 = Math.floor(b.y / T); r1 = Math.floor((b.y + b.h - 0.01) / T);
    outerY:
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (solid(c, r) || (b.vy > 0 && tileAt(c, r) === 4 && pb <= r * T + 0.5)) {
          if (b.vy > 0) { b.y = r * T - b.h; b.hitY = 1; } else if (b.vy < 0) { b.y = (r + 1) * T; b.hitY = -1; }
          b.vy = 0;
          break outerY;
        }
      }
    }
  }

  function touchingSpike(b) {
    const c0 = Math.floor(b.x / T), c1 = Math.floor((b.x + b.w - 0.01) / T);
    const r0 = Math.floor(b.y / T), r1 = Math.floor((b.y + b.h - 0.01) / T);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (tileAt(c, r) === 3) {
          const sx = c * T + 4, sy = r * T + 10;
          if (b.x < sx + T - 8 && b.x + b.w > sx && b.y < sy + T - 10 && b.y + b.h > sy) return true;
        }
      }
    }
    return false;
  }

  function resetPlayer() {
    p.x = 2 * T + 4; p.y = GROUND_ROW * T - p.h; p.vx = 0; p.vy = 0;
    p.face = 1; p.onGround = false; p.coyote = 0; p.buffer = 0; p.inv = 0.8; p.stun = 0; p.runT = 0; p.runDir = 0; p.landT = 0;
    safe.x = p.x; safe.y = p.y; safe.t = 0;
  }

  // Terkena musuh (knockback) atau duri/jurang (kembali ke posisi aman)
  function damage(srcX, respawn, kind) {
    if (window.JKM_DEBUG && window.JKM_ON_DAMAGE) window.JKM_ON_DAMAGE(srcX, respawn, kind);   // hook uji otomatis
    if (p.shield && kind !== 'pit') {                  // perisai menahan 1 serangan (bukan jatuh ke jurang)
      p.shield = false; p.inv = 1.2; p.stun = 0;
      p.vy = respawn ? -340 : -220;
      if (!respawn) p.vx = (p.x + p.w / 2 < srcX ? -1 : 1) * 120;
      p.onGround = false;
      SFX.shield(); setHud();
      burst(p.x + p.w / 2, p.y + p.h / 2, '#4cc9f0', 10);
      floatText(p.x - 8, p.y - 6, 'Perisai!', '#a8e8ff');
      return;
    }
    lives--; setHud(); SFX.hurt();
    burst(p.x + p.w / 2, p.y + p.h / 2, '#ef476f', 10);
    if (lives <= 0) { gameOver(); return; }
    if (respawn) {
      p.x = safe.x; p.y = safe.y; p.vx = 0; p.vy = 0; p.stun = 0; p.runT = 0; p.inv = 1.6;
    } else {
      p.inv = 1.6; p.vy = -300; p.stun = 0.25; p.onGround = false;
      p.vx = (p.x + p.w / 2 < srcX ? -1 : 1) * 180;
    }
  }

  // Efek visual yang dipakai: jejak partikel saat bergerak/melompat
  let fxTimer = 0, fxIdx = 0;
  function emitTrail(dt) {
    const id = save.equip.fx;
    if (id === 'none') return;
    fxTimer -= dt;
    if (fxTimer > 0 || (p.onGround && Math.abs(p.vx) < 60)) return;
    fxTimer = 0.04;
    const it = findItem('fx', id);
    if (!it || !it.colors) return;
    trailDot(p.x + p.w / 2 - p.face * 6 + (Math.random() - 0.5) * 6, p.y + p.h - 6 + (Math.random() - 0.5) * 10, it.colors[fxIdx++ % it.colors.length]);
  }

  // Pet: mengikuti pemain dengan halus, tidak punya tabrakan (tidak mengganggu gameplay)
  const pet = { x: 0, y: 0 };
  function resetPet() { pet.x = p.x - 20; pet.y = p.y - 10; }
  function updatePet(dt) {
    if (save.equip.pet === 'none') return;
    const tx = p.x + p.w / 2 - p.face * 26 - 10, ty = p.y - 8 + Math.sin(tNow * 5) * 3;
    if (Math.abs(tx - pet.x) > W) { pet.x = tx; pet.y = ty; }
    pet.x += (tx - pet.x) * Math.min(1, 6 * dt);
    pet.y += (ty - pet.y) * Math.min(1, 6 * dt);
  }

  function updatePlayer(dt) {
    const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if (p.stun > 0) {
      p.stun -= dt;
    } else {
      if (dir) {
        if (dir === p.runDir) p.runT += dt; else { p.runDir = dir; p.runT = 0; }
        p.face = dir;
      } else { p.runT = 0; p.runDir = 0; }
      const sp = WALK + (RUN - WALK) * clamp((p.runT - 0.2) / 0.4, 0, 1);   // jalan lalu lari
      const ice = lv.spec.ice && p.onGround;                                 // dunia salju: lantai licin
      p.vx += (dir * sp - p.vx) * Math.min(1, (dir ? (ice ? 5 : 14) : (ice ? 2.2 : 20)) * dt);
    }

    // Lompat (coyote time & jump buffer agar terasa responsif)
    p.coyote = p.onGround ? 0.1 : p.coyote - dt;
    p.buffer = inp.jumpPressed ? 0.12 : p.buffer - dt;
    inp.jumpPressed = false;
    if (p.buffer > 0 && p.coyote > 0 && p.stun <= 0) {
      p.vy = -JUMP_V; p.buffer = 0; p.coyote = 0; p.onGround = false; SFX.jump();
      burst(p.x + p.w / 2, p.y + p.h, '#e9e2d0', 3);          // debu saat lompat
    }

    p.vy += GRAV * dt * (p.vy < 0 && !inp.jump ? 2.2 : 1);   // lepas tombol = lompat lebih pendek
    if (p.vy > MAX_FALL) p.vy = MAX_FALL;

    p.prevBottom = p.y + p.h;
    const vyBefore = p.vy;
    moveBody(p, dt);
    p.onGround = p.hitY === 1;
    if (p.onGround && vyBefore > 280) {                      // mendarat dari ketinggian: gepeng + debu
      p.landT = 0.12;
      burst(p.x + p.w / 2, p.y + p.h, '#e9e2d0', 4);
    }
    if (p.landT > 0) p.landT -= dt;
    if (p.inv > 0) p.inv -= dt;
    emitTrail(dt);

    // Catat posisi aman (tanah, bukan dekat duri) untuk respawn
    if (p.onGround) {
      safe.t -= dt;
      if (safe.t <= 0) {
        safe.t = 0.25;
        const cl = Math.floor((p.x + 2) / T), cr = Math.floor((p.x + p.w - 2) / T), cm = Math.floor((p.x + p.w / 2) / T);
        const rb = Math.floor((p.y + p.h + 1) / T), rf = Math.floor((p.y + p.h - 1) / T);
        if (support(cl, rb) && support(cr, rb) && tileAt(cm - 1, rf) !== 3 && tileAt(cm, rf) !== 3 && tileAt(cm + 1, rf) !== 3) {
          safe.x = p.x; safe.y = p.y;
        }
      }
    }

    // Duri & jurang
    if (p.inv <= 0 && touchingSpike(p)) { damage(0, true, 'spike'); return false; }
    if (p.y > H + 40) { damage(0, true, 'pit'); return false; }
    return true;
  }

  function walkStep(e, sp, dt) {            // jalan; berbalik di tepi, dinding, atau duri
    const nx = e.x + e.dir * sp * dt;
    const fc = Math.floor((e.dir > 0 ? nx + e.w : nx) / T);
    const feetR = GROUND_ROW - 1;
    const ahead = fc + e.dir * 3;           // menjaga jarak 3 kolom dari tepi jurang (adil bagi pemain)
    if (solid(fc, feetR) || tileAt(fc, feetR) === 3 || !solid(fc, feetR + 1) || !solid(ahead, feetR + 1)) e.dir = -e.dir; else e.x = nx;
  }

  function updateEnemies(dt) {
    for (let i = 0; i < lv.enemies.length; i++) {
      const e = lv.enemies[i];
      if (e.s === 1) { e.dead -= dt; if (e.dead <= 0) e.s = 2; continue; }
      if (e.s === 2) continue;

      if (e.t === 0) {
        walkStep(e, e.sp, dt);                                           // slime
      } else if (e.t === 1) {                                            // kelelawar: terbang bolak-balik
        e.x += e.dir * e.sp * dt;
        if (e.x < e.ox - e.range) { e.x = e.ox - e.range; e.dir = 1; }
        else if (e.x > e.ox + e.range) { e.x = e.ox + e.range; e.dir = -1; }
        e.y = e.oy + Math.sin(tNow * 3 + e.ph) * 18;
      } else if (e.t === 2) {                                            // pelompat: berjalan sambil melompat-lompat
        e.jt -= dt;
        if (e.air) {
          e.vy += GRAV * 0.85 * dt; e.y += e.vy * dt; e.x += e.dir * e.sp * dt;
          if (e.y >= e.by && e.vy > 0) { e.y = e.by; e.vy = 0; e.air = false; }
        } else {
          walkStep(e, e.sp, dt);
          if (e.jt <= 0) { e.air = true; e.vy = -310; e.jt = 1.3; }
        }
      } else if (e.t === 3) {                                            // penyerbu: waspada lalu mengejar
        const dx = (p.x + p.w / 2) - (e.x + e.w / 2);
        const near = Math.abs(dx) < 7 * T && Math.abs((p.y + p.h) - (e.y + e.h)) < 44;
        if (near && e.alert === 0 && e.charging <= 0) { e.alert = 0.4; e.dir = dx > 0 ? 1 : -1; }
        if (e.alert > 0) { e.alert -= dt; if (e.alert <= 0) { e.alert = 0; e.charging = 1.4; } }
        else if (e.charging > 0) { e.charging -= dt; walkStep(e, 115, dt); }
        else walkStep(e, e.sp, dt);
      } else {                                                           // meriam: menembak bola api ke arah pemain
        const dx = (p.x + p.w / 2) - (e.x + e.w / 2);
        const inRange = Math.abs(dx) < 15 * T && Math.abs(dx) > 4.5 * T && Math.abs(p.y - e.y) < 90;   // tidak menembak dari jarak dekat
        e.fdir = dx < 0 ? -1 : 1;
        if (!inRange) e.shootT = Math.max(e.shootT, 0.9); else e.shootT -= dt;
        e.glow = inRange && e.shootT < 0.45;
        if (inRange && e.shootT <= 0) {
          e.shootT = 2.4;
          shoot('fire', e.fdir < 0 ? e.x - 10 : e.x + e.w, e.y + 7, e.fdir * 150, 0, 0, 10, 10);
          SFX.shot();
        }
      }

      if (p.x < e.x + e.w && p.x + p.w > e.x && p.y < e.y + e.h && p.y + p.h > e.y) {
        const above = p.vy > 0 && p.prevBottom <= e.y + 6;
        if (e.t === 4) {                                                 // meriam: tidak bisa dikalahkan, hanya jadi pijakan memantul
          if (above) { p.vy = -340; p.onGround = false; SFX.click(); }
          else if (p.inv <= 0) { damage(e.x + e.w / 2, false); if (state !== 'play') return; }
        } else if (above) {                                              // diinjak dari atas = musuh kalah
          e.s = 1; e.dead = 0.3;
          p.vy = inp.jump ? -430 : -300; p.onGround = false;
          score += 100; setHud(); SFX.stomp();
          burst(e.x + e.w / 2, e.y + e.h / 2, e.t === 1 ? '#b57bee' : '#74d3a0', 8);
          floatText(e.x, e.y - 6, '+100', '#ffd166');
        } else if (p.inv <= 0) {
          damage(e.x + e.w / 2, false);
          if (state !== 'play') return;
        }
      }
    }
  }

  /* ================= 9B. PROYEKTIL & BOSS ================= */
  let shake = 0;                            // getaran layar (detik)
  const shots = [];
  for (let i = 0; i < 24; i++) shots.push({ a: 0, k: '', x: 0, y: 0, vx: 0, vy: 0, g: 0, w: 8, h: 8, t: 0, wt: 0 });
  function shoot(k, x, y, vx, vy, g, w, h) {
    for (let i = 0; i < shots.length; i++) {
      const q = shots[i];
      if (q.a) continue;
      q.a = 1; q.k = k; q.x = x; q.y = y; q.vx = vx; q.vy = vy; q.g = g; q.w = w; q.h = h; q.t = 0; q.wt = 0;
      return q;
    }
    return null;
  }
  function clearShots() { shots.forEach(q => { q.a = 0; }); }
  function updateShots(dt) {
    for (let i = 0; i < shots.length; i++) {
      const q = shots[i];
      if (!q.a) continue;
      if (q.k === 'pillar') {                                            // tiang api: peringatan dulu, baru menyala
        if (q.wt > 0) { q.wt -= dt; continue; }
        q.t -= dt;
        if (q.t <= 0) { q.a = 0; continue; }
      } else {
        q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
        if (q.x < -40 || q.x > lv.cols * T + 40 || q.y > H + 40) { q.a = 0; continue; }
        if ((q.k === 'fire' || q.k === 'ice') && solid(Math.floor((q.x + q.w / 2) / T), Math.floor((q.y + q.h / 2) / T))) { q.a = 0; continue; }
        if ((q.k === 'rock' || q.k === 'leaf') && q.y + q.h >= GROUND_ROW * T) {
          burst(q.x + q.w / 2, GROUND_ROW * T - 2, q.k === 'rock' ? '#b9a98f' : '#58d684', 4);
          q.a = 0; continue;
        }
      }
      if (p.inv <= 0 && p.x < q.x + q.w && p.x + p.w > q.x && p.y < q.y + q.h && p.y + p.h > q.y) {
        if (q.k !== 'pillar') q.a = 0;
        damage(q.x + q.w / 2, false);
        if (state !== 'play') return;
      }
    }
  }

  const GY = GROUND_ROW * T;
  function rnd(b) { b.seed = (b.seed * 1664525 + 1013904223) >>> 0; return b.seed / 4294967296; }   // acak yang bisa diulang
  function faceP(b) { b.face = (p.x + p.w / 2 > b.x + b.w / 2) ? 1 : -1; }
  function go(b, st, t) { b.st = st; b.t = t; }
  const arenaL = () => 6;
  const arenaR = () => lv.cols * T - 6;
  function setBossBar(v) {                  // false = sembunyikan, angka 0..1 = isi bar HP
    if (v === false) { el.bossBar.classList.add('hidden'); return; }
    el.bossBar.classList.remove('hidden');
    el.bossFill.style.width = Math.round(clamp(v, 0, 1) * 100) + '%';
  }
  function slam(b, color) { shake = 0.4; SFX.slam(); burst(b.x + b.w / 2, GY - 2, color || '#b9a98f', 10); }

  const BOSS_AI = {};

  // 1) Forest Guardian: menyeruduk lalu pusing menabrak dinding; melempar daun melengkung
  BOSS_AI.guardian = (b, dt) => {
    const ph2 = b.hp <= b.def.p2;
    b.t -= dt;
    switch (b.st) {
      case 'idle':
        faceP(b);
        if (b.t <= 0) { b.n++; if (b.n % 2) { b.dir = b.face; go(b, 'tele', 0.75); } else { b.k = 0; go(b, 'leaves', 0.55); } }
        break;
      case 'tele': if (b.t <= 0) { b.vx = b.dir * (ph2 ? 300 : 230); go(b, 'charge', 4); } break;
      case 'charge':
        b.x += b.vx * dt;
        if (b.x <= arenaL() || b.x + b.w >= arenaR()) {
          b.x = clamp(b.x, arenaL(), arenaR() - b.w); b.vx = 0;
          slam(b); b.vuln = true; go(b, 'stun', ph2 ? 2.6 : 3.2);
        }
        break;
      case 'stun': b.vuln = true; if (b.t <= 0) { b.vuln = false; go(b, 'idle', 0.8); } break;
      case 'leaves':
        if (b.t <= 0) {
          faceP(b);
          const dx = (p.x + p.w / 2) - (b.x + b.w / 2) + (b.k - 1) * 40;
          shoot('leaf', b.x + b.w / 2 - 6, b.y + 4, clamp(dx / 1.15, -260, 260), -260, 520, 12, 8);
          SFX.shot(); b.k++; b.t = 0.5;
          if (b.k >= (ph2 ? 4 : 3)) go(b, 'idle', 1.2);
        }
        break;
      case 'hurt': if (b.t <= 0) go(b, 'idle', 0.7); break;
    }
  };

  // 2) Shadow Golem: melompat membanting (gelombang kejut) dan hujan batu bertanda bayangan
  BOSS_AI.golem = (b, dt) => {
    const ph2 = b.hp <= b.def.p2;
    b.t -= dt;
    switch (b.st) {
      case 'idle':
        faceP(b);
        if (b.t <= 0) {
          b.n++;
          if (b.n % 2) go(b, 'crouch', ph2 ? 0.4 : 0.6);
          else {
            const L = arenaL() + 20, R = arenaR() - 20, cnt = ph2 ? 4 : 3;
            b.rx = [];
            for (let i = 0; i < cnt; i++) b.rx.push(i === 0 ? clamp(p.x + p.w / 2, L, R) : L + rnd(b) * (R - L));
            go(b, 'warn', 1.0);
          }
        }
        break;
      case 'crouch':
        if (b.t <= 0) { b.vx = clamp((p.x + p.w / 2 - (b.x + b.w / 2)) / 0.72, -260, 260); b.vy = -540; go(b, 'leap', 3); }
        break;
      case 'leap':
        b.vy += GRAV * dt; b.x = clamp(b.x + b.vx * dt, arenaL(), arenaR() - b.w); b.y += b.vy * dt;
        if (b.y + b.h >= GY && b.vy > 0) {
          b.y = GY - b.h; b.vy = 0; b.vx = 0;
          shoot('wave', b.x - 14, GY - 14, -170, 0, 0, 14, 14);
          shoot('wave', b.x + b.w, GY - 14, 170, 0, 0, 14, 14);
          slam(b); b.vuln = true; go(b, 'stuck', ph2 ? 2.4 : 3.0);
        }
        break;
      case 'stuck': b.vuln = true; if (b.t <= 0) { b.vuln = false; go(b, 'idle', 0.9); } break;
      case 'warn':
        if (b.t <= 0) {
          for (let i = 0; i < b.rx.length; i++) shoot('rock', b.rx[i] - 7, -20, 0, 60, 900, 14, 14);
          SFX.shot(); go(b, 'fall', 1.3);
        }
        break;
      case 'fall': if (b.t <= 0) go(b, 'idle', 0.9); break;
      case 'hurt': if (b.t <= 0) go(b, 'idle', 0.8); break;
    }
  };

  // 3) Frost Beast: menerkam (lompatan busur) dan menyembur pecahan es; lantai es licin
  BOSS_AI.frost = (b, dt) => {
    const ph2 = b.hp <= b.def.p2;
    b.t -= dt;
    switch (b.st) {
      case 'idle':
        faceP(b);
        if (b.t <= 0) { b.n++; b.k = 0; go(b, b.n % 2 ? 'crouch' : 'breath', b.n % 2 ? 0.5 : 0.6); }
        break;
      case 'crouch':
        if (b.t <= 0) { faceP(b); b.vx = clamp((p.x + p.w / 2 - (b.x + b.w / 2)) / 0.64, -330, 330); b.vy = -480; go(b, 'pounce', 3); }
        break;
      case 'pounce':
        b.vy += GRAV * dt; b.x = clamp(b.x + b.vx * dt, arenaL(), arenaR() - b.w); b.y += b.vy * dt;
        if (b.y + b.h >= GY && b.vy > 0) {
          b.y = GY - b.h; b.vy = 0; b.vx = 0; shake = 0.2; SFX.slam(); burst(b.x + b.w / 2, GY - 2, '#e0f4ff', 8);
          if (ph2 && b.k === 0) { b.k = 1; go(b, 'crouch', 0.28); }      // fase 2: menerkam dua kali berturut-turut
          else { b.vuln = true; go(b, 'rest', ph2 ? 2.4 : 3.0); }
        }
        break;
      case 'rest': b.vuln = true; if (b.t <= 0) { b.vuln = false; go(b, 'idle', 0.7); } break;
      case 'breath':
        if (b.t <= 0) {
          faceP(b);
          const yy = [GY - 16, GY - 90, GY - 16][b.k % 3];                // rendah, tinggi, rendah (lompat pendek = aman)
          shoot('ice', b.face > 0 ? b.x + b.w : b.x - 14, yy - 3, b.face * 240, 0, 0, 14, 6);
          SFX.shot(); b.k++; b.t = 0.6;
          if (b.k >= (ph2 ? 4 : 3)) { b.vuln = true; go(b, 'rest', ph2 ? 2.8 : 3.2); }
        }
        break;
      case 'hurt': if (b.t <= 0) go(b, 'idle', 0.7); break;
    }
  };

  // 4) Sand Titan: melayang menjatuhkan batu, lalu menukik ke tanah (saat itulah bisa diserang)
  BOSS_AI.titan = (b, dt) => {
    const ph2 = b.hp <= b.def.p2, HY = 52;
    b.t -= dt;
    switch (b.st) {
      case 'hover': {
        const tx = p.x + p.w / 2 - b.w / 2;
        b.x = clamp(b.x + clamp(tx - b.x, -1, 1) * 85 * dt, arenaL(), arenaR() - b.w);
        b.y = HY + Math.sin(tNow * 2.5) * 4; faceP(b);
        if (b.t <= 0) {
          shoot('rock', b.x + b.w / 2 - 7, b.y + b.h - 6, 0, 40, 700, 14, 14);
          SFX.shot(); b.k++; b.t = ph2 ? 0.85 : 1.15;
          if (b.k >= (ph2 ? 5 : 4)) go(b, 'aim', 0.9);
        }
        break;
      }
      case 'aim': {
        const tx = p.x + p.w / 2 - b.w / 2;
        b.x = clamp(b.x + clamp(tx - b.x, -1, 1) * 160 * dt, arenaL(), arenaR() - b.w);
        b.y = HY + Math.sin(tNow * 40) * 2;
        if (b.t <= 0) { b.vy = 120; go(b, 'dive', 3); }
        break;
      }
      case 'dive':
        b.vy = Math.min(b.vy + 1800 * dt, 640); b.y += b.vy * dt;
        if (b.y + b.h >= GY) { b.y = GY - b.h; b.vy = 0; slam(b, '#e9c46a'); b.vuln = true; go(b, 'down', ph2 ? 2.4 : 3.0); }
        break;
      case 'down': b.vuln = true; if (b.t <= 0) { b.vuln = false; go(b, 'rise', 1.0); } break;
      case 'rise':
        b.y -= ((GY - b.h) - HY) * dt;
        if (b.t <= 0) { b.y = HY; b.k = 0; go(b, 'hover', 0.8); }
        break;
      case 'hurt': if (b.t <= 0) go(b, 'rise', 1.0); break;
    }
  };

  // 5) Ancient King: tembakan bola api (rendah/tinggi), tebasan, dan teleportasi + tiang api di fase 2
  BOSS_AI.king = (b, dt) => {
    const ph2 = b.hp <= b.def.p2;
    b.t -= dt;
    switch (b.st) {
      case 'idle':
        faceP(b);
        if (b.t <= 0) {
          b.n++;
          const m = ph2 ? b.n % 3 : b.n % 2;
          if (m === 1) { b.k = 0; go(b, 'cast', 0.7); }
          else if (ph2 && m === 0) go(b, 'vanish', 0.45);
          else { b.dir = b.face; go(b, 'tele', 0.7); }
        }
        break;
      case 'cast':
        if (b.t <= 0) {
          faceP(b);
          const yy = [GY - 14, GY - 92, GY - 14][b.k % 3];                // rendah, tinggi, rendah (lompat pendek = aman)
          shoot('fire', b.face > 0 ? b.x + b.w : b.x - 12, yy, b.face * (ph2 ? 230 : 190), 0, 0, 12, 12);
          SFX.shot(); b.k++; b.t = ph2 ? 0.55 : 0.7;
          if (b.k >= 3) { b.vuln = true; go(b, 'tired', ph2 ? 2.8 : 3.4); }
        }
        break;
      case 'tele': if (b.t <= 0) { b.vx = b.dir * (ph2 ? 330 : 270); go(b, 'dash', 4); } break;
      case 'dash':
        b.x += b.vx * dt;
        if (b.x <= arenaL() || b.x + b.w >= arenaR()) {
          b.x = clamp(b.x, arenaL(), arenaR() - b.w); b.vx = 0; slam(b);
          b.vuln = true; go(b, 'tired', ph2 ? 2.8 : 3.4);
        }
        break;
      case 'tired': b.vuln = true; if (b.t <= 0) { b.vuln = false; go(b, 'idle', 0.8); } break;
      case 'vanish':
        b.hidden = true;
        if (b.t <= 0) {
          const c0 = p.x + p.w / 2, L = arenaL() + 12, R = arenaR() - 12, side = c0 < (L + R) / 2 ? 1 : -1;
          [c0, c0 + side * 100].forEach(px => {
            const q = shoot('pillar', clamp(px, L, R) - 9, GY - 110, 0, 0, 0, 18, 110);
            if (q) { q.wt = 0.9; q.t = 0.6; }
          });
          SFX.roar(); go(b, 'pillars', 1.6);
        }
        break;
      case 'pillars':
        b.hidden = true;
        if (b.t <= 0) {
          const left = p.x + p.w / 2 < (arenaL() + arenaR()) / 2;
          b.x = left ? arenaR() - b.w - 12 : arenaL() + 12;
          b.hidden = false; b.vuln = true; shake = 0.2; go(b, 'tired', 2.8);
        }
        break;
      case 'hurt': if (b.t <= 0) go(b, 'idle', 0.8); break;
    }
  };

  function hitBoss(b) {                     // pemain menginjak kepala boss saat boss pusing
    b.hp--; b.invT = 1.2; b.hurtT = 0.5; b.vuln = false;
    p.vy = -430; p.onGround = false; SFX.bosshit();
    burst(b.x + b.w / 2, b.y + 8, '#ffffff', 10);
    floatText(b.x + b.w / 2 - 6, b.y - 8, '-1', '#ffd166');
    setBossBar(b.hp / b.maxHp);
    if (b.hp <= 0) {                        // boss kalah
      b.st = 'dying'; b.t = 2.0; b.dt2 = 0; b.hidden = false; clearShots(); SFX.win(); shake = 0.6;
      return;
    }
    if (b.hp <= b.def.p2 && !b.p2) { b.p2 = true; toast('Boss marah! Lebih cepat!'); }
    go(b, 'hurt', 0.8);
  }

  function bossContact(b) {
    if (b.hidden || b.st === 'wait' || b.st === 'intro' || b.st === 'dying') return;
    if (!(p.x < b.x + b.w && p.x + p.w > b.x && p.y < b.y + b.h && p.y + p.h > b.y)) return;
    if (p.vy > 0 && p.prevBottom <= b.y + 18) {                          // diinjak dari atas
      if (b.vuln && b.invT <= 0) hitBoss(b);
      else { p.vy = -340; p.onGround = false; SFX.click(); floatText(b.x + b.w / 2 - 14, b.y - 6, 'Kebal!', '#cfd8dc'); }
      return;
    }
    if (b.vuln || b.st === 'hurt') return;                               // boss sedang pusing: tidak menyakiti
    if (p.inv <= 0) damage(b.x + b.w / 2, false);
  }

  function updateBoss(dt) {
    const b = lv.boss;
    if (!b) return;
    if (b.st === 'wait') {                                               // boss muncul saat pemain masuk arena
      if (p.x > 5 * T) {
        b.st = 'intro'; b.t = 1.7; el.bossName.textContent = b.def.name; setBossBar(0);
        toast('Boss: ' + b.def.name); musicStart('boss'); SFX.roar(); shake = 0.5;
      }
      return;
    }
    b.invT = Math.max(0, b.invT - dt); b.hurtT = Math.max(0, b.hurtT - dt);
    if (b.st === 'intro') {
      b.t -= dt;
      const k = clamp(1 - b.t / 1.7, 0, 1), ty = b.id === 'titan' ? 52 : GY - b.h;
      b.y = (-b.h - 30) + (ty + b.h + 30) * (1 - Math.pow(1 - k, 3));
      setBossBar(k);
      if (b.t <= 0) { b.y = ty; b.st = b.id === 'titan' ? 'hover' : 'idle'; b.t = 0.9; b.k = 0; slam(b); setBossBar(1); }
      return;
    }
    if (b.st === 'dying') {
      b.t -= dt; b.dt2 -= dt;
      if (b.dt2 <= 0) {
        b.dt2 = 0.1;
        burst(b.x + rnd(b) * b.w, b.y + rnd(b) * b.h, ['#ffd166', '#ff6b35', '#ffffff'][Math.floor(rnd(b) * 3)], 3);
      }
      if (b.t <= 0) { b.dead = true; winLevel(); }
      return;
    }
    BOSS_AI[b.id](b, dt);
    bossContact(b);
  }

  function updateCoins() {
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    for (let i = 0; i < lv.coins.length; i++) {
      const c = lv.coins[i];
      if (!c.got && Math.abs(c.x - cx) < 15 && Math.abs(c.y - cy) < 20) {
        c.got = true; coinsGot++;
        if (lv.hub) {                                                     // koin jelajah: +1 Gold, hanya sekali selamanya
          save.hub[lv.spec.world].coins[c.id] = 1;
          save.gold = Math.min(save.gold + 1, 999999);
          persist();
          floatText(c.x - 14, c.y - 8, '+1 Gold', '#fff3b0');
        } else { score += 10; floatText(c.x - 8, c.y - 8, '+10', '#fff3b0'); }
        setHud(); SFX.coin();
        burst(c.x, c.y, '#ffd166', 6);
      }
    }
  }

  /* ---- Logika peta jelajah ---- */
  function hubNear() {                                                    // gerbang yang sedang dihadapi pemain
    const pc = p.x + p.w / 2;
    for (let i = 0; i < lv.portals.length; i++) if (Math.abs(pc - (lv.portals[i].col * T + T / 2)) < 26) return lv.portals[i];
    return null;
  }
  function hubFrame() {                                                   // true = pemain masuk gerbang pada frame ini
    lv.near = p.onGround ? hubNear() : null;
    if (lv.near && inp.jumpPressed) { inp.jumpPressed = false; p.buffer = 0; enterPortal(lv.near); return true; }
    return false;
  }
  function updateChest() {
    const w = lv.spec.world, c = lv.spec.chest, h = save.hub[w];
    if (h.chest || !c) return;
    const cx0 = c.col * T, cy0 = (c.row + 1) * T - 16;
    if (p.x < cx0 + 22 && p.x + p.w > cx0 && p.y < cy0 + 16 && p.y + p.h > cy0) {
      const R = HUB_CHEST(w);
      h.chest = 1;
      save.gold = Math.min(save.gold + R.gold, 999999);
      save.diamond = Math.min(save.diamond + R.diamond, 99999);
      persist();
      burst(cx0 + 11, cy0, '#ffd166', 12); burst(cx0 + 11, cy0, '#ffffff', 6);
      floatText(cx0 - 10, cy0 - 8, '+' + R.gold + ' Gold', '#ffd166');
      toast('Peti harta! Gold +' + R.gold + ' · Diamond +' + R.diamond);
      SFX.win();
    }
  }

  function update(dt) {
    if (shake > 0) shake = Math.max(0, shake - dt);
    if (lv.hub && hubFrame()) return;
    if (!updatePlayer(dt)) return;
    updateEnemies(dt);
    if (state !== 'play') return;
    updateBoss(dt);
    if (state !== 'play') return;
    updateShots(dt);
    if (state !== 'play') return;
    updateCoins();
    if (lv.hub) updateChest();
    updatePet(dt);
    updateFx(dt);
    if (lv.spec.flag > 0 && p.x + p.w >= lv.spec.flag * T + 6) { winLevel(); return; }
    camLook += (p.face * 36 - camLook) * Math.min(1, 2.5 * dt);      // sedikit melihat ke arah hadap
    const target = clamp(p.x + p.w / 2 - W * 0.4 + camLook, 0, maxCam());
    if (Math.abs(target - camX) > W) camX = target;                   // lompat jauh (respawn): langsung pindah
    else camX += (target - camX) * Math.min(1, 5 * dt);
  }

  /* ================= 10. RENDER ================= */
  let ctx = null;
  const canvas = $('game');
  ctx = canvas.getContext('2d', { alpha: false });

  function drawLayer(cv, off) {
    let x = -mod(off, LAYER_W);
    while (x < W) { ctx.drawImage(cv, Math.round(x), 0); x += LAYER_W; }
  }

  // Pilih animasi sesuai kondisi karakter
  function animKey() {
    const sp = Math.abs(p.vx);
    if (p.stun > 0) return 'hurt';
    if (!p.onGround) return p.vy < 60 ? 'jump' : 'fall';
    if (sp > 150) return (Math.floor(tNow * 14) % 2) ? 'run1' : 'run2';
    if (sp > 25) return (Math.floor(tNow * 9) % 2) ? 'walk1' : 'walk2';
    return 'idle';
  }

  function drawPlayer(cx) {
    if (p.inv > 0 && p.stun <= 0 && Math.floor(p.inv * 12) % 2 === 0) return;   // berkedip saat kebal
    const set = skinSet(save.equip.skin);
    const img = (p.face >= 0 ? set.r : set.l)[animKey()];
    let dw = 24, dh = 32;
    if (p.landT > 0) { dw = 28; dh = 28; }                                        // mendarat: gepeng
    else if (!p.onGround && p.vy < -200) { dw = 22; dh = 34; }                    // lepas landas: memanjang
    ctx.drawImage(img, Math.round(p.x + p.w / 2 - dw / 2 - cx), Math.round(p.y + p.h - dh), dw, dh);
    if (p.shield) {                                                               // cincin perisai
      ctx.strokeStyle = 'rgba(120,225,255,' + (0.65 + Math.sin(tNow * 8) * 0.25) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(Math.round(p.x + p.w / 2 - cx), Math.round(p.y + p.h / 2), 21, 0, TAU); ctx.stroke();
    }
  }

  function drawPet(cx) {
    const id = save.equip.pet;
    if (id === 'none') return;
    const f = SPR.pet[id];
    ctx.drawImage((p.face >= 0 ? f.r : f.l)[Math.floor(tNow * 6) % 2], Math.round(pet.x - cx), Math.round(pet.y));
  }

  function rc(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }

  function drawEnemy(e, cx) {
    if (e.s === 2) return;
    const x = Math.round(e.x - cx);
    if (x < -50 || x > W + 50) return;
    const es = enemySet(lv.spec.world);
    if (e.t === 1) {                                                   // kelelawar
      const img = es.bat[Math.floor(tNow * 9 + e.ph) % 2];
      const bx = x + e.w / 2 - 16, by = Math.round(e.y + e.h / 2 - 10);
      if (e.s === 1) ctx.drawImage(img, bx, by + 10, 32, 8); else ctx.drawImage(img, bx, by);
    } else if (e.t === 4) {                                            // meriam batu
      const y = Math.round(e.y), f = e.fdir;
      rc(x - 2, y + 20, 26, 4, '#4a4e63');
      rc(x, y + 6, 22, 16, '#6c7086'); rc(x + 2, y + 8, 18, 5, '#8a8fa8');
      rc(f > 0 ? x + 14 : x - 6, y + 9, 14, 8, '#45475a');
      rc(x + 8, y + 12, 6, 6, e.glow ? '#ff3b30' : '#3a3d4e');
    } else {                                                           // slime / pelompat / penyerbu
      const set = e.t === 0 ? es.walk : e.t === 2 ? es.jump : es.charge;
      const img = (e.dir > 0 ? set.r : set.l)[Math.floor(tNow * (e.charging > 0 ? 9 : 4) + e.ph) % 2];
      const bx = x + e.w / 2 - 14, by = Math.round(e.y + e.h - 20);
      if (e.s === 1) ctx.drawImage(img, bx, by + 12, 28, 8);
      else if (e.t === 2 && e.air) ctx.drawImage(img, bx + 2, by - 2, 24, 24);
      else ctx.drawImage(img, bx, by);
      if (e.alert > 0) { rc(x + e.w / 2 - 2, by - 10, 4, 6, '#ff3b30'); rc(x + e.w / 2 - 2, by - 3, 4, 2, '#ff3b30'); }   // tanda "!"
    }
  }

  function drawFlag(cx) {
    if (lv.spec.flag < 0) return;
    const x = lv.spec.flag * T + 10 - cx, y0 = GROUND_ROW * T;
    if (x < -40 || x > W + 40) return;
    const w = Math.round(Math.sin(tNow * 6) * 2);
    ctx.fillStyle = '#e6e9f0'; ctx.fillRect(x, y0 - 84, 4, 84);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(x - 2, y0 - 90, 8, 6);
    ctx.fillStyle = '#ef476f';
    ctx.fillRect(x + 4, y0 - 84, 22 + w, 6); ctx.fillRect(x + 4, y0 - 78, 15 + w, 6); ctx.fillRect(x + 4, y0 - 72, 8 + w, 6);
  }

  /* ---- Gambar boss (kotak-kotak pixel, dianimasikan lewat kode) ---- */
  const DRAW_BOSS = {};
  DRAW_BOSS.guardian = (b, x, y, fl) => {
    const C = c => (fl ? '#ffffff' : c);
    if (b.st === 'tele') x += Math.round(Math.sin(tNow * 60) * 2);                       // gemetar saat bersiap
    const run = b.st === 'charge' ? Math.floor(tNow * 14) % 2 : 0;
    rc(x + 8, y + 44, 12, 12 - run * 2, C('#5a3a1e')); rc(x + 28, y + 44, 12, 10 + run * 2, C('#5a3a1e'));      // akar
    rc(x + 6, y + 14, 36, 34, C('#7a4e2a')); rc(x + 10, y + 16, 6, 30, C('#8d5d33')); rc(x + 30, y + 20, 4, 26, C('#5f3a1c'));
    rc(x - 6, y + 22, 12, 6, C('#5a3a1e')); rc(x - 8, y + 18, 4, 6, C('#5a3a1e'));
    rc(x + 42, y + 22, 12, 6, C('#5a3a1e')); rc(x + 52, y + 18, 4, 6, C('#5a3a1e'));
    rc(x + 2, y + 2, 44, 16, C('#2f9e55')); rc(x + 8, y - 4, 32, 10, C('#3fbf6a')); rc(x + 16, y - 8, 16, 6, C('#58d684')); rc(x + 6, y + 4, 6, 4, C('#7be39a'));
    const eye = b.st === 'stun' ? '#ffffff' : (b.st === 'tele' || b.st === 'charge') ? '#ff3b30' : '#ffd166';
    rc(x + 12, y + 22, 8, 6, C(eye)); rc(x + 28, y + 22, 8, 6, C(eye));
    if (b.st === 'stun') { rc(x + 14, y + 24, 4, 2, '#14122e'); rc(x + 30, y + 24, 4, 2, '#14122e'); }
    rc(x + 16, y + 34, 16, 5, C('#2b1a0d')); rc(x + 18, y + 34, 3, 3, C('#e8dcc4')); rc(x + 27, y + 34, 3, 3, C('#e8dcc4'));
  };
  DRAW_BOSS.golem = (b, x, y, fl) => {
    const C = c => (fl ? '#ffffff' : c);
    const crouch = b.st === 'crouch' ? 8 : 0, stuck = b.st === 'stuck';
    y += crouch;
    rc(x + 6, y + 40, 14, 12 - crouch, C('#3a3550')); rc(x + 32, y + 40, 14, 12 - crouch, C('#3a3550'));
    rc(x + 2, y + 14, 48, 28, C('#5b5478')); rc(x + 6, y + 16, 40, 6, C('#7a72a0')); rc(x + 4, y + 36, 44, 6, C('#443f5e'));
    rc(x - 6, y + 18, 10, 24, C('#4a4466')); rc(x + 48, y + 18, 10, 24, C('#4a4466'));
    rc(x + 12, y + (stuck ? 8 : 0), 28, 18, C('#6a6288')); rc(x + 14, y + (stuck ? 8 : 0), 24, 4, C('#8a82ac'));
    rc(x + 21, y + 24, 10, 10, C(b.vuln ? '#7ff6ff' : '#2dd4d4')); rc(x + 23, y + 26, 6, 6, '#ffffff');       // inti kristal
    rc(x + 16, y + (stuck ? 14 : 7), 6, 5, C('#7ff6ff')); rc(x + 30, y + (stuck ? 14 : 7), 6, 5, C('#7ff6ff'));
  };
  DRAW_BOSS.frost = (b, x, y, fl) => {
    const C = c => (fl ? '#ffffff' : c), f = b.face;
    const mx = (ox, w) => (f > 0 ? x + ox : x + b.w - ox - w);
    const crouch = b.st === 'crouch' ? 5 : 0, run = b.st === 'pounce' ? 0 : Math.floor(tNow * 8) % 2;
    y += crouch;
    rc(mx(6, 8), y + 26, 8, 10 - crouch, C('#9ec9e8')); rc(mx(38, 8), y + 26, 8, 10 - crouch + run, C('#9ec9e8'));
    rc(mx(4, 44), y + 8, 44, 22, C('#e6f4ff')); rc(mx(8, 36), y + 10, 36, 6, C('#ffffff')); rc(mx(4, 44), y + 24, 44, 6, C('#b5d6ee'));
    rc(mx(-4, 10), y + 8, 10, 6, C('#e6f4ff'));                                                               // ekor
    rc(mx(40, 16), y + 2, 16, 18, C('#e6f4ff')); rc(mx(42, 4), y - 4, 4, 8, C('#8ecae6')); rc(mx(50, 4), y - 4, 4, 8, C('#8ecae6'));
    rc(mx(48, 4), y + 6, 4, 4, C(b.st === 'breath' ? '#ff3b30' : '#14122e'));
    rc(mx(52, 4), y + 14, 3, 5, C('#ffffff'));
    if (b.st === 'breath') rc(mx(56, 4), y + 10, 4, 6, '#a8e8ff');
  };
  DRAW_BOSS.titan = (b, x, y, fl) => {
    const C = c => (fl ? '#ffffff' : c);
    if (b.st === 'aim') x += Math.round(Math.sin(tNow * 60) * 2);
    rc(x + 8, y + 24, 40, 28, C('#c89b5b')); rc(x + 12, y + 28, 32, 6, C('#dcb774')); rc(x + 14, y + 46, 28, 8, C('#a77a3d'));
    rc(x + 12, y + 4, 32, 24, C('#d4a964')); rc(x + 8, y + 2, 40, 6, C('#e63946')); rc(x + 14, y - 4, 28, 8, C('#ffd166'));
    rc(x + 18, y + 14, 6, 5, C('#2b1a0d')); rc(x + 32, y + 14, 6, 5, C('#2b1a0d')); rc(x + 22, y + 22, 12, 3, C('#2b1a0d'));
    const fy = Math.round(Math.sin(tNow * 3) * 4);
    rc(x - 10, y + 22 + fy, 12, 14, C('#b88a4a')); rc(x + 54, y + 22 - fy, 12, 14, C('#b88a4a'));            // tinju melayang
    if (b.st !== 'down' && b.st !== 'dive') { rc(x + 14, y + 54, 28, 3, 'rgba(233,196,106,.5)'); rc(x + 20, y + 58, 16, 3, 'rgba(233,196,106,.35)'); }
  };
  DRAW_BOSS.king = (b, x, y, fl) => {
    const C = c => (fl ? '#ffffff' : c), f = b.face;
    const mx = (ox, w) => (f > 0 ? x + ox : x + b.w - ox - w);
    const run = b.st === 'dash' ? Math.floor(tNow * 14) % 2 : 0;
    rc(mx(-4, 14), y + 18, 14, 36, C('#8a1c2b'));                                                              // jubah
    rc(mx(8, 10), y + 46, 8, 14 - run * 2, C('#4a4e63')); rc(mx(22, 10), y + 46, 8, 12 + run * 2, C('#4a4e63'));
    rc(mx(6, 28), y + 20, 28, 28, C('#9aa0b8')); rc(mx(10, 20), y + 22, 20, 6, C('#c3c7da')); rc(mx(6, 28), y + 38, 28, 4, C('#6b7088'));
    rc(mx(8, 24), y + 4, 24, 18, C('#b0b5ca')); rc(mx(12, 16), y + 10, 16, 5, '#14122e');
    rc(mx(14, 4), y + 11, 4, 3, C('#ff3b30')); rc(mx(22, 4), y + 11, 4, 3, C('#ff3b30'));
    rc(mx(8, 24), y - 2, 24, 6, C('#ffd166')); rc(mx(10, 4), y - 8, 4, 6, C('#ffd166')); rc(mx(18, 4), y - 10, 4, 8, C('#ffd166')); rc(mx(26, 4), y - 8, 4, 6, C('#ffd166'));
    rc(mx(34, 4), y + 6, 4, 34, C('#e6e9f0')); rc(mx(30, 12), y + 36, 12, 3, C('#ffd166'));                  // pedang
    if (b.st === 'cast') rc(mx(36, 8), y + 24, 8, 8, '#ff9f1c');
  };

  function drawBoss(cx) {
    const b = lv.boss;
    if (!b || b.st === 'wait' || b.hidden) return;
    if (b.st === 'dying' && Math.floor(b.t * 14) % 2 === 0) return;                       // berkedip lalu hancur
    const fl = b.hurtT > 0 && Math.floor(b.hurtT * 20) % 2 === 0;                         // berkedip putih saat terkena
    const x = Math.round(b.x - cx), y = Math.round(b.y);
    DRAW_BOSS[b.id](b, x, y, fl);
    if (b.vuln) {                                                                         // bintang pusing = boleh diserang!
      for (let i = 0; i < 3; i++) { const a = tNow * 5 + i * 2.1; rc(x + b.w / 2 + Math.cos(a) * 18 - 2, y - 12 + Math.sin(a) * 4, 4, 4, '#ffd166'); }
    }
  }

  function drawMarkers(cx) {                                                              // tanda bahaya sebelum serangan jatuh
    const b = lv.boss;
    if (!b) return;
    if (b.st === 'warn') {
      for (let i = 0; i < b.rx.length; i++) { rc(b.rx[i] - 14 - cx, GY - 3, 28, 3, Math.floor(tNow * 10) % 2 ? '#ff3b30' : '#7a1c1c'); }
    } else if (b.st === 'aim' || b.st === 'dive') {
      rc(b.x - cx, GY - 3, b.w, 3, Math.floor(tNow * 14) % 2 ? '#ff3b30' : '#7a1c1c');
    }
  }

  function drawShots(cx) {
    for (let i = 0; i < shots.length; i++) {
      const q = shots[i];
      if (!q.a) continue;
      const x = q.x - cx, y = q.y;
      if (q.k === 'fire') { rc(x - 2, y + 2, q.w + 4, q.h - 4, '#ff6b35'); rc(x, y, q.w, q.h, '#ffb703'); rc(x + 3, y + 3, 4, 4, '#fff3b0'); }
      else if (q.k === 'ice') { rc(x, y, q.w, q.h, '#a8e8ff'); rc(x + 2, y + 1, q.w - 4, 2, '#ffffff'); }
      else if (q.k === 'rock') { rc(x, y, q.w, q.h, '#8d8f9c'); rc(x + 2, y + 2, 6, 4, '#b9bbc8'); rc(x, y + q.h - 3, q.w, 3, '#5d5f6e'); }
      else if (q.k === 'leaf') { rc(x, y, q.w, q.h, '#58d684'); rc(x + 2, y + 2, q.w - 4, 2, '#a6f2bd'); }
      else if (q.k === 'wave') { rc(x, y + 4, q.w, q.h - 4, '#c9b79c'); rc(x + 3, y, q.w - 6, 6, '#e8dcc4'); }
      else if (q.k === 'pillar') {
        if (q.wt > 0) { if (Math.floor(tNow * 12) % 2) rc(x + 6, y, 6, q.h, 'rgba(255,80,60,.45)'); rc(x, GY - 3, q.w, 3, '#ff3b30'); }
        else { rc(x, y, q.w, q.h, Math.floor(tNow * 30) % 2 ? '#ff6b35' : '#ffb703'); rc(x + 5, y, 8, q.h, '#fff3b0'); }
      }
    }
  }

  function drawPortals(cx) {
    if (!lv.hub) return;
    const th = THEMES[lv.spec.theme], w0 = lv.spec.world;
    const dx0 = Math.round(102 * T - cx);                                  // area dungeon: lorong gelap dengan obor
    if (dx0 < W) {
      ctx.fillStyle = 'rgba(8,6,20,0.5)'; ctx.fillRect(Math.max(0, dx0), 0, W, GY);
      for (let c = 106; c < lv.cols; c += 8) {
        const tx = c * T - cx;
        if (tx < -20 || tx > W + 20) continue;
        rc(tx + 8, 74, 4, 12, '#8a8fa8'); rc(tx + 6, 62, 8, 12, Math.floor(tNow * 8 + c) % 2 ? '#ff9f1c' : '#ffd166');
      }
    }
    ctx.textAlign = 'center';
    for (let i = 0; i < lv.portals.length; i++) {
      const po = lv.portals[i], x = po.col * T - cx;
      if (x < -70 || x > W + 70) continue;
      const big = po.kind === 'dungeon' || po.kind === 'gate';
      const open = po.kind === 'gate' ? !!save.boss[w0] : po.level <= save.unlocked;
      const dw = big ? 52 : 40, dh = big ? 74 : 58, x0 = Math.round(x + T / 2 - dw / 2), y0 = GY - dh;
      rc(x0 - 4, y0 - 4, dw + 8, dh + 4, !open ? '#3a3d4e' : po.kind === 'dungeon' ? '#5a2f3d' : po.kind === 'gate' ? '#b8860b' : '#6c7086');
      rc(x0, y0, dw, dh, !open ? '#161722' : po.kind === 'dungeon' ? '#8a1c1c' : po.kind === 'gate' ? '#ffd166' : po.kind === 'cave' ? '#0b0a1f' : th.sky[1]);
      if (open) { ctx.globalAlpha = 0.25 + 0.2 * Math.sin(tNow * 3 + po.col); rc(x0 + 4, y0 + 4, dw - 8, dh - 8, '#ffffff'); ctx.globalAlpha = 1; }
      if (po.kind === 'dungeon') { rc(x0 + 12, y0 + 22, 8, 6, '#ffd166'); rc(x0 + dw - 20, y0 + 22, 8, 6, '#ffd166'); rc(x0 + 14, y0 + 44, dw - 28, 4, '#14122e'); }
      if (po.kind === 'cave') { for (let k = 0; k < 4; k++) rc(x0 + 4 + k * 9, y0, 5, 8 + (k % 2) * 6, '#4b4b5e'); }
      ctx.font = 'bold 16px monospace';
      ctx.fillStyle = open ? '#14122e' : '#9aa0b8';
      ctx.fillText(String(po.label), x0 + dw / 2, y0 + dh / 2 + 6);
      if (!open) {                                                            // gembok = terkunci
        const mx = x0 + dw / 2;
        rc(mx - 7, y0 + dh - 26, 14, 11, '#ffd166'); rc(mx - 4, y0 + dh - 33, 2, 7, '#cfd8dc'); rc(mx + 2, y0 + dh - 33, 2, 7, '#cfd8dc'); rc(mx - 4, y0 + dh - 35, 8, 2, '#cfd8dc');
      } else if (po.level >= 0) {                                             // bintang yang sudah diraih
        for (let k = 0; k < 3; k++) rc(x0 + dw / 2 - 11 + k * 8, y0 - 14, 6, 6, k < save.stars[po.level] ? '#ffd166' : '#3a3d4e');
      }
      if (lv.near === po) {                                                   // petunjuk saat didekati
        const nm = po.kind === 'gate' ? (w0 < WORLDS.length - 1 ? 'Gerbang ' + WORLDS[w0 + 1].name : 'Gerbang Akhir') : LEVELS[po.level].name;
        const msg = open ? '▲ Masuk' : (po.kind === 'gate' ? 'Kalahkan boss dulu' : 'Terkunci');
        ctx.font = 'bold 11px monospace';
        ctx.fillStyle = '#14122e'; ctx.fillText(nm, x0 + dw / 2 + 1, y0 - 25); ctx.fillText(msg, x0 + dw / 2 + 1, y0 - 37);
        ctx.fillStyle = '#ffffff'; ctx.fillText(nm, x0 + dw / 2, y0 - 26); ctx.fillStyle = open ? '#ffd166' : '#ff8a8a'; ctx.fillText(msg, x0 + dw / 2, y0 - 38);
      }
    }
    ctx.textAlign = 'left';
  }

  function drawChest(cx) {
    if (!lv.hub || !lv.spec.chest) return;
    const c = lv.spec.chest, opened = !!save.hub[lv.spec.world].chest;
    const x = Math.round(c.col * T - cx), y = (c.row + 1) * T - 16;
    if (x < -30 || x > W + 30) return;
    rc(x, y + 5, 22, 11, '#8d5524'); rc(x, y + 5, 22, 3, '#a86a32'); rc(x + 9, y + 8, 4, 5, '#ffd166');
    if (opened) { rc(x, y - 3, 22, 4, '#a86a32'); rc(x + 2, y + 5, 18, 2, '#ffd166'); }          // terbuka
    else { rc(x, y, 22, 7, '#a86a32'); rc(x, y + 5, 22, 2, '#ffd166'); if (Math.floor(tNow * 3) % 2) rc(x + 19, y - 2, 3, 3, '#ffffff'); }   // berkilau
  }

  function render() {
    if (!lv) return;
    const th = THEMES[lv.spec.theme];
    if (state === 'menu') camX = mod(tNow * 45, lv.cols * T - W);
    const cx = Math.round(camX);
    ctx.save();
    if (shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * shake * 16), Math.round((Math.random() - 0.5) * shake * 16));

    ctx.drawImage(skyCv, 0, 0, W, H);
    if (th.stars) {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        if (Math.floor(tNow * 1.5 + s.ph) % 4) ctx.fillRect(Math.round(s.x % W), Math.round(s.y), 2, 2);
      }
    }
    ctx.drawImage(sunCv, W - 80, 24);
    for (let i = 0; i < 5; i++) ctx.drawImage(cloudCv, Math.round(mod(i * 190 - cx * 0.12 - tNow * 6, W + 160) - 80), 24 + ((i * 37) % 70));
    drawLayer(farCv, cx * 0.2);
    drawLayer(midCv, cx * 0.45);

    // Jurang: gelap pekat
    for (let i = 0; i < lv.pits.length; i++) {
      const x0 = lv.pits[i][0] - cx, x1 = lv.pits[i][1] - cx;
      if (x1 < 0 || x0 > W) continue;
      ctx.fillStyle = '#0b0a1f';
      ctx.fillRect(x0, GROUND_ROW * T, x1 - x0, H - GROUND_ROW * T);
      ctx.fillStyle = '#1d1a3d';
      ctx.fillRect(x0, GROUND_ROW * T, x1 - x0, 3);
    }

    // Tile
    const c0 = Math.max(0, Math.floor(cx / T)), c1 = Math.min(lv.cols - 1, Math.floor((cx + W) / T));
    for (let r = 0; r < ROWS; r++) {
      for (let c = c0; c <= c1; c++) {
        const t = lv.grid[r * lv.cols + c];
        if (!t) continue;
        let img;
        if (t === 1) img = (r === 0 || !solid(c, r - 1)) ? tiles.grass : tiles.dirt;
        else if (t === 2) img = tiles.brick;
        else if (t === 4) img = tiles.plat;
        else img = tiles.spike;
        ctx.drawImage(img, c * T - cx, r * T);
      }
    }

    drawPortals(cx);
    drawChest(cx);
    drawFlag(cx);

    // Koin
    for (let i = 0; i < lv.coins.length; i++) {
      const c = lv.coins[i];
      if (c.got) continue;
      const sx = c.x - cx;
      if (sx < -16 || sx > W + 16) continue;
      ctx.drawImage(SPR.coin[Math.floor(tNow * 8 + c.ph * 4) % 4], Math.round(sx - 8), Math.round(c.y - 8 + Math.sin(tNow * 3 + c.ph) * 1.5));
    }

    drawMarkers(cx);
    for (let i = 0; i < lv.enemies.length; i++) drawEnemy(lv.enemies[i], cx);
    drawBoss(cx);
    if (state !== 'menu') { drawPet(cx); drawPlayer(cx); }
    drawShots(cx);

    if (scr.character.classList.contains('active')) drawCharPreview();

    // Partikel & teks
    for (let i = 0; i < PN; i++) {
      const q = parts[i];
      if (!q.a) continue;
      ctx.fillStyle = q.c; ctx.fillRect(Math.round(q.x - cx), Math.round(q.y), 3, 3);
    }
    ctx.font = 'bold 11px monospace';
    for (let i = 0; i < texts.length; i++) {
      const q = texts[i];
      if (!q.a) continue;
      ctx.fillStyle = '#14122e'; ctx.fillText(q.s, Math.round(q.x - cx) + 1, Math.round(q.y) + 1);
      ctx.fillStyle = q.c; ctx.fillText(q.s, Math.round(q.x - cx), Math.round(q.y));
    }
    ctx.restore();
  }

  function resize() {
    const vw = window.innerWidth, vh = window.innerHeight;
    W = clamp(Math.round(H * vw / vh), 480, 700);
    const cssH = Math.min(vh, vw * H / W), cssW = cssH * W / H;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);            // dibatasi agar ringan
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.imageSmoothingEnabled = false;                                // pixel art tetap tajam
    if (vh > vw && state === 'play') pauseGame();
  }

  /* ================= 11. ALUR GAME, HUD & MENU ================= */
  const el = {
    hud: $('hud'), controls: $('controls'), hudLevel: $('hudLevel'), hudCoins: $('hudCoins'), hudScore: $('hudScore'),
    hearts: [$('h0'), $('h1'), $('h2'), $('h3')], hudShield: $('hudShield'), toast: $('toast'),
    bossBar: $('bossBar'), bossName: $('bossName'), bossFill: $('bossFill'), winStars: $('winStars'),
    lvTitle: $('lvTitle'), worldProg: $('worldProg'), worldBar: $('worldBar'),
    winReward: $('winReward'), overReward: $('overReward'), shopList: $('shopList'),
    selSkin: $('selSkin'), selFx: $('selFx'), selPet: $('selPet'),
    winTitle: $('winTitle'), winStats: $('winStats'), overStats: $('overStats'), btnNext: $('btnNext'),
    btnMute: $('btnMute'), btnReset: $('btnReset'), volMusic: $('volMusic'), volSfx: $('volSfx')
  };
  const SCREENS = ['menu', 'worlds', 'levels', 'shop', 'character', 'settings', 'about', 'pause', 'win', 'over'];
  const scr = {};
  SCREENS.forEach(n => { scr[n] = $(n); });

  function showScreen(name) { SCREENS.forEach(n => scr[n].classList.toggle('active', n === name)); }
  function setState(s) {
    state = s;
    el.hud.classList.toggle('hidden', !(s === 'play' || s === 'pause'));
    el.controls.classList.toggle('hidden', s !== 'play');
  }
  function setHud() {
    el.hudScore.textContent = score;
    el.hudCoins.textContent = coinsGot + '/' + (lv ? lv.coinsTotal : 0);
    for (let i = 0; i < 4; i++) {
      el.hearts[i].classList.toggle('hidden', i >= maxLives);
      el.hearts[i].classList.toggle('lost', i >= lives);
    }
    el.hudShield.classList.toggle('hidden', !p.shield);
  }
  let maxLives = START_LIVES;
  const curEls = { gold: [$('menuGold'), $('shopGold'), $('chrGold')], diamond: [$('menuDia'), $('shopDia'), $('chrDia')] };
  function refreshCurrency() {
    curEls.gold.forEach(e => { e.textContent = save.gold; });
    curEls.diamond.forEach(e => { e.textContent = save.diamond; });
  }
  let toastTimer = 0;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 1700);
  }

  /* ---- Toko ---- */
  let shopTab = 'skin';
  const PV = {};
  function previewURL(cat, it) {              // gambar ilustrasi item (dibuat dari sprite, disimpan)
    const key = cat + ':' + it.id;
    if (PV[key] !== undefined) return PV[key];
    const cv = document.createElement('canvas');
    let src = null;
    if (cat === 'skin') src = skinSet(it.id).r.idle;
    else if (cat === 'pet') src = SPR.pet[it.id].r[0];
    else if (cat === 'item') src = it.id === 'nyawa' ? SPR.iconLife : SPR.iconShield;
    if (src) {
      cv.width = src.width; cv.height = src.height;
      cv.getContext('2d').drawImage(src, 0, 0);
    } else {                                    // efek: contoh jejak warna
      cv.width = 48; cv.height = 32;
      const x = cv.getContext('2d');
      it.colors.forEach((col, i) => { x.fillStyle = col; x.fillRect(2 + i * 9, 20 - (i % 2) * 10, 7, 7); x.fillRect(4 + i * 9, 6 + (i % 3) * 5, 4, 4); });
    }
    let url = '';
    try { url = cv.toDataURL('image/png'); } catch (e) { /* abaikan */ }
    PV[key] = url;
    return url;
  }
  function cardHTML(cat, it) {
    const consumable = cat === 'item';
    const owned = !consumable && isOwned(cat, it.id);
    const equipped = owned && save.equip[cat] === it.id;
    const cant = !owned && save[it.cur] < it.price;
    const attr = ' data-cat="' + cat + '" data-id="' + it.id + '"';
    let btn;
    if (owned) btn = equipped ? '<button class="cbtn on" disabled>Dipakai</button>' : '<button class="cbtn use" data-do="use"' + attr + '>Gunakan</button>';
    else btn = '<button class="cbtn' + (cant ? ' cant' : '') + '" data-do="buy"' + attr + '>Beli</button>';
    const status = consumable ? 'Dimiliki: ' + save.items[it.id] : (owned ? 'Dimiliki' : 'Belum dimiliki');
    return '<div class="card"><img class="pv" src="' + previewURL(cat, it) + '" alt="">' +
      '<div class="cname">' + it.name + '</div>' + (it.desc ? '<div class="cdesc">' + it.desc + '</div>' : '') +
      '<div class="price"><i class="' + (it.cur === 'diamond' ? 'dia-ico' : 'coin-ico') + '"></i>' + it.price + '</div>' +
      '<div class="badge' + (owned || (consumable && save.items[it.id] > 0) ? ' own' : '') + '">' + status + '</div>' + btn + '</div>';
  }
  function renderShop() {
    let h = '';
    CATALOG[shopTab].forEach(it => { if (!it.free && it.boss === undefined) h += cardHTML(shopTab, it); });
    el.shopList.innerHTML = h;
    tabBtns.forEach(b => b.classList.toggle('on', b.dataset.tab === shopTab));
  }
  function shopAction(kind, cat, id) {
    if (kind === 'buy') {
      const r = buyItem(cat, id);
      toast(r.msg);
      if (r.ok) SFX.buy(); else SFX.no();
    } else if (kind === 'use') {
      if (equipItem(cat, id)) toast('Dipakai');
    }
    renderShop();
    refreshCurrency();
  }
  function goShop() { refreshCurrency(); renderShop(); showScreen('shop'); }

  /* ---- Karakter ---- */
  function refreshCharacter() {
    el.selSkin.textContent = findItem('skin', save.equip.skin).name;
    el.selFx.textContent = findItem('fx', save.equip.fx).name;
    el.selPet.textContent = findItem('pet', save.equip.pet).name;
  }
  function cycleEquip(cat, dir) {
    const owned = CATALOG[cat].filter(i => isOwned(cat, i.id));
    let idx = 0;
    for (let i = 0; i < owned.length; i++) if (owned[i].id === save.equip[cat]) idx = i;
    equipItem(cat, owned[(idx + dir + owned.length) % owned.length].id);
    refreshCharacter();
  }
  function goCharacter() { refreshCurrency(); refreshCharacter(); showScreen('character'); }
  const chrCv = $('chrPrev'), chrCtx = chrCv.getContext('2d');
  function drawCharPreview() {
    const c = chrCtx, th = THEMES[0];
    c.imageSmoothingEnabled = false;
    c.fillStyle = th.sky[0]; c.fillRect(0, 0, 160, 80);
    c.fillStyle = th.sky[1]; c.fillRect(0, 80, 160, 40);
    c.fillStyle = th.grass; c.fillRect(0, 120, 160, 8);
    c.fillStyle = th.dirt; c.fillRect(0, 128, 160, 32);
    const fxIt = findItem('fx', save.equip.fx);
    if (fxIt && fxIt.colors) {
      for (let i = 0; i < 9; i++) {
        const ph = (tNow * 1.6 + i / 9) % 1;
        c.fillStyle = fxIt.colors[(i + Math.floor(tNow * 6)) % fxIt.colors.length];
        c.fillRect(Math.round(52 - ph * 40), Math.round(112 - (i % 3) * 8 - ph * 12), 4, 4);
      }
    }
    const k = ['walk1', 'idle', 'walk2', 'idle'][Math.floor(tNow * 5) % 4];
    c.drawImage(skinSet(save.equip.skin).r[k], 52, 24, 72, 96);
    if (save.equip.pet !== 'none') {
      c.drawImage(SPR.pet[save.equip.pet].r[Math.floor(tNow * 6) % 2], 6, Math.round(58 + Math.sin(tNow * 4) * 4), 40, 32);
    }
  }
  function portrait() { return window.innerHeight > window.innerWidth; }

  function goMenu() {
    releaseAll();
    refreshCurrency();
    setBossBar(false); clearShots(); shake = 0;
    prepareLevel(0);
    camX = 0;
    setState('menu');
    showScreen('menu');
    musicStart('menu');
  }
  /* ---- Pemilihan dunia & level ---- */
  let curWorld = 0;
  const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  const worldOpen = w => w * LEVELS_PER_WORLD <= save.unlocked;
  function refreshWorlds() {
    let done = 0, st = 0;
    for (let w = 0; w < WORLDS.length; w++) {
      let wd = 0, ws = 0;
      for (let k = 0; k < LEVELS_PER_WORLD; k++) { const i = w * LEVELS_PER_WORLD + k; if (save.stars[i] > 0) wd++; ws += save.stars[i]; }
      done += wd; st += ws;
      const open = worldOpen(w), th = THEMES[WORLDS[w].theme], b = $('wd' + w);
      b.disabled = !open;
      b.classList.toggle('locked', !open);
      b.style.background = 'linear-gradient(180deg,' + th.sky[0] + ',' + th.sky[1] + ')';
      $('wdName' + w).textContent = WORLDS[w].name;
      $('wdInfo' + w).textContent = open ? (wd + '/6 level · ' + ws + '/18 ★' + (save.boss[w] ? ' · Boss ✓' : '')) : 'Terkunci: kalahkan boss ' + WORLDS[w - 1].name;
    }
    el.worldProg.textContent = 'Level ' + done + '/' + LEVELS.length + ' · Bintang ' + st + '/' + (LEVELS.length * 3) + ' · Boss ' + save.boss.filter(Boolean).length + '/' + WORLDS.length;
    el.worldBar.style.width = Math.round(done / LEVELS.length * 100) + '%';
  }
  function goWorlds() { refreshWorlds(); showScreen('worlds'); }
  function goLevelList(w) {
    curWorld = w;
    el.lvTitle.textContent = WORLDS[w].name;
    for (let k = 0; k < LEVELS_PER_WORLD; k++) {
      const i = w * LEVELS_PER_WORLD + k, open = i <= save.unlocked, b = $('lv' + k);
      b.dataset.level = String(i);
      b.disabled = !open;
      b.classList.toggle('boss', k === LEVELS_PER_WORLD - 1);
      $('lvNum' + k).textContent = k === LEVELS_PER_WORLD - 1 ? 'B' : String(k + 1);
      $('lvName' + k).textContent = LEVELS[i].name;
      $('lvInfo' + k).textContent = !open ? 'Terkunci' : (save.stars[i] > 0 ? starStr(save.stars[i]) + (save.best[i] ? ' · ' + save.best[i] : '') : 'Belum dimainkan');
    }
    showScreen('levels');
  }
  let settingsFrom = 'menu';
  function goSettings(from) {
    settingsFrom = from || 'menu';
    el.volMusic.value = Math.round(cfg.music * 100);
    el.volSfx.value = Math.round(cfg.sfx * 100);
    el.btnMute.textContent = cfg.mute ? 'Mati' : 'Hidup';
    el.btnReset.textContent = 'Hapus Progres';
    resetArmed = false;
    showScreen('settings');
  }

  /* ---- Masuk peta jelajah / gerbang ---- */
  function hubSpawn(w, levelIdx) {
    const po = HUBS[w].portals.filter(q => q.level === levelIdx)[0];
    return po ? po.col : 3;
  }
  function enterHub(w, col) {
    curWorld = w; save.lastWorld = w;
    prepareHub(w);
    score = 0; baseScore = 0; lives = START_LIVES; maxLives = START_LIVES;
    resetPlayer(); resetPet();
    p.x = (col || 3) * T + 4; p.shield = false; p.inv = 0; safe.x = p.x; safe.y = p.y;
    coinsGot = 0; lv.coins.forEach(c => { if (c.got) coinsGot++; });
    clearFx(); clearShots(); shake = 0; setBossBar(false);
    camLook = 0;
    camX = clamp(p.x - W * 0.4, 0, maxCam());
    releaseAll();
    el.hudLevel.textContent = 'Jelajah · ' + WORLDS[w].name;
    persist();
    setHud();
    setState('play');
    showScreen(null);
    musicStart(WORLDS[w].music);
    if (portrait()) pauseGame();
  }
  function enterPortal(po) {
    const w = lv.spec.world;
    if (po.kind === 'gate') {                                              // gerbang ke wilayah berikutnya
      if (!save.boss[w]) { toast('Gerbang terkunci: kalahkan ' + BOSS_DEFS[WORLDS[w].boss].name); SFX.no(); return; }
      if (w >= WORLDS.length - 1) { toast('Selamat! Semua wilayah telah ditaklukkan'); SFX.win(); return; }
      toast('Memasuki ' + WORLDS[w + 1].name); SFX.win();
      enterHub(w + 1, 3);
      return;
    }
    if (po.level > save.unlocked) { toast('Terkunci: selesaikan level sebelumnya'); SFX.no(); return; }
    save.lastPortal = po.level; persist();
    startLevel(po.level, 0);
  }
  function playExplore() {                                                 // tombol Play: lanjut menjelajah
    const w = Math.min(save.lastWorld, Math.floor(save.unlocked / LEVELS_PER_WORLD));
    enterHub(w, Math.floor(save.lastPortal / LEVELS_PER_WORLD) === w ? hubSpawn(w, save.lastPortal) : 3);
  }

  function startLevel(i, base) {
    curLevel = i; curWorld = Math.floor(i / LEVELS_PER_WORLD);
    prepareLevel(i);
    score = base; baseScore = base; coinsGot = 0;
    resetPlayer();
    resetPet();
    maxLives = START_LIVES; p.shield = false;
    if (save.items.nyawa > 0) { save.items.nyawa--; maxLives++; }          // item otomatis dipakai
    if (save.items.perisai > 0) { save.items.perisai--; p.shield = true; }
    persist();
    lives = maxLives;
    clearFx(); clearShots(); shake = 0; setBossBar(false);
    camLook = 0;
    camX = clamp(p.x - W * 0.4, 0, maxCam());
    releaseAll();
    el.hudLevel.textContent = 'Lv ' + (i + 1) + ' · ' + LEVELS[i].name;
    setHud();
    setState('play');
    showScreen(null);
    musicStart(LEVELS[i].music);
    if (portrait()) pauseGame();
  }

  function pauseGame() {
    if (state !== 'play') return;
    setState('pause');
    releaseAll();
    showScreen('pause');
    musicPause();
  }
  function resumeGame() {
    if (state !== 'pause' || portrait()) return;
    setState('play');
    showScreen(null);
    musicResume();
  }

  function gameOver() {
    if (state === 'over' || state === 'win') return;                        // cegah hadiah ganda
    setState('over');
    releaseAll();
    musicStop();
    SFX.lose();
    setBossBar(false); clearShots();
    const gain = Math.floor(coinsGot / 2);                                  // gagal: separuh koin jadi Gold
    save.gold = Math.min(save.gold + gain, 999999);
    persist();
    el.overReward.textContent = 'Gold +' + gain + ' (separuh koin)';
    el.overStats.textContent = 'Skor: ' + score + ' · Koin: ' + coinsGot + '/' + lv.coinsTotal;
    showScreen('over');
  }

  function winLevel() {
    if (state === 'over' || state === 'win') return;                        // cegah hadiah ganda
    setState('win');
    releaseAll();
    musicStop();
    setBossBar(false); clearShots();
    score += 200 + lives * 100;
    const spec = lv.spec, isBoss = !!spec.boss, w = spec.world;
    const last = curLevel >= LEVELS.length - 1;
    const ratio = lv.coinsTotal ? coinsGot / lv.coinsTotal : 1;
    let stars = 1;                                                           // bintang: selesai / koin banyak / sempurna
    if (isBoss) { if (lives >= maxLives - 1) stars = 2; if (lives === maxLives) stars = 3; }
    else { if (ratio >= 0.6) stars = 2; if (ratio >= 0.85 && lives === maxLives) stars = 3; }
    const oldStars = save.stars[curLevel];
    let gGain = coinsGot + 20 + 10 * curLevel, dGain = 0;                   // semua koin + hadiah level
    if (oldStars === 0) dGain += 1;                                          // hadiah pertama kali menyelesaikan
    if (stars === 3 && oldStars < 3) dGain += 1;                             // hadiah pertama kali 3 bintang
    const lines = [];
    if (isBoss) {
      if (!save.boss[w]) {                                                   // hadiah boss: SEKALI saja
        const R = BOSS_REWARDS[w], its = [];
        save.boss[w] = true;
        gGain += R.gold; dGain += R.diamond;
        if (save.owned.skin.indexOf(R.skin) < 0) save.owned.skin.push(R.skin);
        Object.keys(R.items).forEach(k => {
          save.items[k] = Math.min(99, save.items[k] + R.items[k]);
          its.push(R.items[k] + ' ' + (k === 'nyawa' ? 'Nyawa Cadangan' : 'Perisai'));
        });
        lines.push('Hadiah Boss: Gold +' + R.gold + ' · Diamond +' + R.diamond + ' · Skin ' + findItem('skin', R.skin).name + ' · ' + its.join(', '));
      } else lines.push('Hadiah boss sudah pernah diklaim');
    }
    save.gold = Math.min(save.gold + gGain, 999999);
    save.diamond = Math.min(save.diamond + dGain, 99999);
    if (score > save.best[curLevel]) save.best[curLevel] = score;
    if (stars > oldStars) save.stars[curLevel] = stars;
    let opened = '';
    if (!last && save.unlocked < curLevel + 1) {
      save.unlocked = curLevel + 1;
      if (curLevel % LEVELS_PER_WORLD === LEVELS_PER_WORLD - 1) opened = 'Dunia terbuka: ' + WORLDS[w + 1].name + '!';
    }
    save.worlds = Math.floor(save.unlocked / LEVELS_PER_WORLD) + 1;
    persist();
    lines.unshift('Gold +' + gGain + (dGain ? ' · Diamond +' + dGain : ''));
    if (opened) lines.push(opened);
    el.winReward.textContent = lines.join('\n');
    el.winStars.textContent = starStr(stars);
    el.winTitle.textContent = last ? 'Kamu Menamatkan Game!' : (isBoss ? 'Boss Dikalahkan!' : 'Level Selesai!');
    el.winStats.textContent = 'Skor: ' + score + ' · Koin: ' + coinsGot + '/' + lv.coinsTotal + ' · Nyawa: ' + lives;
    el.btnNext.textContent = (curLevel % LEVELS_PER_WORLD === LEVELS_PER_WORLD - 1) ? 'Dunia Berikutnya' : 'Level Berikutnya';
    el.btnNext.classList.toggle('hidden', last);
    setHud();
    SFX.win();
    showScreen('win');
  }

  function toggleMute() {
    cfg.mute = !cfg.mute;
    saveJSON('jkm_cfg', cfg);
    applyVolumes();
    el.btnMute.textContent = cfg.mute ? 'Mati' : 'Hidup';
  }
  function fullscreen() {
    const d = document.documentElement;
    try {
      const r = d.requestFullscreen ? d.requestFullscreen() : (d.webkitRequestFullscreen && d.webkitRequestFullscreen());
      Promise.resolve(r).then(() => {
        if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
      }).catch(() => {});
    } catch (e) { /* abaikan */ }
  }
  let resetArmed = false, resetTimer = 0;
  function resetData() {                    // dua kali tekan = konfirmasi (tanpa dialog bawaan)
    if (!resetArmed) {
      resetArmed = true;
      el.btnReset.textContent = 'Yakin? Tekan lagi';
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => { resetArmed = false; el.btnReset.textContent = 'Hapus Progres'; }, 3000);
      return;
    }
    resetArmed = false;
    Object.assign(save, defaultSave());                                     // level, Gold, Diamond, skin, item
    persist();
    refreshCurrency();
    el.btnReset.textContent = 'Semua data dihapus';
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => { el.btnReset.textContent = 'Hapus Progres'; }, 1500);
  }

  const ACTIONS = {
    play: playExplore,
    worlds: goWorlds,
    hub: () => enterHub(curWorld, hubSpawn(curWorld, curLevel)),
    hubw: () => enterHub(curWorld, 3),
    world: b => goLevelList(+b.dataset.world),
    levels: () => goLevelList(curWorld),
    cont: () => startLevel(clamp(save.unlocked, 0, LEVELS.length - 1), 0),
    home: () => showScreen('menu'),
    shop: goShop,
    character: goCharacter,
    tab: b => { shopTab = b.dataset.tab; renderShop(); },
    cyc: b => cycleEquip(b.dataset.cat, +b.dataset.dir),
    level: b => { const i = +b.dataset.level; if (!(i >= 0 && i <= save.unlocked)) { toast('Level masih terkunci'); SFX.no(); return; } startLevel(i, 0); },
    settings: () => goSettings('menu'),
    pausesettings: () => goSettings('pause'),
    back: () => showScreen(settingsFrom === 'pause' ? 'pause' : 'menu'),
    about: () => showScreen('about'),
    menu: goMenu,
    pause: pauseGame,
    resume: resumeGame,
    restart: () => (lv.hub ? enterHub(curWorld, 3) : startLevel(curLevel, baseScore)),
    next: () => startLevel(curLevel + 1, score),
    mute: toggleMute,
    full: fullscreen,
    reset: resetData
  };
  const tabBtns = [];
  document.querySelectorAll('[data-act]').forEach(b => { if (b.dataset.act === 'tab') tabBtns.push(b); });
  el.shopList.addEventListener('click', e => {                               // tombol Beli/Gunakan dibuat dinamis
    const b = e.target && e.target.closest ? e.target.closest('[data-do]') : null;
    if (!b) return;
    audioInit(); SFX.click();
    shopAction(b.dataset.do, b.dataset.cat, b.dataset.id);
  });
  document.querySelectorAll('[data-act]').forEach(b => {
    b.addEventListener('click', () => {
      audioInit();
      SFX.click();
      const f = ACTIONS[b.dataset.act];
      if (f) f(b);
    });
  });

  el.volMusic.addEventListener('input', () => { cfg.music = clamp(+el.volMusic.value / 100, 0, 1); applyVolumes(); saveJSON('jkm_cfg', cfg); });
  el.volSfx.addEventListener('input', () => { cfg.sfx = clamp(+el.volSfx.value / 100, 0, 1); applyVolumes(); saveJSON('jkm_cfg', cfg); });
  el.volSfx.addEventListener('change', () => { audioInit(); SFX.coin(); });

  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('pointerdown', audioInit);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pauseGame();
      musicPause();
      if (A.ac && A.ac.suspend) A.ac.suspend();
    } else {
      if (A.ac && A.ac.resume) A.ac.resume();
      if (state !== 'pause') musicResume();
    }
  });
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));

  /* ================= 12. LOOP & MULAI ================= */
  let last = 0, acc = 0, started = false;
  function loop(t) {
    requestAnimationFrame(loop);
    if (!started) { last = t; started = true; }
    let dt = (t - last) / 1000;
    last = t;
    if (dt > 0.1) dt = 0.1;
    tNow += dt;
    acc += dt;
    while (acc >= STEP) {
      if (state === 'play') update(STEP);
      acc -= STEP;
    }
    render();
  }

  resize();
  goMenu();
  requestAnimationFrame(loop);

  // Hook uji otomatis (hanya aktif bila window.JKM_DEBUG = true)
  if (window.JKM_DEBUG) {
    window.JKM_API = {
      p: p, inp: inp, tileAt: tileAt, solid: solid, support: support, touchingSpike: touchingSpike,
      get lv() { return lv; }, get state() { return state; }, get lives() { return lives; }, get score() { return score; },
      get coinsGot() { return coinsGot; }, startLevel: startLevel, update: update, animKey: animKey, T: T,
      save: save, CATALOG: CATALOG, buyItem: buyItem, equipItem: equipItem, cycleEquip: cycleEquip, sanitizeSave: sanitizeSave,
      loadSave: loadSave, defaultSave: defaultSave, renderShop: renderShop, shopAction: shopAction, setTab: t => { shopTab = t; renderShop(); },
      get shopHTML() { return el.shopList.innerHTML; }, LEVELS: LEVELS, WORLDS: WORLDS, BOSS_REWARDS: BOSS_REWARDS,
      get boss() { return lv.boss; }, HUBS: HUBS, enterHub: enterHub, enterPortal: enterPortal, hubFrame: hubFrame, hubCoinCount: hubCoinCount, HUB_CHEST: HUB_CHEST, get shots() { return shots; }, goWorlds: goWorlds, goLevelList: goLevelList, winLevel: winLevel, get curWorld() { return curWorld; }, get curLevel() { return curLevel; }, get trailActive() { return parts.filter(q => q.a && q.g === 0).length; }, get maxLives() { return maxLives; }, get pet() { return pet; }, persist: persist
    };
  }
})();
