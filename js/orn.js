/* ChemDNA — қазақ ою-өрнектері, шаңырақ, кейіпкер суреттері (SVG / canvas) */
(function (G) {
  'use strict';
  var GOLD = '#d6a62a', RED = '#b8322a';

  /* 7 ою-өрнек (viewBox 0 0 100 100) — сызықпен салынады */
  var ORN = [
    // 1 Қошқар мүйіз
    '<path d="M50 90 V58 M50 58 C50 30 18 22 14 44 C11 60 32 64 36 50 C39 40 28 38 26 46 M50 58 C50 30 82 22 86 44 C89 60 68 64 64 50 C61 40 72 38 74 46"/><path d="M38 90 H62"/>',
    // 2 Түйе табан
    '<circle cx="50" cy="26" r="13"/><circle cx="50" cy="74" r="13"/><circle cx="26" cy="50" r="13"/><circle cx="74" cy="50" r="13"/><path d="M50 40 L60 50 L50 60 L40 50 Z"/>',
    // 3 Құс қанат
    '<path d="M14 70 C30 30 60 18 88 16 C74 26 66 34 62 44 C72 40 80 40 86 42 C72 50 62 56 54 66 C62 64 68 66 72 70 C54 74 34 76 14 70 Z"/><path d="M14 70 C36 60 50 46 62 44"/>',
    // 4 Сынық мүйіз
    '<path d="M50 90 V56 L30 40 L36 26 L20 18 M50 56 L70 40 L64 26 L80 18 M30 40 L16 44 M70 40 L84 44"/>',
    // 5 Тұмарша
    '<path d="M50 12 L86 68 H14 Z"/><path d="M50 32 L68 60 H32 Z"/><path d="M30 68 V88 M50 68 V92 M70 68 V88"/>',
    // 6 Ит құйрық
    '<path d="M10 60 C10 34 36 30 40 48 C43 60 28 62 28 52 M40 48 C46 72 64 72 66 52 C68 30 92 34 90 56 C88 70 74 70 74 60"/>',
    // 7 Күлдіреуіш (шаңырақ айқышы)
    '<circle cx="50" cy="50" r="38"/><path d="M14 50 C30 28 70 28 86 50 M14 50 C30 72 70 72 86 50 M50 12 C28 30 28 70 50 88 M50 12 C72 30 72 70 50 88"/>'
  ];
  function ornSvg(i, color, sw) {
    return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="' + (color || GOLD) + '" stroke-width="' + (sw || 7) + '" stroke-linecap="round" stroke-linejoin="round">' + ORN[i] + '</g></svg>';
  }

  /* Шаңырақ: 6 шеңбер бөлігі (1–6 қадамдар) + ортасында күлдіреуіш (7-қадам) */
  function shanyrak(on) {
    var s = '<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">';
    s += '<defs><radialGradient id="shg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff3c4"/><stop offset="1" stop-color="#e9c35a"/></radialGradient></defs>';
    var all = on.every(Boolean);
    if (all) s += '<circle cx="150" cy="150" r="148" fill="url(#shg)" opacity=".55"><animate attributeName="opacity" values=".35;.7;.35" dur="3s" repeatCount="indefinite"/></circle>';
    // уықтар
    for (var k = 0; k < 36; k++) {
      var a = k * Math.PI * 2 / 36;
      s += '<line x1="' + (150 + 128 * Math.cos(a)) + '" y1="' + (150 + 128 * Math.sin(a)) + '" x2="' + (150 + 148 * Math.cos(a)) + '" y2="' + (150 + 148 * Math.sin(a)) + '" stroke="' + (all ? '#a0662b' : '#cdb98e') + '" stroke-width="4" stroke-linecap="round"/>';
    }
    for (var i = 0; i < 6; i++) {
      var a0 = -Math.PI / 2 + i * Math.PI / 3 + 0.04, a1 = a0 + Math.PI / 3 - 0.08;
      var R1 = 128, R0 = 84;
      var p = function (r, a) { return (150 + r * Math.cos(a)).toFixed(1) + ' ' + (150 + r * Math.sin(a)).toFixed(1); };
      var col = on[i] ? '#d6a62a' : '#efe4c8';
      s += '<path d="M' + p(R1, a0) + ' A' + R1 + ' ' + R1 + ' 0 0 1 ' + p(R1, a1) + ' L' + p(R0, a1) + ' A' + R0 + ' ' + R0 + ' 0 0 0 ' + p(R0, a0) + ' Z" fill="' + col + '" stroke="#8b5a2b" stroke-width="3"/>';
      var am = (a0 + a1) / 2, cx = 150 + 106 * Math.cos(am), cy = 150 + 106 * Math.sin(am);
      s += '<g transform="translate(' + (cx - 17) + ' ' + (cy - 17) + ') scale(.34)"><g fill="none" stroke="' + (on[i] ? '#7a1f14' : '#d5c7a4') + '" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">' + ORN[i] + '</g></g>';
    }
    s += '<circle cx="150" cy="150" r="82" fill="' + (on[6] ? '#fff6dc' : '#f7f0de') + '" stroke="#8b5a2b" stroke-width="4"/>';
    s += '<g transform="translate(150 150) scale(.82) translate(-50 -50)"><g fill="none" stroke="' + (on[6] ? '#b8322a' : '#ddd0b0') + '" stroke-width="7" stroke-linecap="round">' + ORN[6] + '</g></g>';
    if (all) s += '<g><animateTransform attributeName="transform" type="rotate" from="0 150 150" to="360 150 150" dur="40s" repeatCount="indefinite"/>' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (k) { var a = k * Math.PI / 4; return '<circle cx="' + (150 + 140 * Math.cos(a)) + '" cy="' + (150 + 140 * Math.sin(a)) + '" r="4" fill="#fff"/>'; }).join('') + '</g>';
    s += '</svg>';
    return s;
  }

  /* Ақсақал (Шежіреші ата) */
  var ELDER = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">' +
    '<rect x="0" y="0" width="100" height="100" fill="none"/>' +
    '<path d="M14 100 C16 78 30 70 50 70 C70 70 84 78 86 100 Z" fill="#1f3b63"/>' +
    '<path d="M40 72 L50 100 L60 72" fill="#c9a227"/><path d="M42 72 L50 96 L58 72" fill="#7a1f14"/>' +
    '<ellipse cx="50" cy="48" rx="20" ry="23" fill="#e8b48a"/>' +
    '<path d="M31 52 C32 80 44 92 50 94 C56 92 68 80 69 52 C64 60 58 62 50 62 C42 62 36 60 31 52 Z" fill="#f7f7f4"/>' +
    '<path d="M38 58 C44 54 48 56 50 58 C52 56 56 54 62 58 C58 62 54 61 50 60 C46 61 42 62 38 58 Z" fill="#ffffff" stroke="#ddd" stroke-width=".6"/>' +
    '<path d="M40 44 Q44 41 47 44 M53 44 Q56 41 60 44" stroke="#5a3a20" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<path d="M38 39 Q43 36 47 38 M53 38 Q57 36 62 39" stroke="#eee" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
    '<path d="M48 46 Q50 52 52 46" stroke="#c98d68" stroke-width="1.6" fill="none"/>' +
    '<path d="M27 36 C27 14 73 14 73 36 C66 31 34 31 27 36 Z" fill="#7a1f14"/>' +
    '<path d="M25 37 C30 28 70 28 75 37 C75 42 25 42 25 37 Z" fill="#6b4a2e"/>' +
    '<path d="M27 37 C32 33 68 33 73 37" stroke="#8d6a46" stroke-width="2" fill="none"/>' +
    '<path d="M44 18 Q50 12 56 18" stroke="#c9a227" stroke-width="2" fill="none"/>' +
    '</svg>';
  /* Асылбек */
  var BOY = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M18 100 C20 80 32 72 50 72 C68 72 80 80 82 100 Z" fill="#17a398"/>' +
    '<path d="M44 72 L50 86 L56 72" fill="#f6dc8c"/>' +
    '<ellipse cx="50" cy="52" rx="18" ry="20" fill="#e9b88e"/>' +
    '<circle cx="43" cy="51" r="2.3" fill="#2b1a0d"/><circle cx="57" cy="51" r="2.3" fill="#2b1a0d"/>' +
    '<path d="M44 61 Q50 66 56 61" stroke="#a0522d" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<path d="M32 42 L38 12 Q50 6 62 12 L68 42 Z" fill="#fbfaf5" stroke="#ddd" stroke-width="1"/>' +
    '<path d="M29 42 Q50 34 71 42 L70 47 Q50 40 30 47 Z" fill="#1d1d1d"/>' +
    '<path d="M40 22 Q50 18 60 22" stroke="#c9a227" stroke-width="2" fill="none"/>' +
    '</svg>';

  /* Ою-өрнек жолағы (canvas) — юрта белдеуі мен CSS үшін */
  function drawBand(ctx, w, h, bg, fg, fg2) {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = fg; ctx.lineWidth = Math.max(2, h * 0.08); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var tw = h * 1.6, n = Math.ceil(w / tw);
    for (var i = 0; i < n; i++) {
      var cx = i * tw + tw / 2;
      ctx.beginPath();
      ctx.moveTo(cx, h * 0.92); ctx.lineTo(cx, h * 0.58);
      ctx.stroke();
      [-1, 1].forEach(function (s) {
        ctx.beginPath();
        var c0x = cx + s * h * 0.28, c0y = h * 0.42;
        var steps = 30;
        for (var k = 0; k <= steps; k++) {
          var t = k / steps;
          var ang = Math.PI + s * (Math.PI * 0.0) - s * t * Math.PI * 1.7;
          var r = h * 0.28 * (1 - t * 0.72);
          var x = c0x + (s > 0 ? -1 : 1) * 0 + Math.cos(ang) * r * s * -1;
          var y = c0y + Math.sin(ang) * r;
          if (k === 0) ctx.moveTo(cx, h * 0.58); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
      ctx.fillStyle = fg2 || fg;
      ctx.beginPath(); ctx.moveTo(i * tw, h * 0.2); ctx.lineTo(i * tw + h * 0.12, h * 0.5); ctx.lineTo(i * tw, h * 0.8); ctx.lineTo(i * tw - h * 0.12, h * 0.5); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, w, h * 0.07); ctx.fillRect(0, h * 0.93, w, h * 0.07);
  }
  function bandURL(bg, fg, fg2) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 40;
    drawBand(c.getContext('2d'), 256, 40, bg, fg, fg2);
    return c.toDataURL();
  }

  G.ORN = { svg: ornSvg, shanyrak: shanyrak, ELDER: ELDER, BOY: BOY, drawBand: drawBand, bandURL: bandURL, GOLD: GOLD, RED: RED };
})(window);
