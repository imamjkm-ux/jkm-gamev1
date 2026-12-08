/* =========================================================
   JKM Adventure — game.js
   JKM Game Studio · versi 1.1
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

  /* ================= 2. DATA LEVEL ================= */
  // Tema warna per level
  const THEMES = [
    { sky: ['#4db8ff', '#dff4ff'], far: '#9cc3ea', mid: '#6fcf7f', cloud: '#ffffff', sun: '#fff1a0', stars: false, deco: 0,
      grass: '#46b04a', grassHi: '#86e36a', dirt: '#8a5a2e', dirtDk: '#6b4222', brick: '#c9643c', brickHi: '#e98e63', mortar: '#7d3b22' },
    { sky: ['#ff7e5f', '#ffe9a6'], far: '#c85a8a', mid: '#e0a050', cloud: '#ffd6b8', sun: '#fff6d0', stars: false, deco: 1,
      grass: '#c9a43e', grassHi: '#efd46a', dirt: '#b0743a', dirtDk: '#8a5628', brick: '#8d5a97', brickHi: '#b985c4', mortar: '#4d2d55' },
    { sky: ['#0a0a28', '#40336e'], far: '#2e2b6b', mid: '#1d5565', cloud: '#55509a', sun: '#e9e9ff', stars: true, deco: 2,
      grass: '#2fa59a', grassHi: '#5fe0cf', dirt: '#3b3a6e', dirtDk: '#2a2950', brick: '#5a4fa8', brickHi: '#8a7fe0', mortar: '#2a2358' }
  ];

  /* Format data (semua dalam satuan KOLOM / BARIS, 1 kolom = 24 px):
     ground : [mulai, akhir)      -> tanah (jurang = celah di antaranya)
     plats  : [kolom, baris, panjang]  -> platform: bisa ditembus dari bawah, dipijak dari atas
     blocks : [kolom, baris, lebar, tinggi]
     spikes : [kolom, panjang]    -> duri di atas tanah
     slimes : [kolom]             -> musuh jalan
     bats   : [kolom, baris]      -> musuh terbang (baris 2 = menjaga rute platform)
     coinRows: [kolom, baris, jumlah]
     arcs   : [kolom, baris, jumlah] -> koin berbentuk busur di atas jurang
     flag   : kolom bendera tujuan                                           */
  const LEVELS = [
    { name: 'Padang Hijau', cols: 110, theme: 0, music: 'l1', slimeSpeed: 35, flag: 106,
      ground: [[0, 30], [33, 58], [61, 84], [87, 110]],
      plats: [[8, 6, 4], [36, 6, 5], [43, 4, 3], [66, 6, 4], [72, 4, 3], [92, 6, 5]],
      blocks: [[16, 8, 1, 1], [64, 7, 1, 2]],
      spikes: [[23, 1], [50, 2], [76, 1]],
      slimes: [13, 27, 40, 54, 64, 80, 90, 100],
      bats: [],
      coinRows: [[2, 8, 5], [8, 5, 4], [11, 8, 3], [36, 5, 5], [43, 3, 3], [46, 8, 4], [66, 5, 4], [72, 3, 3], [92, 5, 5], [100, 8, 4]],
      arcs: [[30, 7, 3], [58, 7, 3], [84, 7, 3]] },

    { name: 'Gurun Senja', cols: 140, theme: 1, music: 'l2', slimeSpeed: 45, flag: 136,
      ground: [[0, 24], [28, 50], [53, 70], [74, 96], [99, 118], [122, 140]],
      plats: [[6, 6, 4], [30, 6, 3], [34, 4, 4], [56, 6, 4], [60, 4, 3], [78, 6, 4], [84, 4, 4], [102, 6, 5], [110, 4, 3], [125, 6, 4]],
      blocks: [[10, 8, 1, 1], [43, 7, 1, 2], [86, 7, 1, 2]],
      spikes: [[16, 2], [32, 3], [58, 2], [78, 2], [108, 2], [130, 3]],
      slimes: [40, 62, 82, 94, 134],
      bats: [[7, 2], [35, 2], [61, 2], [85, 2], [111, 2], [126, 2]],
      coinRows: [[3, 8, 4], [6, 5, 4], [30, 5, 3], [34, 3, 4], [47, 8, 2], [56, 5, 4], [60, 3, 3], [78, 5, 4], [84, 3, 4], [92, 8, 3], [102, 5, 5], [110, 3, 3], [125, 5, 4]],
      arcs: [[24, 7, 4], [50, 7, 3], [70, 7, 4], [96, 7, 3], [118, 7, 4]] },

    { name: 'Gua Malam', cols: 170, theme: 2, music: 'l3', slimeSpeed: 55, flag: 166,
      ground: [[0, 20], [24, 42], [45, 62], [66, 80], [84, 100], [103, 120], [124, 138], [141, 156], [159, 170]],
      plats: [[4, 6, 3], [26, 6, 3], [30, 4, 3], [47, 6, 3], [51, 4, 4], [68, 6, 3], [72, 4, 3], [86, 6, 4], [92, 4, 3], [105, 6, 3], [110, 4, 4], [126, 6, 3], [131, 4, 3], [143, 6, 4], [148, 4, 3]],
      blocks: [[6, 7, 1, 2], [93, 7, 1, 2], [130, 7, 1, 2]],
      spikes: [[12, 2], [30, 2], [50, 2], [71, 2], [107, 2], [147, 2], [164, 1]],
      slimes: [16, 39, 58, 116],
      bats: [[5, 2], [31, 2], [52, 2], [73, 2], [93, 2], [111, 2], [132, 2], [149, 2]],
      coinRows: [[2, 8, 3], [4, 5, 3], [26, 5, 3], [30, 3, 3], [47, 5, 3], [51, 3, 4], [68, 5, 3], [72, 3, 3], [86, 5, 4], [92, 3, 3], [105, 5, 3], [110, 3, 4], [126, 5, 3], [131, 3, 3], [143, 5, 4], [148, 3, 3], [160, 8, 2]],
      arcs: [[20, 7, 4], [42, 7, 3], [62, 7, 4], [80, 7, 4], [100, 7, 3], [120, 7, 4], [138, 7, 3], [156, 7, 3]] }
  ];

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
  const SPR = { player: {}, playerL: {}, slime: [], slimeL: [], bat: [], coin: [] };
  Object.keys(PLAYER_FRAMES).forEach(k => {
    SPR.player[k] = mkSprite(PLAYER_FRAMES[k], PAL_PLAYER, 2);
    SPR.playerL[k] = flipH(SPR.player[k]);
  });
  SLIME_FRAMES.forEach(f => { const c = mkSprite(f, PAL_SLIME, 2); SPR.slime.push(c); SPR.slimeL.push(flipH(c)); });
  BAT_FRAMES.forEach(f => SPR.bat.push(mkSprite(f, PAL_BAT, 2)));
  COIN_FRAMES.forEach(f => SPR.coin.push(mkSprite(f, PAL_COIN, 2)));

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
  const save = loadJSON('jkm_save', { unlocked: 0, best: [0, 0, 0] });
  let lv = null;            // level yang sedang aktif
  let curLevel = 0;
  let W = 480, camX = 0, camLook = 0, tNow = 0;
  let state = 'menu';       // menu | play | pause | win | over
  let score = 0, baseScore = 0, lives = START_LIVES, coinsGot = 0;
  const tiles = {};
  let skyCv = null, farCv = null, midCv = null, sunCv = null, cloudCv = null, stars = [];

  const p = { x: 0, y: 0, w: 16, h: 28, vx: 0, vy: 0, prevBottom: 0, onGround: false, face: 1,
              coyote: 0, buffer: 0, inv: 0, stun: 0, runT: 0, runDir: 0, landT: 0, hitX: false, hitY: 0 };
  const safe = { x: 0, y: 0, t: 0 };
  const inp = { left: false, right: false, jump: false, jumpPressed: false };

  function tileAt(c, r) {
    if (c < 0 || c >= lv.cols) return 1;          // dinding di kiri & kanan peta
    if (r < 0 || r >= ROWS) return 0;
    return lv.grid[r * lv.cols + c];
  }
  function solid(c, r) { const t = tileAt(c, r); return t === 1 || t === 2; }
  function support(c, r) { const t = tileAt(c, r); return t === 1 || t === 2 || t === 4; }

  function buildRuntime(i) {
    const s = LEVELS[i];
    const grid = new Uint8Array(s.cols * ROWS);
    const set = (c, r, v) => { if (c >= 0 && c < s.cols && r >= 0 && r < ROWS) grid[r * s.cols + c] = v; };
    s.ground.forEach(g => { for (let c = g[0]; c < g[1]; c++) for (let r = GROUND_ROW; r < ROWS; r++) set(c, r, 1); });
    s.plats.forEach(q => { for (let k = 0; k < q[2]; k++) set(q[0] + k, q[1], 4); });
    s.blocks.forEach(q => { for (let x = 0; x < q[2]; x++) for (let y = 0; y < q[3]; y++) set(q[0] + x, q[1] + y, 2); });
    s.spikes.forEach(q => { for (let k = 0; k < q[1]; k++) set(q[0] + k, GROUND_ROW - 1, 3); });

    const coins = [];
    const addCoin = (c, r, dy) => coins.push({ x: c * T + T / 2, y: r * T + T / 2 + (dy || 0), got: false, ph: coins.length * 0.37 });
    s.coinRows.forEach(q => { for (let k = 0; k < q[2]; k++) addCoin(q[0] + k, q[1]); });
    s.arcs.forEach(q => { for (let k = 0; k < q[2]; k++) addCoin(q[0] + k, q[1], (k > 0 && k < q[2] - 1) ? -T : 0); });

    const enemies = [];
    s.slimes.forEach((c, n) => enemies.push({ t: 0, w: 24, h: 18, x: c * T + 0, y: GROUND_ROW * T - 18, dir: (n % 2) ? 1 : -1,
      sp: s.slimeSpeed, s: 0, dead: 0, ph: n * 0.6, ox: 0, oy: 0, range: 0 }));
    s.bats.forEach((q, n) => enemies.push({ t: 1, w: 26, h: 16, x: q[0] * T, y: q[1] * T, dir: 1,
      sp: 50, s: 0, dead: 0, ph: n * 1.3, ox: q[0] * T, oy: q[1] * T, range: 72 }));

    const pits = [];                         // jurang = celah antar tanah (digambar gelap agar jelas berbahaya)
    for (let i = 0; i < s.ground.length - 1; i++) pits.push([s.ground[i][1] * T, s.ground[i + 1][0] * T]);
    lv = { spec: s, cols: s.cols, grid: grid, coins: coins, enemies: enemies, coinsTotal: coins.length, pits: pits };
  }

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

  /* ================= 7. PARTIKEL & TEKS MENGAMBANG (pool tetap) ================= */
  const PN = 48, parts = [];
  for (let i = 0; i < PN; i++) parts.push({ a: 0, x: 0, y: 0, vx: 0, vy: 0, t: 0, c: '#fff' });
  const texts = [];
  for (let i = 0; i < 8; i++) texts.push({ a: 0, x: 0, y: 0, t: 0, s: '', c: '#fff' });

  function burst(x, y, color, n) {
    let k = 0;
    for (let i = 0; i < PN && k < n; i++) {
      const q = parts[i];
      if (q.a) continue;
      q.a = 1; q.x = x; q.y = y; q.vx = (Math.random() - 0.5) * 170; q.vy = -Math.random() * 150 - 30; q.t = 0.5; q.c = color; k++;
    }
  }
  function floatText(x, y, s, c) {
    for (let i = 0; i < texts.length; i++) {
      const q = texts[i];
      if (q.a) continue;
      q.a = 1; q.x = x; q.y = y; q.t = 0.8; q.s = s; q.c = c; return;
    }
  }
  function clearFx() { parts.forEach(q => { q.a = 0; }); texts.forEach(q => { q.a = 0; }); }
  function updateFx(dt) {
    for (let i = 0; i < PN; i++) {
      const q = parts[i];
      if (!q.a) continue;
      q.vy += 600 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.t -= dt;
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
  function damage(srcX, respawn) {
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
      p.vx += (dir * sp - p.vx) * Math.min(1, (dir ? 14 : 20) * dt);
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
    if (p.inv <= 0 && touchingSpike(p)) { damage(0, true); return false; }
    if (p.y > H + 40) { damage(0, true); return false; }
    return true;
  }

  function updateEnemies(dt) {
    for (let i = 0; i < lv.enemies.length; i++) {
      const e = lv.enemies[i];
      if (e.s === 1) { e.dead -= dt; if (e.dead <= 0) e.s = 2; continue; }
      if (e.s === 2) continue;

      if (e.t === 0) {                        // slime: jalan, berbalik di tepi/dinding/duri
        const nx = e.x + e.dir * e.sp * dt;
        const fc = Math.floor((e.dir > 0 ? nx + e.w : nx) / T);
        const feetR = Math.floor((e.y + e.h - 1) / T);
        const ahead = fc + e.dir * 3;          // menjaga jarak 3 kolom dari tepi jurang (adil bagi pemain)
        if (solid(fc, feetR) || tileAt(fc, feetR) === 3 || !solid(fc, feetR + 1) || !solid(ahead, feetR + 1)) e.dir = -e.dir; else e.x = nx;
      } else {                                // kelelawar: terbang bolak-balik
        e.x += e.dir * e.sp * dt;
        if (e.x < e.ox - e.range) { e.x = e.ox - e.range; e.dir = 1; }
        else if (e.x > e.ox + e.range) { e.x = e.ox + e.range; e.dir = -1; }
        e.y = e.oy + Math.sin(tNow * 3 + e.ph) * 18;
      }

      if (p.x < e.x + e.w && p.x + p.w > e.x && p.y < e.y + e.h && p.y + p.h > e.y) {
        if (p.vy > 0 && p.prevBottom <= e.y + 6) {                 // diinjak dari atas = musuh kalah
          e.s = 1; e.dead = 0.3;
          p.vy = inp.jump ? -430 : -300; p.onGround = false;
          score += 100; setHud(); SFX.stomp();
          burst(e.x + e.w / 2, e.y + e.h / 2, e.t ? '#b57bee' : '#74d3a0', 8);
          floatText(e.x, e.y - 6, '+100', '#ffd166');
        } else if (p.inv <= 0) {
          damage(e.x + e.w / 2, false);
          if (state !== 'play') return;
        }
      }
    }
  }

  function updateCoins() {
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    for (let i = 0; i < lv.coins.length; i++) {
      const c = lv.coins[i];
      const magnet = window.JKMFeatures ? window.JKMFeatures.getCoinRadius() : 15;
      if (!c.got && Math.abs(c.x - cx) < magnet && Math.abs(c.y - cy) < Math.max(20, magnet + 5)) {
        c.got = true; coinsGot++; score += 10; setHud(); SFX.coin();
        if (window.JKMFeatures) window.JKMFeatures.onCoinCollected();
        burst(c.x, c.y, '#ffd166', 6);
        floatText(c.x - 8, c.y - 8, '+10', '#fff3b0');
      }
    }
  }

  function update(dt) {
    if (!updatePlayer(dt)) return;
    updateEnemies(dt);
    if (state !== 'play') return;
    updateCoins();
    updateFx(dt);
    if (p.x + p.w >= lv.spec.flag * T + 6) { winLevel(); return; }
    camLook += (p.face * 36 - camLook) * Math.min(1, 2.5 * dt);      // sedikit melihat ke arah hadap
    const target = clamp(p.x + p.w / 2 - W * 0.4 + camLook, 0, lv.cols * T - W);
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
    const img = (p.face >= 0 ? SPR.player : SPR.playerL)[animKey()];
    let dw = 24, dh = 32;
    if (p.landT > 0) { dw = 28; dh = 28; }                                        // mendarat: gepeng
    else if (!p.onGround && p.vy < -200) { dw = 22; dh = 34; }                    // lepas landas: memanjang
    const px = Math.round(p.x + p.w / 2 - dw / 2 - cx);
    const py = Math.round(p.y + p.h - dh);
    if (window.JKMFeatures) {
      const effect = window.JKMFeatures.getEffectColor();
      if (effect) {
        ctx.save(); ctx.globalAlpha = 0.7 + Math.sin(tNow * 7) * 0.2;
        ctx.strokeStyle = effect; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(px + dw / 2, py + dh / 2, 19 + Math.sin(tNow * 5) * 2, 0, TAU); ctx.stroke(); ctx.restore();
      }
      const filter = window.JKMFeatures.getSkinFilter();
      ctx.save(); ctx.filter = filter || 'none'; ctx.drawImage(img, px, py, dw, dh); ctx.restore();
      const pet = window.JKMFeatures.getPetColor();
      if (pet) {
        ctx.save(); ctx.fillStyle = pet; ctx.strokeStyle = '#14122e'; ctx.lineWidth = 2;
        const bob = Math.sin(tNow * 5) * 3;
        ctx.beginPath(); ctx.arc(px - 10, py + 20 + bob, 5, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
      }
    } else ctx.drawImage(img, px, py, dw, dh);
  }

  function drawEnemy(e, cx) {
    if (e.s === 2) return;
    const x = Math.round(e.x - cx);
    if (x < -40 || x > W + 40) return;
    if (e.t === 0) {
      const img = (e.dir > 0 ? SPR.slime : SPR.slimeL)[Math.floor(tNow * 4 + e.ph) % 2];
      const bx = x + e.w / 2 - 14, by = Math.round(e.y + e.h - 20);
      if (e.s === 1) ctx.drawImage(img, bx, by + 12, 28, 8);          // gepeng
      else ctx.drawImage(img, bx, by);
    } else {
      const img = SPR.bat[Math.floor(tNow * 9 + e.ph) % 2];
      const bx = x + e.w / 2 - 16, by = Math.round(e.y + e.h / 2 - 10);
      if (e.s === 1) ctx.drawImage(img, bx, by + 10, 32, 8);
      else ctx.drawImage(img, bx, by);
    }
  }

  function drawFlag(cx) {
    const x = lv.spec.flag * T + 10 - cx, y0 = GROUND_ROW * T;
    if (x < -40 || x > W + 40) return;
    const w = Math.round(Math.sin(tNow * 6) * 2);
    ctx.fillStyle = '#e6e9f0'; ctx.fillRect(x, y0 - 84, 4, 84);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(x - 2, y0 - 90, 8, 6);
    ctx.fillStyle = '#ef476f';
    ctx.fillRect(x + 4, y0 - 84, 22 + w, 6); ctx.fillRect(x + 4, y0 - 78, 15 + w, 6); ctx.fillRect(x + 4, y0 - 72, 8 + w, 6);
  }

  function render() {
    if (!lv) return;
    const th = THEMES[lv.spec.theme];
    if (state === 'menu') camX = mod(tNow * 45, lv.cols * T - W);
    const cx = Math.round(camX);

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

    drawFlag(cx);

    // Koin
    for (let i = 0; i < lv.coins.length; i++) {
      const c = lv.coins[i];
      if (c.got) continue;
      const sx = c.x - cx;
      if (sx < -16 || sx > W + 16) continue;
      ctx.drawImage(SPR.coin[Math.floor(tNow * 8 + c.ph * 4) % 4], Math.round(sx - 8), Math.round(c.y - 8 + Math.sin(tNow * 3 + c.ph) * 1.5));
    }

    for (let i = 0; i < lv.enemies.length; i++) drawEnemy(lv.enemies[i], cx);
    if (state !== 'menu') drawPlayer(cx);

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
    hearts: [$('h0'), $('h1'), $('h2'), $('h3')],
    winTitle: $('winTitle'), winStats: $('winStats'), overStats: $('overStats'), btnNext: $('btnNext'),
    btnMute: $('btnMute'), btnReset: $('btnReset'), volMusic: $('volMusic'), volSfx: $('volSfx')
  };
  const SCREENS = ['menu', 'levels', 'settings', 'about', 'pause', 'win', 'over'];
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
    for (let i = 0; i < el.hearts.length; i++) el.hearts[i].classList.toggle('lost', i >= lives);
  }
  function portrait() { return window.innerHeight > window.innerWidth; }

  function goMenu() {
    releaseAll();
    prepareLevel(0);
    camX = 0;
    setState('menu');
    showScreen('menu');
    musicStart('menu');
  }
  function goLevels() {
    refreshLevels();
    showScreen('levels');
  }
  function refreshLevels() {
    for (let i = 0; i < LEVELS.length; i++) {
      const open = i <= save.unlocked;
      $('lv' + i).disabled = !open;
      $('lvBest' + i).textContent = !open ? 'Terkunci' : (save.best[i] > 0 ? 'Rekor ' + save.best[i] : 'Belum dimainkan');
    }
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

  function startLevel(i, base) {
    curLevel = i;
    prepareLevel(i);
    score = base; baseScore = base;
    lives = START_LIVES + (window.JKMFeatures ? window.JKMFeatures.getBonusLives() : 0);
    coinsGot = 0;
    resetPlayer();
    clearFx();
    camLook = 0;
    camX = clamp(p.x - W * 0.4, 0, lv.cols * T - W);
    releaseAll();
    el.hudLevel.textContent = 'Level ' + (i + 1) + ' · ' + LEVELS[i].name;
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
    setState('over');
    releaseAll();
    musicStop();
    SFX.lose();
    el.overStats.textContent = 'Skor: ' + score + ' · Koin: ' + coinsGot + '/' + lv.coinsTotal;
    showScreen('over');
  }

  function winLevel() {
    setState('win');
    releaseAll();
    musicStop();
    score += 200 + lives * 100;
    if (window.JKMFeatures) window.JKMFeatures.onLevelComplete(curLevel, coinsGot, score);
    const last = curLevel >= LEVELS.length - 1;
    if (score > save.best[curLevel]) save.best[curLevel] = score;
    if (!last && save.unlocked < curLevel + 1) save.unlocked = curLevel + 1;
    saveJSON('jkm_save', save);
    setHud();
    SFX.win();
    el.winTitle.textContent = last ? 'Kamu Menamatkan Game!' : 'Level Selesai!';
    el.winStats.textContent = 'Skor: ' + score + ' · Koin: ' + coinsGot + '/' + lv.coinsTotal + ' · Nyawa: ' + lives;
    el.btnNext.classList.toggle('hidden', last);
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
    save.unlocked = 0; save.best = [0, 0, 0];
    saveJSON('jkm_save', save);
    if (window.JKMFeatures) window.JKMFeatures.reset();
    el.btnReset.textContent = 'Progres dihapus';
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => { el.btnReset.textContent = 'Hapus Progres'; }, 1500);
  }

  const ACTIONS = {
    play: goLevels,
    level: b => startLevel(+b.dataset.level, 0),
    settings: () => goSettings('menu'),
    pausesettings: () => goSettings('pause'),
    back: () => showScreen(settingsFrom === 'pause' ? 'pause' : 'menu'),
    about: () => showScreen('about'),
    menu: goMenu,
    pause: pauseGame,
    resume: resumeGame,
    restart: () => startLevel(curLevel, baseScore),
    next: () => startLevel(curLevel + 1, score),
    mute: toggleMute,
    full: fullscreen,
    reset: resetData
  };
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
      get coinsGot() { return coinsGot; }, startLevel: startLevel, update: update, animKey: animKey, T: T
    };
  }
})();
