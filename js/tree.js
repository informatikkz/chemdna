/* ChemDNA — генетикалық шежіре конструкторы */
(function (G) {
  'use strict';
  var D = G.DATA, C = G.Chem, A = G.App;
  var esc = C.esc;
  var GEN = [['Ата', 'Предок'], ['Бала', 'Сын'], ['Немере', 'Внук'], ['Шөбере', 'Правнук'], ['Шөпшек', 'Праправнук'], ['Немене', 'Потомок'], ['Туажат', 'Потомок']];
  var tstate = {};
  var NUM = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫';

  /* ---------- SVG сахна ---------- */
  function stageSVG(nodes, edges, o) {
    o = o || {};
    var L = A.L;
    var byId = {}; nodes.forEach(function (n) { byId[n.id] = n; });
    var s = '<svg viewBox="0 0 1000 640" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Noto Sans, Arial, sans-serif">';
    s += '<defs><marker id="arw" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L12 6 L0 12 z" fill="#7a4a24"/></marker>' +
      '<marker id="arwG" markerWidth="14" markerHeight="14" refX="11" refY="7" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L14 7 L0 14 z" fill="#2f7d32"/></marker>' +
      '<linearGradient id="bark" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#6b4220"/><stop offset="1" stop-color="#8b5a2b"/></linearGradient>' +
      '<linearGradient id="life" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#7a4a24"/><stop offset="1" stop-color="#3f9d48"/></linearGradient></defs>';
    if (o.title) s += '<text x="500" y="30" text-anchor="middle" font-size="24" font-weight="800" fill="#7a4a24">' + esc(o.title) + '</text>';
    // жер, діңгек
    s += '<ellipse cx="500" cy="660" rx="460" ry="70" fill="#d9bf7a" opacity=".6"/>';
    s += '<path d="M470 640 C480 600 486 560 490 520 L510 520 C514 560 520 600 530 640 Z" fill="url(#bark)" opacity="' + (o.solved ? 1 : .55) + '"/>';
    s += '<path d="M440 640 C460 630 475 625 480 610 M560 640 C540 630 525 625 520 610" stroke="#6b4220" stroke-width="6" fill="none" opacity=".5"/>';
    // байланыстар
    edges.forEach(function (e, i) {
      var a = byId[e.from], b = byId[e.to]; if (!a || !b) return;
      var dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
      var bx = Math.abs(ux) > 0.01 ? 88 / Math.abs(ux) : 1e9, by = Math.abs(uy) > 0.01 ? 34 / Math.abs(uy) : 1e9, off = Math.min(bx, by) + 4;
      var x1 = a.x + ux * off, y1 = a.y + uy * off, x2 = b.x - ux * (off + 4), y2 = b.y - uy * (off + 4);
      var mx = (x1 + x2) / 2 - uy * 28, my = (y1 + y2) / 2 + ux * 28;
      var d = 'M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1);
      var alive = o.solved || e.alive;
      if (alive) {
        s += '<path d="' + d + '" stroke="url(#life)" stroke-width="13" fill="none" stroke-linecap="round" stroke-dasharray="1200" stroke-dashoffset="' + (o.animate ? 1200 : 0) + '">' + (o.animate ? '<animate attributeName="stroke-dashoffset" from="1200" to="0" dur="1.4s" begin="' + (i * 0.35) + 's" fill="freeze"/>' : '') + '</path>';
        s += '<path d="' + d + '" stroke="#2f7d32" stroke-width="3" fill="none" marker-end="url(#arwG)"/>';
        // жапырақтар мен ою
        for (var k = 1; k <= 3; k++) {
          var t = k / 4, qx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2, qy = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2;
          s += '<ellipse cx="' + (qx + (k % 2 ? 12 : -12)).toFixed(1) + '" cy="' + qy.toFixed(1) + '" rx="11" ry="5" fill="#4caf50" transform="rotate(' + (k % 2 ? -35 : 35) + ' ' + qx.toFixed(1) + ' ' + qy.toFixed(1) + ')" opacity="' + (o.animate ? 0 : 1) + '">' + (o.animate ? '<animate attributeName="opacity" from="0" to="1" dur=".6s" begin="' + (1 + i * 0.35 + k * 0.1) + 's" fill="freeze"/>' : '') + '</ellipse>';
        }
        var ox = (x1 + 2 * mx + x2) / 4, oy = (y1 + 2 * my + y2) / 4;
        s += '<g transform="translate(' + (ox - 15).toFixed(1) + ' ' + (oy - 15).toFixed(1) + ') scale(.3)" opacity="' + (o.animate ? 0 : 1) + '">' + (o.animate ? '<animate attributeName="opacity" from="0" to="1" dur=".8s" begin="' + (1.5 + i * 0.35) + 's" fill="freeze"/>' : '') + '<circle cx="50" cy="50" r="48" fill="#fff6dc" stroke="#d6a62a" stroke-width="5"/><g fill="none" stroke="#b8322a" stroke-width="8" stroke-linecap="round"><path d="M50 90 V58 M50 58 C50 30 18 22 14 44 C11 60 32 64 36 50 C39 40 28 38 26 46 M50 58 C50 30 82 22 86 44 C89 60 68 64 64 50 C61 40 72 38 74 46"/></g></g>';
      } else {
        var col = e.state === 'bad' ? '#d64545' : e.state === 'good' ? '#1f9d55' : '#7a4a24';
        s += '<path d="' + d + '" stroke="' + col + '" stroke-width="4" fill="none" stroke-dasharray="' + (e.state ? '0' : '9 6') + '" marker-end="url(#arw)"/>';
      }
      var lx = (x1 + 2 * mx + x2) / 4, ly = (y1 + 2 * my + y2) / 4;
      if (!alive) s += '<g class="elabel" data-e="' + i + '"><circle cx="' + lx + '" cy="' + ly + '" r="15" fill="#fff" stroke="#7a4a24" stroke-width="2"/><text x="' + lx + '" y="' + (ly + 6) + '" text-anchor="middle" font-size="17" font-weight="800" fill="#7a4a24">' + (i + 1) + '</text></g>';
      if (e.reagLabel) s += '<text x="' + (lx + 20) + '" y="' + (ly - 14) + '" font-size="15" font-weight="700" fill="#0e6f68">' + esc(e.reagLabel) + '</text>';
    });
    // түйіндер
    nodes.forEach(function (n) {
      var fill = n.state === 'good' ? '#effaf2' : n.state === 'bad' ? '#fdf0f0' : n.f ? '#ffffff' : '#fdf8ea';
      var stroke = o.selNode === n.id ? '#17a398' : n.state === 'good' ? '#1f9d55' : n.state === 'bad' ? '#d64545' : n.given ? '#7a4a24' : '#c7a463';
      s += '<g class="node" data-n="' + esc(n.id) + '" transform="translate(' + n.x + ' ' + n.y + ')">';
      if (o.solved) s += '<circle r="70" fill="#f6dc8c" opacity=".35"><animate attributeName="r" values="60;74;60" dur="3s" repeatCount="indefinite"/></circle>';
      s += '<rect x="-86" y="-32" width="172" height="64" rx="16" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (o.selNode === n.id ? 5 : 3) + '"' + (n.f || n.given ? '' : ' stroke-dasharray="8 5"') + '/>';
      if (n.gen != null) s += '<rect x="-40" y="-46" width="80" height="20" rx="10" fill="#7a4a24"/><text y="-31" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">' + esc(L(GEN[Math.min(n.gen, 6)])) + '</text>';
      if (n.label) s += '<circle cx="74" cy="-26" r="15" fill="#8e44ad"/><text x="74" y="-20" text-anchor="middle" font-size="17" font-weight="800" fill="#fff">' + esc(n.label) + '</text>';
      if (n.f) {
        s += '<text y="' + (n.name ? 5 : 10) + '" text-anchor="middle" font-size="26" font-weight="800" fill="#1f2b33">' + esc(C.fmt(n.f)) + '</text>';
        if (n.name) s += '<text y="23" text-anchor="middle" font-size="11.5" fill="#4a5a66">' + esc(n.name.length > 28 ? n.name.slice(0, 27) + '…' : n.name) + '</text>';
      } else s += '<text y="10" text-anchor="middle" font-size="26" font-weight="800" fill="#c7a463">' + (n.label || '?') + '</text>';
      if (o.solved) s += '<g transform="translate(-100 -12) scale(.24)"><g fill="none" stroke="#d6a62a" stroke-width="10" stroke-linecap="round"><path d="M50 90 V58 M50 58 C50 30 18 22 14 44 C11 60 32 64 36 50 C39 40 28 38 26 46 M50 58 C50 30 82 22 86 44 C89 60 68 64 64 50 C61 40 72 38 74 46"/></g></g>';
      s += '</g>';
    });
    s += '</svg>';
    return s;
  }

  function depths(task) {
    var d = {}, root = task.nodes[0].id; d[root] = 0;
    for (var it = 0; it < 10; it++) task.edges.forEach(function (e) { if (d[e[0]] != null && d[e[1]] == null) d[e[1]] = d[e[0]] + 1; });
    return d;
  }
  function condOpts(v) { return D.CONDS.map(function (c) { return '<option value="' + c.v + '"' + (c.v === v ? ' selected' : '') + '>' + esc(A.L(c.t)) + '</option>'; }).join(''); }
  function reagOpts(v) { return '<option value="">' + A.L(['— реагент —', '— реагент —']) + '</option>' + D.REAGENTS.map(function (r) { return '<option value="' + esc(r) + '"' + (r === v ? ' selected' : '') + '>' + (r === '—' ? A.L(['жоқ (ыдырау)', 'нет (разложение)']) : esc(C.fmt(r))) + '</option>'; }).join(''); }

  /* ---------- Тапсырма режимі ---------- */
  function task(box, id, onBack) {
    var L = A.L, $ = A.$, $$ = A.$$;
    var tk = D.CHAINS.filter(function (c) { return c.id === id; })[0];
    var ts = tstate[id];
    var saved = A.S.chains[id];
    if (!ts) {
      ts = tstate[id] = { fill: {}, edges: [], hints: 0, checks: 0, solved: false, mode: 'place', sel: null, nodeState: {}, edgeState: {}, msgs: '' };
      tk.nodes.forEach(function (n) { if (n.given) ts.fill[n.id] = n.ans; });
      var pool = [];
      tk.nodes.forEach(function (n) { if (!n.given && pool.indexOf(n.ans) < 0) pool.push(n.ans); });
      ts.palette = A.shuffle(pool.concat(tk.extra || []));
      if (saved && saved.done) {
        tk.nodes.forEach(function (n) { ts.fill[n.id] = n.ans; });
        ts.edges = tk.edges.map(function (e) { return { from: e[0], to: e[1], reag: e[2][0], cond: e[3][0], eq: e[4][0].replace(/->/, '=') }; });
        ts.solved = true;
      }
    }
    var dep = depths(tk);
    function draw(animate) {
      var nodes = tk.nodes.map(function (n) {
        var f = ts.fill[n.id] || '';
        return { id: n.id, x: n.x, y: n.y, f: f, name: f ? D.nameOf(f, A.li()) : '', given: n.given, label: n.label, gen: dep[n.id], state: ts.solved ? 'good' : ts.nodeState[n.id] };
      });
      var edges = ts.edges.map(function (e, i) { return { from: e.from, to: e.to, state: ts.edgeState[i], reagLabel: e.reag && e.reag !== '—' ? '+' + C.fmt(e.reag) : (e.cond === 't' ? 't°' : '') }; });
      var html = '<div class="bar" style="margin:0 0 10px"><button class="btn ghost sm" id="bBack">‹ ' + L(['Тапсырмалар', 'Задания']) + '</button><b style="font-size:18px;color:#7a4a24">' + esc(L(tk.title)) + '</b></div>' +
        '<div class="say"><div class="ava">' + G.ORN.ELDER + '</div><p>' + esc(L(tk.desc)) + ' ' + L(['Қадамдар: 1) карточкаларды бос орындарға сүйреп апар; 2) «Бағыттауыш» режимінде алдымен ата, сосын ұрпақ түйінін бас; 3) әр бағыттауышқа реагент, шарт және теңдеу жаз; 4) «Тексеру».', 'Шаги: 1) перетащи карточки в пустые места; 2) в режиме «Стрелка» нажми сначала на предка, затем на потомка; 3) для каждой стрелки выбери реагент, условие и запиши уравнение; 4) «Проверить».']) + '</p></div>' +
        '<div class="builder"><div><div class="stage" id="stage"><div class="tool">' +
        '<button class="btn ghost sm' + (ts.mode === 'place' ? ' on' : '') + '" data-mode="place">🖐 ' + L(['Орналастыру', 'Размещение']) + '</button>' +
        '<button class="btn ghost sm' + (ts.mode === 'arrow' ? ' on' : '') + '" data-mode="arrow">➜ ' + L(['Бағыттауыш', 'Стрелка']) + '</button></div>' +
        stageSVG(nodes, edges, { solved: ts.solved, animate: animate, selNode: ts.sel }) + '</div></div>' +
        '<div>' + (ts.solved ? '' : '<div class="panel" style="padding:12px"><h3>' + L(['Карточкалар', 'Карточки']) + '</h3><div class="pool" id="pal" style="padding:8px">' + ts.palette.map(function (f) { return A.cardHTML(f); }).join('') + '</div></div>') +
        '<div class="panel" style="padding:12px"><h3>' + L(['Бағыттауыштар', 'Стрелки']) + ' (' + ts.edges.length + ')</h3>' +
        (ts.edges.length ? ts.edges.map(function (e, i) { return edgeEditor(e, i, ts.edgeState[i], ts.solved); }).join('') : '<p class="muted">' + L(['Әзірге бағыттауыш жоқ. «➜ Бағыттауыш» режимін таңда.', 'Пока стрелок нет. Выбери режим «➜ Стрелка».']) + '</p>') +
        (ts.solved ? '<div class="fb ok">🌳 ' + L(['Шежіре жанданды! Ұпай: ', 'Шежире ожило! Баллы: ']) + (A.S.chains[id] ? A.S.chains[id].score : 0) + ' / 20</div>' :
          '<div class="bar"><button class="btn" id="bCheck">' + L(['Тексеру', 'Проверить']) + '</button><button class="btn ghost" id="bHint">💡 ' + L(['Кеңес (−2)', 'Подсказка (−2)']) + '</button><button class="btn ghost sm" id="bReset">↺</button></div>') +
        '<div id="bMsg">' + (ts.msgs || '') + '</div></div></div></div>';
      box.innerHTML = html;
      $('#bBack', box).onclick = onBack;
      $$('[data-mode]', box).forEach(function (b) { b.onclick = function () { ts.mode = b.dataset.mode; ts.sel = null; draw(); }; });
      var stage = $('#stage', box);
      function fillNode(card, nodeEl) {
        var nid = nodeEl.dataset.n, n = tk.nodes.filter(function (x) { return x.id === nid; })[0];
        if (!n || n.given || ts.solved) return;
        ts.fill[nid] = card.dataset.f; ts.nodeState = {}; draw();
      }
      $$('#pal .card', box).forEach(function (cd) { A.dnd(cd, '.node', fillNode); });
      $$('.node', stage).forEach(function (nd) {
        nd.addEventListener('click', function () {
          if (ts.solved) return;
          if (ts.mode === 'arrow') {
            A.clearSel();
            var nid = nd.dataset.n;
            if (!ts.sel) { ts.sel = nid; draw(); return; }
            if (ts.sel === nid) { ts.sel = null; draw(); return; }
            var exists = ts.edges.some(function (e) { return e.from === ts.sel && e.to === nid; });
            if (!exists) ts.edges.push({ from: ts.sel, to: nid, reag: '', cond: '', eq: '' });
            ts.sel = null; ts.edgeState = {}; draw();
          } else {
            var selc = $('#pal .card.sel', box);
            if (selc) { selc.classList.remove('sel'); A.clearSel(); fillNode(selc, nd); }
            else { var f = ts.fill[nd.dataset.n]; if (f && D.SUBST[f]) A.openCard(f); }
          }
        });
      });
      bindEdgeEditors(box, ts.edges, function () { ts.edgeState = {}; }, function (i) { ts.edges.splice(i, 1); ts.edgeState = {}; draw(); }, function () { draw(); });
      var ck = $('#bCheck', box); if (ck) ck.onclick = check;
      var hn = $('#bHint', box); if (hn) hn.onclick = hint;
      var rs = $('#bReset', box); if (rs) rs.onclick = function () { delete tstate[id]; task(box, id, onBack); };
    }
    function expectedIdx(e) {
      for (var i = 0; i < tk.edges.length; i++) if (tk.edges[i][0] === e.from && tk.edges[i][1] === e.to) return i;
      return -1;
    }
    function check() {
      ts.checks++;
      var msgs = [], allOk = true;
      ts.nodeState = {};
      tk.nodes.forEach(function (n) {
        if (n.given) return;
        var f = ts.fill[n.id];
        if (!f) { allOk = false; return; }
        ts.nodeState[n.id] = f === n.ans ? 'good' : 'bad';
        if (f !== n.ans) allOk = false;
      });
      var emptyN = tk.nodes.filter(function (n) { return !ts.fill[n.id]; }).length;
      if (emptyN) msgs.push(L(['Бос түйіндер бар: ', 'Есть пустые узлы: ']) + emptyN);
      var bad = tk.nodes.filter(function (n) { return ts.nodeState[n.id] === 'bad'; }).length;
      if (bad) msgs.push(L(['Қате орналасқан карточкалар: ', 'Неверно размещённых карточек: ']) + bad);
      ts.edgeState = {};
      var found = {};
      ts.edges.forEach(function (e, i) {
        var k = expectedIdx(e);
        if (k < 0) { ts.edgeState[i] = 'bad'; allOk = false; msgs.push(NUM[i] + ' ' + L(['Бұл бағыттауыш шежіреде жоқ (бағытын тексер).', 'Такой стрелки нет в шежире (проверь направление).'])); return; }
        found[k] = 1;
        var ex = tk.edges[k], errs = [];
        if (ex[2].indexOf(e.reag) < 0) errs.push(L(['реагент', 'реагент']));
        if (ex[3].indexOf(e.cond || '') < 0) errs.push(L(['шарт', 'условие']));
        var c = C.checkEquation(e.eq, ex[4]);
        if (!c.ok) errs.push(L(['теңдеу', 'уравнение']) + ': ' + G.eqMsg(c));
        ts.edgeState[i] = errs.length ? 'bad' : 'good';
        if (errs.length) { allOk = false; msgs.push(NUM[i] + ' ' + errs.join('; ')); }
      });
      var miss = tk.edges.length - Object.keys(found).length;
      if (miss > 0) { allOk = false; msgs.push(L(['Жетіспейтін бағыттауыштар: ', 'Не хватает стрелок: ']) + miss); }
      if (allOk) {
        ts.solved = true;
        var score = Math.max(8, 20 - ts.hints * 2 - Math.min(6, ts.checks - 1));
        var prev = A.S.chains[id];
        A.S.chains[id] = { done: true, score: Math.max(score, prev && prev.score ? prev.score : 0) };
        A.save(); A.refresh();
        ts.msgs = '';
        draw(true);
        A.toast(L(['Жарайсың! Шежіре ағашы жанданды!', 'Молодец! Дерево шежире ожило!']));
      } else {
        ts.msgs = '<div class="fb no">' + msgs.map(esc).join('<br>') + '</div>';
        draw();
      }
    }
    function hint() {
      var L2 = L, msg = '';
      for (var i = 0; i < tk.nodes.length; i++) {
        var n = tk.nodes[i];
        if (!n.given && ts.fill[n.id] !== n.ans) { ts.fill[n.id] = n.ans; msg = L2(['Түйін толтырылды: ', 'Заполнен узел: ']) + C.fmt(n.ans) + (n.label ? ' (' + n.label + ')' : ''); break; }
      }
      if (!msg) for (var k = 0; k < tk.edges.length; k++) {
        var ex = tk.edges[k];
        var j = -1; ts.edges.forEach(function (e, q) { if (e.from === ex[0] && e.to === ex[1]) j = q; });
        if (j < 0) { ts.edges.push({ from: ex[0], to: ex[1], reag: '', cond: '', eq: '' }); msg = L2(['Бағыттауыш қосылды: ', 'Добавлена стрелка: ']) + C.fmt(ts.fill[ex[0]] || '?') + ' → ' + C.fmt(ts.fill[ex[1]] || '?'); break; }
        var e = ts.edges[j];
        if (ex[2].indexOf(e.reag) < 0 || ex[3].indexOf(e.cond || '') < 0) { e.reag = ex[2][0]; e.cond = ex[3][0]; msg = NUM[j] + ' ' + L2(['реагент пен шарт қойылды', 'выставлены реагент и условие']); break; }
        if (!C.checkEquation(e.eq, ex[4]).ok) {
          var p = C.parseEquation(ex[4][0]);
          msg = NUM[j] + ' ' + L2(['Теңдеудің қаңқасы (коэффициенттерін өзің қой): ', 'Схема уравнения (коэффициенты расставь сам): ']) + p.left.map(function (t) { return C.fmt(t.f); }).join(' + ') + ' → ' + p.right.map(function (t) { return C.fmt(t.f); }).join(' + ');
          break;
        }
      }
      if (!msg) { A.toast(L2(['Бәрі дайын — «Тексеру» бас!', 'Всё готово — нажми «Проверить»!'])); return; }
      ts.hints++; ts.nodeState = {}; ts.edgeState = {};
      ts.msgs = '<div class="fb info">💡 ' + esc(msg) + '</div>';
      draw();
    }
    draw();
  }

  function edgeEditor(e, i, state, locked) {
    var L = A.L, fs = tstateNodeF(e);
    return '<div class="edge-ed' + (state === 'good' ? ' ok' : state === 'bad' ? ' no' : '') + '" data-ei="' + i + '"><div class="hd">' + NUM[i] + ' ' + fs + (locked ? '' : ' <button class="btn ghost sm" data-del="' + i + '" style="float:right;padding:2px 8px">✖</button>') + '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px"><select data-rg="' + i + '"' + (locked ? ' disabled' : '') + '>' + reagOpts(e.reag) + '</select><select data-cd="' + i + '"' + (locked ? ' disabled' : '') + '>' + condOpts(e.cond || '') + '</select></div>' +
      '<input class="eqin" data-eq="' + i + '" value="' + esc(e.eq || '') + '" placeholder="' + esc(L(['теңдеу: 2Ca + O2 = 2CaO', 'уравнение: 2Ca + O2 = 2CaO'])) + '"' + (locked ? ' disabled' : '') + ' autocomplete="off" autocapitalize="off" spellcheck="false"><div class="preview" data-pv="' + i + '">' + (e.eq ? C.fmtEq(e.eq) : '') + '</div>' + (e.msg ? '<div class="muted">' + esc(e.msg) + '</div>' : '') + '</div>';
  }
  var labelCtx = null;
  function tstateNodeF(e) { return labelCtx ? labelCtx(e) : ''; }
  function bindEdgeEditors(box, edges, onChange, onDel, redraw) {
    var $$ = A.$$;
    $$('[data-rg]', box).forEach(function (s) { s.onchange = function () { edges[+s.dataset.rg].reag = s.value; onChange(); }; });
    $$('[data-cd]', box).forEach(function (s) { s.onchange = function () { edges[+s.dataset.cd].cond = s.value; onChange(); }; });
    $$('[data-eq]', box).forEach(function (inp) {
      inp.oninput = function () { var i = +inp.dataset.eq; edges[i].eq = inp.value; A.$('[data-pv="' + i + '"]', box).innerHTML = C.fmtEq(inp.value); onChange(i, true); };
    });
    $$('[data-del]', box).forEach(function (b) { b.onclick = function () { onDel(+b.dataset.del); }; });
  }

  /* ---------- Өз шежірем (7-қадам) ---------- */
  var ownUI = { mode: 'move', sel: null };
  var SPOTS = [[500, 560], [280, 430], [720, 430], [500, 300], [250, 170], [750, 170], [500, 60], [130, 300], [870, 300], [130, 560], [870, 560], [250, 60], [750, 60]];
  function validateOwn(e) {
    var o = A.S.own, a = o.nodes.filter(function (n) { return n.id === e.from; })[0], b = o.nodes.filter(function (n) { return n.id === e.to; })[0];
    e.valid = false; e.msg = '';
    if (!a || !b) return;
    if (!e.eq) return;
    var c = C.checkEquation(e.eq, null);
    if (!c.ok) { e.msg = G.eqMsg(c); return; }
    var left = c.eq.left.map(function (t) { return t.f; }), right = c.eq.right.map(function (t) { return t.f; });
    if (left.indexOf(C.normFormula(a.f)) < 0) { e.msg = A.L(['Сол жақта бастапқы зат болуы керек: ', 'Слева должно быть исходное вещество: ']) + C.fmt(a.f); return; }
    if (right.indexOf(C.normFormula(b.f)) < 0) { e.msg = A.L(['Оң жақта өнім болуы керек: ', 'Справа должен быть продукт: ']) + C.fmt(b.f); return; }
    if (e.reag && e.reag !== '—' && left.indexOf(e.reag) < 0) { e.msg = A.L(['Таңдалған реагент теңдеуде жоқ.', 'Выбранного реагента нет в уравнении.']); return; }
    e.valid = true; e.msg = '✔ ' + A.L(['Теңдеу дұрыс және теңестірілген', 'Уравнение верно и уравнено']);
  }
  function ownNodes() {
    return A.S.own.nodes.map(function (n) { return { id: n.id, x: n.x, y: n.y, f: n.f, name: D.nameOf(n.f, A.li()), given: true }; });
  }
  function ownEdges() {
    return A.S.own.edges.map(function (e) { return { from: e.from, to: e.to, alive: e.valid, state: e.valid ? 'good' : (e.eq ? 'bad' : null), reagLabel: e.reag && e.reag !== '—' ? '+' + C.fmt(e.reag) : (e.cond === 't' ? 't°' : '') }; });
  }
  function ownSVG() { return stageSVG(ownNodes(), ownEdges(), { title: A.S.own.title || '' }); }

  function own(box) {
    var L = A.L, $ = A.$, $$ = A.$$, o = A.S.own;
    var stt = A.ownStatus();
    labelCtx = function (e) {
      var a = o.nodes.filter(function (n) { return n.id === e.from; })[0], b = o.nodes.filter(function (n) { return n.id === e.to; })[0];
      return esc(C.fmt(a ? a.f : '?')) + ' → ' + esc(C.fmt(b ? b.f : '?'));
    };
    var all = D.LIST.map(function (s) { return s.f; }).concat(Object.keys(D.EXTRA).filter(function (f) { return !C.parseFormula(f).error; }));
    var html = '<div class="say"><div class="ava">' + G.ORN.ELDER + '</div><p>' + L(['Енді өз шежіреңді құр! Бір элементті «ата» етіп ал, оның ұрпақтарын қос, бағыттауышпен жалға және әр байланысты теңдеумен дәлелде. Бұл — сенің цифрлық өнімің: оны сурет ретінде сақтап, есепке қос.', 'Теперь создай своё шежире! Возьми элемент как «предка», добавь его потомков, соедини стрелками и подтверди каждую связь уравнением. Это твой цифровой продукт: сохрани его как изображение и добавь в отчёт.']) + '</p></div>' +
      '<div class="builder"><div><div class="bar" style="margin:0 0 8px"><input id="oTitle" class="eqin" style="flex:1;min-width:200px" placeholder="' + esc(L(['Шежіренің атауы, мысалы: «Кальций әулеті»', 'Название, например: «Род кальция»'])) + '" value="' + esc(o.title || '') + '"></div>' +
      '<div class="bar" style="margin:0 0 8px"><input id="oAdd" class="eqin" style="flex:1;min-width:160px" list="oList" placeholder="' + esc(L(['Формула: Ca, CaO, Ca(OH)2 ...', 'Формула: Ca, CaO, Ca(OH)2 ...'])) + '" autocomplete="off" autocapitalize="off" spellcheck="false"><datalist id="oList">' + all.map(function (f) { return '<option value="' + esc(f) + '">' + esc(C.fmt(f) + ' — ' + D.nameOf(f, A.li())) + '</option>'; }).join('') + '</datalist><button class="btn" id="oAddB">＋ ' + L(['Түйін қосу', 'Добавить узел']) + '</button></div>' +
      '<div class="stage" id="oStage"><div class="tool"><button class="btn ghost sm' + (ownUI.mode === 'move' ? ' on' : '') + '" data-om="move">✥ ' + L(['Жылжыту', 'Перемещение']) + '</button><button class="btn ghost sm' + (ownUI.mode === 'arrow' ? ' on' : '') + '" data-om="arrow">➜ ' + L(['Бағыттауыш', 'Стрелка']) + '</button><button class="btn ghost sm' + (ownUI.mode === 'del' ? ' on' : '') + '" data-om="del">🗑 ' + L(['Өшіру', 'Удалить']) + '</button></div>' +
      stageSVG(ownNodes().map(function (n) { n.given = true; return n; }), ownEdges(), { selNode: ownUI.sel }) + '</div></div>' +
      '<div><div class="panel" style="padding:12px"><h3>' + L(['Байланыстар', 'Связи']) + '</h3>' +
      (o.edges.length ? o.edges.map(function (e, i) { return edgeEditor(e, i, e.valid ? 'good' : (e.eq ? 'bad' : null), false); }).join('') : '<p class="muted">' + L(['Түйіндерді қосып, «➜ Бағыттауыш» режимінде жалға.', 'Добавь узлы и соедини их в режиме «➜ Стрелка».']) + '</p>') +
      '<div class="fb ' + (stt.done ? 'ok' : 'info') + '">' + L(['Талаптар: ', 'Требования: ']) + '<br>' + (o.nodes.length >= 4 ? '✔' : '○') + ' ' + L(['кемінде 4 зат', 'не менее 4 веществ']) + ' (' + o.nodes.length + ')<br>' + (stt.valid >= 3 ? '✔' : '○') + ' ' + L(['кемінде 3 дұрыс теңдеу', 'не менее 3 верных уравнений']) + ' (' + stt.valid + ')<br>' + (o.title ? '✔' : '○') + ' ' + L(['атауы', 'название']) + '<br>' + (o.exported ? '✔' : '○') + ' ' + L(['сурет/есеп ретінде сақталды', 'сохранено как изображение/отчёт']) + '</div>' +
      '<div class="bar"><button class="btn gold" id="oPng">🖼 ' + L(['Сурет (PNG)', 'Изображение (PNG)']) + '</button><button class="btn" id="oPrint">🖨 ' + L(['Есеп', 'Отчёт']) + '</button></div></div></div></div>';
    box.innerHTML = html;
    $('#oTitle', box).onchange = function () { o.title = this.value.trim(); A.save(); A.refresh(); own(box); };
    function addNode() {
      var f = C.normFormula($('#oAdd', box).value.trim());
      if (!f) return;
      var p = C.parseFormula(f);
      if (p.error) { A.toast(L(['Формула қате: ', 'Ошибка в формуле: ']) + f); return; }
      if (o.nodes.length >= 12) { A.toast(L(['Ең көбі 12 түйін.', 'Не более 12 узлов.'])); return; }
      var spot = SPOTS.filter(function (s) { return !o.nodes.some(function (n) { return Math.hypot(n.x - s[0], n.y - s[1]) < 60; }); })[0] || [500, 320];
      o.nodes.push({ id: 'n' + Date.now().toString(36) + Math.floor(Math.random() * 99), f: f, x: spot[0], y: spot[1] });
      A.save(); A.refresh(); own(box);
    }
    $('#oAddB', box).onclick = addNode;
    $('#oAdd', box).onkeydown = function (e) { if (e.key === 'Enter') addNode(); };
    $$('[data-om]', box).forEach(function (b) { b.onclick = function () { ownUI.mode = b.dataset.om; ownUI.sel = null; own(box); }; });
    var svg = A.$('#oStage svg', box);
    $$('.node', svg).forEach(function (nd) {
      var nid = nd.dataset.n;
      nd.addEventListener('pointerdown', function (ev) {
        if (ownUI.mode !== 'move') return;
        ev.preventDefault();
        var n = o.nodes.filter(function (x) { return x.id === nid; })[0];
        var pt = svg.createSVGPoint();
        function toSvg(e2) { pt.x = e2.clientX; pt.y = e2.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); }
        var start = toSvg(ev), ox = n.x, oy = n.y, moved = false;
        function mv(e2) { var q = toSvg(e2); n.x = Math.max(90, Math.min(910, ox + q.x - start.x)); n.y = Math.max(50, Math.min(600, oy + q.y - start.y)); nd.setAttribute('transform', 'translate(' + n.x + ' ' + n.y + ')'); moved = true; }
        function up() { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); if (moved) { A.save(); own(box); } else if (D.SUBST[n.f]) A.openCard(n.f); }
        addEventListener('pointermove', mv); addEventListener('pointerup', up);
      });
      nd.addEventListener('click', function () {
        if (ownUI.mode === 'arrow') {
          if (!ownUI.sel) { ownUI.sel = nid; own(box); return; }
          if (ownUI.sel !== nid && !o.edges.some(function (e) { return e.from === ownUI.sel && e.to === nid; })) o.edges.push({ from: ownUI.sel, to: nid, reag: '', cond: '', eq: '', valid: false });
          ownUI.sel = null; A.save(); own(box);
        } else if (ownUI.mode === 'del') {
          o.nodes = o.nodes.filter(function (x) { return x.id !== nid; });
          o.edges = o.edges.filter(function (e) { return e.from !== nid && e.to !== nid; });
          A.save(); A.refresh(); own(box);
        }
      });
    });
    var tmo = null;
    bindEdgeEditors(box, o.edges, function (i, typing) {
      o.edges.forEach(validateOwn); A.save();
      clearTimeout(tmo);
      tmo = setTimeout(function () { A.refresh(); own(box); var inp = i != null ? A.$('[data-eq="' + i + '"]', box) : null; if (inp && typing) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } }, typing ? 900 : 10);
    }, function (i) { o.edges.splice(i, 1); A.save(); A.refresh(); own(box); });
    $('#oPng', box).onclick = function () { exportPNG(function () { own(box); }); };
    $('#oPrint', box).onclick = function () { A.printReport(); setTimeout(function () { own(box); }, 500); };
  }

  function exportPNG(cb) {
    var o = A.S.own;
    if (!o.nodes.length) { A.toast(A.L(['Алдымен «Менің шежірем» бөлімінде шежіре құр.', 'Сначала создай шежире в разделе «Моё шежире».'])); return; }
    var svg = ownSVG().replace('<svg ', '<svg width="2000" height="1280" ');
    svg = svg.replace('</defs>', '</defs><rect width="1000" height="640" fill="#f8efd8"/>');
    var sig = (A.S.name ? A.S.name + (A.S.klass ? ', ' + A.S.klass : '') + ' · ' : '') + 'ChemDNA: қазақ шежіресі';
    svg = svg.replace('</svg>', '<text x="990" y="630" text-anchor="end" font-size="13" fill="#7a4a24">' + esc(sig) + '</text></svg>');
    var img = new Image();
    var url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    img.onload = function () {
      var cv = document.createElement('canvas'); cv.width = 2000; cv.height = 1280;
      var ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0);
      cv.toBlob(function (blob) {
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
        a.download = 'chemdna-shezhire' + (A.S.name ? '-' + A.S.name.replace(/[^\wа-яәғқңөұүһі]+/gi, '_') : '') + '.png';
        document.body.appendChild(a); a.click(); a.remove();
        o.exported = true; A.save(); A.refresh();
        A.toast(A.L(['Шежіре сурет ретінде сақталды!', 'Шежире сохранено как изображение!']));
        if (cb) cb();
      });
    };
    img.onerror = function () { A.toast('PNG error'); };
    img.src = url;
  }

  /* тапсырма редакторындағы тақырып жолы үшін */
  var origTask = task;
  task = function (box, id, onBack) {
    var tk = D.CHAINS.filter(function (c) { return c.id === id; })[0];
    labelCtx = function (e) {
      var ts = tstate[id] || { fill: {} };
      var fa = ts.fill[e.from], fb = ts.fill[e.to];
      var la = tk.nodes.filter(function (n) { return n.id === e.from; })[0], lb = tk.nodes.filter(function (n) { return n.id === e.to; })[0];
      return esc(fa ? C.fmt(fa) : (la && la.label) || '?') + ' → ' + esc(fb ? C.fmt(fb) : (lb && lb.label) || '?');
    };
    origTask(box, id, onBack);
  };

  G.Builder = { task: function (b, i, cb) { return task(b, i, cb); }, own: own, ownSVG: ownSVG, exportPNG: exportPNG, stageSVG: stageSVG };
})(window);
