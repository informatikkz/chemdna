/* ChemDNA — химиялық формулалар мен теңдеулерді өңдеу */
(function (G) {
  'use strict';
  var SUBS = '₀₁₂₃₄₅₆₇₈₉';
  var ELEMENTS = ('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr ' +
    'Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra').split(' ');
  var ELSET = {};
  ELEMENTS.forEach(function (e) { ELSET[e] = 1; });

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* формуладағы индекстерді төменгі индекске айналдыру: H2SO4 -> H₂SO₄ */
  function fmt(s) {
    return String(s).replace(/([A-Za-z\)\]])(\d+)/g, function (m, a, d) {
      return a + d.split('').map(function (c) { return SUBS[c]; }).join('');
    });
  }
  function unsub(s) {
    return String(s).replace(/[₀-₉]/g, function (c) { return String(SUBS.indexOf(c)); });
  }

  /* теңдеуді HTML-ге: "2Cu + O2 -t-> 2CuO" -> шарты бар нұсқар */
  function fmtEq(s) {
    var out = esc(s);
    out = out.replace(/\s*&lt;=&gt;\s*/g, ' <span class="arr">⇌</span> ');
    out = out.replace(/\s*-([^&]*?)-&gt;\s*/g, function (m, c) {
      c = c.trim();
      return ' <span class="arr">' + (c ? '<small>' + c + '</small>' : '') + '→</span> ';
    });
    out = out.replace(/([A-Za-z\)\]])(\d+)/g, function (m, a, d) {
      return a + d.split('').map(function (c) { return SUBS[c]; }).join('');
    });
    return out;
  }

  /* формуланы атомдарға талдау. Қате болса {error} қайтарады */
  function parseFormula(f) {
    f = unsub(f).replace(/[↑↓\s]/g, '');
    if (!f) return { error: 'empty' };
    var i = 0, unknown = null;
    function num() {
      var s = '';
      while (i < f.length && /\d/.test(f[i])) s += f[i++];
      return s ? parseInt(s, 10) : 1;
    }
    function group(close) {
      var atoms = {};
      while (i < f.length) {
        var ch = f[i];
        if (ch === '(' || ch === '[') {
          i++;
          var inner = group(ch === '(' ? ')' : ']');
          if (inner === null) return null;
          var n = num();
          for (var k in inner) atoms[k] = (atoms[k] || 0) + inner[k] * n;
        } else if (ch === ')' || ch === ']') {
          if (ch !== close) return null;
          i++;
          return atoms;
        } else if (/[A-Z]/.test(ch)) {
          var el = ch; i++;
          if (i < f.length && /[a-z]/.test(f[i])) el += f[i++];
          if (!ELSET[el]) unknown = el;
          var m = num();
          atoms[el] = (atoms[el] || 0) + m;
        } else {
          return null;
        }
      }
      return close ? null : atoms;
    }
    var res = group(null);
    if (!res) return { error: 'syntax' };
    if (unknown) return { error: 'element', el: unknown };
    return { atoms: res };
  }

  function normFormula(f) {
    return unsub(f).replace(/[↑↓\s]/g, '').replace(/\((қ|қатты|е|ер|ер-ді|г|газ|конц|сұйыт|тв|р-р|р|ж|т|к|s|l|g|aq)\)$/i, '');
  }

  /* теңдеуді талдау: "2H2 + O2 = 2H2O" */
  function parseEquation(s) {
    s = unsub(String(s || '')).trim();
    if (!s) return { error: 'empty' };
    s = s.replace(/⇌|<=>|<->/g, '→').replace(/-[^>→]*?->/g, '→').replace(/=+>|->|=|⟶|⇒/g, '→');
    var parts = s.split('→').map(function (p) { return p.trim(); }).filter(function (p) { return p.length; });
    if (parts.length !== 2) return { error: 'arrow' };
    function side(str) {
      var terms = str.split('+').map(function (x) { return x.trim(); }).filter(Boolean);
      var out = [];
      for (var k = 0; k < terms.length; k++) {
        var m = terms[k].match(/^(\d*)\s*(.+)$/);
        if (!m) return { error: 'syntax', term: terms[k] };
        var c = m[1] ? parseInt(m[1], 10) : 1;
        var f = normFormula(m[2]);
        var p = parseFormula(f);
        if (p.error) return { error: p.error === 'element' ? 'element' : 'formula', term: terms[k], el: p.el };
        out.push({ c: c, f: f, atoms: p.atoms });
      }
      if (!out.length) return { error: 'syntax' };
      return { terms: out };
    }
    var L = side(parts[0]); if (L.error) return L;
    var R = side(parts[1]); if (R.error) return R;
    return { left: L.terms, right: R.terms };
  }

  function sumAtoms(terms) {
    var a = {};
    terms.forEach(function (t) { for (var k in t.atoms) a[k] = (a[k] || 0) + t.atoms[k] * t.c; });
    return a;
  }
  function balanced(eq) {
    var a = sumAtoms(eq.left), b = sumAtoms(eq.right), k;
    for (k in a) if (a[k] !== b[k]) return false;
    for (k in b) if (a[k] !== b[k]) return false;
    return true;
  }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function minimal(eq) {
    var g = 0;
    eq.left.concat(eq.right).forEach(function (t) { g = gcd(g, t.c); });
    return g === 1;
  }
  function speciesKey(eq) {
    var l = eq.left.map(function (t) { return t.f; }).sort().join('+');
    var r = eq.right.map(function (t) { return t.f; }).sort().join('+');
    return l + '>' + r;
  }

  /* оқушы теңдеуін тексеру. accepted — дұрыс теңдеулер тізімі */
  function checkEquation(user, accepted) {
    var u = parseEquation(user);
    if (u.error) return { ok: false, code: u.error, term: u.term, el: u.el };
    var bal = balanced(u);
    var key = speciesKey(u), match = false;
    (accepted || []).forEach(function (a) {
      var p = parseEquation(a);
      if (!p.error && speciesKey(p) === key) match = true;
    });
    if (accepted && accepted.length && !match) return { ok: false, code: 'species', balanced: bal, eq: u };
    if (!bal) return { ok: false, code: 'balance', eq: u };
    if (!minimal(u)) return { ok: false, code: 'coef', eq: u };
    return { ok: true, eq: u };
  }

  G.Chem = {
    fmt: fmt, fmtEq: fmtEq, esc: esc, unsub: unsub,
    parseFormula: parseFormula, parseEquation: parseEquation,
    balanced: balanced, minimal: minimal, speciesKey: speciesKey,
    checkEquation: checkEquation, normFormula: normFormula
  };
})(window);
