/* ChemDNA — 3D дала ауылы (three.js r128) */
(function (G) {
  'use strict';
  var T = G.THREE;
  var W = { ok: false };
  var renderer, scene, camera, controls, clock;
  var yurtObjs = {}, hitMeshes = [], obstacles = [];
  var boy, elder, horses = [], clouds = [], smoke = [], fire;
  var path = [], walking = false, arriveCb = null, targetId = null, paused = false;
  var labelEls = {}, labelsRoot;
  var PLAZA = new T.Vector3(0, 0, -3);

  function mat(color, opts) {
    var o = { color: color, flatShading: true };
    for (var k in opts || {}) o[k] = opts[k];
    return new T.MeshLambertMaterial(o);
  }
  function mesh(geo, m, cast) {
    var x = new T.Mesh(geo, m);
    if (cast !== false) x.castShadow = true;
    x.receiveShadow = true;
    return x;
  }
  function canvasTex(w, h, draw) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    var t = new T.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }

  /* ---------- Жер, таулар, аспан ---------- */
  function noise(x, z) {
    return Math.sin(x * 0.08) * Math.cos(z * 0.07) * 3 + Math.sin(x * 0.21 + z * 0.13) * 1.2 + Math.cos(x * 0.03 - z * 0.05) * 2;
  }
  function ground() {
    var g = new T.PlaneGeometry(320, 320, 100, 100);
    g.rotateX(-Math.PI / 2);
    var pos = g.attributes.position, cols = [], c = new T.Color();
    var cA = new T.Color('#a99a4e'), cB = new T.Color('#6f8a3a'), cC = new T.Color('#b08f58'), cD = new T.Color('#86a04a');
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), z = pos.getZ(i), d = Math.sqrt(x * x + (z + 3) * (z + 3));
      var n = noise(x, z), h = 0;
      if (d > 28) h = Math.pow(d - 28, 1.15) * 0.018 * (1.4 + n * 0.35);
      pos.setY(i, Math.max(0, h) - (d < 28 ? 0 : 0));
      var t = (n + 6) / 12;
      c.copy(cA).lerp(cB, Math.min(1, Math.max(0, t)));
      if (d < 26) c.lerp(cD, 0.45);
      if (d < 10) c.lerp(cC, (10 - d) / 10 * 0.8);
      cols.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    var m = mesh(g, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), false);
    scene.add(m);
    // шөп шоқтары
    var tuft = new T.ConeGeometry(0.18, 0.6, 4);
    var tm = mat('#8ea142');
    for (var k = 0; k < 160; k++) {
      var a = Math.random() * Math.PI * 2, r = 11 + Math.random() * 30;
      var tx = Math.cos(a) * r, tz = Math.sin(a) * r - 3;
      if (Math.abs(tx) < 22 && tz > -22 && tz < 12 && r < 21) continue;
      var tf = mesh(tuft, tm, false); tf.position.set(tx, 0.25, tz); tf.scale.setScalar(0.6 + Math.random()); scene.add(tf);
    }
  }
  function mountains() {
    var cols = ['#7d92a8', '#8899ad', '#71869c', '#93a4b6'];
    for (var i = 0; i < 18; i++) {
      var a = -Math.PI * 0.95 + i * (Math.PI * 0.9 / 17) + (Math.random() - 0.5) * 0.08;
      var r = 165 + Math.random() * 40, h = 30 + Math.random() * 28, rad = 26 + Math.random() * 16;
      var gm = new T.ConeGeometry(rad, h, 6 + (i % 3));
      var m = mesh(gm, mat(cols[i % 4]), false);
      m.position.set(Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r - 3);
      m.rotation.y = Math.random() * 3;
      scene.add(m);
      var cap = mesh(new T.ConeGeometry(rad * 0.34, h * 0.34, 6 + (i % 3)), mat('#f6f8fb'), false);
      cap.position.set(m.position.x, h - 2 - h * 0.17 + 0.2, m.position.z);
      cap.rotation.y = m.rotation.y;
      scene.add(cap);
    }
    // алыстағы адырлар
    for (var j = 0; j < 10; j++) {
      var aa = Math.random() * Math.PI * 2, rr = 70 + Math.random() * 25;
      var hill = mesh(new T.SphereGeometry(14 + Math.random() * 10, 9, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat('#b4ad5c'), false);
      hill.scale.y = 0.35;
      hill.position.set(Math.cos(aa) * rr, -1, Math.sin(aa) * rr);
      scene.add(hill);
    }
    var sun = new T.Mesh(new T.SphereGeometry(7, 20, 14), new T.MeshBasicMaterial({ color: '#fff3c2', fog: false }));
    sun.position.set(-70, 70, -170);
    scene.add(sun);
  }
  function makeCloud() {
    var g = new T.Group(), m = mat('#ffffff', { transparent: true, opacity: 0.92, emissive: '#c9d3dc' });
    var n = 4 + Math.floor(Math.random() * 3);
    for (var i = 0; i < n; i++) {
      var s = mesh(new T.IcosahedronGeometry(2 + Math.random() * 2, 1), m, false);
      s.position.set(i * 2.4 - n, Math.random() * 1.2, Math.random() * 2);
      g.add(s);
    }
    return g;
  }

  /* ---------- Киіз үй ---------- */
  function yurt(color, big) {
    var R = big ? 4.2 : 3.1, H = big ? 2.7 : 2.2, RH = big ? 2.4 : 1.9;
    var g = new T.Group();
    var wallTex = canvasTex(1024, 128, function (ctx, w, h) {
      ctx.fillStyle = '#f6f0e3'; ctx.fillRect(0, 0, w, h);
      for (var i = 0; i < 300; i++) { ctx.fillStyle = 'rgba(160,130,90,' + (Math.random() * 0.06) + ')'; ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
      ctx.save(); ctx.translate(0, h * 0.46);
      G.ORN.drawBand(ctx, w, h * 0.34, color, '#f6dc8c', '#ffffff');
      ctx.restore();
    });
    wallTex.wrapS = T.RepeatWrapping;
    var wall = mesh(new T.CylinderGeometry(R, R * 1.02, H, 36, 1, true), new T.MeshLambertMaterial({ map: wallTex, side: T.DoubleSide }));
    wall.position.y = H / 2;
    g.add(wall);
    var pts = [];
    for (var i = 0; i <= 10; i++) {
      var t = i / 10;
      pts.push(new T.Vector2(R + 0.18 - (R - 0.7) * Math.pow(t, 0.85), H + RH * Math.sin(t * Math.PI / 2)));
    }
    var roofTex = canvasTex(512, 256, function (ctx, w, h) {
      ctx.fillStyle = '#efe5cf'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(122,74,36,.55)'; ctx.lineWidth = 3;
      for (var k = 0; k < 16; k++) { ctx.beginPath(); ctx.moveTo(k * w / 16, 0); ctx.lineTo(k * w / 16, h); ctx.stroke(); }
      ctx.save(); ctx.translate(0, h * 0.04); G.ORN.drawBand(ctx, w, h * 0.16, color, '#f6dc8c'); ctx.restore();
    });
    var roof = mesh(new T.LatheGeometry(pts, 36), new T.MeshLambertMaterial({ map: roofTex, side: T.DoubleSide }));
    g.add(roof);
    var rope = mesh(new T.TorusGeometry(R + 0.04, 0.09, 6, 48), mat('#7a1f14'));
    rope.rotation.x = Math.PI / 2; rope.position.y = H - 0.05; g.add(rope);
    var rope2 = rope.clone(); rope2.position.y = H * 0.45; g.add(rope2);
    var shan = mesh(new T.TorusGeometry(0.72, 0.14, 8, 24), mat('#8b5a2b'));
    shan.rotation.x = Math.PI / 2; shan.position.y = H + RH + 0.02; g.add(shan);
    var cross1 = mesh(new T.BoxGeometry(1.4, 0.1, 0.1), mat('#8b5a2b')); cross1.position.y = H + RH + 0.08; g.add(cross1);
    var cross2 = cross1.clone(); cross2.rotation.y = Math.PI / 2; g.add(cross2);
    // есік
    var doorTex = canvasTex(128, 192, function (ctx, w, h) {
      ctx.fillStyle = '#c4542a'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#f6dc8c'; ctx.lineWidth = 6; ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.save(); ctx.translate(w / 2, h / 2); ctx.strokeStyle = '#f6dc8c'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      [-1, 1].forEach(function (s) { ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(0, 0); ctx.bezierCurveTo(0, -30, s * 40, -30, s * 36, 0); ctx.bezierCurveTo(s * 32, 16, s * 14, 10, s * 18, -2); ctx.stroke(); });
      ctx.restore();
    });
    var door = mesh(new T.BoxGeometry(big ? 1.5 : 1.25, big ? 1.95 : 1.65, 0.16), new T.MeshLambertMaterial({ map: doorTex }));
    door.position.set(0, (big ? 1.95 : 1.65) / 2, R + 0.02);
    g.add(door);
    var frame = mesh(new T.BoxGeometry(big ? 1.75 : 1.45, 0.16, 0.3), mat('#6b4220'));
    frame.position.set(0, big ? 2.02 : 1.72, R + 0.05); g.add(frame);
    // басу үшін көрінбейтін цилиндр
    var hit = new T.Mesh(new T.CylinderGeometry(R + 0.4, R + 0.4, H + RH + 1, 12), new T.MeshBasicMaterial({ visible: false }));
    hit.position.y = (H + RH) / 2;
    g.add(hit);
    g.userData = { R: R, hit: hit, top: H + RH };
    return g;
  }
  function flag(g, top, color) {
    var pole = mesh(new T.CylinderGeometry(0.06, 0.06, 3.4, 6), mat('#6b4220'));
    pole.position.set(0, top + 1.6, 0); g.add(pole);
    var tip = mesh(new T.ConeGeometry(0.16, 0.4, 8), mat('#d6a62a')); tip.position.set(0, top + 3.5, 0); g.add(tip);
    var cloth = mesh(new T.PlaneGeometry(1.5, 0.9, 6, 2), new T.MeshLambertMaterial({ color: color, side: T.DoubleSide }));
    cloth.position.set(0.78, top + 2.8, 0); g.add(cloth);
    g.userData.flag = cloth;
  }
  function flask(g, top) {
    var glass = new T.MeshLambertMaterial({ color: '#bff3ff', transparent: true, opacity: 0.65 });
    var b = mesh(new T.SphereGeometry(0.55, 14, 10), glass); b.position.set(0, top + 1.2, 0); g.add(b);
    var n = mesh(new T.CylinderGeometry(0.16, 0.16, 0.6, 10), glass); n.position.set(0, top + 1.9, 0); g.add(n);
    var liq = mesh(new T.SphereGeometry(0.42, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#17a398')); liq.position.set(0, top + 1.18, 0); g.add(liq);
    g.userData.float = [b, n, liq];
  }

  /* ---------- Кейіпкерлер ---------- */
  function makeBoy() {
    var g = new T.Group();
    var skin = mat('#e6b18a'), chapan = mat('#17a398'), gold = mat('#d6a62a'), dark = mat('#20304a');
    var legL = new T.Group(), legR = new T.Group();
    [legL, legR].forEach(function (lg, i) {
      var l = mesh(new T.BoxGeometry(0.24, 0.75, 0.26), dark); l.position.y = -0.37; lg.add(l);
      var boot = mesh(new T.BoxGeometry(0.27, 0.2, 0.38), mat('#2b1a0d')); boot.position.set(0, -0.72, 0.05); lg.add(boot);
      lg.position.set(i ? 0.15 : -0.15, 0.82, 0); g.add(lg);
    });
    var body = mesh(new T.CylinderGeometry(0.33, 0.48, 1.0, 10), chapan); body.position.y = 1.25; g.add(body);
    var trim = mesh(new T.BoxGeometry(0.08, 0.95, 0.02), gold); trim.position.set(0, 1.25, 0.42); trim.rotation.x = -0.15; g.add(trim);
    var belt = mesh(new T.TorusGeometry(0.4, 0.05, 6, 16), gold); belt.rotation.x = Math.PI / 2; belt.position.y = 1.1; g.add(belt);
    var armL = new T.Group(), armR = new T.Group();
    [armL, armR].forEach(function (ar, i) {
      var a = mesh(new T.BoxGeometry(0.18, 0.72, 0.2), chapan); a.position.y = -0.33; ar.add(a);
      var h = mesh(new T.SphereGeometry(0.1, 8, 6), skin); h.position.y = -0.72; ar.add(h);
      ar.position.set(i ? 0.44 : -0.44, 1.68, 0); g.add(ar);
    });
    var head = mesh(new T.SphereGeometry(0.3, 14, 10), skin); head.position.y = 2.0; g.add(head);
    var eyes = mesh(new T.BoxGeometry(0.28, 0.05, 0.02), mat('#2b1a0d')); eyes.position.set(0, 2.03, 0.28); g.add(eyes);
    var hat = mesh(new T.CylinderGeometry(0.13, 0.32, 0.46, 10), mat('#fbfaf3')); hat.position.y = 2.38; g.add(hat);
    var brim = mesh(new T.CylinderGeometry(0.34, 0.36, 0.1, 12), mat('#1b1b1b')); brim.position.y = 2.18; g.add(brim);
    g.userData = { legL: legL, legR: legR, armL: armL, armR: armR };
    g.scale.setScalar(1.05);
    return g;
  }
  function makeElder() {
    var g = new T.Group();
    var skin = mat('#e2ad86'), coat = mat('#1f3b63'), gold = mat('#d6a62a');
    var body = mesh(new T.CylinderGeometry(0.38, 0.7, 1.9, 10), coat); body.position.y = 0.95; g.add(body);
    var hem = mesh(new T.TorusGeometry(0.68, 0.05, 6, 18), gold); hem.rotation.x = Math.PI / 2; hem.position.y = 0.08; g.add(hem);
    var trim = mesh(new T.BoxGeometry(0.1, 1.8, 0.02), gold); trim.position.set(0, 0.95, 0.56); trim.rotation.x = -0.18; g.add(trim);
    var arms = new T.Group();
    var aL = mesh(new T.BoxGeometry(0.2, 0.85, 0.22), coat); aL.position.set(-0.5, 1.45, 0); aL.rotation.z = 0.12; arms.add(aL);
    var aR = mesh(new T.BoxGeometry(0.2, 0.85, 0.22), coat); aR.position.set(0.5, 1.5, 0.1); aR.rotation.x = -0.5; arms.add(aR);
    g.add(arms);
    var head = mesh(new T.SphereGeometry(0.32, 14, 10), skin); head.position.y = 2.2; g.add(head);
    var beard = mesh(new T.ConeGeometry(0.26, 0.7, 10), mat('#f7f7f4')); beard.rotation.x = Math.PI; beard.position.set(0, 1.85, 0.16); g.add(beard);
    var hat = mesh(new T.CylinderGeometry(0.36, 0.36, 0.34, 12), mat('#6b4a2e')); hat.position.y = 2.52; g.add(hat);
    var top = mesh(new T.SphereGeometry(0.3, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat('#7a1f14')); top.position.y = 2.66; g.add(top);
    var staff = mesh(new T.CylinderGeometry(0.05, 0.05, 2.6, 6), mat('#7a4a24')); staff.position.set(0.62, 1.3, 0.35); g.add(staff);
    g.userData = { staff: staff };
    return g;
  }
  function makeHorse(c1, c2) {
    var g = new T.Group(), body = mat(c1), mane = mat(c2);
    var b = mesh(new T.BoxGeometry(1.8, 0.75, 0.62), body); b.position.y = 1.35; g.add(b);
    var neckG = new T.Group(); neckG.position.set(0.8, 1.55, 0); g.add(neckG);
    var neck = mesh(new T.BoxGeometry(0.4, 0.95, 0.36), body); neck.position.set(0.2, 0.35, 0); neck.rotation.z = -0.5; neckG.add(neck);
    var head = mesh(new T.BoxGeometry(0.75, 0.34, 0.32), body); head.position.set(0.6, 0.72, 0); head.rotation.z = -0.35; neckG.add(head);
    var mn = mesh(new T.BoxGeometry(0.12, 0.9, 0.12), mane); mn.position.set(0.04, 0.45, 0); mn.rotation.z = -0.5; neckG.add(mn);
    var legs = [];
    [[0.65, 0.22], [0.65, -0.22], [-0.65, 0.22], [-0.65, -0.22]].forEach(function (p) {
      var lg = new T.Group(); lg.position.set(p[0], 1.05, p[1]);
      var l = mesh(new T.BoxGeometry(0.17, 1.05, 0.17), body); l.position.y = -0.52; lg.add(l);
      var hoof = mesh(new T.BoxGeometry(0.2, 0.14, 0.2), mat('#2b1a0d')); hoof.position.y = -1.0; lg.add(hoof);
      g.add(lg); legs.push(lg);
    });
    var tail = mesh(new T.BoxGeometry(0.12, 0.8, 0.12), mane); tail.position.set(-0.98, 1.2, 0); tail.rotation.z = 0.35; g.add(tail);
    g.userData = { neck: neckG, legs: legs, tail: tail };
    return g;
  }
  function tree(x, z) {
    var g = new T.Group();
    var tr = mesh(new T.CylinderGeometry(0.15, 0.22, 2, 6), mat('#7a5230')); tr.position.y = 1; g.add(tr);
    var cr = mesh(new T.IcosahedronGeometry(1.1, 0), mat('#6f9a3e')); cr.scale.set(1, 2.1, 1); cr.position.y = 3.2; g.add(cr);
    g.position.set(x, 0, z); scene.add(g);
    obstacles.push({ x: x, z: z, r: 1.2 });
  }
  function hearth(x, z) {
    var g = new T.Group();
    for (var i = 0; i < 9; i++) {
      var a = i / 9 * Math.PI * 2;
      var st = mesh(new T.DodecahedronGeometry(0.28, 0), mat('#8f8a80')); st.position.set(Math.cos(a) * 0.9, 0.15, Math.sin(a) * 0.9); g.add(st);
    }
    [0, 2.1, 4.2].forEach(function (a) {
      var leg = mesh(new T.CylinderGeometry(0.05, 0.05, 2.2, 5), mat('#3a2a1a'));
      leg.position.set(Math.cos(a) * 0.7, 1.0, Math.sin(a) * 0.7);
      leg.lookAt(0, 2.1, 0); leg.rotateX(Math.PI / 2);
      g.add(leg);
    });
    var kazan = mesh(new T.SphereGeometry(0.55, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#2a2a2a')); kazan.position.y = 1.15; g.add(kazan);
    fire = new T.Mesh(new T.ConeGeometry(0.35, 0.8, 7), new T.MeshBasicMaterial({ color: '#ff9a2e' }));
    fire.position.y = 0.45; g.add(fire);
    var pl = new T.PointLight('#ff9a3c', 0.8, 9); pl.position.y = 1; g.add(pl);
    g.position.set(x, 0, z); scene.add(g);
    obstacles.push({ x: x, z: z, r: 1.4 });
  }

  /* ---------- Жол табу (кедергіні айналып өту) ---------- */
  function segHits(a, b, o) {
    var dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz;
    var t = L2 ? ((o.x - a.x) * dx + (o.z - a.z) * dz) / L2 : 0;
    t = Math.max(0, Math.min(1, t));
    var px = a.x + dx * t, pz = a.z + dz * t;
    var d = Math.hypot(px - o.x, pz - o.z);
    return d < o.r ? { t: t, px: px, pz: pz, d: d } : null;
  }
  function plan(a, b, skip) {
    var pts = [a.clone(), b.clone()];
    for (var it = 0; it < 6; it++) {
      var changed = false;
      for (var i = 0; i < pts.length - 1 && !changed; i++) {
        for (var k = 0; k < obstacles.length; k++) {
          var o = obstacles[k];
          if (o.id && o.id === skip) continue;
          var h = segHits(pts[i], pts[i + 1], o);
          if (h && h.t > 0.02 && h.t < 0.98) {
            var nx = h.px - o.x, nz = h.pz - o.z, l = Math.hypot(nx, nz) || 1;
            if (l < 0.01) { nx = -(pts[i + 1].z - pts[i].z); nz = pts[i + 1].x - pts[i].x; l = Math.hypot(nx, nz) || 1; }
            var w = new T.Vector3(o.x + nx / l * (o.r + 1.1), 0, o.z + nz / l * (o.r + 1.1));
            pts.splice(i + 1, 0, w);
            changed = true; break;
          }
        }
      }
      if (!changed) break;
    }
    pts.shift();
    return pts;
  }

  /* ---------- Іске қосу ---------- */
  W.init = function (container, labelsDiv, yurts, labelsMap) {
    try {
      var test = document.createElement('canvas');
      if (!(test.getContext('webgl') || test.getContext('experimental-webgl'))) return false;
      renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    } catch (e) { return false; }
    labelsRoot = labelsDiv; labelEls = labelsMap;
    var small = Math.min(innerWidth, innerHeight) < 600;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = !small;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);
    scene = new T.Scene();
    scene.fog = new T.Fog('#e9dcb4', 80, 260);
    camera = new T.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.5, 500);
    clock = new T.Clock();
    scene.add(new T.HemisphereLight('#fff1d0', '#6d6440', 0.62));
    var sun = new T.DirectionalLight('#ffe2b0', 0.62);
    sun.position.set(30, 50, 25); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    var sc = sun.shadow.camera; sc.left = -34; sc.right = 34; sc.top = 34; sc.bottom = -34; sc.near = 5; sc.far = 140;
    scene.add(sun);

    ground(); mountains();
    for (var c = 0; c < 7; c++) {
      var cl = makeCloud(); cl.position.set(-90 + Math.random() * 180, 34 + Math.random() * 12, -40 - Math.random() * 70);
      cl.userData.v = 0.6 + Math.random() * 0.8; scene.add(cl); clouds.push(cl);
    }
    yurts.forEach(function (y) {
      var g = yurt(y.color, y.big);
      g.position.set(y.pos[0], 0, y.pos[1]);
      g.lookAt(PLAZA.x, 0, PLAZA.z);
      if (y.id === 'orda') flag(g, g.userData.top, '#17a398');
      if (y.id === 'lab') flask(g, g.userData.top);
      scene.add(g);
      var dir = new T.Vector3().subVectors(PLAZA, g.position).setY(0).normalize();
      var door = g.position.clone().add(dir.clone().multiplyScalar(g.userData.R + 1.1));
      yurtObjs[y.id] = { g: g, door: door, dir: dir, R: g.userData.R };
      g.userData.hit.userData.id = y.id;
      hitMeshes.push(g.userData.hit);
      obstacles.push({ x: y.pos[0], z: y.pos[1], r: g.userData.R + 0.5, id: y.id });
    });
    hearth(PLAZA.x, PLAZA.z);
    tree(-20, 4); tree(-21.5, 1); tree(20, 5); tree(-4, -24); tree(6, -24); tree(23, -10);
    // тұғыр (ат байлайтын бағана)
    var post = new T.Group();
    [-1.2, 1.2].forEach(function (x) { var p = mesh(new T.CylinderGeometry(0.1, 0.12, 1.6, 6), mat('#6b4220')); p.position.set(x, 0.8, 0); post.add(p); });
    var rail = mesh(new T.BoxGeometry(2.8, 0.12, 0.12), mat('#6b4220')); rail.position.y = 1.4; post.add(rail);
    post.position.set(19, 0, 10); post.rotation.y = 0.4; scene.add(post);
    [['#7b4a26', '#2b1a0d', 21, 13, 1.2], ['#e8e2d6', '#9a8f80', -23, 11, -0.6], ['#3b2a20', '#111', -26, 15, 2.2], ['#b5772f', '#4a2a10', 25, 17, -2.4], ['#8c5a35', '#2b1a0d', 0, 20, 0.3]].forEach(function (h, i) {
      var hs = makeHorse(h[0], h[1]); hs.position.set(h[2], 0, h[3]); hs.rotation.y = h[4];
      hs.userData.phase = i * 1.7; hs.userData.walk = i === 4;
      scene.add(hs); horses.push(hs);
    });
    // түтін
    var sm = new T.MeshLambertMaterial({ color: '#f0f0f0', transparent: true, opacity: 0.6 });
    for (var s = 0; s < 14; s++) {
      var p = new T.Mesh(new T.IcosahedronGeometry(0.35, 0), sm.clone());
      p.userData.t = s / 14; scene.add(p); smoke.push(p);
    }
    boy = makeBoy(); boy.position.set(0, 0, 6); boy.rotation.y = Math.PI; scene.add(boy);
    elder = makeElder(); elder.position.set(-2.2, 0, 7); elder.rotation.y = Math.PI * 0.85; scene.add(elder);

    controls = new T.OrbitControls(camera, renderer.domElement);
    controls.enablePan = false; controls.enableDamping = true; controls.dampingFactor = 0.08;
    controls.minDistance = 18; controls.maxDistance = 70;
    controls.minPolarAngle = 0.5; controls.maxPolarAngle = 1.32;
    controls.minAzimuthAngle = -1.1; controls.maxAzimuthAngle = 1.1;
    setCam();
    controls.target.set(0, 2, -6);
    controls.update();

    // басу (сүйреуден ажырату)
    var down = null;
    renderer.domElement.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY }; });
    renderer.domElement.addEventListener('pointerup', function (e) {
      if (!down) return;
      var moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
      if (moved > 8) return;
      var r = renderer.domElement.getBoundingClientRect();
      var m = new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
      var rc = new T.Raycaster(); rc.setFromCamera(m, camera);
      var hit = rc.intersectObjects(hitMeshes, false)[0];
      if (hit && W.onPick) W.onPick(hit.object.userData.id);
    });
    addEventListener('resize', function () {
      renderer.setSize(container.clientWidth, container.clientHeight);
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix(); setCam();
    });
    W.ok = true;
    loop();
    return true;
  };
  function setCam() {
    var asp = camera.aspect, vf = asp < 1 ? 50 : 45;
    var hf = 2 * Math.atan(Math.tan(vf * Math.PI / 360) * asp);
    var d = Math.max(40, 21 / Math.tan(hf / 2));
    camera.position.set(0, d * 0.4, -3 + d * 0.98);
    camera.fov = vf; camera.far = Math.max(500, d * 6);
    camera.updateProjectionMatrix();
    if (controls) controls.maxDistance = Math.max(70, d * 1.3);
    if (scene) scene.fog.far = Math.max(260, d + 200);
    if (controls) { controls.target.set(0, 2, -6); controls.update(); }
  }

  W.goTo = function (id, cb) {
    var y = yurtObjs[id]; if (!y) return;
    targetId = id; arriveCb = cb;
    var from = boy.position.clone(); from.y = 0;
    path = plan(from, y.door, null);
    walking = true;
  };
  W.pause = function (p) { paused = p; if (!p) { clock.getDelta(); } };
  W.placeBoyAt = function (id) {
    var y = yurtObjs[id]; if (!y) return;
    boy.position.copy(y.door); boy.lookAt(y.door.x - y.dir.x, 0, y.door.z - y.dir.z);
  };

  var tmp = new T.Vector3();
  function loop() {
    requestAnimationFrame(loop);
    if (paused) return;
    var dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    // бала жүрісі
    var u = boy.userData;
    if (walking && path.length) {
      var tgt = path[0];
      tmp.subVectors(tgt, boy.position); tmp.y = 0;
      var dist = tmp.length(), sp = 6.2 * dt;
      if (dist <= sp) { boy.position.copy(tgt); path.shift(); }
      else { tmp.normalize(); boy.position.addScaledVector(tmp, sp); }
      var ang = Math.atan2(tmp.x, tmp.z);
      boy.rotation.y += ((ang - boy.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI) * 0.25;
      var s = Math.sin(t * 12);
      u.legL.rotation.x = s * 0.7; u.legR.rotation.x = -s * 0.7; u.armL.rotation.x = -s * 0.6; u.armR.rotation.x = s * 0.6;
      boy.position.y = Math.abs(Math.cos(t * 12)) * 0.08;
      if (!path.length) {
        walking = false;
        var y = yurtObjs[targetId];
        boy.lookAt(y.g.position.x, 0, y.g.position.z);
        u.legL.rotation.x = u.legR.rotation.x = u.armL.rotation.x = u.armR.rotation.x = 0; boy.position.y = 0;
        var cb = arriveCb; arriveCb = null;
        if (cb) setTimeout(function () { cb(targetId); }, 350);
      }
    } else {
      u.armR.rotation.z = Math.sin(t * 1.5) * 0.05;
    }
    // ақсақал баланың соңынан ереді
    tmp.subVectors(boy.position, elder.position); tmp.y = 0;
    var de = tmp.length();
    if (de > 2.8) {
      tmp.normalize();
      var side = new T.Vector3(-tmp.z, 0, tmp.x);
      var want = boy.position.clone().addScaledVector(tmp, -2.4).addScaledVector(side, 1.2);
      var mv = new T.Vector3().subVectors(want, elder.position).setY(0);
      var sp2 = Math.min(mv.length(), 4.6 * dt);
      if (mv.length() > 0.05) {
        elder.position.addScaledVector(mv.normalize(), sp2);
        elder.rotation.y = Math.atan2(mv.x, mv.z);
        elder.position.y = Math.abs(Math.sin(t * 7)) * 0.05;
        elder.userData.staff.rotation.x = Math.sin(t * 7) * 0.2;
      }
    } else {
      elder.position.y = 0;
      var la = Math.atan2(boy.position.x - elder.position.x, boy.position.z - elder.position.z);
      elder.rotation.y += (la - elder.rotation.y) * 0.05;
    }
    // жылқылар
    horses.forEach(function (h) {
      var d = h.userData;
      d.neck.rotation.z = -0.55 + Math.sin(t * 0.8 + d.phase) * 0.5 - 0.3;
      d.tail.rotation.x = Math.sin(t * 2 + d.phase) * 0.3;
      if (d.walk) {
        var a = t * 0.08;
        h.position.set(Math.cos(a) * 28, 0, Math.sin(a) * 10 + 22);
        h.rotation.y = -a - Math.PI / 2 + Math.PI;
        d.neck.rotation.z = -0.1;
        d.legs.forEach(function (l, i) { l.rotation.z = Math.sin(t * 5 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.35; });
      }
    });
    clouds.forEach(function (c) { c.position.x += c.userData.v * dt; if (c.position.x > 110) c.position.x = -110; });
    if (fire) { fire.scale.y = 1 + Math.sin(t * 13) * 0.18; fire.scale.x = 1 + Math.cos(t * 11) * 0.12; }
    var orda = yurtObjs.orda;
    smoke.forEach(function (p) {
      p.userData.t += dt * 0.18; if (p.userData.t > 1) p.userData.t -= 1;
      var k = p.userData.t;
      p.position.set(PLAZA.x + Math.sin(k * 6 + t) * 0.3 * k, 1.8 + k * 6, PLAZA.z + k * 1.5);
      p.scale.setScalar(0.5 + k * 1.6); p.material.opacity = 0.55 * (1 - k);
    });
    for (var id in yurtObjs) {
      var yo = yurtObjs[id].g;
      if (yo.userData.flag) yo.userData.flag.rotation.y = Math.sin(t * 2) * 0.25;
      if (yo.userData.float) yo.userData.float.forEach(function (m, i) { m.position.y = yo.userData.top + [1.2, 1.9, 1.18][i] + Math.sin(t * 2) * 0.15; });
      var s2 = (id === targetId && walking) ? 1 + Math.sin(t * 6) * 0.015 : 1;
      yo.scale.setScalar(s2);
    }
    // камера баланы сәл қадағалайды
    controls.target.lerp(tmp.set(boy.position.x * 0.45, 2, -6 + (boy.position.z + 3) * 0.35), 0.03);
    controls.update();
    renderer.render(scene, camera);
    // жазулар
    var w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
    for (var lid in labelEls) {
      var yo2 = yurtObjs[lid]; if (!yo2) continue;
      tmp.copy(yo2.g.position); tmp.y = yo2.g.userData.top + (lid === 'orda' ? 1.0 : lid === 'lab' ? 2.6 : 1.2);
      tmp.project(camera);
      var el = labelEls[lid];
      if (tmp.z > 1) { el.style.display = 'none'; continue; }
      el.style.display = '';
      el.style.left = ((tmp.x + 1) / 2 * w) + 'px';
      el.style.top = ((1 - tmp.y) / 2 * h) + 'px';
    }
  }

  G.World = W;
})(window);
