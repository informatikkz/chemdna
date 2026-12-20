/* ChemDNA — негізгі қолданба: күй, навигация, юрталар, Жеті қадам, бағалау */
(function (G) {
  'use strict';
  var D = G.DATA, C = G.Chem;
  var KEY = 'chemdna_kz_v1';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = C.esc;

  /* ---------- Күй ---------- */
  function fresh() {
    return { lang: 'kk', name: '', klass: '', started: false, introRead: false, visited: {},
      quiz: {}, sort: {}, links: null, research: { exps: [], table: {}, conclusion: '', concScore: 0, concDone: false },
      chains: {}, own: { title: '', nodes: [], edges: [], exported: false }, awarded: [], hintsUsed: 0, created: Date.now() };
  }
  var S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch (e) { S = fresh(); }
  var base = fresh();
  for (var k in base) if (S[k] === undefined) S[k] = base[k];
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
  function li() { return S.lang === 'ru' ? 1 : 0; }
  function L(x) { if (x == null) return ''; if (typeof x === 'string') return x; return x[li()] != null ? x[li()] : x[0]; }

  var App = G.App = { S: S, save: save, L: L, li: li, $: $, $$: $$ };

  /* ---------- Хабарлама ---------- */
  function toast(msg, ms) {
    var d = document.createElement('div'); d.textContent = msg;
    $('#toast').appendChild(d);
    setTimeout(function () { d.remove(); }, ms || 2600);
  }
  App.toast = toast;

  /* ---------- Ақсақал ---------- */
  var elderQueue = null;
  function elderSay(text, opts) {
    opts = opts || {};
    var el = $('#elder'); el.classList.remove('min', 'hidden');
    var b = $('.bubble', el);
    var nav = '';
    if (opts.next) nav += '<button class="btn sm" data-e="next">' + L(opts.nextText || ['Әрі қарай ›', 'Далее ›']) + '</button>';
    if (opts.extra) nav += opts.extra;
    b.innerHTML = '<button class="x" data-e="close" aria-label="close">×</button><b class="nm">' + L(['Шежіреші ата', 'Аксакал-шежиреши']) + '</b>' + text + (nav ? '<div class="nav">' + nav + '</div>' : '');
    elderQueue = opts;
  }
  App.elderSay = elderSay;
  function elderHint() {
    var st = stepStatus(), cur = st.findIndex(function (s) { return !s.done; });
    if (cur < 0) return elderSay(L(['Жарайсың, Асылбек! Жеті қадамның бәрінен өттің — шаңырағымыз биікте! Есебіңді Шежіре ордасынан ала аласың.', 'Молодец, Асылбек! Ты прошёл все семь шагов — наш шанырак поднят! Отчёт можно получить в Орде шежире.']));
    var s = D.STEPS[cur];
    var where = [
      ['Мені тыңдап болған соң, кіріспе сынақтан өт.', 'Выслушай меня и пройди вводный тест.'],
      ['Бес үйге (Жай заттар, Оксидтер, Қышқылдар, Негіздер, Тұздар) кіріп, «Сұрыптау» тапсырмасын орында.', 'Зайди в пять домов (простые вещества, оксиды, кислоты, основания, соли) и выполни «Сортировку».'],
      ['Сол бес үйдегі «Сынақ» бөлімінен өт.', 'Пройди «Тест» в тех же пяти домах.'],
      ['Шежіре ордасына кіріп, «Туыстық байланыстар» тапсырмасын орында.', 'Зайди в Орду шежире и выполни «Родственные связи».'],
      ['Химиялық зертханаға бар: зерттеу режимінде 5 тәжірибе жасап, қорытынды жаз.', 'Иди в химическую лабораторию: проведи 5 опытов в исследовательском режиме и сформулируй вывод.'],
      ['Шежіре ордасындағы конструкторда 4 генетикалық қатар құр (біреуі X/Y-пен).', 'Построй 4 генетических ряда в конструкторе Орды шежире (один — с X/Y).'],
      ['Шежіре ордасында «Менің шежірем» бөлімінде өз шежіреңді құрып, сақта.', 'В Орде шежире в разделе «Моё шежире» создай и сохрани своё шежире.']
    ][cur];
    elderSay('<b>' + L(['Қадам ', 'Шаг ']) + (cur + 1) + ' — ' + L(s.name) + '.</b> ' + L(where), cur === 0 && !S.introRead ? { next: 1, nextText: ['Тыңдау', 'Слушать'], intro: 1 } : (cur === 0 ? { extra: '<button class="btn sm gold" data-e="quiz">' + L(['Кіріспе сынақ', 'Вводный тест']) + '</button>' } : {}));
  }
  var introIdx = 0;
  function introStep() {
    var line = D.INTRO[introIdx];
    if (!line) {
      S.introRead = true; save();
      elderSay(L(['Ал енді білгеніңді тексерейік!', 'А теперь проверим, что ты запомнил!']), { extra: '<button class="btn sm gold" data-e="quiz">' + L(['Кіріспе сынақ', 'Вводный тест']) + '</button>' });
      return;
    }
    elderSay(L(line), { next: 1, intro: 1 });
    introIdx++;
  }

  /* ---------- Қадамдар және ұпай ---------- */
  function quizScore(k) { return S.quiz[k] ? S.quiz[k].best * 5 : 0; }
  var CLS5 = ['simple', 'oxide', 'acid', 'base', 'salt'];
  function stepStatus() {
    var r = [];
    // 1
    r.push({ pts: quizScore('intro'), done: !!(S.quiz.intro && S.introRead) });
    // 2
    var p2 = 0, d2 = 0;
    CLS5.forEach(function (c) { var s = S.sort[c]; if (s && s.done) { d2++; p2 += Math.round(12 * s.first); } });
    r.push({ pts: p2, done: d2 === 5, part: d2 / 5 });
    // 3
    var p3 = 0, d3 = 0;
    CLS5.forEach(function (c) { if (S.quiz[c]) { d3++; p3 += quizScore(c); } });
    r.push({ pts: p3, done: d3 === 5, part: d3 / 5 });
    // 4
    r.push({ pts: S.links ? S.links.score * 3 : 0, done: !!S.links });
    // 5
    var ex = S.research.exps.map(function (e) { return e.score; }).sort(function (a, b) { return b - a; }).slice(0, 5);
    var p5 = ex.reduce(function (a, b) { return a + b; }, 0) + (S.research.concScore || 0);
    r.push({ pts: p5, done: S.research.exps.length >= 5 && S.research.concDone, part: Math.min(1, S.research.exps.length / 5) });
    // 6
    var ch = Object.keys(S.chains).filter(function (k) { return S.chains[k].done; });
    var sc = ch.map(function (k) { return S.chains[k].score; }).sort(function (a, b) { return b - a; }).slice(0, 4);
    var xy = ch.some(function (k) { var t = D.CHAINS.filter(function (c) { return c.id === k; })[0]; return t && t.xy; });
    r.push({ pts: sc.reduce(function (a, b) { return a + b; }, 0), done: ch.length >= 4 && xy, part: Math.min(1, ch.length / 4) });
    // 7
    var own = ownStatus();
    r.push({ pts: own.score, done: own.done, part: own.part });
    return r;
  }
  App.stepStatus = stepStatus;
  function ownStatus() {
    var o = S.own, valid = (o.edges || []).filter(function (e) { return e.valid; }).length;
    var score = Math.min(10, (o.nodes || []).length * 2) + Math.min(15, valid * 5) + (o.title ? 2 : 0) + (o.exported ? 3 : 0);
    var done = (o.nodes || []).length >= 4 && valid >= 3 && !!o.title && o.exported;
    return { score: done ? 30 : Math.min(score, 29), done: done, valid: valid, part: Math.min(1, valid / 3) };
  }
  App.ownStatus = ownStatus;
  function totalPts() { return stepStatus().reduce(function (a, s) { return a + s.pts; }, 0); }
  function maxPts() { return D.STEPS.reduce(function (a, s) { return a + s.max; }, 0); }

  function refresh() {
    var st = stepStatus();
    // ою-өрнектерді ретімен беру
    var newly = null;
    for (var i = 0; i < 7; i++) {
      if (S.awarded.indexOf(i) >= 0) continue;
      if (st[i].done && (i === 0 || S.awarded.indexOf(i - 1) >= 0)) { S.awarded.push(i); newly = i; }
      else break;
    }
    save();
    renderHud(st);
    if (newly !== null) celebrate(newly);
    if (App.onRefresh) App.onRefresh();
  }
  App.refresh = refresh;

  function renderHud(st) {
    st = st || stepStatus();
    var cur = st.findIndex(function (s) { return !s.done; });
    $('#stepsMini').innerHTML = D.STEPS.map(function (s, i) {
      return '<div class="orn' + (S.awarded.indexOf(i) >= 0 ? ' on' : '') + (i === cur ? ' cur' : '') + '" title="' + esc((i + 1) + '. ' + L(s.name) + ' — ' + L(s.orn)) + '" data-step="' + i + '">' + G.ORN.svg(i, '#f6dc8c', 9) + '</div>';
    }).join('');
    $('#pts').textContent = totalPts() + ' / ' + maxPts();
    $$('.lang button').forEach(function (b) { b.classList.toggle('on', b.dataset.l === S.lang); });
    $$('[data-t]').forEach(function (el) { var v = UI[el.dataset.t]; if (v) el.textContent = L(v); });
    $$('[data-tp]').forEach(function (el) { var v = UI[el.dataset.tp]; if (v) el.placeholder = L(v); });
    renderLabels();
  }

  function celebrate(i) {
    var s = D.STEPS[i];
    var on = D.STEPS.map(function (x, k) { return S.awarded.indexOf(k) >= 0; });
    var all = on.every(Boolean);
    var d = document.createElement('div'); d.id = 'celebrate';
    d.innerHTML = '<div class="cb"><div class="muted">' + L(['Қадам', 'Шаг']) + ' ' + (i + 1) + ' — ' + esc(L(s.name)) + '</div>' +
      '<svg class="orn" viewBox="0 0 100 100">' + G.ORN.svg(i, '#d6a62a', 8).replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</svg>' +
      '<h2 style="margin:4px 0;color:#7a4a24">' + esc(L(s.orn)) + '</h2>' +
      '<p>' + L(['Жаңа ою-өрнек шаңыраққа орнықты!', 'Новый орнамент занял место в шаныраке!']) + '</p>' +
      '<div style="max-width:220px;margin:0 auto">' + G.ORN.shanyrak(on) + '</div>' +
      (all ? '<h3 style="color:#0e6f68">' + L(['Шаңырақ көтерілді! Жеті қадамның бәрі өтті!', 'Шанырак поднят! Все семь шагов пройдены!']) + '</h3>' : '') +
      '<button class="btn gold" style="margin-top:10px">' + L(['Рахмет!', 'Спасибо!']) + '</button></div>';
    document.body.appendChild(d);
    $('button', d).onclick = function () { d.remove(); };
  }

  /* ---------- Интерфейс мәтіндері ---------- */
  var UI = {
    steps: ['Жеті қадам', 'Жеті қадам'], report: ['Есеп', 'Отчёт'], help: ['Ақсақал', 'Аксакал'],
    back: ['‹ Ауылға', '‹ В аул'], tree: ['Шежіре ағашы', 'Дерево шежире'], sort: ['Сұрыптау', 'Сортировка'], quiz: ['Сынақ', 'Тест'],
    check: ['Тексеру', 'Проверить'], hint: ['Кеңес', 'Подсказка'], reset: ['Қайта бастау', 'Начать заново']
  };
  App.UI = UI;

  /* ---------- Карточкалар ---------- */
  function cardHTML(f, extraCls) {
    var s = D.SUBST[f];
    return '<div class="card c-' + (s ? s.cls : 'x') + (extraCls ? ' ' + extraCls : '') + '" data-f="' + esc(f) + '"><div class="f">' + esc(C.fmt(f)) + '</div><div class="n">' + esc(D.nameOf(f, li())) + '</div></div>';
  }
  App.cardHTML = cardHTML;
  function tag(cls, br) {
    var c = D.CLASSES[cls], col = { simple: '#3aa6a0', oxide: '#d9822b', acid: '#c0392b', base: '#2e6fd0', salt: '#8e44ad' }[cls];
    return '<span class="tag" style="background:' + col + '">' + esc(L(c.name)) + '</span> <span class="tag" style="background:#7a4a24">' + esc(L(c.branches[br])) + '</span>';
  }
  function lineage(s) {
    var M = [['Металл (ата)', 'Металл (предок)'], ['Негіздік оксид (бала)', 'Основный оксид (сын)'], ['Негіз (немере)', 'Основание (внук)'], ['Тұз (шөбере — құда)', 'Соль (правнук — сват)']];
    var N = [['Бейметалл (ата)', 'Неметалл (предок)'], ['Қышқылдық оксид (бала)', 'Кислотный оксид (сын)'], ['Қышқыл (немере)', 'Кислота (внук)'], ['Тұз (шөбере — құда)', 'Соль (правнук — сват)']];
    var line = null, pos = -1;
    if (s.cls === 'simple') { line = s.br === 'metal' ? M : N; pos = 0; }
    else if (s.cls === 'oxide' && s.br === 'basic') { line = M; pos = 1; }
    else if (s.cls === 'oxide' && s.br === 'acidic') { line = N; pos = 1; }
    else if (s.cls === 'base' && s.br !== 'amph') { line = M; pos = 2; }
    else if (s.cls === 'acid') { line = N; pos = 2; }
    else if (s.cls === 'salt') { line = M; pos = 3; }
    if (s.cls === 'oxide' && s.br === 'nsf') return '<div class="lineage"><span class="me">' + L(['Тұз түзбейтін оксид — ұрпақ (тұз) бермейтін тармақ: шежіре осында тоқтайды.', 'Несолеобразующий оксид — ветвь без потомства (солей): шежире здесь обрывается.']) + '</span></div>';
    if (s.br === 'amph') return '<div class="lineage"><span>' + L(['Металл', 'Металл']) + '</span>→<span class="me">' + L(['Амфотерлі — екі әулетке де туыс', 'Амфотерный — родня обоим родам']) + '</span>→<span>' + L(['қышқылмен тұз', 'соль с кислотой']) + '</span>+<span>' + L(['сілтімен тұз', 'соль со щёлочью']) + '</span></div>';
    if (s.cls === 'salt') return '<div class="lineage"><span>' + L(M[0]) + '</span>→<span>' + L(M[1]) + '</span>→<span>' + L(M[2]) + '</span>→<span class="me">' + L(['ТҰЗ — құда', 'СОЛЬ — сват']) + '</span>←<span>' + L(N[2]) + '</span>←<span>' + L(N[1]) + '</span>←<span>' + L(N[0]) + '</span></div>';
    if (!line) return '';
    return '<div class="lineage">' + line.map(function (x, i) { return '<span' + (i === pos ? ' class="me"' : '') + '>' + L(x) + '</span>'; }).join('→') + '</div>';
  }
  function openCard(f) {
    var s = D.SUBST[f]; if (!s) return;
    modal(C.fmt(f) + ' — ' + L(s.name),
      '<div class="big-f">' + esc(C.fmt(f)) + '</div><div style="text-align:center">' + tag(s.cls, s.br) + '</div>' +
      '<div class="kv"><div>' + L(['Атауы', 'Название']) + '</div><div>' + esc(L(s.name)) + '</div>' +
      '<div>' + L(['Қасиеттері', 'Свойства']) + '</div><div>' + esc(L(s.prop)) + '</div>' +
      '<div>' + L(['Алынуы', 'Получение']) + '</div><div>' + (s.obt.map(function (e) { return '<div class="eq">' + C.fmtEq(e) + '</div>'; }).join('') || '—') + '</div>' +
      '<div>' + L(['Химиялық қасиеттері', 'Химические свойства']) + '</div><div>' + (s.rx.map(function (e) { return '<div class="eq">' + C.fmtEq(e) + '</div>'; }).join('') || '—') + '</div></div>' +
      '<h4 style="margin:14px 0 2px;color:#7a4a24">' + L(['Шежіредегі орны', 'Место в шежире']) + '</h4>' + lineage(s));
  }
  App.openCard = openCard;
  function modal(title, html, onClose) {
    var d = document.createElement('div'); d.className = 'modal';
    d.innerHTML = '<div class="box"><div class="mh"><h3>' + esc(title) + '</h3><button class="x" aria-label="close">×</button></div><div class="mb">' + html + '</div></div>';
    document.body.appendChild(d);
    function close() { d.remove(); if (onClose) onClose(); }
    $('.x', d).onclick = close;
    d.addEventListener('click', function (e) { if (e.target === d) close(); });
    return d;
  }
  App.modal = modal;

  /* ---------- Drag & Drop (тінтуір, сенсор, интерактивті тақта) ---------- */
  var selCard = null;
  function dnd(card, dropSel, onDrop) {
    card.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      var sx = e.clientX, sy = e.clientY, ghost = null, over = null;
      var rect = card.getBoundingClientRect();
      function move(ev) {
        if (!ghost && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 7) {
          ghost = card.cloneNode(true); ghost.classList.add('dragging');
          ghost.style.width = rect.width + 'px';
          document.body.appendChild(ghost);
          card.style.opacity = '.35';
        }
        if (ghost) {
          ev.preventDefault();
          ghost.style.left = (ev.clientX - rect.width / 2) + 'px';
          ghost.style.top = (ev.clientY - rect.height / 2) + 'px';
          var el = document.elementFromPoint(ev.clientX, ev.clientY);
          var t = el && el.closest(dropSel);
          if (over && over !== t) over.classList.remove('over');
          over = t; if (t) t.classList.add('over');
        }
      }
      function up(ev) {
        removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
        if (ghost) {
          ghost.remove(); card.style.opacity = '';
          card._dragged = true; setTimeout(function () { card._dragged = false; }, 50);
          if (over) { over.classList.remove('over'); onDrop(card, over); }
        }
      }
      addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
    // басу режимі (сенсорлы тақта, пернетақта): таңдау
    card.addEventListener('click', function () {
      if (card._dragged) return;
      if (selCard === card) { card.classList.remove('sel'); selCard = null; }
      else { if (selCard) selCard.classList.remove('sel'); selCard = card; card.classList.add('sel'); }
    });
  }
  function dropTap(zone, onDrop) {
    zone.addEventListener('click', function (e) {
      if (!selCard) return;
      var tc = e.target.closest('.card');
      if (tc && (tc === selCard || tc.classList.contains('sel'))) return;
      var c = selCard; selCard.classList.remove('sel'); selCard = null;
      onDrop(c, zone);
    });
  }
  App.dnd = dnd; App.dropTap = dropTap;
  App.clearSel = function () { if (selCard) selCard.classList.remove('sel'); selCard = null; };

  /* ---------- Сынақ (тест) ---------- */
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  App.shuffle = shuffle;
  function renderQuiz(box, key, onDone) {
    var Q = D.QUIZ[key], answers = {}, order = Q.map(function (q) { return shuffle(q[1].map(function (_, i) { return i; })); });
    function draw() {
      var n = Object.keys(answers).length, correct = 0;
      Object.keys(answers).forEach(function (k) { if (answers[k] === Q[k][2]) correct++; });
      box.innerHTML = Q.map(function (q, qi) {
        var a = answers[qi];
        return '<div class="q"><div class="qt">' + (qi + 1) + '. ' + esc(L(q[0])) + '</div><div class="opts">' +
          order[qi].map(function (oi) {
            var cls = a === undefined ? '' : (oi === q[2] ? 'ok' : (oi === a ? 'no' : ''));
            return '<button data-q="' + qi + '" data-o="' + oi + '" class="' + cls + '"' + (a !== undefined ? ' disabled' : '') + '>' + esc(L(q[1][oi])) + '</button>';
          }).join('') + '</div>' + (a !== undefined ? '<div class="ex">' + (a === q[2] ? '✅ ' : '❌ ') + esc(L(q[3])) + '</div>' : '') + '</div>';
      }).join('') +
        (n === Q.length ? '<div class="fb ' + (correct === Q.length ? 'ok' : 'info') + '">' + L(['Нәтиже: ', 'Результат: ']) + correct + ' / ' + Q.length + ' (' + correct * 5 + ' ' + L(['ұпай', 'баллов']) + ')' +
          '</div><div class="bar"><button class="btn ghost sm" data-re="1">' + L(['Қайта тапсыру (ең жақсы нәтиже сақталады)', 'Пересдать (сохраняется лучший результат)']) + '</button></div>' : '');
      $$('button[data-q]', box).forEach(function (b) {
        b.onclick = function () {
          answers[b.dataset.q] = +b.dataset.o;
          if (Object.keys(answers).length === Q.length) {
            var c = 0; Object.keys(answers).forEach(function (k) { if (answers[k] === Q[k][2]) c++; });
            var prev = S.quiz[key]; S.quiz[key] = { best: Math.max(prev ? prev.best : 0, c), last: c, n: Q.length, tries: (prev ? prev.tries : 0) + 1 };
            save(); refresh(); if (onDone) onDone(c);
          }
          draw();
        };
      });
      var re = $('[data-re]', box); if (re) re.onclick = function () { answers = {}; order = Q.map(function (q) { return shuffle(q[1].map(function (_, i) { return i; })); }); draw(); };
    }
    draw();
  }
  App.renderQuiz = renderQuiz;
  function introQuizModal() {
    var m = modal(L(['Қадам 1 — Танысу: кіріспе сынақ', 'Шаг 1 — Знакомство: вводный тест']), '<div class="say"><div class="ava">' + G.ORN.ELDER + '</div><p>' + L(['Шежіре мен генетикалық байланыс туралы не білдің? Тексеріп көрейік.', 'Что ты узнал о шежире и генетической связи? Давай проверим.']) + '</p></div><div id="qz"></div>');
    renderQuiz($('#qz', m), 'intro', function () { });
  }
  App.introQuizModal = introQuizModal;

  /* ---------- Юрта іші ---------- */
  var cur = null, curTab = null;
  function openYurt(id, tab) {
    var y = D.YURTS.filter(function (x) { return x.id === id; })[0];
    cur = y; curTab = tab || null;
    S.visited[id] = 1; save();
    if (G.World.ok) G.World.pause(true);
    $('#interior').classList.remove('hidden');
    $('#elder').classList.add('hidden');
    $('#inTitle').textContent = L(y.name);
    $('#inBand').style.backgroundImage = 'url(' + G.ORN.bandURL(y.color, '#f6dc8c', '#fff') + ')';
    drawInterior();
  }
  App.openYurt = openYurt;
  function closeYurt() {
    $('#interior').classList.add('hidden');
    cur = null; App.onRefresh = null;
    if (G.World.ok) G.World.pause(false);
    App.clearSel();
    elderHint();
  }
  function drawInterior() {
    var y = cur, body = $('#inBody');
    App.onRefresh = null;
    var say = '<div class="say"><div class="ava">' + G.ORN.ELDER + '</div><p><b>' + L(['Шежіреші ата: ', 'Аксакал: ']) + '</b>' + esc(L(y.say)) + '</p></div>';
    if (y.cls) {
      var tabs = [['tree', UI.tree], ['sort', UI.sort], ['quiz', UI.quiz]];
      curTab = curTab || 'tree';
      var sDone = S.sort[y.cls] && S.sort[y.cls].done, qDone = !!S.quiz[y.cls];
      body.innerHTML = '<div class="wrap">' + say + '<div class="tabs">' + tabs.map(function (t) {
        var ok = (t[0] === 'sort' && sDone) || (t[0] === 'quiz' && qDone);
        return '<button data-tab="' + t[0] + '" class="' + (curTab === t[0] ? 'on' : '') + '">' + L(t[1]) + (ok ? ' <span class="ok">✔</span>' : '') + '</button>';
      }).join('') + '</div><div id="tabBody"></div></div>';
      $$('[data-tab]', body).forEach(function (b) { b.onclick = function () { curTab = b.dataset.tab; drawInterior(); }; });
      var tb = $('#tabBody');
      if (curTab === 'tree') drawClassTree(tb, y.cls);
      else if (curTab === 'sort') drawSort(tb, y.cls);
      else { tb.innerHTML = '<div class="panel"><h3>' + L(['Қасиеттер сынағы', 'Тест на свойства']) + ' — ' + esc(L(D.CLASSES[y.cls].name)) + '</h3><p class="muted">' + L(['Әр дұрыс жауап — 5 ұпай. Бұл — Жеті қадамның 3-қадамы.', 'Каждый верный ответ — 5 баллов. Это шаг 3 Жеті қадам.']) + '</p><div id="qz"></div></div>'; renderQuiz($('#qz', tb), y.cls); }
    } else if (y.id === 'lab') {
      body.innerHTML = '<div class="wrap">' + say + '<div id="labRoot"></div></div>';
      G.LabUI.render($('#labRoot'));
    } else if (y.id === 'orda') {
      drawOrda(body, say);
    }
    body.scrollTop = 0;
  }
  App.redraw = function () { if (cur) drawInterior(); };

  function drawClassTree(box, cls) {
    var c = D.CLASSES[cls];
    var html = '<div class="panel"><h3>' + L(['Әулет шежіресі', 'Шежире рода']) + '</h3><p class="muted">' + L(['Карточканы бас — заттың формуласы, атауы, қасиеттері, алынуы және реакциялары ашылады.', 'Нажми на карточку — откроются формула, название, свойства, получение и реакции вещества.']) + '</p>' +
      '<div class="ctree"><div class="root">' + esc(L(c.name)) + '<small>' + L(['ата-тек', 'родоначальник']) + '</small></div><div class="trunk"></div><div class="branches">';
    Object.keys(c.branches).forEach(function (br) {
      var items = D.LIST.filter(function (s) { return s.cls === cls && s.br === br; });
      html += '<div class="branch alive"><div class="bh">' + esc(L(c.branches[br])) + '</div><div class="leaves">' + items.map(function (s) { return cardHTML(s.f); }).join('') + '</div></div>';
    });
    html += '</div></div></div>';
    box.innerHTML = html;
    $$('.card', box).forEach(function (cd) { cd.onclick = function () { openCard(cd.dataset.f); }; });
  }

  /* Сұрыптау (2-қадам) */
  var sortState = {};
  function drawSort(box, cls) {
    var c = D.CLASSES[cls], st = S.sort[cls] || { done: false, first: 0, checks: 0, hints: 0 };
    S.sort[cls] = st;
    var place = sortState[cls] || (sortState[cls] = {});
    if (st.done && !Object.keys(place).length) D.SORT[cls].forEach(function (f) { place[f] = D.SUBST[f].br; });
    var pool = shuffle(D.SORT[cls].filter(function (f) { return !place[f]; }));
    var html = '<div class="panel"><h3>' + L(['Заттарды шежіре тармақтарына орналастыр', 'Распредели вещества по ветвям шежире']) + '</h3>' +
      '<p class="muted">' + L(['Карточканы сүйреп апар немесе алдымен карточканы, сосын тармақты бас. Барлығын орналастырған соң «Тексеру» бас.', 'Перетащи карточку или нажми сначала на карточку, потом на ветвь. Когда разложишь всё, нажми «Проверить».']) + '</p>' +
      '<div class="pool" data-br="">' + pool.map(function (f) { return cardHTML(f); }).join('') + '</div>' +
      '<div class="ctree" style="margin-top:14px"><div class="root">' + esc(L(c.name)) + '</div><div class="trunk"></div><div class="branches">' +
      Object.keys(c.branches).map(function (br) {
        var inside = D.SORT[cls].filter(function (f) { return place[f] === br; });
        return '<div class="branch' + (st.done ? ' alive' : '') + '" data-br="' + br + '"><div class="bh">' + esc(L(c.branches[br])) + '</div><div class="leaves">' + inside.map(function (f) { return cardHTML(f); }).join('') + '</div>' + (st.done ? '<div style="text-align:center;margin-top:6px;height:26px">' + G.ORN.svg(0, '#d6a62a', 8).replace('<svg', '<svg width="26" height="26"') + '</div>' : '') + '</div>';
      }).join('') + '</div></div>' +
      '<div class="bar"><button class="btn" id="sCheck">' + L(UI.check) + '</button><button class="btn ghost" id="sHint">💡 ' + L(UI.hint) + '</button><button class="btn ghost" id="sReset">↺</button>' +
      (st.done ? '<span class="fb ok">' + L(['Орындалды! Бірінші тексерудегі дәлдік: ', 'Выполнено! Точность с первой проверки: ']) + Math.round(st.first * 100) + '% → ' + Math.round(12 * st.first) + ' ' + L(['ұпай', 'баллов']) + '</span>' : '') +
      '</div><div id="sFb"></div></div>';
    box.innerHTML = html;
    function moveTo(card, zone) {
      var f = card.dataset.f, br = zone.dataset.br;
      if (br) place[f] = br; else delete place[f];
      drawSort(box, cls);
    }
    $$('.card', box).forEach(function (cd) {
      dnd(cd, '.branch, .pool', moveTo);
      cd.addEventListener('dblclick', function () { openCard(cd.dataset.f); });
    });
    $$('.branch, .pool', box).forEach(function (z) { dropTap(z, moveTo); });
    $('#sReset').onclick = function () { sortState[cls] = {}; drawSort(box, cls); };
    $('#sHint').onclick = function () {
      var wrong = D.SORT[cls].filter(function (f) { return place[f] !== D.SUBST[f].br; });
      if (!wrong.length) return toast(L(['Бәрі дұрыс сияқты — тексеріп көр!', 'Похоже, всё верно — проверь!']));
      var f = wrong[Math.floor(Math.random() * wrong.length)], s = D.SUBST[f];
      if (!st.done && !st.checks) st.hints++;
      save();
      $('#sFb').innerHTML = '<div class="fb info">💡 <b>' + esc(C.fmt(f)) + '</b> — ' + esc(L(s.name)) + ': ' + esc(L(s.prop)) + ' → <b>' + esc(L(c.branches[s.br])) + '</b></div>';
    };
    $('#sCheck').onclick = function () {
      var all = D.SORT[cls], placed = all.filter(function (f) { return place[f]; });
      if (placed.length < all.length) { $('#sFb').innerHTML = '<div class="fb no">' + L(['Алдымен барлық карточканы орналастыр (қалды: ', 'Сначала разложи все карточки (осталось: ']) + (all.length - placed.length) + ').</div>'; return; }
      var ok = all.filter(function (f) { return place[f] === D.SUBST[f].br; });
      if (!st.checks && !st.done) st.first = Math.max(0, (ok.length - st.hints) / all.length);
      st.checks++;
      $$('.branch .card', box).forEach(function (cd) { var f = cd.dataset.f; cd.classList.add(place[f] === D.SUBST[f].br ? 'good' : 'bad'); });
      if (ok.length === all.length) {
        st.done = true; save(); refresh();
        toast(L(['Тармақтар жанданды! Жіктеу дұрыс.', 'Ветви ожили! Классификация верна.']));
        setTimeout(function () { drawSort(box, cls); var t = $$('[data-tab="sort"]')[0]; if (t && !/✔/.test(t.textContent)) t.innerHTML += ' <span class="ok">✔</span>'; }, 900);
      } else {
        save();
        $('#sFb').innerHTML = '<div class="fb no">' + L(['Дұрыс: ', 'Верно: ']) + ok.length + ' / ' + all.length + '. ' + L(['Қызыл карточкаларды басқа тармаққа ауыстыр.', 'Перемести красные карточки в другие ветви.']) + '</div>';
      }
    };
  }

  /* ---------- Шежіре ордасы ---------- */
  function drawOrda(body, say) {
    var tabs = [['steps', ['Жеті қадам', 'Жеті қадам']], ['links', ['Туыстық байланыстар', 'Родственные связи']], ['chains', ['Генетикалық қатарлар', 'Генетические ряды']], ['own', ['Менің шежірем', 'Моё шежире']], ['report', ['Есеп және бағалау', 'Отчёт и оценивание']]];
    curTab = curTab || 'steps';
    if (curTab === 'chain') { /* конструктор ашық */ }
    var st = stepStatus();
    var okMap = { links: st[3].done, chains: st[5].done, own: st[6].done };
    body.innerHTML = '<div class="wrap">' + say + '<div class="tabs">' + tabs.map(function (t) {
      return '<button data-tab="' + t[0] + '" class="' + (curTab === t[0] || (curTab === 'chain' && t[0] === 'chains') ? 'on' : '') + '">' + L(t[1]) + (okMap[t[0]] ? ' <span class="ok">✔</span>' : '') + '</button>';
    }).join('') + '</div><div id="tabBody"></div></div>';
    $$('[data-tab]', body).forEach(function (b) { b.onclick = function () { curTab = b.dataset.tab; drawInterior(); }; });
    var tb = $('#tabBody');
    if (curTab === 'steps') drawSteps(tb);
    else if (curTab === 'links') drawLinks(tb);
    else if (curTab === 'chains') drawChainList(tb);
    else if (curTab === 'chain') G.Builder.task(tb, App.curChain, function () { curTab = 'chains'; drawInterior(); });
    else if (curTab === 'own') G.Builder.own(tb);
    else if (curTab === 'report') drawReport(tb);
  }

  function drawSteps(box) {
    var st = stepStatus(), on = D.STEPS.map(function (s, i) { return S.awarded.indexOf(i) >= 0; });
    box.innerHTML = '<div class="panel"><h3>' + L(['«Жеті қадам» — шаңырақты бірге көтерейік', '«Жеті қадам» — поднимем шанырак вместе']) + '</h3>' +
      '<p class="muted">' + L(['Әр қадамнан өткенде ұпай мен бір ою-өрнек аласың. Ою-өрнектер ретімен беріледі; жетеуі жиналғанда шаңырақ толық құралады.', 'За каждый шаг ты получаешь баллы и элемент орнамента. Орнаменты выдаются по порядку; когда соберёшь все семь, шанырак будет собран.']) + '</p>' +
      '<div class="shan"><div>' + G.ORN.shanyrak(on) + '<div style="text-align:center;font-weight:800;font-size:20px;color:#7a4a24">' + totalPts() + ' / ' + maxPts() + ' ' + L(['ұпай', 'баллов']) + '</div></div><div class="steplist">' +
      D.STEPS.map(function (s, i) {
        var p = st[i], pct = Math.round(Math.min(1, p.done ? 1 : (p.part || 0)) * 100);
        return '<div class="st' + (on[i] ? ' on' : '') + '"><div class="ic">' + G.ORN.svg(i, on[i] ? '#d6a62a' : '#d5c7a4', 8) + '</div><div style="flex:1"><b>' + (i + 1) + '. ' + esc(L(s.name)) + '</b> <span class="muted">— ' + esc(L(s.orn)) + '</span><div class="muted">' + esc(L(s.goal)) + '</div><div class="meter"><i style="width:' + pct + '%"></i></div></div><div style="font-weight:800;white-space:nowrap">' + p.pts + '/' + s.max + (p.done ? ' ✔' : '') + '</div></div>';
      }).join('') + '</div></div>' +
      '<div class="bar">' + (!S.quiz.intro ? '<button class="btn gold" id="goIntro">' + L(['1-қадам: кіріспе сынақ', 'Шаг 1: вводный тест']) + '</button>' : '') + '<button class="btn ghost" id="replayIntro">' + L(['Ақсақалдың әңгімесін қайта тыңдау', 'Снова послушать аксакала']) + '</button></div></div>';
    var gi = $('#goIntro'); if (gi) gi.onclick = introQuizModal;
    $('#replayIntro').onclick = function () { closeYurt(); introIdx = 0; introStep(); };
    App.onRefresh = function () { if (curTab === 'steps') drawSteps(box); };
  }

  /* Туыстық байланыстар (4-қадам) */
  var linksRedo = false;
  function drawLinks(box) {
    var done = S.links && !linksRedo ? S.links : null, ans = done ? done.ans : {};
    box.innerHTML = '<div class="panel"><h3>' + L(['Кластар арасындағы туыстық (генетикалық) байланыс', 'Родственная (генетическая) связь между классами']) + '</h3>' + linkDiagram() + '</div>' +
      '<div class="panel"><h3>' + L(['Тапсырма: кім кіммен «туыс» болады?', 'Задание: кто с кем «породнится»?']) + '</h3><p class="muted">' + L(['Әр жолға өнімді таңда. Әр дұрыс жауап — 3 ұпай.', 'Для каждой строки выбери продукт. Каждый верный ответ — 3 балла.']) + '</p>' +
      '<table class="crit">' + D.LINKS.map(function (l, i) {
        var a = ans[i], res = done ? (a === l[1] ? '✅' : '❌ ' + esc(L(D.LINK_OPTS[l[1]]))) : '';
        return '<tr><td>' + esc(L(l[0])) + '</td><td><select data-l="' + i + '"' + (done ? ' disabled' : '') + '><option value="">—</option>' + D.LINK_OPTS.map(function (o, oi) { return '<option value="' + oi + '"' + (a === oi ? ' selected' : '') + '>' + esc(L(o)) + '</option>'; }).join('') + '</select></td><td>' + res + (done ? ' <span class="muted">' + esc(l[2]) + '</span>' : '') + '</td></tr>';
      }).join('') + '</table><div class="bar">' + (done ? '<span class="fb ok">' + L(['Нәтиже: ', 'Результат: ']) + done.last + ' / ' + D.LINKS.length + (done.score !== done.last ? ' (' + L(['ең жақсысы: ', 'лучший: ']) + done.score + ')' : '') + '</span><button class="btn ghost sm" id="lRe">' + L(['Қайта орындау', 'Выполнить заново']) + '</button>' : '<button class="btn" id="lCheck">' + L(UI.check) + '</button>') + '</div><div id="lFb"></div></div>';
    var ch = $('#lCheck');
    if (ch) ch.onclick = function () {
      var a = {}, miss = 0, score = 0;
      $$('select[data-l]', box).forEach(function (s) { if (s.value === '') miss++; else a[s.dataset.l] = +s.value; });
      if (miss) { $('#lFb').innerHTML = '<div class="fb no">' + L(['Барлық жолды толтыр.', 'Заполни все строки.']) + '</div>'; return; }
      D.LINKS.forEach(function (l, i) { if (a[i] === l[1]) score++; });
      var prev = S.links;
      S.links = { ans: a, last: score, score: Math.max(score, prev ? prev.score : 0) };
      linksRedo = false;
      save(); refresh(); drawLinks(box);
    };
    var re = $('#lRe'); if (re) re.onclick = function () { linksRedo = true; drawLinks(box); };
  }
  function linkDiagram() {
    var m = [['Металл', 'Металл'], ['Негіздік оксид', 'Основный оксид'], ['Негіз', 'Основание']];
    var n = [['Бейметалл', 'Неметалл'], ['Қышқылдық оксид', 'Кислотный оксид'], ['Қышқыл', 'Кислота']];
    function box(x, y, t, col) { return '<g><rect x="' + (x - 85) + '" y="' + (y - 22) + '" width="170" height="44" rx="12" fill="#fff" stroke="' + col + '" stroke-width="3"/><text x="' + x + '" y="' + (y + 6) + '" text-anchor="middle" font-size="16" font-weight="700" fill="#1f2b33">' + esc(L(t)) + '</text></g>'; }
    var s = '<svg viewBox="0 0 760 330" style="width:100%;max-width:760px;display:block;margin:0 auto"><defs><marker id="ah" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#7a4a24"/></marker></defs>';
    s += '<text x="130" y="24" text-anchor="middle" font-weight="800" fill="#2e6fd0">' + L(['Металл әулеті', 'Род металла']) + '</text><text x="630" y="24" text-anchor="middle" font-weight="800" fill="#c0392b">' + L(['Бейметалл әулеті', 'Род неметалла']) + '</text>';
    [60, 150, 240].forEach(function (y, i) {
      s += box(130, y, m[i], '#2e6fd0') + box(630, y, n[i], '#c0392b');
      if (i < 2) s += '<line x1="130" y1="' + (y + 22) + '" x2="130" y2="' + (y + 66) + '" stroke="#7a4a24" stroke-width="3" marker-end="url(#ah)"/><line x1="630" y1="' + (y + 22) + '" x2="630" y2="' + (y + 66) + '" stroke="#7a4a24" stroke-width="3" marker-end="url(#ah)"/>';
    });
    s += '<rect x="295" y="255" width="170" height="56" rx="14" fill="#fff6dc" stroke="#d6a62a" stroke-width="4"/><text x="380" y="280" text-anchor="middle" font-size="18" font-weight="800" fill="#7a4a24">' + L(['ТҰЗ', 'СОЛЬ']) + '</text><text x="380" y="300" text-anchor="middle" font-size="12" fill="#7a4a24">' + L(['екі әулеттің құдасы', 'сват двух родов']) + '</text>';
    s += '<path d="M215 240 Q260 260 293 275" stroke="#7a4a24" stroke-width="3" fill="none" marker-end="url(#ah)"/><path d="M545 240 Q500 260 467 275" stroke="#7a4a24" stroke-width="3" fill="none" marker-end="url(#ah)"/>';
    s += '<path d="M215 150 Q380 120 545 150" stroke="#d6a62a" stroke-width="2.5" stroke-dasharray="6 5" fill="none"/><text x="380" y="125" text-anchor="middle" font-size="12" fill="#9c7414">' + L(['негіздік оксид + қышқылдық оксид → тұз', 'осн. оксид + кисл. оксид → соль']) + '</text>';
    s += '<path d="M215 240 Q380 205 545 240" stroke="#d6a62a" stroke-width="2.5" stroke-dasharray="6 5" fill="none"/><text x="380" y="215" text-anchor="middle" font-size="12" fill="#9c7414">' + L(['негіз + қышқыл → тұз + су', 'основание + кислота → соль + вода']) + '</text>';
    s += '</svg>';
    return s;
  }

  function drawChainList(box) {
    box.innerHTML = '<div class="panel"><h3>' + L(['Генетикалық қатарлар конструкторы', 'Конструктор генетических рядов']) + '</h3><p class="muted">' + L(['Тапсырманы таңда. Карточкаларды шежіре ағашына орналастыр, бағыттауыштармен жалға, реагент пен шартты таңдап, теңдеуді жаз. Дұрыс орындасаң — ағаш жанданады!', 'Выбери задание. Расставь карточки на дереве шежире, соедини стрелками, выбери реагент и условие, запиши уравнение. Если всё верно — дерево оживёт!']) + '</p><div class="tlist">' +
      D.CHAINS.map(function (c) {
        var s = S.chains[c.id], col = c.xy ? '#8e44ad' : c.branched ? '#d9822b' : c.kind === 'metal' ? '#2e6fd0' : '#c0392b';
        var kind = c.xy ? 'X / Y' : c.branched ? L(['тармақталған', 'разветвлённый']) : (c.kind === 'metal' ? L(['металл', 'металл']) : L(['бейметалл', 'неметалл']));
        return '<button class="tcard' + (s && s.done ? ' done' : '') + '" data-c="' + c.id + '"><span class="k" style="background:' + col + '">' + esc(kind) + '</span><div style="font-weight:800;margin:6px 0 2px">' + esc(L(c.title)) + '</div><div class="muted">' + esc(L(c.desc)) + '</div>' + (s && s.done ? '<div style="color:#1f9d55;font-weight:700;margin-top:4px">✔ ' + s.score + ' / 20</div>' : '') + '</button>';
      }).join('') + '</div></div>';
    $$('[data-c]', box).forEach(function (b) { b.onclick = function () { App.curChain = b.dataset.c; curTab = 'chain'; drawInterior(); }; });
  }

  /* ---------- Бағалау және есеп ---------- */
  var CRIT = [
    { name: ['Бейорганикалық заттарды кластарға жіктейді', 'Классифицирует неорганические вещества'], step: 1,
      desc: [['заттың формуласы бойынша класын анықтайды', 'определяет класс вещества по формуле'], ['оксидтерді негіздік, қышқылдық, амфотерлі, тұз түзбейтін деп ажыратады', 'различает основные, кислотные, амфотерные и несолеобразующие оксиды'], ['қышқылдарды, негіздерді, тұздарды топтарға бөледі', 'делит кислоты, основания и соли на группы']] },
    { name: ['Заттардың қасиеттерін сипаттайды', 'Описывает свойства веществ'], step: 2,
      desc: [['кластардың физикалық және химиялық қасиеттерін атайды', 'называет физические и химические свойства классов'], ['индикаторлардың түсін ортамен байланыстырады', 'связывает окраску индикаторов со средой']] },
    { name: ['Кластар арасындағы генетикалық байланысты анықтайды', 'Устанавливает генетическую связь между классами'], step: 3,
      desc: [['реакция өнімінің класын болжайды', 'прогнозирует класс продукта реакции'], ['металл мен бейметалдың генетикалық қатарын ажыратады', 'различает генетические ряды металла и неметалла']] },
    { name: ['Химиялық экспериментті жоспарлайды және жүргізеді', 'Планирует и проводит химический эксперимент'], step: 4,
      desc: [['гипотеза ұсынып, нәтижені болжайды', 'выдвигает гипотезу и прогнозирует результат'], ['бақылауларын тіркейді, реакция белгілерін атайды', 'фиксирует наблюдения, называет признаки реакции'], ['зерттеу кестесі негізінде қорытынды жасайды', 'делает вывод на основе исследовательской таблицы']] },
    { name: ['Генетикалық қатар құрып, реакция теңдеулерін жазады', 'Составляет генетический ряд и уравнения реакций'], step: 5,
      desc: [['заттарды шежіре ағашына дұрыс орналастырады', 'верно располагает вещества на дереве шежире'], ['реагенттер мен шарттарды таңдайды', 'выбирает реагенты и условия'], ['формулалар мен коэффициенттерді дұрыс жазады; X, Y заттарын анықтайды', 'верно записывает формулы и коэффициенты; определяет X и Y']] },
    { name: ['Өз цифрлық өнімін (шежіресін) жасайды', 'Создаёт собственный цифровой продукт (шежире)'], step: 6,
      desc: [['өз генетикалық шежіресін құрастырады', 'составляет своё генетическое шежире'], ['әр байланысты теңдеумен дәлелдейді', 'подтверждает каждую связь уравнением'], ['нәтижені сурет немесе есеп ретінде ұсынады', 'представляет результат как изображение или отчёт']] }
  ];
  function level(p) {
    if (p >= 0.85) return ['h', ['Жоғары', 'Высокий']];
    if (p >= 0.6) return ['m', ['Орта', 'Средний']];
    if (p > 0) return ['l', ['Төмен', 'Низкий']];
    return ['n', ['Орындалмады', 'Не выполнено']];
  }
  function reportHTML(forPrint) {
    var st = stepStatus(), tot = totalPts(), mx = maxPts();
    var pct = tot / mx, mark = pct >= 0.85 ? 5 : pct >= 0.65 ? 4 : pct >= 0.4 ? 3 : 2;
    var h = '<div class="panel"><h3>' + L(['Оқушының жеке есебі', 'Индивидуальный отчёт ученика']) + ' — ChemDNA: қазақ шежіресі</h3>' +
      '<div class="kv"><div>' + L(['Оқушы', 'Ученик']) + '</div><div>' + esc(S.name || '—') + '</div><div>' + L(['Сынып', 'Класс']) + '</div><div>' + esc(S.klass || '—') + '</div>' +
      '<div>' + L(['Күні', 'Дата']) + '</div><div>' + new Date().toLocaleDateString(S.lang === 'ru' ? 'ru-RU' : 'kk-KZ') + '</div>' +
      '<div>' + L(['Жалпы ұпай', 'Всего баллов']) + '</div><div><b>' + tot + ' / ' + mx + '</b> (' + Math.round(pct * 100) + '%) — ' + L(['ұсынылатын баға: ', 'рекомендуемая оценка: ']) + '<b>' + mark + '</b></div>' +
      '<div>' + L(['Ою-өрнектер', 'Орнаменты']) + '</div><div>' + S.awarded.length + ' / 7 ' + (S.awarded.length === 7 ? L(['— шаңырақ көтерілді!', '— шанырак поднят!']) : '') + '</div></div></div>';
    h += '<div class="panel"><h3>' + L(['Жеті қадам бойынша нәтиже', 'Результаты по семи шагам']) + '</h3><table class="crit"><tr><th>#</th><th>' + L(['Қадам', 'Шаг']) + '</th><th>' + L(['Ұпай', 'Баллы']) + '</th><th>' + L(['Күйі', 'Статус']) + '</th></tr>' +
      D.STEPS.map(function (s, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(L(s.name)) + '</td><td>' + st[i].pts + ' / ' + s.max + '</td><td>' + (st[i].done ? '✔ ' + L(['орындалды', 'выполнено']) : L(['орындалуда', 'в процессе'])) + '</td></tr>'; }).join('') + '</table></div>';
    h += '<div class="panel"><h3>' + L(['Бағалау критерийлері мен дескрипторлар', 'Критерии оценивания и дескрипторы']) + '</h3><table class="crit"><tr><th>' + L(['Критерий', 'Критерий']) + '</th><th>' + L(['Дескрипторлар', 'Дескрипторы']) + '</th><th>' + L(['Деңгей', 'Уровень']) + '</th></tr>' +
      CRIT.map(function (c) {
        var p = st[c.step].pts / D.STEPS[c.step].max, lv = level(p);
        return '<tr><td><b>' + esc(L(c.name)) + '</b></td><td>' + c.desc.map(function (d) { return (p >= 0.6 ? '✔ ' : '○ ') + esc(L(d)); }).join('<br>') + '</td><td class="lvl ' + lv[0] + '">' + esc(L(lv[1])) + '<br><span class="muted">' + Math.round(p * 100) + '%</span></td></tr>';
      }).join('') + '</table><p class="muted">' + L(['Деңгейлер: жоғары — 85% және одан жоғары; орта — 60–84%; төмен — 60%-дан төмен.', 'Уровни: высокий — от 85%; средний — 60–84%; низкий — ниже 60%.']) + '</p></div>';
    // зерттеу кестесі
    h += '<div class="panel"><h3>' + L(['Зерттеу кестесі және қорытынды', 'Исследовательская таблица и вывод']) + '</h3>' + G.LabUI.tableHTML() +
      '<p><b>' + L(['Тәжірибелер саны: ', 'Количество опытов: ']) + '</b>' + S.research.exps.length + '</p>' +
      '<p><b>' + L(['Оқушының қорытындысы: ', 'Вывод ученика: ']) + '</b>' + (S.research.conclusion ? esc(S.research.conclusion) : '—') + '</p></div>';
    // шежіре
    var own = S.own;
    h += '<div class="panel"><h3>' + L(['Менің генетикалық шежірем', 'Моё генетическое шежире']) + (own.title ? ': ' + esc(own.title) : '') + '</h3>' +
      (own.nodes.length ? '<div class="ownsvg">' + G.Builder.ownSVG() + '</div>' + (own.edges || []).map(function (e) { return '<div class="eq">' + (e.valid ? '✔ ' : '✖ ') + (e.eq ? C.fmtEq(e.eq) : '—') + '</div>'; }).join('') : '<p class="muted">—</p>') + '</div>';
    h += '<div class="panel"><h3>' + L(['Генетикалық қатар тапсырмалары', 'Задания на генетические ряды']) + '</h3>' + D.CHAINS.map(function (c) { var s = S.chains[c.id]; return '<div>' + (s && s.done ? '✔ ' : '○ ') + esc(L(c.title)) + (s && s.done ? ' — ' + s.score + '/20' : '') + '</div>'; }).join('') + '</div>';
    return h;
  }
  function drawReport(box) {
    box.innerHTML = '<div class="bar" style="margin:0 0 12px"><button class="btn gold" id="rPrint">🖨 ' + L(['Басып шығару / PDF', 'Печать / PDF']) + '</button><button class="btn" id="rPng">🖼 ' + L(['Шежіремді сурет ретінде сақтау', 'Сохранить шежире как изображение']) + '</button><button class="btn red sm" id="rReset">' + L(['Прогресті өшіру', 'Сбросить прогресс']) + '</button></div>' + reportHTML();
    $('#rPrint').onclick = printReport;
    $('#rPng').onclick = function () { G.Builder.exportPNG(); };
    $('#rReset').onclick = function () {
      if (!confirm(L(['Барлық прогресс өшіріледі. Сенімдісің бе?', 'Весь прогресс будет удалён. Уверен?']))) return;
      localStorage.removeItem(KEY); location.reload();
    };
  }
  function printReport() {
    var pa = $('#printArea');
    pa.innerHTML = '<h2 style="text-align:center">ChemDNA: қазақ шежіресі — ' + L(['оқушы есебі', 'отчёт ученика']) + '</h2>' + reportHTML(true);
    if (S.own.nodes.length) { S.own.exported = true; save(); refresh(); }
    setTimeout(function () { window.print(); }, 100);
  }
  App.printReport = printReport;

  /* ---------- Карта жазулары ---------- */
  var labelMap = {};
  function buildLabels() {
    var root = $('#labels'); root.innerHTML = ''; labelMap = {};
    D.YURTS.forEach(function (y) {
      var d = document.createElement('div'); d.className = 'ylabel'; d.dataset.id = y.id;
      d.onclick = function () { pick(y.id); };
      root.appendChild(d); labelMap[y.id] = d;
    });
    renderLabels();
  }
  function yurtDone(id) {
    if (D.CLASSES[id]) return S.sort[id] && S.sort[id].done && !!S.quiz[id];
    var st = stepStatus();
    if (id === 'lab') return st[4].done;
    if (id === 'orda') return st[3].done && st[5].done && st[6].done;
    return false;
  }
  function renderLabels() {
    D.YURTS.forEach(function (y) {
      var d = labelMap[y.id]; if (!d) return;
      d.innerHTML = '<span class="dot" style="background:' + y.color + '">' + ({ simple: '⚛', oxide: 'O', acid: 'H⁺', base: 'OH', salt: 'Na', lab: '⚗', orda: '☀' })[y.id] + '</span>' + esc(L(y.name)) + (yurtDone(y.id) ? '<span class="chk">✔</span>' : '');
    });
    var fb = $('#fallback2d');
    if (fb && !fb.classList.contains('hidden')) fb.innerHTML = D.YURTS.map(function (y) { return '<button data-y="' + y.id + '" style="border-color:' + y.color + '">' + esc(L(y.name)) + (yurtDone(y.id) ? ' ✔' : '') + '</button>'; }).join('');
    $$('#fallback2d button').forEach(function (b) { b.onclick = function () { openYurt(b.dataset.y); }; });
  }
  var walkingTo = null;
  function pick(id) {
    if (walkingTo) return;
    if (!G.World.ok) return openYurt(id);
    walkingTo = id;
    $$('.ylabel').forEach(function (l) { l.classList.toggle('near', l.dataset.id === id); });
    var y = D.YURTS.filter(function (x) { return x.id === id; })[0];
    elderSay(L(['Асылбек, жүр, ', 'Асылбек, пойдём в ']) + '«' + esc(L(y.name)) + '»' + L([' үйіне барайық!', '!']));
    G.World.goTo(id, function () { walkingTo = null; openYurt(id); });
  }

  /* ---------- Іске қосу ---------- */
  function setLang(l) { S.lang = l; save(); renderHud(); if (cur) { $('#inTitle').textContent = L(cur.name); drawInterior(); } else elderHint(); startScreenText(); }
  function startScreenText() {
    var s = $('#start'); if (!s || s.classList.contains('hidden')) return;
    $('#stTitle').innerHTML = 'ChemDNA: <span>' + L(['қазақ шежіресі', 'казахское шежире']) + '</span>';
    $('#stSub').textContent = L(['Заттардың генетикалық байланысын танудың жаңа кілті · 8-сынып, химия', 'Новый ключ к пониманию генетической связи веществ · 8 класс, химия']);
    $('#stName').placeholder = L(['Атың-жөнің', 'Имя и фамилия']);
    $('#stClass').placeholder = L(['Сыныбың (мысалы, 8 «Ә»)', 'Класс (например, 8 «Б»)']);
    $('#stGo').textContent = S.started ? L(['Жалғастыру', 'Продолжить']) : L(['Ауылға кіру', 'Войти в аул']);
    $('#stInfo').innerHTML = L(['Асылбек пен Шежіреші атаның қасында дала ауылын арала: жеті үйде заттардың шежіресін зертте, зертханада тәжірибе жаса, генетикалық қатар құр және шаңырақты көтер!', 'Вместе с Асылбеком и аксакалом обойди степной аул: изучи шежире веществ в семи домах, проводи опыты в лаборатории, строй генетические ряды и подними шанырак!']);
    $('#stOff').textContent = L(['Интернетсіз де жұмыс істейді · прогресс осы құрылғыда сақталады', 'Работает и без интернета · прогресс сохраняется на этом устройстве']);
  }

  function init() {
    document.title = 'ChemDNA: қазақ шежіресі';
    $('#logoIcon').innerHTML = G.ORN.svg(6, '#f6dc8c', 8).replace('<svg', '<svg width="34" height="34"');
    $('#elder .ava').innerHTML = G.ORN.ELDER;
    $('#stBoy').innerHTML = G.ORN.BOY; $('#stElder').innerHTML = G.ORN.ELDER;
    $$('.orn-band').forEach(function (b) { b.style.backgroundImage = 'url(' + G.ORN.bandURL('#17a398', '#f6dc8c', '#fff') + ')'; });
    $$('.lang button').forEach(function (b) { b.onclick = function () { setLang(b.dataset.l); }; });
    $('#btnBack').onclick = closeYurt;
    $('#btnSteps').onclick = function () { openYurt('orda', 'steps'); };
    $('#btnReport').onclick = function () { openYurt('orda', 'report'); };
    $('#btnElder').onclick = function () { if (cur) return; elderHint(); };
    $('#stepsMini').onclick = function (e) { if (e.target.closest('.orn')) openYurt('orda', 'steps'); };
    $('#elder').addEventListener('click', function (e) {
      var b = e.target.closest('[data-e]');
      if (e.target.closest('.ava')) { elderHint(); return; }
      if (!b) return;
      if (b.dataset.e === 'close') $('#elder').classList.add('min');
      if (b.dataset.e === 'next') introStep();
      if (b.dataset.e === 'quiz') introQuizModal();
    });
    buildLabels();
    var ok = G.THREE && G.World.init($('#world'), $('#labels'), D.YURTS, labelMap);
    if (!ok) { $('#fallback2d').classList.remove('hidden'); $('#labels').classList.add('hidden'); }
    G.World.onPick = pick;
    $('#stName').value = S.name; $('#stClass').value = S.klass;
    startScreenText();
    $('#stGo').onclick = function () {
      S.name = $('#stName').value.trim(); S.klass = $('#stClass').value.trim();
      var first = !S.started; S.started = true; save();
      $('#start').classList.add('hidden');
      if (first || !S.introRead) { introIdx = 0; introStep(); } else elderHint();
    };
    renderHud();
    if (S.awarded.length) refresh();
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      navigator.serviceWorker.register('sw.js').catch(function () { });
    }
  }
  App.init = init;
  App.cur = function () { return cur; };
  document.addEventListener('DOMContentLoaded', init);
})(window);
