(function () {
  'use strict';

  var DEFAULTS = {
    gasPreco: '6,00',
    gasCons: '11',
    etPreco: '4,20',
    etCons: '8',
    dist: '180'
  };

  var LIMITS = {
    gasPreco: { min: 0.01, max: 100, label: 'Preço da gasolina', unit: 'R$/L' },
    gasCons:  { min: 0.1,  max: 100, label: 'Consumo na gasolina', unit: 'km/L' },
    etPreco:  { min: 0.01, max: 100, label: 'Preço do etanol', unit: 'R$/L' },
    etCons:   { min: 0.1,  max: 100, label: 'Consumo no etanol', unit: 'km/L' },
    dist:     { min: 0.1,  max: 20000, label: 'Distância total', unit: 'km' }
  };

  function parseDecimal(raw) {
    if (typeof raw !== 'string') return { ok: false, reason: 'empty' };
    var s = raw.trim();
    if (!s) return { ok: false, reason: 'empty' };
    // Reject mixed separators or multiple separators (e.g. 10.000,50 or 1.2.3)
    if (!/^\d+(?:[.,]\d+)?$/.test(s)) {
      return { ok: false, reason: 'format' };
    }
    var n = Number(s.replace(',', '.'));
    if (!Number.isFinite(n)) return { ok: false, reason: 'format' };
    return { ok: true, value: n };
  }

  function validateField(key, raw) {
    var cfg = LIMITS[key];
    var parsed = parseDecimal(raw);
    if (!parsed.ok) {
      if (parsed.reason === 'empty') {
        return { ok: false, msg: 'Informe ' + cfg.label.toLowerCase() + ' (' + cfg.unit + ').' };
      }
      if (key === 'dist') {
        return { ok: false, msg: 'Digite só números e vírgula ou ponto decimal (ex.: 180 ou 10000, sem separador de milhar).' };
      }
      return { ok: false, msg: 'Digite um número válido com vírgula ou ponto decimal.' };
    }
    if (parsed.value < cfg.min || parsed.value > cfg.max) {
      return {
        ok: false,
        msg: 'Use um valor entre ' + formatNum(cfg.min, 2) + ' e ' + formatNum(cfg.max, 0) + ' ' + cfg.unit + '.'
      };
    }
    return { ok: true, value: parsed.value };
  }

  function formatNum(n, maxFrac, minFrac) {
    var mn = typeof minFrac === 'number' ? minFrac : 0;
    return n.toLocaleString('pt-BR', {
      minimumFractionDigits: mn,
      maximumFractionDigits: maxFrac
    });
  }

  function formatBRL(n) {
    return 'R$ ' + formatNum(n, 2, 2);
  }

  function formatKmCost(n) {
    return 'R$ ' + formatNum(n, 6, 2) + '/km';
  }

  function formatLimit(n) {
    return 'R$ ' + formatNum(n, 4, 2) + '/L';
  }

  function compute(v) {
    var gasLitros = v.dist / v.gasCons;
    var gasKm = v.gasPreco / v.gasCons;
    var gas100 = 100 * gasKm;
    var gasTotal = v.dist * gasKm;

    var etLitros = v.dist / v.etCons;
    var etKm = v.etPreco / v.etCons;
    var et100 = 100 * etKm;
    var etTotal = v.dist * etKm;

    var etLimite = (v.gasPreco * v.etCons) / v.gasCons;

    var eps = 1e-12;
    var winner = 'tie';
    if (Math.abs(etKm - gasKm) >= eps) {
      winner = etKm < gasKm ? 'etanol' : 'gasolina';
    }

    var diffTotal = Math.abs(gasTotal - etTotal);
    var maxTotal = Math.max(gasTotal, etTotal);
    var diffPct = maxTotal > 0 ? (diffTotal / maxTotal) * 100 : 0;

    return {
      gas: { litros: gasLitros, km: gasKm, c100: gas100, total: gasTotal },
      et:  { litros: etLitros,  km: etKm,  c100: et100,  total: etTotal },
      etLimite: etLimite,
      winner: winner,
      diffTotal: diffTotal,
      diffPct: diffPct
    };
  }

  // Export for Node unit tests
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { parseDecimal: parseDecimal, validateField: validateField, compute: compute };
    return;
  }

  // Browser runtime
  var themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-ct-theme') === 'dark' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-ct-theme', cur === 'dark' ? 'light' : 'dark');
    });
  }

  var inputs = {
    gasPreco: document.getElementById('gas-preco'),
    gasCons:  document.getElementById('gas-cons'),
    etPreco:  document.getElementById('et-preco'),
    etCons:   document.getElementById('et-cons'),
    dist:     document.getElementById('viagem-dist')
  };
  if (!inputs.gasPreco) return;

  var errs = {
    gasPreco: document.getElementById('err-gas-preco'),
    gasCons:  document.getElementById('err-gas-cons'),
    etPreco:  document.getElementById('err-et-preco'),
    etCons:   document.getElementById('err-et-cons'),
    dist:     document.getElementById('err-viagem-dist')
  };

  var demoBadge = document.getElementById('demo-badge');
  var resultBox = document.getElementById('resultado-box');
  var resetBtn = document.getElementById('btn-restaurar');

  function isDefaultState() {
    return Object.keys(DEFAULTS).every(function (k) {
      return inputs[k].value.trim() === DEFAULTS[k];
    });
  }

  function render() {
    if (demoBadge) demoBadge.hidden = !isDefaultState();

    var vals = {};
    var missing = [];
    Object.keys(inputs).forEach(function (k) {
      var res = validateField(k, inputs[k].value);
      if (res.ok) {
        vals[k] = res.value;
        inputs[k].setAttribute('aria-invalid', 'false');
        errs[k].textContent = '';
      } else {
        inputs[k].setAttribute('aria-invalid', 'true');
        errs[k].textContent = res.msg;
        missing.push(LIMITS[k].label);
      }
    });

    if (missing.length > 0) {
      resultBox.innerHTML =
        '<div class="verdict verdict--error">' +
          '<span class="verdict__tag">Dados incompletos ou inválidos</span>' +
          '<p class="verdict__title">Ajuste os campos indicados para calcular</p>' +
          '<p class="verdict__sub">Falta preencher ou corrigir: ' + missing.join(', ') + '. Resultados anteriores foram limpos.</p>' +
        '</div>';
      return;
    }

    var r = compute(vals);
    var tag = 'Resultado estimado';
    var title = 'Empate matemático entre etanol e gasolina';
    var sub = 'Com os preços e consumos informados, ambos custam ' + formatKmCost(r.gas.km) + ' (' + formatBRL(r.gas.total) + ' no trajeto).';

    if (r.winner === 'etanol') {
      tag = 'Menor custo estimado: Etanol';
      title = 'Etanol economiza ' + formatBRL(r.diffTotal) + ' (' + formatNum(r.diffPct, 2, 2) + '%)';
      sub = 'Para ' + formatNum(vals.dist, 2) + ' km com os dados informados, o etanol custa menos que a gasolina.';
    } else if (r.winner === 'gasolina') {
      tag = 'Menor custo estimado: Gasolina';
      title = 'Gasolina economiza ' + formatBRL(r.diffTotal) + ' (' + formatNum(r.diffPct, 2, 2) + '%)';
      sub = 'Para ' + formatNum(vals.dist, 2) + ' km com os dados informados, a gasolina custa menos que o etanol.';
    }

    var gasPill = r.winner === 'gasolina' ? '<span class="res-box__pill">Mais econômico</span>' : (r.winner === 'tie' ? '<span class="res-box__pill">Empate</span>' : '');
    var etPill  = r.winner === 'etanol'   ? '<span class="res-box__pill">Mais econômico</span>' : (r.winner === 'tie' ? '<span class="res-box__pill">Empate</span>' : '');

    var equilNote = 'Preço-limite do etanol para empatar com a gasolina: <strong>' + formatLimit(r.etLimite) + '</strong>. ';
    if (r.winner === 'etanol') {
      equilNote += 'O valor informado (' + formatBRL(vals.etPreco) + '/L) está abaixo desse limite.';
    } else if (r.winner === 'gasolina') {
      equilNote += 'O valor informado (' + formatBRL(vals.etPreco) + '/L) está acima desse limite.';
    } else {
      equilNote += 'O valor informado (' + formatBRL(vals.etPreco) + '/L) coincide exatamente com o ponto de equilíbrio.';
    }

    resultBox.innerHTML =
      '<div class="verdict">' +
        '<span class="verdict__tag">' + tag + '</span>' +
        '<p class="verdict__title">' + title + '</p>' +
        '<p class="verdict__sub">' + sub + '</p>' +
      '</div>' +
      '<div class="compare-cards">' +
        '<div class="res-box' + (r.winner === 'gasolina' ? ' res-box--winner' : '') + '">' +
          '<div class="res-box__head"><span class="res-box__name">Gasolina</span>' + gasPill + '</div>' +
          '<p class="res-box__total">' + formatBRL(r.gas.total) + '</p>' +
          '<ul class="res-metrics">' +
            '<li>Litros: <strong>' + formatNum(r.gas.litros, 2) + ' L</strong></li>' +
            '<li>Por km: <strong>' + formatKmCost(r.gas.km) + '</strong></li>' +
            '<li>Por 100 km: <strong>' + formatBRL(r.gas.c100) + '</strong></li>' +
          '</ul>' +
        '</div>' +
        '<div class="res-box' + (r.winner === 'etanol' ? ' res-box--winner' : '') + '">' +
          '<div class="res-box__head"><span class="res-box__name">Etanol</span>' + etPill + '</div>' +
          '<p class="res-box__total">' + formatBRL(r.et.total) + '</p>' +
          '<ul class="res-metrics">' +
            '<li>Litros: <strong>' + formatNum(r.et.litros, 2) + ' L</strong></li>' +
            '<li>Por km: <strong>' + formatKmCost(r.et.km) + '</strong></li>' +
            '<li>Por 100 km: <strong>' + formatBRL(r.et.c100) + '</strong></li>' +
          '</ul>' +
        '</div>' +
      '</div>' +
      '<div class="equil-box">' + equilNote + '</div>';
  }

  Object.keys(inputs).forEach(function (k) {
    inputs[k].addEventListener('input', render);
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      Object.keys(DEFAULTS).forEach(function (k) {
        inputs[k].value = DEFAULTS[k];
      });
      render();
    });
  }

  var presetBtns = document.querySelectorAll('.preset-btn[data-dist]');
  presetBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      inputs.dist.value = b.getAttribute('data-dist') || '';
      render();
    });
  });

  render();
})();
