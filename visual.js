/* Figura viva: redesenha a cada cálculo com os números que app.js já calculou. */
(function () {
  'use strict';
  var fig = function (id, inner, box) { var el = document.getElementById(id || 'fig'); if (el) el.innerHTML = '<svg viewBox="0 0 ' + (box || '480 180') + '">' + inner + '</svg>'; };
  var R = function (x, y, w, h, c, r, more) { return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + Math.max(0, w).toFixed(1) + '" height="' + Math.max(0, h).toFixed(1) + '" rx="' + (r == null ? 6 : Math.min(r, w / 2, h / 2)).toFixed(1) + '" class="' + c + '"' + (more || '') + '/>'; };
  var X = function (x, y, s, c, a) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '"' + (c ? ' class="' + c + '"' : '') + (a ? ' text-anchor="' + a + '"' : '') + '>' + s + '</text>'; };
  var nf = function (n, d) { return n.toLocaleString('pt-BR', { maximumFractionDigits: d == null ? 2 : d }); };
  var brl = function (n) { return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); };
  // Dois tanques: a altura é o custo da viagem. Embaixo, o preço do etanol contra o preço-limite.
  function tank(x, cost, max, name, win, ghost) {
    var h = max ? 118 * cost / max : 70, y = 132 - h;
    return R(x, 8, 150, 128, 'fs', 18) + '<clipPath id="t' + x + '"><rect x="' + (x + 6) + '" y="14" width="138" height="116" rx="13"/></clipPath><g clip-path="url(#t' + x + ')">' + R(x + 6, y, 138, h + 4, ghost ? 'fg' : win ? 'f1' : 'f2', 0) + '</g>' + X(x + 75, 158, name, win ? 'b' : '', 'middle');
  }
  Kit.onCalc(function (d) {
    if (!d) return fig('fig', tank(60, 1, 2, 'Gasolina', false, true) + tank(270, 1, 2, 'Etanol', false, true), '480 166');
    var g = d.r.gas.total, e = d.r.et.total, m = Math.max(g, e), tie = d.r.winner === 'tie';
    var s = tank(60, g, m, 'Gasolina ' + brl(g), tie || d.r.winner === 'gasolina') + tank(270, e, m, 'Etanol ' + brl(e), tie || d.r.winner === 'etanol');
    var lim = d.r.etLimite, p = d.v.etPreco, top = Math.max(lim, p) * 1.25, xl = 480 * lim / top, xp = 480 * p / top;
    s += R(0, 200, 480, 12, 'f2', 6) + R(0, 200, xl, 12, 'f1', 6) + '<circle cx="' + xp.toFixed(1) + '" cy="206" r="11" class="fs s1" stroke-width="5"/>' +
      '<line x1="' + xl.toFixed(1) + '" x2="' + xl.toFixed(1) + '" y1="192" y2="220" class="s1" stroke-width="3" stroke-linecap="round"/>' +
      X(0, 238, 'etanol compensa até ' + brl(lim), 'b') + X(480, 238, 'você informou ' + brl(p), '', 'end');
    fig('fig', s, '480 246');
  });
})();
