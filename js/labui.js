/* ChemDNA — виртуалды зертхана және зерттеу режимі */
(function (G) {
  'use strict';
  var LB = G.LabDB, C = G.Chem;
  var A = G.App, $, $$, L, esc = C.esc;
  var st = { s1: null, s2: null, ind: null, temp: 'room', conc: 'dil', excess: false, mode: 'research', res: null, mixed: false,
    hyp: '', pred: '', psig: {}, osig: {}, eq: '', noR: false, msg: '' };
  var SIGNS = [['precip', ['Тұнба түзілді', 'Выпал осадок']], ['gas', ['Газ бөлінді', 'Выделился газ']], ['color', ['Түс өзгерді', 'Изменился цвет']],
    ['heat', ['Жылу бөлінді (қызды)', 'Выделилось тепло']], ['dissolve', ['Зат еріді', 'Вещество растворилось']], ['none', ['Көрінетін өзгеріс жоқ', 'Видимых изменений нет']]];
  var OXIDES = ['CaO', 'MgO', 'CuO', 'CO2', 'SO2', 'SO3', 'SiO2', 'ZnO', 'Al2O3', 'CO'];
  var COLS = { w: ['H2O'], a: ['HCl', 'H2SO4'], b: ['NaOH', 'KOH', 'Ca(OH)2'] };
  var root;

  function T() { return A.L.apply(null, arguments); }
  function S() { return A.S; }

  function render(r) {
    root = r || root;
    $ = A.$; $$ = A.$$; L = A.L;
    var s = S();
    var html = '<div class="mode-sw"><button class="btn ' + (st.mode === 'free' ? '' : 'ghost') + ' sm" data-m="free">🧪 ' + L(['Еркін тәжірибе', 'Свободный опыт']) + '</button>' +
      '<button class="btn ' + (st.mode === 'research' ? '' : 'ghost') + ' sm" data-m="research">🔬 ' + L(['Зерттеу режимі (5-қадам)', 'Исследовательский режим (шаг 5)']) + '</button>' +
      '<span class="muted" style="align-self:center">' + L(['Тәжірибелер: ', 'Опытов: ']) + s.research.exps.length + ' / 5</span></div>';
    html += '<div class="lab">';
    // сөре
    html += '<div class="panel"><h3>' + L(['Реактивтер', 'Реактивы']) + '</h3><div class="shelf">' + LB.ORDER.map(function (f) {
      var m = LB.LAB[f];
      return '<button class="bottle k-' + m.kind + (st.s1 === f ? ' s1' : '') + (st.s2 === f ? ' s2' : '') + '" data-f="' + esc(f) + '" title="' + esc(G.DATA.nameOf(f, A.li()) || '') + '">' + (m.danger ? '<span class="warn">⚠</span>' : '') + '<div class="f">' + esc(C.fmt(f)) + '</div><div class="st">' + (m.st === 'g' ? L(['газ', 'газ']) : m.st === 's' ? L(['қатты', 'тв.']) : L(['ерітінді', 'р-р'])) + '</div></button>';
    }).join('') + '</div>' +
      '<h3 style="margin-top:12px">' + L(['Индикаторлар', 'Индикаторы']) + '</h3><div class="indrow">' + Object.keys(LB.IND).map(function (k) {
        return '<button data-i="' + k + '" class="' + (st.ind === k ? 'on' : '') + '">' + esc(L(LB.IND[k].name)) + '</button>';
      }).join('') + '</div>' +
      '<h3 style="margin-top:12px">' + L(['Шарттар', 'Условия']) + '</h3><div class="cond">' +
      '<div class="seg">' + [['room', ['20 °C', '20 °C']], ['heat', ['Қыздыру', 'Нагрев']], ['fuse', ['Балқыту ~1000 °C', 'Сплавл. ~1000 °C']]].map(function (o) { return '<button data-t="' + o[0] + '" class="' + (st.temp === o[0] ? 'on' : '') + '">' + L(o[1]) + '</button>'; }).join('') + '</div>' +
      '<div class="seg">' + [['dil', ['Сұйытылған', 'Разбавленный']], ['conc', ['Концентрлі / қатты', 'Конц. / твёрдый']]].map(function (o) { return '<button data-c="' + o[0] + '" class="' + (st.conc === o[0] ? 'on' : '') + '">' + L(o[1]) + '</button>'; }).join('') + '</div>' +
      '<label class="ck"><input type="checkbox" id="lbEx"' + (st.excess ? ' checked' : '') + '> ' + L(['Қышқыл (қышқылдық оксид) артық мөлшерде', 'Кислота (кислотный оксид) в избытке']) + '</label>' +
      '<div class="muted" style="font-size:12.5px">' + L(['Концентрация қышқыл мен сілтіге, «артық мөлшер» — қышқыл тұз түзілуіне әсер етеді.', 'Концентрация влияет на кислоты и щёлочи, «избыток» — на образование кислых солей.']) + '</div></div></div>';
    // үстел
    html += '<div class="panel labc"><div class="slots"><div class="slot ' + (st.s1 ? 'f1' : '') + '"><small>' + L(['1-зат (пробиркада)', 'Вещество 1 (в пробирке)']) + '</small>' + (st.s1 ? esc(C.fmt(st.s1)) : '—') + '</div><div class="slot ' + (st.s2 ? 'f2' : '') + '"><small>' + L(['2-зат (қосылады)', 'Вещество 2 (добавляем)']) + '</small>' + (st.s2 ? esc(C.fmt(st.s2)) : '—') + '</div><div class="slot"><small>' + L(['Индикатор', 'Индикатор']) + '</small>' + (st.ind ? esc(L(LB.IND[st.ind].name)) : '—') + '</div></div>' +
      '<div class="bench" id="bench"></div>' +
      '<div class="bar" style="justify-content:center"><button class="btn gold" id="lbMix">⚗ ' + L(['Араластыру', 'Смешать']) + '</button><button class="btn ghost" id="lbClear">🧽 ' + L(['Тазалау', 'Очистить']) + '</button></div>' +
      '<div class="result" id="lbRes"></div></div>';
    // зерттеу
    html += '<div class="panel" id="lbSide"></div>';
    html += '</div>';
    html += '<div class="panel"><h3>' + L(['Зерттеу кестесі: оксидтердің су, қышқыл және сілтімен әрекеттесуі', 'Исследовательская таблица: взаимодействие оксидов с водой, кислотами и щелочами']) + '</h3><p class="muted">' + L(['Кесте сенің тәжірибелеріңнен автоматты түрде толтырылады. «+» — реакция жүреді, «−» — жүрмейді. Соңғы баған — үш нәтиже бойынша автоматты қорытынды.', 'Таблица заполняется автоматически по твоим опытам. «+» — реакция идёт, «−» — не идёт. Последний столбец — автоматический вывод по трём результатам.']) + '</p>' + tableHTML() + '</div>';
    html += '<div class="panel" id="lbConc"></div>';
    html += '<div class="panel"><h3>' + L(['Тәжірибелер журналы', 'Журнал опытов']) + '</h3>' + journalHTML() + '</div>';
    root.innerHTML = html;
    bind();
    drawBench(false);
    drawResult();
    drawSide();
    drawConclusion();
  }

  function journalHTML() {
    var ex = S().research.exps;
    if (!ex.length) return '<p class="muted">' + L(['Әзірге жазба жоқ. Зерттеу режимінде тәжірибе жасап, журналға жаз.', 'Пока записей нет. Проведи опыт в исследовательском режиме и запиши его в журнал.']) + '</p>';
    return '<table class="rtable"><tr><th>#</th><th>' + L(['Заттар', 'Вещества']) + '</th><th>' + L(['Шарттар', 'Условия']) + '</th><th>' + L(['Нәтиже', 'Результат']) + '</th><th>' + L(['Ұпай', 'Баллы']) + '</th></tr>' +
      ex.map(function (e, i) {
        return '<tr><td>' + (i + 1) + '</td><td>' + esc(C.fmt(e.a)) + ' + ' + esc(C.fmt(e.b)) + '</td><td>' + condTxt(e.cond) + '</td><td style="text-align:left">' + (e.ok ? '<span class="eq">' + C.fmtEq(e.realEq) + '</span>' : L(['реакция жүрмейді', 'реакция не идёт'])) + '</td><td>' + e.score + '/12</td></tr>';
      }).join('') + '</table>';
  }
  function condTxt(c) {
    return ({ room: '20 °C', heat: L(['қыздыру', 'нагрев']), fuse: L(['балқыту', 'сплавление']) })[c.temp] + (c.conc === 'conc' ? ', ' + L(['конц.', 'конц.']) : '') + (c.excess ? ', ' + L(['қышқыл артық', 'изб. кислоты']) : '');
  }

  function bind() {
    $$('[data-m]', root).forEach(function (b) { b.onclick = function () { st.mode = b.dataset.m; render(); }; });
    $$('.bottle', root).forEach(function (b) {
      b.onclick = function () {
        var f = b.dataset.f;
        if (st.s1 === f) { st.s1 = st.s2; st.s2 = null; }
        else if (st.s2 === f) st.s2 = null;
        else if (!st.s1) st.s1 = f;
        else if (!st.s2) st.s2 = f;
        else { st.s2 = f; }
        resetRun(); render();
      };
    });
    $$('[data-i]', root).forEach(function (b) { b.onclick = function () { st.ind = st.ind === b.dataset.i ? null : b.dataset.i; resetRun(true); render(); }; });
    $$('[data-t]', root).forEach(function (b) { b.onclick = function () { st.temp = b.dataset.t; resetRun(true); render(); }; });
    $$('[data-c]', root).forEach(function (b) { b.onclick = function () { st.conc = b.dataset.c; resetRun(true); render(); }; });
    $('#lbEx', root).onchange = function () { st.excess = this.checked; resetRun(true); render(); };
    $('#lbMix', root).onclick = mix;
    $('#lbClear', root).onclick = function () { st.s1 = st.s2 = st.ind = null; resetRun(); render(); };
  }
  function resetRun(keepResearch) {
    st.res = null; st.mixed = false; st.osig = {}; st.eq = ''; st.noR = false; st.msg = '';
    if (!keepResearch) { }
  }

  /* ---------- Үстел суреті ---------- */
  function initialLook() {
    var a = st.s1 ? LB.LAB[st.s1] : null, b = st.s2 ? LB.LAB[st.s2] : null;
    var liquid = null, solids = [], gas = [];
    [st.s1, st.s2].forEach(function (f) {
      if (!f) return; var m = LB.LAB[f];
      if (m.st === 'l' && !liquid) liquid = (f === 'NaOH' || f === 'KOH') && st.conc === 'conc' && !(a && b && (a.st === 'l' && b.st === 'l')) ? null : m.col;
      if (m.st === 'l' && (f === 'NaOH' || f === 'KOH') && st.conc === 'conc' && !liquid) solids.push('#f4f4f4');
      if (m.st === 's') solids.push(m.col);
      if (m.st === 'g') gas.push(f);
    });
    if (st.s1 && st.s2 && LB.LAB[st.s1].st === 'l' && LB.LAB[st.s2].st === 'l') liquid = LB.LAB[st.s1].col === LB.MILK || LB.LAB[st.s2].col === LB.MILK ? LB.MILK : LB.CLEAR;
    return { liquid: liquid, solids: solids, gas: gas };
  }
  function drawBench(animate) {
    var b = $('#bench', root); if (!b) return;
    var look = initialLook(), fuse = st.temp === 'fuse', heat = st.temp !== 'room';
    var s = '<svg viewBox="0 0 420 380" id="bsvg">';
    s += '<defs><clipPath id="tubeClip"><path d="M185 60 L185 240 Q185 272 210 272 Q235 272 235 240 L235 60 Z"/></clipPath>' +
      '<clipPath id="cruClip"><path d="M150 228 L270 228 L255 286 Q210 298 165 286 Z"/></clipPath>' +
      '<linearGradient id="glass" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".3" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#cfe9f5" stop-opacity=".35"/></linearGradient>' +
      '<radialGradient id="flame" cx="50%" cy="80%" r="60%"><stop offset="0" stop-color="#fff7b0"/><stop offset=".5" stop-color="#ffb030"/><stop offset="1" stop-color="#ff5a1f" stop-opacity="0"/></radialGradient></defs>';
    // үстел, штатив
    s += '<rect x="0" y="350" width="420" height="30" fill="#c79a5b"/><rect x="0" y="346" width="420" height="6" fill="#a87b42"/>';
    s += '<rect x="60" y="334" width="80" height="14" rx="3" fill="#555"/><rect x="95" y="40" width="8" height="296" fill="#777"/>';
    var burner = '<g id="burner"><path d="M180 350 L240 350 L232 322 L188 322 Z" fill="#c9e3f0" stroke="#7aa" stroke-width="2"/><rect x="204" y="311" width="12" height="12" fill="#555"/>' +
      (heat ? '<ellipse id="flameE" cx="210" cy="' + (fuse ? 290 : 294) + '" rx="' + (fuse ? 20 : 12) + '" ry="' + (fuse ? 26 : 18) + '" fill="url(#flame)"><animate attributeName="ry" values="' + (fuse ? '24;29;24' : '16;20;16') + '" dur=".6s" repeatCount="indefinite"/></ellipse>' : '') + '</g>';
    var cx = 210;
    if (fuse) {
      // тигель
      s += '<path d="M140 230 L280 230" stroke="#666" stroke-width="4"/><path d="M150 228 L270 228 L255 286 Q210 298 165 286 Z" fill="#fbfbf7" stroke="#bbb" stroke-width="3"/>';
      s += '<g clip-path="url(#cruClip)"><rect id="liq" x="140" y="300" width="140" height="0" fill="transparent"/>';
      look.solids.forEach(function (c, i) { s += '<ellipse class="solid" cx="' + (195 + i * 30) + '" cy="284" rx="34" ry="12" fill="' + c + '" stroke="rgba(0,0,0,.15)" style="transition:opacity 1.6s, fill 1.6s"/>'; });
      s += '<g id="parts"></g></g>';
      s += '<text x="210" y="220" text-anchor="middle" font-size="12" fill="#7a4a24">' + L(['фарфор тигель', 'фарфоровый тигель']) + '</text>';
    } else {
      s += '<rect x="96" y="96" width="95" height="10" fill="#888"/>';
      s += '<g clip-path="url(#tubeClip)"><rect x="180" y="60" width="60" height="270" fill="#ffffff" opacity=".25"/>';
      var top = look.liquid ? 150 : 280;
      s += '<rect id="liq" x="180" y="' + top + '" width="60" height="' + (280 - top) + '" fill="' + (look.liquid || 'transparent') + '" style="transition:fill 1.6s, y 1s, height 1s"/>';
      look.solids.forEach(function (c, i) { s += '<ellipse class="solid" cx="' + (203 + i * 12) + '" cy="' + (266 - i * 3) + '" rx="22" ry="9" fill="' + c + '" stroke="rgba(0,0,0,.15)" style="transition:opacity 1.6s, fill 1.6s"/>'; });
      s += '<g id="parts"></g></g>';
      s += '<path d="M185 60 L185 240 Q185 272 210 272 Q235 272 235 240 L235 60" fill="url(#glass)" stroke="#8fb3c4" stroke-width="3"/><ellipse cx="210" cy="60" rx="27" ry="5" fill="none" stroke="#8fb3c4" stroke-width="3"/>';
    }
    s += burner;
    // газ өткізу түтігі
    if (look.gas.length) {
      s += '<g><rect x="12" y="120" width="56" height="110" rx="10" fill="#e9f3f7" stroke="#8fb3c4" stroke-width="3"/><text x="40" y="182" text-anchor="middle" font-weight="800" font-size="15">' + esc(C.fmt(look.gas.join('+'))) + '</text>' +
        '<path d="M40 120 L40 40 L' + cx + ' 40 L' + cx + ' ' + (fuse ? 270 : 252) + '" fill="none" stroke="#9cc" stroke-width="6" stroke-linejoin="round"/></g>';
    }
    // тамшуыр
    if (st.ind) s += '<g><rect x="250" y="20" width="14" height="44" rx="4" fill="#e6e0f5" stroke="#8a5cc0"/><rect x="247" y="10" width="20" height="14" rx="6" fill="#8a5cc0"/><path d="M257 64 L257 74" stroke="#8a5cc0" stroke-width="3"/></g>';
    // термометр
    s += '<g><rect x="345" y="60" width="16" height="240" rx="8" fill="#fff" stroke="#999" stroke-width="2"/><circle cx="353" cy="304" r="14" fill="#e74c3c"/><rect id="thermo" x="349" y="250" width="8" height="54" fill="#e74c3c" style="transition:y 1.6s, height 1.6s"/><text id="thermoT" x="353" y="48" text-anchor="middle" font-size="14" font-weight="700">' + (st.temp === 'room' ? '20' : st.temp === 'heat' ? '~300' : '~1000') + ' °C</text></g>';
    // жапсырма
    var lbl = [st.s1, st.s2].filter(Boolean).map(C.fmt).join(' + ');
    s += '<text x="210" y="30" text-anchor="middle" font-size="16" font-weight="800" fill="#1f2b33">' + esc(lbl || L(['Реактивтерді таңда', 'Выбери реактивы'])) + '</text>';
    s += '<g id="fxTop"></g></svg>';
    b.innerHTML = s;
    if (animate) runFx();
  }

  /* ---------- Анимация ---------- */
  var animT = 0;
  function runFx() {
    var res = st.res; if (!res) return;
    var fx = res.fx || {}, svg = $('#bsvg', root), fuse = st.temp === 'fuse';
    var liq = $('#liq', svg), parts = $('#parts', svg), top = $('#fxTop', svg);
    var look = initialLook();
    var hasLiquid = !!look.liquid || (fx.liquid != null) || (look.solids.length && (st.s1 === 'H2O' || st.s2 === 'H2O'));
    var envCol = null;
    if (st.ind && res.env && res.env !== 'none') envCol = LB.IND[st.ind].c[res.env];
    var finalCol = fx.liquid || look.liquid || (hasLiquid ? LB.CLEAR : null);
    if (envCol) finalCol = envCol;
    var id = ++animT;
    setTimeout(function () {
      if (id !== animT) return;
      if (liq && finalCol && !fuse) {
        if (+liq.getAttribute('height') < 5) { liq.setAttribute('y', 150); liq.setAttribute('height', 130); }
        liq.setAttribute('fill', finalCol);
      }
      if (fx.dissolve) $$('.solid', svg).forEach(function (e) { e.style.opacity = '0'; });
      if (fx.solidTo) $$('.solid', svg).forEach(function (e) { e.setAttribute('fill', fx.solidTo); });
      var heat = fx.heat || 0, th = $('#thermo', svg), tt = $('#thermoT', svg);
      if (th && st.temp === 'room' && heat) { var h = 54 + heat * 40; th.setAttribute('y', 304 - h); th.setAttribute('height', h); tt.textContent = (20 + [0, 6, 30, 70][heat]) + ' °C'; }
      if (th && st.temp !== 'room') { th.setAttribute('y', 70); th.setAttribute('height', 234); }
    }, 350);
    // бөлшектер
    var P = [], t0 = performance.now();
    function add(n, kind) { for (var i = 0; i < n; i++) P.push({ k: kind, x: (fuse ? 175 : 192) + Math.random() * (fuse ? 70 : 36), y: 0, d: Math.random() * 1600, r: 1.5 + Math.random() * 2.6, el: null }); }
    if (fx.precip) add(46, 'pr');
    if (fx.gasOut) add(30, 'gb');
    if (fx.gasIn || (look.gas.length && !fx.gasOut)) add(26, 'gi');
    if (fx.mist) add(22, 'mi');
    if (fx.steam || (fx.heat || 0) >= 3) add(14, 'st');
    var NS = 'http://www.w3.org/2000/svg';
    P.forEach(function (p) {
      p.el = document.createElementNS(NS, 'circle'); p.el.setAttribute('r', p.r);
      p.el.setAttribute('fill', p.k === 'pr' ? (fx.precip || '#fff') : p.k === 'mi' || p.k === 'st' ? '#ffffff' : 'rgba(255,255,255,.85)');
      if (p.k === 'gb' || p.k === 'gi') { p.el.setAttribute('stroke', '#7fb2c8'); p.el.setAttribute('fill', 'rgba(255,255,255,.5)'); }
      (p.k === 'mi' || p.k === 'st' ? top : parts).appendChild(p.el);
    });
    function frame(now) {
      if (id !== animT) return;
      var t = now - t0, alive = false;
      P.forEach(function (p) {
        var u = (t - p.d - 500) / 1000; if (u < 0) { p.el.setAttribute('opacity', 0); return; }
        alive = alive || u < 4;
        if (p.k === 'pr') {
          var fall = Math.min(1, u / 1.6);
          var y = 165 + fall * 95 + (p.x % 7);
          if (fuse) y = 280;
          p.el.setAttribute('cx', p.x); p.el.setAttribute('cy', Math.min(y, 266 - (p.x % 5)));
          var op = 1; if (fx.redissolve && u > 2.4) op = Math.max(0, 1 - (u - 2.4) / 1.2);
          p.el.setAttribute('opacity', op);
        } else if (p.k === 'gb' || p.k === 'gi') {
          var cyc = (u * 0.8) % 1, y0 = p.k === 'gi' ? 252 : 266;
          p.el.setAttribute('cx', p.k === 'gi' ? 206 + Math.sin(u * 9 + p.d) * 5 : p.x + Math.sin(u * 8) * 2);
          p.el.setAttribute('cy', y0 - cyc * 105);
          p.el.setAttribute('opacity', u < 4.5 ? 0.9 : Math.max(0, 1 - (u - 4.5)));
        } else {
          var k = (u * 0.5) % 1;
          p.el.setAttribute('cx', 210 + Math.sin(u * 3 + p.d) * 18 * k);
          p.el.setAttribute('cy', (fuse ? 220 : 56) - k * 50);
          p.el.setAttribute('r', p.r * (1 + k * 3));
          p.el.setAttribute('opacity', (p.k === 'mi' ? 0.75 : 0.5) * (1 - k) * (u < 5 ? 1 : Math.max(0, 1 - (u - 5))));
        }
      });
      if (alive || t < 6000) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- Араластыру ---------- */
  function mix() {
    var s = S();
    if (!st.s1) { A.toast(L(['Алдымен реактив таңда.', 'Сначала выбери реактив.'])); return; }
    if (!st.s2) {
      if (!st.ind) { A.toast(L(['Екінші затты немесе индикаторды таңда.', 'Выбери второе вещество или индикатор.'])); return; }
      var env = LB.envSingle(st.s1);
      st.res = { ok: false, phys: true, indOnly: true, env: env, fx: {}, why: env === 'none' ? ['Индикатор қатты затқа немесе газға тікелей әсер етпейді — оны алдымен суға ерітіп көр.', 'Индикатор не действует на твёрдое вещество или газ напрямую — сначала попробуй растворить его в воде.'] : ['Индикатор ортаны көрсетеді: ', 'Индикатор показывает среду: '] };
      st.mixed = true; drawBench(true); drawResult(); return;
    }
    if (st.mode === 'research' && (!st.hyp || st.hyp.trim().length < 3 || !st.pred)) {
      A.toast(L(['Зерттеу режимі: алдымен гипотеза мен болжамды жаз (оң жақта).', 'Исследовательский режим: сначала запиши гипотезу и прогноз (справа).']), 3500);
      var hs = $('#rsHyp', root); if (hs) hs.focus();
      return;
    }
    st.res = LB.react(st.s1, st.s2, { temp: st.temp, conc: st.conc, excess: st.excess });
    st.mixed = true;
    recordTable(st.s1, st.s2, st.res);
    drawBench(true);
    drawResult();
    drawSide();
    $('#lbTable', root).outerHTML = tableHTML();
  }

  function drawResult() {
    var box = $('#lbRes', root); if (!box) return;
    var r = st.res;
    if (!r) { box.innerHTML = '<div class="fb info">' + L(['Сөреден 1–2 реактив таңда, шарттарды орнат және «Араластыру» бас. Қауіпті тәжірибелер тек виртуалды!', 'Выбери 1–2 реактива на полке, задай условия и нажми «Смешать». Опасные опыты — только виртуально!']) + '</div>'; return; }
    var revealObs = st.mode === 'free' || st.mode === 'research';
    var h = '';
    var indTxt = '';
    if (st.ind && r.env && r.env !== 'none') {
      var col = LB.IND[st.ind].c[r.env];
      indTxt = '<div class="fb info">🎨 ' + esc(L(LB.IND[st.ind].name)) + ': <b style="color:' + (col || '#666') + '">' + (col ? '■ ' : L(['түссіз ', 'бесцветный '])) + '</b> → ' + L(['орта: ', 'среда: ']) + '<b>' + esc(L(LB.ENV_NAME[r.env])) + '</b></div>';
    }
    if (r.indOnly) {
      h = r.env === 'none' ? '<div class="fb no">' + esc(L(r.why)) + '</div>' : indTxt;
    } else if (r.ok) {
      h = '<div class="fb ok">✅ ' + L(['Реакция жүреді', 'Реакция идёт']) + '</div>' +
        (st.mode === 'research' && !st.saved ? '<div class="muted">' + L(['Бақылауыңды және теңдеуді оң жақта жаз. Дұрыс теңдеу журналға жазылғаннан кейін көрсетіледі.', 'Запиши наблюдения и уравнение справа. Верное уравнение откроется после записи в журнал.']) + '</div>' : '<div class="eq">' + C.fmtEq(r.eq[0]) + '</div>') +
        '<p><b>' + L(['Бақылау: ', 'Наблюдение: ']) + '</b>' + esc(L(r.obs)) + '</p>' + (r.note ? '<p class="muted">ℹ ' + esc(L(r.note)) + '</p>' : '') + indTxt;
    } else if (r.phys) {
      h = '<div class="fb info">ℹ ' + L(['Химиялық реакция емес — физикалық құбылыс', 'Не химическая реакция — физическое явление']) + '</div><p>' + esc(L(r.why)) + '</p>' + (r.note ? '<p class="muted">' + esc(L(r.note)) + '</p>' : '') + indTxt;
    } else {
      h = '<div class="fb no">⛔ ' + L(['Реакция жүрмейді', 'Реакция не идёт']) + '</div><p><b>' + L(['Себебі: ', 'Причина: ']) + '</b>' + esc(L(r.why)) + '</p>' + (r.hint ? '<p>💡 ' + esc(L(r.hint)) + '</p>' : '') + (r.note ? '<p class="muted">ℹ ' + esc(L(r.note)) + '</p>' : '') + indTxt;
    }
    if (r.danger) h += '<div class="danger">⚠ ' + L(['Қауіпті тәжірибе! Улы/күйдіргіш заттар — тек виртуалды зертханада. Нақты зертханада — тек мұғалімнің қатысуымен, тартпа шкафта, көзілдірік пен қолғаппен.', 'Опасный опыт! Ядовитые/едкие вещества — только виртуально. В реальной лаборатории — только с учителем, в вытяжном шкафу, в очках и перчатках.']) + '</div>';
    box.innerHTML = h;
  }

  /* ---------- Зерттеу режимі ---------- */
  function drawSide() {
    var box = $('#lbSide', root); if (!box) return;
    if (st.mode === 'free') {
      box.innerHTML = '<h3>' + L(['Еркін тәжірибе', 'Свободный опыт']) + '</h3><p class="muted">' + L(['Кез келген заттарды кез келген шартта араластырып көр. Нәтижелер зерттеу кестесіне түседі, бірақ 5-қадам үшін ұпай тек зерттеу режимінде беріледі.', 'Смешивай любые вещества в любых условиях. Результаты попадают в исследовательскую таблицу, но баллы шага 5 начисляются только в исследовательском режиме.']) + '</p>' +
        '<div class="say" style="box-shadow:none"><div class="ava">' + G.ORN.ELDER + '</div><p>' + L(['Ескерт: шартты өзгертсең, нәтиже де өзгеруі мүмкін. Мысалы, CuO қышқылда тек қыздырғанда ериді, ал SiO₂ сілтімен тек балқытқанда әрекеттеседі.', 'Заметь: при других условиях результат может измениться. Например, CuO растворяется в кислоте только при нагревании, а SiO₂ реагирует со щёлочью только при сплавлении.']) + '</p></div>';
      return;
    }
    var r = st.res, mixed = st.mixed && r && !r.indOnly;
    var h = '<h3>🔬 ' + L(['Зерттеу парағы', 'Лист исследования']) + '</h3>';
    h += '<div class="rstep ' + (st.hyp ? 'done' : 'act') + '"><h4>1. ' + L(['Гипотеза', 'Гипотеза']) + '</h4><textarea id="rsHyp" rows="2" placeholder="' + esc(L(['Егер ... болса, онда ..., себебі ...', 'Если ..., то ..., потому что ...'])) + '"' + (mixed ? ' disabled' : '') + '>' + esc(st.hyp) + '</textarea></div>';
    h += '<div class="rstep ' + (st.pred ? 'done' : 'act') + '"><h4>2. ' + L(['Болжам', 'Прогноз']) + '</h4><div class="chips"><label><input type="radio" name="rsP" value="yes"' + (st.pred === 'yes' ? ' checked' : '') + (mixed ? ' disabled' : '') + '> ' + L(['Реакция жүреді', 'Реакция пойдёт']) + '</label><label><input type="radio" name="rsP" value="no"' + (st.pred === 'no' ? ' checked' : '') + (mixed ? ' disabled' : '') + '> ' + L(['Жүрмейді', 'Не пойдёт']) + '</label></div>' +
      '<div class="muted" style="margin:6px 0 2px">' + L(['Күтілетін белгілер:', 'Ожидаемые признаки:']) + '</div><div class="chips">' + SIGNS.map(function (sg) { return '<label><input type="checkbox" data-ps="' + sg[0] + '"' + (st.psig[sg[0]] ? ' checked' : '') + (mixed ? ' disabled' : '') + '> ' + L(sg[1]) + '</label>'; }).join('') + '</div></div>';
    h += '<div class="rstep ' + (mixed ? 'done' : (st.hyp && st.pred ? 'act' : '')) + '"><h4>3. ' + L(['Тәжірибе', 'Опыт']) + '</h4><div class="muted">' + (mixed ? L(['Тәжірибе жасалды. Нәтижені бақыла.', 'Опыт проведён. Наблюдай результат.']) : L(['Екі затты, шарттарды таңдап, «Араластыру» бас.', 'Выбери два вещества, условия и нажми «Смешать».'])) + '</div></div>';
    if (mixed) {
      h += '<div class="rstep act"><h4>4. ' + L(['Бақылау', 'Наблюдения']) + '</h4><div class="chips">' + SIGNS.map(function (sg) { return '<label><input type="checkbox" data-os="' + sg[0] + '"' + (st.osig[sg[0]] ? ' checked' : '') + '> ' + L(sg[1]) + '</label>'; }).join('') + '</div></div>';
      h += '<div class="rstep act"><h4>5. ' + L(['Реакция теңдеуі', 'Уравнение реакции']) + '</h4><input type="text" class="eqin" id="rsEq" placeholder="' + esc(L(['мысалы: CaO + H2O = Ca(OH)2', 'например: CaO + H2O = Ca(OH)2'])) + '" value="' + esc(st.eq) + '"' + (st.noR ? ' disabled' : '') + ' autocomplete="off" autocapitalize="off" spellcheck="false"><div class="preview" id="rsPrev">' + (st.eq ? C.fmtEq(st.eq) : '') + '</div>' +
        '<label class="ck chips"><label><input type="checkbox" id="rsNo"' + (st.noR ? ' checked' : '') + '> ' + L(['Реакция жүрмейді (теңдеу жоқ)', 'Реакция не идёт (уравнения нет)']) + '</label></label>' +
        '<div class="muted" style="font-size:12.5px">' + L(['Цифрларды әдеттегідей жаз — индекстер автоматты түрде төменге түседі. Нұсқар орнына «=» немесе «->» қолдан.', 'Пиши цифры обычно — индексы опустятся автоматически. Вместо стрелки используй «=» или «->».']) + '</div>' +
        '<div class="bar"><button class="btn gold" id="rsSave">📒 ' + L(['Журналға жазу', 'Записать в журнал']) + '</button></div></div>';
    }
    if (st.msg) h += st.msg;
    box.innerHTML = h;
    var hy = $('#rsHyp', box); if (hy) hy.oninput = function () { st.hyp = hy.value; };
    $$('input[name=rsP]', box).forEach(function (r) { r.onchange = function () { st.pred = r.value; }; });
    $$('[data-ps]', box).forEach(function (c) { c.onchange = function () { st.psig[c.dataset.ps] = c.checked; }; });
    $$('[data-os]', box).forEach(function (c) { c.onchange = function () { st.osig[c.dataset.os] = c.checked; }; });
    var eq = $('#rsEq', box); if (eq) eq.oninput = function () { st.eq = eq.value; $('#rsPrev', box).innerHTML = C.fmtEq(eq.value); };
    var no = $('#rsNo', box); if (no) no.onchange = function () { st.noR = no.checked; drawSide(); };
    var sv = $('#rsSave', box); if (sv) sv.onclick = saveExp;
  }

  function saveExp() {
    var r = st.res, s = S();
    var score = 0, notes = [];
    var hypOk = (st.hyp || '').trim().length >= 15;
    if (hypOk) score += 2; else notes.push(L(['Гипотеза тым қысқа (кемінде 15 таңба) — 0/2.', 'Гипотеза слишком короткая (мин. 15 символов) — 0/2.']));
    var predOk = (st.pred === 'yes') === !!r.ok;
    if (predOk) score += 3; else notes.push(L(['Болжам расталмады — 0/3. Бұл да ғылыми нәтиже: себебін түсіндірмеден оқы.', 'Прогноз не подтвердился — 0/3. Это тоже научный результат: прочитай объяснение причины.']));
    var real = LB.signs(r, st.s1, st.s2), keys = SIGNS.map(function (x) { return x[0]; });
    var match = keys.filter(function (k) { return !!real[k] === !!st.osig[k]; }).length;
    var o = match === keys.length ? 2 : match >= keys.length - 1 ? 1 : 0;
    score += o;
    if (o < 2) notes.push(L(['Бақылау: нақты белгілер — ', 'Наблюдения: фактические признаки — ']) + keys.filter(function (k) { return real[k]; }).map(function (k) { return L(SIGNS.filter(function (x) { return x[0] === k; })[0][1]); }).join(', ') + ' (' + o + '/2).');
    var eqOk = false;
    if (r.ok) {
      if (st.noR) notes.push(L(['Реакция жүреді, теңдеу қажет — 0/5.', 'Реакция идёт, нужно уравнение — 0/5.']));
      else {
        var c = C.checkEquation(st.eq, r.eq);
        eqOk = c.ok;
        if (!c.ok) notes.push(eqMsg(c) + ' (0/5)');
      }
    } else {
      eqOk = st.noR;
      if (!eqOk) notes.push(L(['Реакция жүрмейді — «Реакция жүрмейді» белгісін қою керек еді (0/5).', 'Реакция не идёт — нужно было отметить «Реакция не идёт» (0/5).']));
    }
    if (eqOk) score += 5;
    s.research.exps.push({ a: st.s1, b: st.s2, cond: { temp: st.temp, conc: st.conc, excess: st.excess }, ind: st.ind, hyp: st.hyp, pred: st.pred, psig: st.psig, obs: st.osig, eq: st.eq, ok: !!r.ok, realEq: r.ok ? r.eq[0] : '', score: score, t: Date.now() });
    A.save(); A.refresh();
    var msg = '<div class="fb ' + (score >= 10 ? 'ok' : 'info') + '"><b>' + L(['Журналға жазылды: ', 'Записано в журнал: ']) + score + ' / 12</b>' + (notes.length ? '<br>' + notes.map(esc).join('<br>') : '') +
      (r.ok ? '<br>' + L(['Дұрыс теңдеу: ', 'Верное уравнение: ']) + '<span class="eq">' + C.fmtEq(r.eq[0]) + '</span>' : '') + '</div>';
    var keepS1 = st.s1, keepS2 = st.s2;
    st.hyp = ''; st.pred = ''; st.psig = {}; st.osig = {}; st.eq = ''; st.noR = false; st.res = null; st.mixed = false;
    st.s1 = keepS1; st.s2 = null;
    render();
    st.msg = msg; drawSide(); st.msg = '';
    if (s.research.exps.length === 5) A.toast(L(['5 тәжірибе жасалды! Енді төменде қорытынды жаз.', '5 опытов проведено! Теперь напиши вывод ниже.']), 4000);
  }
  function eqMsg(c) {
    var M = {
      empty: ['Теңдеу жазылмаған.', 'Уравнение не записано.'], arrow: ['Теңдеуде бір нұсқар (= немесе ->) болуы керек.', 'В уравнении должна быть одна стрелка (= или ->).'],
      element: ['Белгісіз химиялық элемент: ', 'Неизвестный химический элемент: '], formula: ['Формула қате жазылған: ', 'Ошибка в формуле: '], syntax: ['Жазу қатесі: ', 'Ошибка записи: '],
      species: ['Реагенттер немесе өнімдер дұрыс емес.', 'Неверные реагенты или продукты.'], balance: ['Атомдар саны теңестірілмеген — коэффициенттерді тексер.', 'Число атомов не уравнено — проверь коэффициенты.'],
      coef: ['Коэффициенттерді ең кіші бүтін сандарға дейін қысқарт.', 'Сократи коэффициенты до наименьших целых.']
    };
    return L(M[c.code] || M.syntax) + (c.el ? c.el : c.term ? c.term : '');
  }
  G.eqMsg = eqMsg;

  /* ---------- Зерттеу кестесі ---------- */
  function recordTable(a, b, r) {
    var ox = OXIDES.indexOf(a) >= 0 ? a : OXIDES.indexOf(b) >= 0 ? b : null;
    var other = ox === a ? b : a;
    if (!ox) return;
    var col = null;
    for (var k in COLS) if (COLS[k].indexOf(other) >= 0) col = k;
    if (!col) return;
    var t = S().research.table; t[ox] = t[ox] || {};
    var prev = t[ox][col];
    if (r.ok) {
      var p = C.parseEquation(r.eq[0]);
      var prod = p.right.map(function (x) { return x.f; }).filter(function (f) { return f !== 'H2O' || r.eq[0].indexOf('->') < 0 || p.right.length === 1; }).join(' + ');
      t[ox][col] = { r: '+', p: prod, c: st.temp };
    } else if (!prev || prev.r !== '+') {
      t[ox][col] = { r: '−', h: !!r.hint };
    }
    A.save();
  }
  function deduce(row) {
    if (!row || !row.a || !row.b) return '';
    var a = row.a.r === '+', b = row.b.r === '+';
    if ((!a && row.a.h) || (!b && row.b.h)) return L(['? шартты өзгертіп көр', '? измени условия']);
    if (a && b) return L(['амфотерлі', 'амфотерный']);
    if (a) return L(['негіздік', 'основный']);
    if (b) return L(['қышқылдық', 'кислотный']);
    return L(['тұз түзбейтін', 'несолеобразующий']);
  }
  function tableHTML() {
    L = A.L;
    var t = S().research.table;
    function cell(x) {
      if (!x) return '<td></td>';
      if (x.r === '+') return '<td class="p">+ ' + esc(C.fmt(x.p || '')) + '</td>';
      return '<td class="m">−' + (x.h ? ' <span title="t°?">(?)</span>' : '') + '</td>';
    }
    return '<div style="overflow:auto" id="lbTable"><table class="rtable"><tr><th>' + L(['Оксид', 'Оксид']) + '</th><th>+ H₂O</th><th>+ ' + L(['қышқыл (HCl, H₂SO₄)', 'кислота (HCl, H₂SO₄)']) + '</th><th>+ ' + L(['сілті (NaOH, KOH, Ca(OH)₂)', 'щёлочь (NaOH, KOH, Ca(OH)₂)']) + '</th><th>' + L(['Қорытынды: оксид', 'Вывод: оксид']) + '</th></tr>' +
      OXIDES.map(function (o) { var r = t[o] || {}; return '<tr><th>' + esc(C.fmt(o)) + '</th>' + cell(r.w) + cell(r.a) + cell(r.b) + '<td class="c">' + esc(deduce(r)) + '</td></tr>'; }).join('') + '</table></div>';
  }

  /* ---------- Қорытынды ---------- */
  var MODEL = ['Негіздік оксидтер (CaO, MgO, CuO) қышқылдармен әрекеттесіп, тұз бен су түзеді; олардың ішінде сумен тек сілтілік және сілтілік-жер металдарының оксидтері (CaO) әрекеттесіп, сілті береді. Қышқылдық оксидтер (CO₂, SO₂, SO₃) сумен қышқыл, сілтілермен тұз береді; SiO₂ сумен әрекеттеспейді, сілтімен тек балқытқанда әрекеттеседі. Амфотерлі оксидтер (ZnO, Al₂O₃) суда ерімейді, бірақ қышқылдармен де, сілтілермен де әрекеттеседі — екі әулетке де туыс. Тұз түзбейтін оксид CO сумен, қышқылмен, сілтімен тұз түзбейді. Демек, оксидтің қасиеті оның шежіредегі «әулетін» — генетикалық байланысын анықтайды.',
    'Основные оксиды (CaO, MgO, CuO) реагируют с кислотами, образуя соль и воду; из них с водой реагируют только оксиды щелочных и щёлочноземельных металлов (CaO), давая щёлочь. Кислотные оксиды (CO₂, SO₂, SO₃) с водой дают кислоту, со щелочами — соль; SiO₂ с водой не реагирует, а со щёлочью — только при сплавлении. Амфотерные оксиды (ZnO, Al₂O₃) нерастворимы в воде, но реагируют и с кислотами, и со щелочами — родня обоим родам. Несолеобразующий оксид CO не образует солей ни с водой, ни с кислотой, ни со щёлочью. Значит, свойства оксида определяют его «род» в шежире — генетическую связь.'];
  var KEYS = [['негіздік', 'основн'], ['қышқылдық', 'кислотн'], ['амфотер', 'амфотер'], ['тұз түзбейтін', 'несолеобраз'], ['су', 'вод'], ['сілті', 'щел'], ['тұз', 'сол']];
  function drawConclusion() {
    var box = $('#lbConc', root); if (!box) return;
    var r = S().research, n = r.exps.length;
    var h = '<h3>' + L(['Қорытынды', 'Вывод']) + '</h3>';
    if (n < 5 && !r.concDone) h += '<p class="muted">' + L(['Қорытынды жазу үшін зерттеу режимінде кемінде 5 тәжірибе жаса (қазір: ', 'Чтобы написать вывод, проведи не менее 5 опытов в исследовательском режиме (сейчас: ']) + n + ').</p>';
    h += '<p class="muted">' + L(['Кестеге сүйеніп, өз сөзіңмен жаз: оксидтердің әр түрі су, қышқыл және сілтімен қалай әрекеттеседі? Бұл олардың шежіредегі орнын қалай көрсетеді?', 'Опираясь на таблицу, напиши своими словами: как каждый тип оксидов реагирует с водой, кислотой и щёлочью? Как это показывает их место в шежире?']) + '</p>' +
      '<textarea id="cText" rows="5" style="width:100%;border:2px solid #e0cfa6;border-radius:10px;padding:8px"' + (n < 5 && !r.concDone ? ' disabled' : '') + '>' + esc(r.conclusion || '') + '</textarea>' +
      '<div class="bar"><button class="btn gold" id="cSave"' + (n < 5 && !r.concDone ? ' disabled' : '') + '>' + L(['Қорытындыны тапсыру', 'Сдать вывод']) + '</button>' + (r.concDone ? '<span class="fb ok">' + L(['Қабылданды: ', 'Принято: ']) + r.concScore + ' / 10</span>' : '') + '</div>';
    if (r.concDone) h += '<details style="margin-top:8px"><summary><b>' + L(['Үлгі қорытындымен салыстыр (өзін-өзі бағалау)', 'Сравни с образцом (самооценка)']) + '</b></summary><p>' + esc(L(MODEL)) + '</p></details>';
    box.innerHTML = h;
    var b = $('#cSave', box);
    if (b) b.onclick = function () {
      var txt = $('#cText', box).value.trim(), low = txt.toLowerCase();
      if (txt.length < 40) { A.toast(L(['Қорытынды тым қысқа — кемінде 2–3 сөйлем жаз.', 'Вывод слишком короткий — напиши хотя бы 2–3 предложения.'])); return; }
      var hits = KEYS.filter(function (k) { return low.indexOf(k[0]) >= 0 || low.indexOf(k[1]) >= 0; }).length;
      var sc = Math.min(10, 2 + hits + (txt.length >= 150 ? 2 : 0));
      r.conclusion = txt; r.concScore = Math.max(r.concScore || 0, sc); r.concDone = true;
      A.save(); A.refresh(); drawConclusion();
    };
  }

  G.LabUI = { render: render, tableHTML: tableHTML };
})(window);
