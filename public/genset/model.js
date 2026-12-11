/* KUMANGO — ENGINEERING IN MOTION
 * Genset diesel 3D interaktif (v2, realistis). three.js r128.
 * Model edukatif generik, BUKAN spesifikasi produk resmi CV. Kumango Teknik.
 * Semua geometri dibuat prosedural (tanpa file model eksternal) agar tetap jalan dari file:// maupun hosting statis.
 */
(function () {
  'use strict';
  const stage = document.querySelector('.stage');
  if (!window.THREE) { // CDN gagal dimuat
    if (stage) stage.innerHTML = '<p class="gl-fail">Model 3D tidak dapat dimuat (library three.js tidak terjangkau). Periksa koneksi internet lalu muat ulang halaman.</p>';
    return;
  }
  const T = THREE, $ = id => document.getElementById(id), cv = $('gl');
  const rm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* ---------- renderer, scene, kamera ---------- */
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  R.outputEncoding = T.sRGBEncoding;
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = .72;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  const S = new T.Scene(), C = new T.PerspectiveCamera(34, 1, .1, 120);

  /* lingkungan (pantulan studio) dibuat prosedural -> logam & cat terlihat nyata */
  try {
    const es = new T.Scene(), c = document.createElement('canvas'); c.width = 8; c.height = 256;
    const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#46539f'); g.addColorStop(.42, '#c4c9e6'); g.addColorStop(.5, '#6c7088'); g.addColorStop(1, '#0e1130');
    x.fillStyle = g; x.fillRect(0, 0, 8, 256);
    const gt = new T.CanvasTexture(c); gt.encoding = T.sRGBEncoding;
    es.add(new T.Mesh(new T.SphereGeometry(40, 32, 16), new T.MeshBasicMaterial({ map: gt, side: T.BackSide })));
    [[16, 5, 0, 26, 8], [6, 14, -26, 10, 4], [6, 14, 26, 8, -6], [20, 3, 0, 6, -24]].forEach(([w, h, px, py, pz]) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(7, 7, 7.5), side: T.DoubleSide }));
      m.position.set(px, py, pz); m.lookAt(0, 0, 0); es.add(m);
    });
    const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(es, .03).texture; pm.dispose();
  } catch (e) { console.warn('env map gagal, pakai pencahayaan biasa', e); }

  S.add(new T.HemisphereLight(0xdfe4ff, 0x20234a, .35));
  const key = new T.DirectionalLight(0xfff1dc, 1.7); key.position.set(6, 11, 8); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004;
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 6, bottom: -6, near: 1, far: 30 }); S.add(key);
  const fill = new T.DirectionalLight(0x8a9bff, .55); fill.position.set(-8, 4, -3); S.add(fill);
  const rimL = new T.PointLight(0xff4a50, .8, 18); rimL.position.set(-3, 3, -7); S.add(rimL);
  const inner = new T.PointLight(0xffe0b0, 0, 7); inner.position.set(0, 2.3, .2); S.add(inner); // lampu interior saat pintu dibuka

  const G = new T.Group(); S.add(G);

  /* ---------- tekstur kanvas ---------- */
  function cvTex(w, h, draw, srgb) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); if (srgb !== false) t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t;
  }
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const paintMap = cvTex(256, 256, (x, w, h) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${rnd() < .5 ? '90,70,20' : '255,255,255'},${rnd() * .06})`; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); }
    for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(60,40,10,${.04 + rnd() * .07})`; x.lineWidth = .6; x.beginPath(); const a = rnd() * w, b = rnd() * h; x.moveTo(a, b); x.lineTo(a + (rnd() - .5) * 60, b + (rnd() - .5) * 8); x.stroke(); }
  });
  paintMap.wrapS = paintMap.wrapT = T.RepeatWrapping; paintMap.repeat.set(.5, .5);
  const foamMap = cvTex(128, 128, (x, w, h) => {
    x.fillStyle = '#26282e'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++)for (let j = 0; j < 8; j++) {
      const g = x.createLinearGradient(i * 16, j * 16, i * 16 + 16, j * 16 + 16); g.addColorStop(0, '#3a3d46'); g.addColorStop(1, '#17181c');
      x.fillStyle = g; x.fillRect(i * 16 + 1, j * 16 + 1, 14, 14);
    }
  });
  foamMap.wrapS = foamMap.wrapT = T.RepeatWrapping;
  const sootMap = cvTex(64, 64, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(0,0,0,${rnd() * .18})`; x.fillRect(rnd() * w, rnd() * h, 2, 2); } });
  const smokeMap = cvTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(215,215,222,.9)'); g.addColorStop(1, 'rgba(215,215,222,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  const shadowMap = cvTex(256, 256, (x) => { const g = x.createRadialGradient(128, 128, 20, 128, 128, 126); g.addColorStop(0, 'rgba(0,0,0,.65)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }, false);

  /* ---------- material ---------- */
  const M = o => new T.MeshStandardMaterial(Object.assign({ metalness: .2, roughness: .5 }, o));
  const P = o => new T.MeshPhysicalMaterial(Object.assign({ metalness: .2, roughness: .4, clearcoat: .4, clearcoatRoughness: .35 }, o));
  const YEL = 0xff9c00, RED = 0xb8141a, NAVY = 0x0f1773;
  const paint = () => P({ color: YEL, map: paintMap });
  const blk = (r) => M({ color: 0x14151a, metalness: .25, roughness: r || .6 });
  const steel = (r) => M({ color: 0xbfc4cc, metalness: .95, roughness: r || .32 });
  const iron = () => M({ color: 0x33353d, metalness: .8, roughness: .55 });
  const rust = () => M({ color: 0x6b3b22, metalness: .7, roughness: .72, map: sootMap });
  const engBlue = () => P({ color: NAVY, metalness: .35, roughness: .42, clearcoat: .5 });
  const rubber = () => M({ color: 0x0c0c0e, metalness: 0, roughness: .85 });
  const alum = () => M({ color: 0x9da2ac, metalness: .85, roughness: .5 });
  const foam = (nx, ny) => { const t = foamMap.clone(); t.needsUpdate = true; t.repeat.set(nx, ny); return M({ color: 0xffffff, map: t, roughness: 1, metalness: 0 }); };

  /* ---------- helper geometri ---------- */
  const gcache = {};
  function rbox(w, h, d, r) {
    const k = [w, h, d, r].join('|'); if (gcache[k]) return gcache[k];
    r = Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001);
    const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r;
    s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.lineTo(-x, -y);
    const g = new T.ExtrudeGeometry(s, { depth: Math.max(d - 2 * r, .001), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelOffset: 0, bevelSegments: 2, curveSegments: 1 });
    g.translate(0, 0, -(d - 2 * r) / 2); return (gcache[k] = g);
  }
  function mesh(par, g, m, x, y, z) { const k = new T.Mesh(g, m); k.position.set(x || 0, y || 0, z || 0); par.add(k); return k; }
  const B = (par, w, h, d, m, x, y, z, r) => mesh(par, r ? rbox(w, h, d, r) : new T.BoxGeometry(w, h, d), m, x, y, z);
  function Cy(par, rt, rb, h, m, x, y, z, ax, seg) {
    const k = mesh(par, new T.CylinderGeometry(rt, rb, h, seg || 32), m, x, y, z);
    if (ax === 'x') k.rotation.z = Math.PI / 2; else if (ax === 'z') k.rotation.x = Math.PI / 2; return k;
  }
  function Tor(par, rad, r, m, x, y, z, ax) {
    const k = mesh(par, new T.TorusGeometry(rad, r, 10, 40), m, x, y, z);
    if (ax === 'x') k.rotation.y = Math.PI / 2; else if (ax === 'y') k.rotation.x = Math.PI / 2; return k;
  }
  function Tube(par, pts, r, m, closed, seg) {
    const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2])), !!closed);
    return mesh(par, new T.TubeGeometry(c, seg || 40, r, 10, !!closed), m, 0, 0, 0);
  }
  function decal(par, w, h, tex, x, y, z, ry) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: .6, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.position.set(x, y, z); if (ry) m.rotation.y = ry; par.add(m); return m;
  }
  function bolts(par, n, rad, r, m, cx, cy, cz, ax) { // lingkar baut
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, k = Cy(par, r, r, .05, m, 0, 0, 0, ax, 6);
      if (ax === 'x') k.position.set(cx, cy + Math.cos(a) * rad, cz + Math.sin(a) * rad); else k.position.set(cx + Math.cos(a) * rad, cy, cz + Math.sin(a) * rad);
    }
  }

  /* ---------- registri komponen ---------- */
  const list = [], pick = [];
  function part(id, name, d, f, ex, base) {
    const g = new T.Group();
    g.userData = { id, name, d, f, ex: new T.Vector3(ex[0], ex[1], ex[2]), base: new T.Vector3(...(base || [0, 0, 0])), delay: 0 };
    g.position.copy(g.userData.base); G.add(g); list.push(g); return g;
  }
  /* dimensi: panjang 6 (x), lebar 2.4 (z), muka depan (pintu) di +z */
  const L = 6, D = 2.4, BH = .55, CX = -.45, CYc = 1.2;

  /* === 1. Rangka dasar & tangki bahan bakar === */
  const skid = part('skid', 'Rangka dasar & tangki bahan bakar', 'Rangka baja (skid) dengan tangki solar terintegrasi di bagian bawah, dilengkapi tutup pengisian, indikator level dan lubang pengait angkat.', 'Menopang seluruh unit, meredam getaran melalui dudukan karet, dan menyimpan bahan bakar untuk engine.', [0, -1.3, 0]);
  B(skid, L - .08, .4, D - .1, blk(.55), 0, .3, 0, .05);
  B(skid, L + .1, .1, .2, iron(), 0, .07, .85); B(skid, L + .1, .1, .2, iron(), 0, .07, -.85);
  for (let i = 0; i < 7; i++) B(skid, .12, .06, D - .2, iron(), -2.7 + i * .9, .13, 0);
  B(skid, L, .07, D, M({ color: 0x1b1c22, metalness: .5, roughness: .45 }), 0, .535, 0, .02);
  Cy(skid, .085, .085, .06, steel(), .35, .33, D / 2 - .02, 'z'); Tor(skid, .1, .015, blk(), .35, .33, D / 2 + .01);
  Cy(skid, .045, .045, .03, M({ color: 0xe8e8ee, roughness: .4 }), 1.0, .33, D / 2 - .01, 'z');
  Cy(skid, .03, .03, .06, steel(), -.8, .2, D / 2 - .03, 'z', 12);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { B(skid, .28, .05, .2, iron(), sx * (L / 2 - .2), .58, sz * (D / 2 - .15)); Tor(skid, .05, .012, steel(), sx * (L / 2 - .2), .62, sz * (D / 2 - .15), 'y'); });
  // dudukan karet engine & alternator
  [-1.3, .2].forEach(x => { B(skid, .34, .09, 1.05, rubber(), x, .6, 0, .03); });
  [1.3, 2.2].forEach(x => { B(skid, .34, .09, .95, rubber(), x, .6, 0, .03); });

  /* === 2. Engine diesel (blok, kepala, sump, manifold, pulley) === */
  const eng = part('engine', 'Engine diesel 6 silinder segaris', 'Blok mesin besi cor bercat biru dengan kepala silinder, tutup katup, manifold intake dan exhaust, karter oli (sump), puli dan sabuk penggerak.', 'Membakar solar di ruang bakar dan mengubahnya menjadi putaran poros engkol yang menggerakkan alternator, kipas dan pompa air.', [0, 1.35, 0]);
  const blockM = engBlue();
  B(eng, 2.2, .9, .92, blockM, CX, 1.38, 0, .05);
  for (let i = 0; i < 7; i++) B(eng, .06, .78, .035, blockM, CX - .95 + i * .32, 1.36, .47);
  for (let i = 0; i < 3; i++) Cy(eng, .06, .06, .02, steel(), CX - .6 + i * .6, 1.25, .5, 'z', 14);
  B(eng, 2.1, .3, .84, iron(), CX, .81, 0, .06); // sump
  B(eng, 2.14, .04, .9, steel(), CX, .96, 0);
  for (let i = 0; i < 9; i++) Cy(eng, .02, .02, .03, steel(), CX - .9 + i * .225, .66, .44, 'y', 6);
  B(eng, 2.2, .34, .86, iron(), CX, 1.99, 0, .04); // kepala silinder
  const cover = B(eng, 2.0, .13, .6, alum(), CX, 2.2, 0, .045); // tutup katup
  for (let i = 0; i < 10; i++)for (const s of [-1, 1]) Cy(eng, .022, .022, .035, steel(), CX - .9 + i * .2, 2.28, s * .26, 'y', 8);
  Cy(eng, .06, .06, .09, blk(), CX + .75, 2.3, 0, 'y', 16); Cy(eng, .045, .045, .04, M({ color: RED, roughness: .4 }), CX + .75, 2.36, 0, 'y', 16);
  B(eng, 2.14, .06, .92, steel(.4), CX, 1.84, 0); // gasket
  B(eng, .14, .9, .94, iron(), CX - 1.17, 1.38, 0, .03); // gear cover depan
  // manifold exhaust (+z) berwarna karat panas
  Cy(eng, .105, .105, 1.95, rust(), CX - .05, 1.98, .52, 'x', 20);
  for (let i = 0; i < 6; i++) { Cy(eng, .075, .075, .12, rust(), CX - .85 + i * .33, 1.98, .46, 'z', 12); Tor(eng, .085, .02, rust(), CX - .85 + i * .33, 1.98, .43, 'z'); }
  // manifold intake (-z)
  Cy(eng, .125, .125, 1.9, alum(), CX, 1.98, -.52, 'x', 20);
  for (let i = 0; i < 6; i++) Cy(eng, .06, .06, .12, alum(), CX - .85 + i * .33, 1.98, -.46, 'z', 12);
  // puli & sabuk
  const crank = new T.Group(); crank.position.set(CX - 1.38, CYc, 0); eng.add(crank);
  Cy(crank, .27, .27, .12, iron(), 0, 0, 0, 'x'); Cy(crank, .2, .2, .13, steel(.3), 0, 0, 0, 'x'); Cy(crank, .07, .07, .17, steel(), 0, 0, 0, 'x');
  bolts(crank, 6, .13, .02, blk(), 0, 0, 0, 'x'); for (let i = 0; i < 5; i++)Tor(crank, .21, .008, blk(), 0, 0, 0, 'x'); crank.children.slice(-5).forEach((k, i) => k.position.x = -.05 + i * .025);
  const pBx = CX - 1.38;
  Cy(eng, .17, .17, .1, iron(), pBx, 1.62, 0, 'x');
  Cy(eng, .12, .12, .1, iron(), pBx, 1.55, .55, 'x'); Cy(eng, .1, .1, .1, iron(), pBx, 1.45, -.45, 'x');
  Tube(eng, [[pBx, .95, 0], [pBx, 1.08, .35], [pBx, 1.4, .64], [pBx, 1.7, .6], [pBx, 1.82, .3], [pBx, 1.78, -.1], [pBx, 1.62, -.5], [pBx, 1.28, -.55], [pBx, 1.05, -.32]], .016, rubber(), true, 60);
  Cy(eng, .06, .06, .34, steel(), CX - 1.62, 1.62, 0, 'x', 14); // poros kipas
  // selang radiator
  Tube(eng, [[CX - 1.1, 2.0, -.3], [CX - 1.4, 2.1, -.7], [CX - 1.9, 2.25, -.78], [-2.5, 2.3, -.78]], .07, rubber(), false, 24);
  Tube(eng, [[CX - 1.2, 1.0, -.35], [CX - 1.5, .85, -.7], [CX - 1.95, .72, -.78], [-2.5, .7, -.78]], .07, rubber(), false, 24);
  Tor(eng, .075, .012, steel(), CX - 1.1, 2.0, -.3, 'x'); // klem
  // pompa injeksi
  B(eng, .5, .26, .2, alum(), CX + .35, 1.05, -.58, .03); Cy(eng, .09, .09, .22, iron(), CX + .35, 1.05, -.72, 'z');

  /* === 3. Rumah kopling & starter === */
  const cpl = part('cpl', 'Rumah kopling (flywheel housing) & starter', 'Rumah besi cor yang menyatukan engine dengan alternator; di dalamnya terdapat roda gila (flywheel) dan kopling. Motor starter terpasang di sisinya.', 'Menjaga kelurusan poros engine–alternator, meneruskan putaran, dan menyalakan engine melalui gigi starter.', [.8, 1.0, 0]);
  Cy(cpl, .6, .6, .5, iron(), CX + 1.42, CYc + .05, 0, 'x', 40); Cy(cpl, .52, .52, .06, steel(.4), CX + 1.18, CYc + .05, 0, 'x', 40);
  bolts(cpl, 14, .57, .02, steel(), CX + 1.2, CYc + .05, 0, 'x');
  B(cpl, .3, .14, .24, alum(), CX + 1.42, CYc + .62, 0, .03); // tutup inspeksi
  Cy(cpl, .105, .105, .38, iron(), CX + 1.3, CYc - .35, .55, 'x', 20); Cy(cpl, .08, .08, .14, steel(), CX + 1.55, CYc - .35, .55, 'x', 16); B(cpl, .12, .1, .1, blk(), CX + 1.5, CYc - .2, .55);

  /* === 4. Alternator === */
  const alt = part('alt', 'Alternator (generator listrik)', 'Generator sinkron berbadan sirip dengan stator berlilitan tembaga di dalamnya, kotak terminal di atas, dan penutup belakang berventilasi.', 'Mengubah putaran poros engine menjadi listrik AC tiga fasa; AVR menjaga tegangan keluaran tetap stabil.', [1.9, .4, 0]);
  const aX = 2.0, altM = () => P({ color: 0x2b3042, metalness: .6, roughness: .5, clearcoat: .3 });
  Cy(alt, .62, .62, 1.05, altM(), aX, CYc + .05, 0, 'x', 48);
  for (let i = 0; i < 18; i++) Cy(alt, .645, .645, .028, altM(), aX - .48 + i * .056, CYc + .05, 0, 'x', 48);
  Cy(alt, .56, .56, .3, iron(), aX + .62, CYc + .05, 0, 'x', 40);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; B(alt, .02, .09, .02, blk(), aX + .78, CYc + .05 + Math.cos(a) * .36, Math.sin(a) * .36); }
  Cy(alt, .4, .4, .02, blk(.8), aX + .775, CYc + .05, 0, 'x', 32); Tor(alt, .4, .02, steel(), aX + .78, CYc + .05, 0, 'x'); Tor(alt, .2, .015, steel(), aX + .78, CYc + .05, 0, 'x');
  Cy(alt, .6, .6, .12, iron(), aX - .6, CYc + .05, 0, 'x', 40); bolts(alt, 16, .57, .018, steel(), aX - .56, CYc + .05, 0, 'x');
  B(alt, 1.2, .12, .9, iron(), aX + .05, .66, 0, .03); // kaki
  B(alt, .62, .3, .46, blk(.5), aX + .2, CYc + .05 + .62 + .12, .12, .03); // kotak terminal
  Cy(alt, .05, .05, .1, steel(), aX + .2, CYc + .05 + .62 + .02, .12, 'y', 14);
  for (let i = 0; i < 4; i++) Cy(alt, .012, .012, .04, steel(), aX + .02 + i * .12, CYc + .05 + .62 + .28, .12, 'y', 8);
  Tube(alt, [[aX + .2, 2.0, .35], [aX + .2, 1.8, .7], [aX + .6, 1.4, 1.0], [aX + .6, .9, 1.05]], .035, rubber(), false, 30); // kabel daya
  const plate = cvTex(256, 160, (x, w, h) => { x.fillStyle = '#c9ccd3'; x.fillRect(0, 0, w, h); x.strokeStyle = '#555'; x.strokeRect(4, 4, w - 8, h - 8); x.fillStyle = '#222'; x.font = 'bold 22px Arial'; x.fillText('ALTERNATOR', 18, 38); x.font = '15px Arial'; x.fillText('MODEL EDUKATIF', 18, 66); x.fillStyle = '#999'; for (let i = 0; i < 4; i++)x.fillRect(18, 84 + i * 16, 190 - i * 20, 5); });
  decal(alt, .36, .22, plate, aX - .1, CYc + .05, .66);

  /* === 5. Radiator & kipas === */
  const rad = part('rad', 'Radiator', 'Radiator pendingin dengan inti bersirip tembaga/aluminium, tangki atas–bawah, dan tutup radiator bertekanan.', 'Membuang panas dari air pendingin engine ke udara yang dihembuskan kipas agar suhu kerja tetap stabil.', [-1.7, .3, 0]);
  const rX = -2.62, rY = 1.5;
  B(rad, .3, 1.46, 1.74, blk(.8), rX, rY, 0);
  const finMat = M({ color: 0xb08a58, metalness: .9, roughness: .4 }), fins = new T.InstancedMesh(new T.BoxGeometry(.31, 1.4, .012), finMat, 56), mt = new T.Matrix4();
  for (let i = 0; i < 56; i++) { mt.makeTranslation(rX, rY, -.82 + i * .0295); fins.setMatrixAt(i, mt); } rad.add(fins);
  B(rad, .36, .17, 1.78, alum(), rX, rY + .8, 0, .04); B(rad, .36, .17, 1.78, alum(), rX, rY - .8, 0, .04);
  Cy(rad, .075, .075, .1, steel(), rX, rY + .93, .5, 'y', 18); Cy(rad, .055, .055, .05, M({ color: RED, roughness: .4 }), rX, rY + 1.0, .5, 'y', 18);
  Cy(rad, .07, .07, .18, steel(), rX + .12, rY + .8, -.78, 'x', 14); Cy(rad, .07, .07, .18, steel(), rX + .12, rY - .8, -.78, 'x', 14);
  B(rad, .06, 1.9, .08, iron(), rX - .17, rY, .9); B(rad, .06, 1.9, .08, iron(), rX - .17, rY, -.9);

  const fan = part('fan', 'Kipas pendingin & pelindung', 'Kipas sembilan bilah dengan cincin shroud dan jaring pelindung, digerakkan sabuk dari puli engine.', 'Menarik udara luar melalui kisi ventilasi menembus radiator, lalu mengalirkannya melintasi engine dan alternator.', [-2.4, .2, 0]);
  const fanX = -2.18, fanY = 1.62;
  const spin = new T.Group(); spin.position.set(fanX, fanY, 0); fan.add(spin);
  Cy(spin, .13, .13, .1, blk(.5), 0, 0, 0, 'x', 20); Cy(spin, .07, .07, .14, steel(), 0, 0, 0, 'x', 16);
  for (let i = 0; i < 9; i++) { const bg = new T.Group(); bg.rotation.x = i / 9 * Math.PI * 2; spin.add(bg); const bl = B(bg, .035, .5, .17, blk(.5), 0, .4, 0); bl.rotation.y = .5; }
  Tor(fan, .7, .035, blk(.6), fanX + .03, fanY, 0, 'x');
  [.25, .45, .62].forEach(r => Tor(fan, r, .008, steel(.4), fanX + .22, fanY, 0, 'x'));
  for (let i = 0; i < 10; i++) B(fan, .008, .66, .008, steel(.4), fanX + .22, fanY, 0).rotation.x = i / 10 * Math.PI;

  /* === 6. Turbocharger === */
  const tb = part('turbo', 'Turbocharger', 'Turbo terdiri atas rumah turbin (sisi gas buang), rumah kompresor (sisi udara masuk) dan rumah poros di tengah.', 'Memanfaatkan energi gas buang untuk memutar kompresor sehingga udara masuk lebih padat dan tenaga engine meningkat.', [.2, 2.0, .9]);
  const tx = .42, ty = 2.04, tz = .8;
  Cy(tb, .09, .09, .22, iron(), tx, ty, tz, 'x', 20);
  mesh(tb, new T.SphereGeometry(.22, 24, 16), rust(), tx + .26, ty, tz).scale.set(.75, 1, 1);
  Cy(tb, .14, .2, .12, rust(), tx + .44, ty, tz, 'x', 24);
  mesh(tb, new T.SphereGeometry(.2, 24, 16), alum(), tx - .22, ty, tz).scale.set(.7, 1, 1);
  Cy(tb, .1, .12, .16, alum(), tx - .36, ty, tz, 'x', 20); Tor(tb, .11, .012, steel(), tx - .42, ty, tz, 'x');
  Cy(tb, .05, .05, .26, M({ color: 0x20222a, metalness: .6 }), tx + .14, ty - .22, tz - .02, 'y', 10); // pipa oli
  Tube(tb, [[tx + .05, 1.96, .52], [tx + .2, 1.98, .66], [tx + .26, 2.03, .74]], .09, rust(), false, 12); // inlet turbin
  Tube(tb, [[tx + .26, ty + .15, tz], [tx + .26, ty + .32, tz]], .075, rust(), false, 8);

  /* === 7. Filter oli & bahan bakar === */
  const fl = part('fil', 'Filter oli & filter bahan bakar', 'Filter tipe spin-on (oli, solar, pemisah air) terpasang pada bracket di sisi servis, dengan selang bahan bakar.', 'Menyaring partikel dari oli pelumas dan solar sebelum masuk ke engine; filter diganti berkala saat servis.', [0, .5, 1.6]);
  B(fl, 1.1, .08, .2, iron(), CX - .1, 1.08, .64, .02);
  [[-.5, 0x1a4fb0], [-.15, RED], [.2, RED], [.55, 0x1a4fb0]].forEach(([dx, c]) => { Cy(fl, .105, .105, .36, M({ color: c, metalness: .5, roughness: .45 }), CX + dx, 1.3, .64, 'y', 28); Cy(fl, .11, .11, .03, steel(), CX + dx, 1.12, .64, 'y', 20); Cy(fl, .06, .06, .05, blk(), CX + dx, 1.12, .64, 'y', 12); });
  Tube(fl, [[CX - .5, 1.13, .6], [CX - .55, .95, .5], [CX - .75, .8, .3]], .018, rubber(), false, 16);
  Tube(fl, [[CX - .15, 1.12, .6], [CX - .3, 1.0, .5], [CX - .4, 1.5, .45], [CX - .2, 1.75, .45]], .016, steel(), false, 20);
  Cy(fl, .035, .035, .08, M({ color: 0x1ca0ff, metalness: .6 }), CX + .75, 1.2, .64, 'y', 8);

  /* === 8. Filter udara === */
  const af = part('af', 'Filter udara & saluran masuk', 'Rumah filter udara kering bersilinder dengan penutup klem, selang karet bersirip menuju sisi masuk turbocharger.', 'Menyaring debu dari udara yang masuk agar ruang bakar dan turbocharger terlindungi dari keausan.', [-.9, 1.4, 1.4]);
  Cy(af, .17, .17, .56, M({ color: 0x2a2d38, metalness: .6, roughness: .5 }), CX - .55, 1.78, .88, 'y', 28);
  Cy(af, .19, .19, .05, steel(), CX - .55, 1.52, .88, 'y', 28); Cy(af, .14, .1, .1, blk(), CX - .55, 2.1, .88, 'y', 20); Tor(af, .175, .01, steel(), CX - .55, 1.66, .88, 'y'); Tor(af, .175, .01, steel(), CX - .55, 1.9, .88, 'y');
  B(af, .06, .4, .06, iron(), CX - .55, 1.5, .7);
  Tube(af, [[CX - .55, 2.12, .88], [CX - .55, 2.3, .88], [CX - .1, 2.3, .88], [tx - .2, 2.2, .86], [tx - .4, ty + .05, tz + .02], [tx - .5, ty, tz]], .075, rubber(), false, 40);
  Tor(af, .08, .012, steel(), tx - .46, ty, tz, 'x');

  /* === 9. Aki === */
  const bat = part('bat', 'Aki starter (2 × 12 V)', 'Dua aki kering 12 V yang dirangkai seri menjadi 24 V, dengan terminal merah/hitam, kabel tebal dan batang penahan.', 'Menyuplai arus besar ke motor starter saat engine dihidupkan dan mendukung sistem kontrol.', [0, -.2, 1.7]);
  [-1.55, -.85].forEach((x, i) => {
    B(bat, .62, .36, .3, M({ color: 0x1a1d22, roughness: .55 }), x, .76, .85, .02);
    B(bat, .64, .04, .32, M({ color: 0x2a2e36, roughness: .5 }), x, .96, .85);
    Cy(bat, .028, .028, .04, i ? blk() : M({ color: RED, roughness: .5 }), x - .22, 1.0, .85, 'y', 10); Cy(bat, .028, .028, .04, i ? M({ color: RED, roughness: .5 }) : blk(), x + .22, 1.0, .85, 'y', 10);
    B(bat, .5, .12, .02, M({ color: 0xffffff, roughness: .6 }), x, .74, 1.0);
  });
  B(bat, 1.5, .03, .03, steel(), -1.2, 1.0, .72); B(bat, .03, .3, .03, steel(), -1.85, .82, .72); B(bat, .03, .3, .03, steel(), -.55, .82, .72);
  Tube(bat, [[-1.33, 1.03, .85], [-1.1, 1.15, .85], [-.63, 1.03, .85]], .02, M({ color: RED, roughness: .6 }), false, 12);
  Tube(bat, [[-.63, 1.03, .85], [-.5, 1.1, .7], [CX + 1.4, 1.0, .65]], .022, M({ color: RED, roughness: .6 }), false, 30);
  Tube(bat, [[-1.77, 1.03, .85], [-1.8, .9, .6], [-1.5, .72, .3], [CX + 1.4, .8, .3]], .022, rubber(), false, 30);

  /* === 10. Knalpot & peredam suara === */
  const exh = part('exh', 'Knalpot & peredam suara (silencer)', 'Pipa buang berbahan baja dengan sambungan fleksibel (bellow), silencer silinder dengan penahan, dan ujung buang menembus atap berpelindung hujan.', 'Mengalirkan gas buang ke luar canopy dan meredam kebisingan; pelindung hujan mencegah air masuk saat unit mati.', [.4, 2.2, -.4]);
  const sx = 1.55, sy = 2.25, sz = -.52, sil = M({ color: 0x57595f, metalness: .75, roughness: .55, map: sootMap });
  Cy(exh, .27, .27, 1.3, sil, sx, sy, sz, 'x', 36);
  [-1, 1].forEach(s => mesh(exh, new T.SphereGeometry(.27, 24, 12), sil, sx + s * .65, sy, sz).scale.set(.3, 1, 1));
  [-.4, 0, .4].forEach(d => Tor(exh, .275, .012, steel(), sx + d, sy, sz, 'x'));
  [-.45, .45].forEach(d => { B(exh, .08, .38, .5, iron(), sx + d, sy - .33, sz, .01); });
  Tube(exh, [[tx + .26, ty + .3, tz], [tx + .26, 2.35, .6], [.8, 2.38, .1], [.9, 2.3, sz + .1], [sx - .66, sy, sz]], .085, M({ color: 0x6a6c72, metalness: .8, roughness: .5 }), false, 50);
  for (let i = 0; i < 3; i++) Tor(exh, .095, .012, steel(), tx + .26, 2.42 + i * .05, tz, 'y');
  Cy(exh, .1, .1, .52, sil, 2.12, 2.62, sz, 'y', 18); Cy(exh, .11, .11, .04, steel(), 2.12, 2.9, sz, 'y', 18);
  Cy(exh, .22, .02, .08, M({ color: 0x3b3d44, metalness: .8, roughness: .5 }), 2.12, 3.02, sz, 'y', 24); // pelindung hujan
  for (let i = 0; i < 3; i++) B(exh, .02, .1, .02, steel(), 2.12 + (i - 1) * .1, 2.95, sz);

  /* === 11. Panel luar (cat kuning) === */
  const shellEx = (id, name, d, f, ex) => part(id, name, d, f, ex);
  const roof = shellEx('roof', 'Atap canopy', 'Atap baja bercat kuning dengan kerutan penguat, tudung ventilasi dan lubang pipa buang berkolar.', 'Melindungi komponen dari hujan dan panas serta meredam suara dari atas.', [0, 2.3, 0]);
  B(roof, L + .06, .12, D + .06, paint(), 0, 2.84, 0, .05);
  B(roof, .8, .05, .62, blk(.7), -1.8, 2.92, .3, .015); for (let i = 0; i < 6; i++) B(roof, .74, .015, .03, steel(.5), -1.8, 2.955, .12 + i * .1);
  Cy(roof, .16, .16, .04, blk(), 2.12, 2.9, -.52, 'y', 24);
  B(roof, 1.4, .02, .06, steel(.5), 0, 2.91, 0); [-1, 1].forEach(s => B(roof, .06, .03, .06, steel(.5), s * 2.0, 2.91, 0));

  const back = shellEx('back', 'Dinding belakang & peredam akustik', 'Panel baja belakang dengan lapisan busa peredam suara berpola piramida di sisi dalam.', 'Menutup sisi belakang unit dan menyerap kebisingan dari engine.', [0, 0, -1.9]);
  B(back, L, 2.25, .1, paint(), 0, 1.68, -D / 2 + .05, .03);
  B(back, L - .35, 2.0, .06, foam(14, 5), 0, 1.66, -D / 2 + .13);
  [-1, 0, 1].forEach(s => B(back, .08, 2.0, .06, paint(), s * 1.9, 1.66, -D / 2 + .15));

  const endL = shellEx('endL', 'Panel ventilasi masuk (sisi radiator)', 'Dinding ujung dengan kisi louver besar dan bingkai baja; di baliknya terdapat peredam busa.', 'Memasukkan udara pendingin segar ke radiator sambil menahan suara dan air hujan.', [-2.1, 0, 0]);
  const exl = -L / 2 + .05;
  B(endL, .1, .22, D, paint(), exl, 2.66, 0, .03); B(endL, .1, .22, D, paint(), exl, .66, 0, .03);
  [-1, 1].forEach(s => B(endL, .1, 2.2, .2, paint(), exl, 1.66, s * (D / 2 - .1), .03));
  B(endL, .04, 1.75, D - .38, foam(6, 3), exl + .06, 1.66, 0);
  for (let i = 0; i < 12; i++) { const k = B(endL, .05, .1, D - .4, M({ color: 0x15161b, metalness: .5, roughness: .35 }), exl - .035, .9 + i * .14, 0); k.rotation.z = .55; }
  const endR = shellEx('endR', 'Panel samping alternator', 'Dinding ujung sisi alternator dengan louver ventilasi dan label peringatan.', 'Menutup sisi alternator dan menjadi jalur keluar udara panas dari dalam canopy.', [2.1, 0, 0]);
  const exr = L / 2 - .05;
  B(endR, .1, 2.3, D, paint(), exr, 1.66, 0, .03); B(endR, .04, 1.1, 1.5, foam(5, 3), exr - .07, 1.5, 0);
  B(endR, .03, 1.05, 1.5, blk(.8), exr + .065, 1.7, 0);
  for (let i = 0; i < 9; i++) { const k = B(endR, .05, .09, 1.5, M({ color: 0x15161b, metalness: .5, roughness: .35 }), exr + .1, 1.2 + i * .12, 0); k.rotation.z = -.55; }

  const frame = shellEx('frame', 'Rangka depan & label', 'Tiang dan penutup atas bingkai pintu, dilengkapi stiker identitas KUMANGO.', 'Menjadi kerangka kaku tempat engsel pintu terpasang.', [0, 0, .5]);
  const fz = D / 2 - .03;
  B(frame, L, .28, .14, paint(), 0, 2.64, fz, .03);
  B(frame, .18, 2.25, .14, paint(), -L / 2 + .09, 1.66, fz, .03); B(frame, .18, 2.25, .14, paint(), L / 2 - .09, 1.66, fz, .03);
  B(frame, .66, 2.25, .14, paint(), 0, 1.66, fz, .03);
  const logoTex = cvTex(512, 112, (x, w, h) => {
    x.clearRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#E21F26'; x.beginPath(); x.moveTo(22, h - 14); x.lineTo(52, 14); x.lineTo(68, 14); x.lineTo(38, h - 14); x.fill();
    x.fillStyle = '#151C86'; x.beginPath(); x.moveTo(48, h - 14); x.lineTo(78, 14); x.lineTo(94, 14); x.lineTo(64, h - 14); x.fill();
    x.fillStyle = '#151C86'; x.font = '800 54px Arial'; x.fillText('KUMANGO', 116, 62);
    x.fillStyle = '#E21F26'; x.fillRect(118, 76, 150, 7); x.fillStyle = '#555'; x.font = '600 19px Arial'; x.fillText('ENGINEERING IN MOTION', 118, 102);
  });
  decal(frame, 1.0, .22, logoTex, -1.5, 2.64, fz + .075);
  const miniLogo = cvTex(256, 140, (x, w, h) => { x.fillStyle = '#f2f2f4'; x.fillRect(0, 0, w, h); x.fillStyle = '#151C86'; x.font = 'bold 34px Arial'; x.fillText('KUMANGO', 16, 48); x.fillStyle = '#E21F26'; x.fillRect(16, 58, 90, 5); x.fillStyle = '#333'; x.font = '14px Arial'; x.fillText('GENSET DIESEL', 16, 88); x.fillText('MODEL EDUKATIF', 16, 108); });
  decal(frame, .5, .27, miniLogo, 0, 1.95, fz + .075);
  const warn = cvTex(128, 128, (x) => { x.fillStyle = '#ffd400'; x.beginPath(); x.moveTo(64, 8); x.lineTo(120, 112); x.lineTo(8, 112); x.closePath(); x.fill(); x.strokeStyle = '#111'; x.lineWidth = 6; x.stroke(); x.fillStyle = '#111'; x.font = 'bold 70px Arial'; x.fillText('!', 50, 100); });
  decal(frame, .22, .22, warn, 0, 1.45, fz + .075); decal(frame, .22, .22, warn, 0, 1.15, fz + .075);

  /* logo besar KUMANGO TEKNIK (memakai logo asli perusahaan) */
  const brandTex = cvTex(1024, 360, (x, w, h) => { x.clearRect(0, 0, w, h); }, true);
  (function () {
    const c = brandTex.image, x = c.getContext('2d'), img = new Image();
    const draw = (mark) => {
      x.clearRect(0, 0, c.width, c.height);
      if (mark) x.drawImage(mark, 10, 14, 300, 316);
      x.fillStyle = '#10131c'; x.textBaseline = 'alphabetic';
      x.font = '800 100px Arial, Helvetica, sans-serif';
      const k = 660 / x.measureText('KUMANGO').width, fs = Math.floor(100 * k);
      x.font = '800 ' + fs + 'px Arial, Helvetica, sans-serif'; x.fillText('KUMANGO', 330, 175);
      x.font = '800 ' + Math.floor(fs * .8) + 'px Arial, Helvetica, sans-serif'; x.fillText('TEKNIK', 334, 290);
      x.fillStyle = '#e32236'; x.fillRect(334, 306, 250, 12); x.fillStyle = '#1d55bd'; x.fillRect(594, 306, 396, 12);
      brandTex.needsUpdate = true;
    };
    draw(null);
    img.onload = () => draw(img); img.src = '../logo-kumango.png';
  })();

  /* === 12. Pintu === */
  function makeDoor(id, name, d, f, hingeX, sign, control) {
    const door = part(id, name, d, f, [0, 0, 1.5], [hingeX, 0, D / 2]);
    const w = 1.25 * sign; // pusat daun pintu terhadap engsel (lokal)
    B(door, 2.5, 1.92, .08, paint(), w, 1.56, 0, .025);
    B(door, 2.28, 1.7, .035, paint(), w, 1.56, .055, .012); // pelat timbul
    B(door, 2.4, 1.82, .03, foam(6, 4), w, 1.56, -.055); // busa sisi dalam
    for (let i = 0; i < 3; i++) Cy(door, .035, .035, .22, blk(), 0, .85 + i * .72, .02, 'y', 12); // engsel
    // gerendel hitam
    [-1, 1].forEach(s => { const k = B(door, .09, .24, .09, blk(.5), w + sign * 1.12, 1.56 + s * .62, .1, .015); k.rotation.z = 0; });
    B(door, .06, .08, .06, steel(.3), w + sign * 1.12, 1.56, .095);
    // segel karet
    B(door, 2.5, .025, .02, rubber(), w, .62, -.045); B(door, 2.5, .025, .02, rubber(), w, 2.5, -.045);
    if (!control) {
      // pintu servis: louver bawah + pegangan + stiker
      for (let i = 0; i < 6; i++) { const k = B(door, 1.1, .035, .05, M({ color: YEL, metalness: .25, roughness: .4 }), w - sign * .2, .85 + i * .075, .09); k.rotation.x = .5; }
      B(door, 1.1, .5, .02, blk(.8), w - sign * .2, 1.0, .07);
      B(door, .2, .24, .05, blk(.5), w + sign * .75, 1.6, .095, .015); Cy(door, .035, .035, .04, steel(), w + sign * .75, 1.6, .125, 'z', 14);
      decal(door, 1.86, .652, brandTex, w - sign * .08, 2.0, .077);
      decal(door, .2, .2, warn, w + sign * .95, 1.12, .077);
    } else {
      // pintu panel kontrol
      B(door, .86, .66, .06, blk(.35), w - sign * .1, 1.78, .09, .02);
      const scr = new T.Mesh(new T.PlaneGeometry(.64, .4), new T.MeshBasicMaterial({ map: dispTex })); scr.position.set(w - sign * .1, 1.8, .125); door.add(scr); door.userData.screen = scr;
      const glass = new T.Mesh(new T.PlaneGeometry(.66, .46), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .08, roughness: .05, metalness: 0, clearcoat: 1 })); glass.position.set(w - sign * .1, 1.8, .13); door.add(glass);
      for (let i = 0; i < 4; i++) B(door, .1, .045, .02, M({ color: 0x2c2f38, roughness: .4 }), w - sign * (.34 - i * .13), 1.55, .125, .008);
      // tombol darurat jamur
      Cy(door, .115, .115, .035, M({ color: 0xe8c400, roughness: .4 }), w + sign * .62, 1.82, .105, 'z', 24);
      Cy(door, .085, .075, .07, M({ color: 0xc8101a, roughness: .3, metalness: .1 }), w + sign * .62, 1.82, .14, 'z', 24);
      mesh(door, new T.SphereGeometry(.082, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), M({ color: 0xd8121c, roughness: .25 }), w + sign * .62, 1.82, .175).rotation.x = Math.PI / 2;
      // kunci & saklar putar
      B(door, .2, .2, .04, blk(.5), w - sign * .15, 1.2, .095, .01); Cy(door, .05, .05, .05, steel(), w - sign * .15, 1.2, .13, 'z', 16); B(door, .018, .08, .015, steel(), w - sign * .15, 1.2, .16);
      [.3, .55].forEach(d => { Cy(door, .045, .045, .05, blk(.4), w + sign * d, 1.2, .12, 'z', 16); B(door, .012, .05, .01, steel(), w + sign * d, 1.215, .15); });
      B(door, .26, .1, .02, M({ color: 0xe8e8ee, roughness: .5 }), w + sign * .62, 1.64, .077);
      B(door, .2, .24, .05, blk(.5), w + sign * .2, .95, .095, .015); Cy(door, .035, .035, .04, steel(), w + sign * .2, .95, .125, 'z', 14);
      Tube(door, [[w - sign * .1, 1.5, -.03], [w - sign * .3, 1.4, -.04], [w - sign * .9, 1.0, -.04], [0, .9, -.03]], .018, rubber(), false, 20); // kabel harness (sisi dalam)
    }
    door.userData.sign = sign;
    return door;
  }
  /* layar display kontrol (canvas, diperbarui saat animasi) */
  const dc = document.createElement('canvas'); dc.width = 320; dc.height = 200; const dx = dc.getContext('2d');
  const dispTex = new T.CanvasTexture(dc); dispTex.encoding = T.sRGBEncoding;
  let dispState = '', dispAt = 0;
  function drawDisplay(state, t) {
    const key = state + (state === 'run' ? Math.floor(t * 3) : '');
    if (key === dispState) return; dispState = key;
    dx.fillStyle = '#04120c'; dx.fillRect(0, 0, 320, 200); dx.fillStyle = '#0c2a1c'; dx.fillRect(8, 8, 304, 28);
    dx.fillStyle = '#5dffb0'; dx.font = 'bold 20px monospace'; dx.fillText('KUMANGO CTRL', 16, 29);
    dx.font = 'bold 40px monospace';
    if (state === 'stop') { dx.fillText('STOP', 16, 90); dx.font = '20px monospace'; dx.fillText('Siap dioperasikan', 16, 130); }
    else if (state === 'start') { dx.fillText('START', 16, 90); dx.font = '20px monospace'; dx.fillText('Cranking' + '...'.slice(0, 1 + Math.floor(t * 3) % 3), 16, 130); }
    else { const j = Math.sin(t * 4) * .05; dx.fillText('RUN', 16, 84); dx.font = '24px monospace'; dx.fillText((50 + j).toFixed(1) + ' Hz', 16, 122); dx.fillText((1500 + Math.round(j * 40)) + ' RPM', 16, 152); dx.fillText('AUTO', 220, 84); }
    dx.strokeStyle = '#1a5a3a'; dx.strokeRect(2, 2, 316, 196); dispTex.needsUpdate = true;
  }
  drawDisplay('stop', 0);
  const dL = makeDoor('doorL', 'Panel kontrol', 'Pintu dengan panel kontrol berlayar, tombol darurat (emergency stop), saklar putar dan kunci.', 'Memantau kondisi genset serta menjalankan perintah start, stop dan emergency stop.', -L / 2 + .18, 1, true);
  const dR = makeDoor('doorR', 'Pintu servis', 'Pintu akses engine dan alternator dengan engsel baja, logo KUMANGO TEKNIK, gerendel hitam dan kisi ventilasi bawah.', 'Memberi akses perawatan ke engine dan alternator sambil menjaga unit tetap tertutup rapat.', L / 2 - .18, -1, false);

  /* === bumi: bayangan & landasan === */
  const gnd = new T.Mesh(new T.PlaneGeometry(13.5, 5.6), new T.MeshBasicMaterial({ map: shadowMap, transparent: true, opacity: .95, depthWrite: false }));
  gnd.rotation.x = -Math.PI / 2; gnd.position.y = -.005; G.add(gnd);
  const shp = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ opacity: .35 })); shp.rotation.x = -Math.PI / 2; shp.position.y = 0; shp.receiveShadow = true; G.add(shp);
  G.position.y = -1.45;

  /* ---------- asap knalpot (sprite) ---------- */
  const puffs = [];
  for (let i = 0; i < 16; i++) { const sp = new T.Sprite(new T.SpriteMaterial({ map: smokeMap, transparent: true, depthWrite: false, opacity: 0 })); sp.userData.age = i / 16; G.add(sp); puffs.push(sp); }

  /* ---------- siapkan raycasting & bayangan ---------- */
  list.forEach(p => p.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.part = p; pick.push(o); } }));
  [gnd, shp].forEach(o => { o.castShadow = false; });
  const order = ['skid', 'rad', 'fan', 'engine', 'cpl', 'alt', 'turbo', 'fil', 'af', 'bat', 'exh', 'back', 'endL', 'endR', 'frame', 'roof', 'doorL', 'doorR'];
  list.forEach(p => { const i = order.indexOf(p.userData.id); p.userData.delay = (i < 0 ? 0 : i) * .16; });

  /* ---------- state & kontrol ---------- */
  const ease = p => 1 - Math.pow(1 - p, 3), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let eT = 0, exploded = false, run = false, sel = null, hov = null, drag = false;
  let th = .55, ph = .2, dist = 14, tth = th, tph = ph, tdist = dist, auto = false;
  let intro = null, startAt = 0, runAmp = 0, engState = 'stop';
  const dd = [dL, dR]; dd.forEach(d => d.userData.o = 0);
  const fit = () => { const p = cv.parentElement; return Math.max(13, 8.8 / (.62 * (p.clientWidth / p.clientHeight))) * (exploded ? 1.3 : 1); };
  function glow(p, v) { p.traverse(o => { if (o.isMesh && o.material && o.material.emissive && !o.material.transparent) o.material.emissive.setHex(v); }); }
  function cam() { C.position.set(dist * Math.sin(th) * Math.cos(ph), dist * Math.sin(ph) + .2, dist * Math.cos(th) * Math.cos(ph)); C.lookAt(0, -.1, 0); }
  function size() { const h = cv.parentElement; R.setSize(h.clientWidth, h.clientHeight, false); C.aspect = h.clientWidth / h.clientHeight; C.updateProjectionMatrix(); tdist = fit(); }
  addEventListener('resize', size); size();

  const info = u => {
    $('iN').textContent = u.name; $('iD').textContent = u.d; $('iF').textContent = u.f ? 'Fungsi: ' + u.f : '';
    $('info').style.display = u.name === 'Genset diesel (model edukatif)' ? 'none' : 'block';
    notifyParent();
  };
  const HOME = { name: 'Genset diesel (model edukatif)', d: 'Seret untuk memutar, roda mouse untuk zoom. Klik pintu untuk membuka/menutup, lalu klik komponen di dalam.', f: '' };
  function setDoors(v) { dd.forEach(d => d.userData.o = v); $('bOpen').textContent = v ? 'Tutup pintu' : 'Buka pintu'; $('bOpen').classList.toggle('on', !!v); }

  function startIntro() {
    if (rm) { intro = null; return; }
    intro = { t0: performance.now(), done: false };
    setDoors(0); exploded = false; run = false; engState = 'stop'; runAmp = 0;
    $('bRun').classList.remove('on'); $('bRun').textContent = 'Animasi: berhenti';
    th = tth = .55 + 2.4; ph = tph = .62; dist = tdist * 1.7; auto = false;
    info({ name: 'Merakit unit…', d: 'Komponen dirakit satu per satu: rangka, radiator, engine, alternator, lalu panel canopy.', f: '' });
  }
  function finishIntro() {
    intro.done = true; tth = .55; tph = .2; tdist = fit();
    setTimeout(() => { engState = 'start'; startAt = performance.now(); }, 1100);
    setTimeout(() => { engState = 'run'; run = true; $('bRun').classList.add('on'); $('bRun').textContent = 'Animasi: jalan'; auto = false; syncControls(); }, 2900);
  }

  /* interaksi */
  let lx = 0, ly = 0, mv0 = 0;
  cv.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; ly = e.clientY; mv0 = 0; auto = false; if (intro && !intro.done) intro.camFree = true; cv.style.cursor = 'grabbing'; });
  addEventListener('pointerup', e => { if (drag && mv0 < 5 && e.target === cv) click(e); drag = false; cv.style.cursor = 'grab'; });
  cv.addEventListener('pointermove', e => { if (drag) { const dx_ = e.clientX - lx, dy_ = e.clientY - ly; mv0 += Math.abs(dx_) + Math.abs(dy_); tth -= dx_ * .007; tph = clamp(tph + dy_ * .005, -.05, 1.1); lx = e.clientX; ly = e.clientY; } else hover(e); });
  cv.addEventListener('wheel', e => { e.preventDefault(); tdist = clamp(tdist + e.deltaY * .01, 6, 26); }, { passive: false });
  const ray = new T.Raycaster(), mv = new T.Vector2(), tip = $('tip');
  function hit(e) { const r = cv.getBoundingClientRect(); mv.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mv, C); const h = ray.intersectObjects(pick, false); return h.length ? h[0].object.userData.part : null; }
  function hover(e) {
    const p = hit(e); if (p !== hov) { if (hov && hov !== sel) glow(hov, 0); hov = p; if (p && p !== sel) glow(p, 0x2a1416); }
    tip.style.display = p ? 'block' : 'none';
    if (p) { tip.textContent = p.userData.name; const r = cv.getBoundingClientRect(); tip.style.left = e.clientX - r.left + 14 + 'px'; tip.style.top = e.clientY - r.top + 14 + 'px'; }
  }
  function click(e) {
    const p = hit(e); if (!p) return; if (sel) glow(sel, 0); sel = p; glow(p, 0x4a0e12);
    if (p.userData.sign) { const v = p.userData.o ? 0 : 1; p.userData.o = v; $('bOpen').textContent = dd.every(d => d.userData.o) ? 'Tutup pintu' : 'Buka pintu'; $('bOpen').classList.toggle('on', dd.some(d => d.userData.o)); }
    info(p.userData);
  }
  $('bOpen').onclick = () => setDoors(dd[0].userData.o ? 0 : 1);
  $('bExp').onclick = () => { exploded = !exploded; if (exploded) setDoors(0); tdist = fit(); $('bExp').classList.toggle('on', exploded); $('bExp').textContent = exploded ? 'Rakit kembali' : 'Exploded view'; };
  $('bRun').onclick = () => { run = !run; engState = run ? 'run' : 'stop'; $('bRun').classList.toggle('on', run); $('bRun').textContent = 'Animasi: ' + (run ? 'jalan' : 'berhenti'); };
  $('bReset').onclick = () => { exploded = false; setDoors(0); tth = .55; tph = .2; tdist = fit(); if (sel) { glow(sel, 0); sel = null; } $('bExp').classList.remove('on'); $('bExp').textContent = 'Exploded view'; info(HOME); };
  $('bIntro') && ($('bIntro').onclick = () => { if (sel) { glow(sel, 0); sel = null; } $('bExp').classList.remove('on'); $('bExp').textContent = 'Exploded view'; startIntro(); if (intro) intro.camFree = false; });
  const syncControls = () => {
    $('bOpen').setAttribute('aria-pressed', String(dd.some(d => d.userData.o)));
    $('bExp').setAttribute('aria-pressed', String(exploded));
    $('bRun').setAttribute('aria-pressed', String(run));
    notifyParent();
  };
  function notifyParent() {
    if (window.parent !== window) window.parent.postMessage({
      source: 'kumango-model', action: 'state', running: run, exploded, open: dd.some(d => d.userData.o), selected: sel?.userData.id || ''
    }, window.location.origin);
  }
  const embedded = new URLSearchParams(window.location.search).has('embedded');
  if (embedded) {
    const style = document.createElement('style');
    style.textContent = 'html,body{height:100%;overflow:hidden}.stage{height:100vh!important}.ctl,.hint,#info{display:none!important}';
    document.head.appendChild(style); size();
  }
  addEventListener('message', event => {
    if (event.origin !== window.location.origin || event.source !== window.parent || event.data?.source !== 'kumango-ui') return;
    const { action, value } = event.data;
    if (action === 'hello') {
      window.parent.postMessage({ source: 'kumango-model', action: 'ready' }, window.location.origin);
    }
    if (action === 'mode') {
      exploded = value === 'anatomy'; auto = false; setDoors(0); tdist = fit();
      $('bExp').classList.toggle('on', exploded); $('bExp').textContent = exploded ? 'Rakit kembali' : 'Exploded view';
      if (!exploded) { if (sel) glow(sel, 0); sel = null; info(HOME); }
    }
    if (action === 'select') {
      const p = list.find(p => p.userData.id === value);
      if (p) { if (sel) glow(sel, 0); sel = p; glow(p, 0x46512b); componentSelect.value = value; info(p.userData); }
    }
    if (action === 'run') {
      run = value === true; engState = run ? 'run' : 'stop';
      $('bRun').classList.toggle('on', run); $('bRun').textContent = run ? 'Hentikan' : 'Jalankan';
    }
    if (action === 'intro') { if (sel) { glow(sel, 0); sel = null; } $('bExp').classList.remove('on'); $('bExp').textContent = 'Exploded view'; startIntro(); }
    if (action === 'doors') setDoors(value ? 1 : 0);
    if (action === 'zoom') tdist = clamp(tdist + (value === 'in' ? -1.5 : 1.5), 6, 26);
    if (action === 'reset') {
      $('bReset').click(); run = false; engState = 'stop'; auto = false; componentSelect.value = '';
      $('bRun').classList.remove('on'); $('bRun').textContent = 'Jalankan';
    }
    syncControls();
  });
  ['bOpen', 'bExp', 'bRun', 'bReset'].forEach(id => $(id).addEventListener('click', syncControls));
  const componentSelect = $('components');
  list.forEach(p => {
    const option = document.createElement('option'); option.value = p.userData.id; option.textContent = p.userData.name;
    componentSelect.appendChild(option);
  });
  componentSelect.onchange = () => {
    const p = list.find(p => p.userData.id === componentSelect.value);
    if (sel) glow(sel, 0);
    sel = p || null;
    if (p) { setDoors(1); glow(p, 0x4a0e12); info(p.userData); }
    else info(HOME);
    syncControls();
  };
  $('closeInfo').onclick = () => { $('info').style.display = 'none'; };
  cv.addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-'].includes(e.key)) return;
    e.preventDefault(); auto = false;
    if (e.key === 'ArrowLeft') tth -= .15;
    if (e.key === 'ArrowRight') tth += .15;
    if (e.key === 'ArrowUp') tph = clamp(tph + .1, -.05, 1.1);
    if (e.key === 'ArrowDown') tph = clamp(tph - .1, -.05, 1.1);
    if (e.key === '+' || e.key === '=') tdist = clamp(tdist - 1, 6, 26);
    if (e.key === '-') tdist = clamp(tdist + 1, 6, 26);
  });

  let vis = true; new IntersectionObserver(x => vis = x[0].isIntersecting).observe(cv);
  const tmp = new T.Vector3();

  /* ---------- loop animasi ---------- */
  function frame_() {
    requestAnimationFrame(frame_); if (!vis) return;
    const now = performance.now(), t = now / 1000;
    let it = 99; if (intro && !intro.done) { it = (now - intro.t0) / 1000; if (it > 4.6) finishIntro(); }
    const introOn = intro && !intro.done;
    if (introOn && !intro.camFree) { const k = ease(clamp(it / 4.2, 0, 1)); th = tth = .55 + 2.4 * (1 - k); ph = tph = .2 + .42 * (1 - k); dist = tdist * (1 + .7 * (1 - k)); }
    if (auto) tth += .002;
    th += (tth - th) * .08; ph += (tph - ph) * .08; dist += (tdist - dist) * .08; cam();

    eT += ((exploded ? 1 : 0) - eT) * (rm ? 1 : .07);
    runAmp += ((engState === 'run' ? 1 : engState === 'start' ? .5 : 0) - runAmp) * .05;

    const vib = (!exploded && !introOn && runAmp > .02) ? .0035 * runAmp : 0;
    list.forEach(p => {
      const u = p.userData; let off = eT * .9, vsb = true;
      if (introOn) { const q = clamp((it - u.delay) / 1.5, 0, 1); off = Math.max(off, (1 - ease(q)) * 1.7); vsb = it >= u.delay; }
      p.visible = vsb; p.position.copy(u.base).addScaledVector(u.ex, off);
      if (vib && (u.id === 'engine' || u.id === 'cpl' || u.id === 'alt')) { p.position.y += Math.sin(t * 90 + off) * vib; p.position.x += Math.sin(t * 70 + 1) * vib * .6; }
      if (u.sign) { u.oc = (u.oc || 0) + ((u.o ? 1 : 0) - (u.oc || 0)) * (rm ? 1 : .1); p.rotation.y = -u.sign * u.oc * 1.9; }
    });
    const open = (dL.userData.oc || 0) + (dR.userData.oc || 0);
    inner.intensity = Math.min(1, open * .6) * (eT < .1 ? 1 : 0);
    if (run || engState !== 'stop') { spin.rotation.x += .38 * runAmp + .03; crank.rotation.x += .26 * runAmp + .02; }
    const scr = dL.userData.screen; if (scr) drawDisplay(engState, t - startAt / 1000);
    // asap
    puffs.forEach(sp => {
      const live = runAmp > .25 && !exploded && !introOn; let a = sp.userData.age + (live ? .006 : .012); if (a > 1) a = 0; sp.userData.age = a;
      sp.position.set(2.12 + a * .8 + Math.sin(a * 6 + sp.id) * .05, 3.05 + a * 2.4, -.52 + Math.sin(a * 4 + sp.id) * .06);
      const s = .25 + a * 1.5; sp.scale.set(s, s, 1); sp.material.opacity = live ? Math.sin(Math.min(1, a * 1.15) * Math.PI) * .26 * runAmp : 0;
    });
    R.render(S, C);
  }
  size(); cam();
  setDoors(0); engState = 'stop'; runAmp = 0; dist = tdist; info(HOME);
  $('bRun').textContent = 'Jalankan'; syncControls();
  if (window.parent !== window) window.parent.postMessage({ source: 'kumango-model', action: 'ready' }, window.location.origin);
  frame_();
  document.documentElement.classList.add('gl-ready');
})();
