/* Xiangqi – 象棋, Chinese chess. UI, lesson, Kotten (an alpha-beta player from motor.js) and
   two players on one device. Test hook: window.__xq. */
(function () {
  'use strict';
  var V = window.VARLDEN, X = window.XQ;
  var NS = 'http://www.w3.org/2000/svg';
  window.__errs = [];
  window.addEventListener('error', function (e) { window.__errs.push(String(e.message)); });

  var URSPRUNG = {
    plats: { namn: 'Kina', varldsdel: 'Asien', lat: 34.8, lon: 114.3 },
    tid: [
      { ar: -203, text: 'kriget mellan Chu och Han – floden på brädet har fått namn efter det' },
      { ar: 1100, text: 'spelet får sin form under Songdynastin (960–1279)' }
    ],
    ord: { sprak: 'kinesiska', skrift: '象棋', lang: 'zh', latin: 'xiàngqí',
      betyder: 'ungefär ”elefantspelet” eller ”figurspelet”', uttal: 'sjiang-tji' },
    visste: [
      'Spelet fick den form det har i dag under Songdynastin, 960–1279. De äldsta pjäserna som hittats är från den tiden.',
      'Floden mitt på brädet kallas ”Chu-floden, Han-gränsen”, efter ett krig mellan Chu och Han runt år 203 före Kristus.',
      'Pjäserna är platta brickor med tecken på, inte figurer. Den som kan spela kan sju kinesiska tecken.',
      'Xiangqi är ett av de spel i världen som flest människor spelar.'
    ],
    osaker: 'Om xiangqi och schack har samma förfader, chaturanga från Indien, är forskarna inte helt överens.',
    slakt: 'Schackfamiljen: xiangqi (Kina) · janggi (Korea) · shogi (Japan) · makruk (Thailand) · schack (Europa).'
  };

  /* The seven pieces: characters for Red and Black, Swedish names */
  var PJAS = {
    1: { r: '帥', s: '將', namn: 'general', lang: 'Generalen går ett steg rakt och stannar i palatset.' },
    2: { r: '仕', s: '士', namn: 'rådgivare', lang: 'Rådgivaren går ett steg snett och stannar i palatset.' },
    3: { r: '相', s: '象', namn: 'elefant', lang: 'Elefanten går två steg snett och får inte gå över floden.' },
    4: { r: '馬', s: '馬', namn: 'häst', lang: 'Hästen går ett steg rakt och ett snett. Står något i vägen kan den inte gå.' },
    5: { r: '車', s: '車', namn: 'vagn', lang: 'Vagnen åker rakt, hur långt som helst.' },
    6: { r: '炮', s: '炮', namn: 'kanon', lang: 'Kanonen åker som vagnen, men tar genom att hoppa över en pjäs.' },
    7: { r: '兵', s: '卒', namn: 'soldat', lang: 'Soldaten går ett steg fram. Efter floden får den också gå åt sidan.' }
  };

  /* ---------------- lessons: one rule at a time ---------------- */
  function bord(list) {
    var b = new Array(90).fill(0);
    list.forEach(function (x) { b[x[1] * 9 + x[2]] = (x[0] === 'r' ? 0 : 8) + x[3]; });
    return b;
  }
  var LEKTION = [
    { titel: 'Vagnen', text: 'Vagnen 車 åker rakt fram, bakåt eller åt sidan – hur långt som helst. Ta den svarta soldaten med vagnen!',
      cells: bord([['r', 9, 0, 5], ['s', 2, 0, 7], ['s', 4, 6, 7]]), mal: { typ: 'ta', ruta: 2 * 9 + 0 } },
    { titel: 'Hästen', text: 'Hästen 馬 går ett steg rakt och sedan ett snett. Står något i vägen på första steget kan den inte gå dit. Ta soldaten!',
      cells: bord([['r', 7, 4, 4], ['r', 6, 4, 7], ['s', 6, 6, 7], ['s', 5, 3, 7]]), mal: { typ: 'ta', ruta: 6 * 9 + 6 } },
    { titel: 'Kanonen', text: 'Kanonen 炮 åker som vagnen. Men när den tar måste den hoppa över precis en pjäs. Ta den svarta vagnen!',
      cells: bord([['r', 8, 1, 6], ['s', 4, 1, 4], ['s', 1, 1, 5], ['s', 8, 6, 7]]), mal: { typ: 'ta', ruta: 1 * 9 + 1 } },
    { titel: 'Elefanten och floden', text: 'Elefanten 相 går två steg snett. Den får inte gå över floden. Ta soldaten – det behövs två drag.',
      cells: bord([['r', 9, 2, 3], ['s', 5, 6, 7]]), mal: { typ: 'ta', ruta: 5 * 9 + 6 } },
    { titel: 'Generalen i palatset', text: 'Generalen 帥 stannar i palatset, rutan med krysset. Generalerna får aldrig stå mitt emot varandra med tom väg emellan. Flytta generalen!',
      cells: bord([['r', 9, 4, 1], ['r', 9, 5, 2], ['s', 0, 3, 1]]), mal: { typ: 'flytta', pjas: 1 } },
    { titel: 'Schack matt', text: 'Hotas generalen är det schack. Kan den inte komma undan är det schack matt – då vinner du! Sätt schack matt med en vagn.',
      cells: bord([['r', 9, 3, 1], ['r', 1, 8, 5], ['r', 6, 0, 5], ['s', 0, 4, 1]]), mal: { typ: 'matt' } }
  ];

  /* ---------------- state ---------------- */
  var NIVA = {
    snall: { depth: 1, quiet: true, noise: 30, namn: 'Snäll' },
    klurig: { depth: 2, noise: 6, namn: 'Klurig' },
    mastare: { depth: 6, ms: 900, namn: 'Mästare' }
  };
  var G = { pos: null, mode: 'kotten', niva: 'snall', vald: -1, mal: [], sista: null, slut: null, tanker: false,
    lektion: -1, historia: [], utanSlag: 0, sett: {}, namn: true, drag: 0 };

  function nyckel() { return G.pos.b.join(',') + '/' + G.pos.turn; }

  function nytt(mode, niva) {
    G.mode = mode; if (niva) G.niva = niva;
    G.lektion = -1; G.pos = X.Pos.start(); G.vald = -1; G.mal = []; G.sista = null; G.slut = null;
    G.historia = []; G.utanSlag = 0; G.sett = {}; G.sett[nyckel()] = 1; G.drag = 0; G.tanker = false;
    V.visa('spel');
    document.getElementById('titel').textContent = mode === 'tva' ? 'Två spelare' : 'Mot Kotten · ' + NIVA[G.niva].namn;
    document.getElementById('nasta').classList.add('dold');
    prata(mode === 'tva' ? 'Röd börjar. Turas om att flytta. Ta den andras general!' :
      'Du spelar röd och börjar. Tryck på en pjäs och sedan dit den ska.');
    rita();
  }

  function lektion(i) {
    G.lektion = i; G.mode = 'lektion';
    var L = LEKTION[i];
    G.pos = new X.Pos(L.cells, 0); G.vald = -1; G.mal = []; G.sista = null; G.slut = null; G.tanker = false;
    V.visa('spel');
    document.getElementById('titel').textContent = 'Lär dig · ' + (i + 1) + ' av ' + LEKTION.length + ' · ' + L.titel;
    document.getElementById('nasta').classList.add('dold');
    prata(L.text);
    rita();
  }

  function prata(t) { document.getElementById('prat').textContent = t; V.kotte(document.getElementById('spelKotte')); }

  function legalaFran(sq) {
    return G.pos.legal().filter(function (m) { return (m >> 7) === sq; }).map(function (m) { return m & 127; });
  }

  function mansklig() {
    if (G.slut || G.tanker) return false;
    if (G.mode === 'kotten') return G.pos.turn === 0;
    return true;
  }

  function tryck(sq) {
    if (!mansklig()) return false;
    var p = G.pos.b[sq];
    if (G.vald >= 0 && G.mal.indexOf(sq) >= 0) { return gor((G.vald << 7) | sq); }
    if (p && X.color(p) === G.pos.turn) {
      G.vald = sq; G.mal = legalaFran(sq);
      V.sma('plock');
      var info = PJAS[X.type(p)], tecken = X.color(p) === 0 ? info.r : info.s;
      if (G.mode !== 'lektion' || !G.mal.length) prata(info.lang.replace(/^(\S+)/, '$1 ' + tecken) + (G.mal.length ? '' : ' Just nu kan den inte flytta.'));
      rita();
      return true;
    }
    if (G.vald >= 0) { G.vald = -1; G.mal = []; rita(); }
    return false;
  }

  function gor(m) {
    var fran = m >> 7, till = m & 127;
    var tog = G.pos.b[till];
    var flyttad = G.pos.b[fran];
    G.historia.push({ m: m, cap: G.pos.make(m) });
    G.sista = m; G.vald = -1; G.mal = []; G.drag++;
    G.utanSlag = tog ? 0 : G.utanSlag + 1;
    var k = nyckel(); G.sett[k] = (G.sett[k] || 0) + 1;
    V.sma(tog ? 'stjarna' : 'plats');
    if (G.mode === 'lektion') { G.pos.turn = 0; return lektionKoll(m, tog, flyttad); }
    efterDrag(tog);
    return true;
  }

  function efterDrag(tog) {
    var pos = G.pos, legal = pos.legal(), schack = pos.inCheck(pos.turn);
    var namn = function (s) { return G.mode === 'kotten' ? (s === 0 ? 'Du' : 'Kotten') : (s === 0 ? 'Röd' : 'Svart'); };
    if (!legal.length) {
      var vinnare = pos.turn ^ 1;
      G.slut = { vinnare: vinnare, hur: schack ? 'matt' : 'patt' };
      var t = schack ? 'Schack matt! ' : 'Inga drag kvar – då förlorar man i xiangqi. ';
      if (G.mode === 'kotten') t += vinnare === 0 ? 'Du vann! Bra spelat!' : 'Kotten vann den här gången. Vill du spela igen?';
      else t += (vinnare === 0 ? 'Röd' : 'Svart') + ' vann!';
      prata(t);
      slutKnapp();
      V.rapport('runda', { vinnare: vinnare === 0 ? 'rod' : 'svart', niva: G.niva, drag: G.drag });
      if (vinnare === 0 || G.mode === 'tva') { document.getElementById('plan').classList.add('fest'); setTimeout(function () { document.getElementById('plan').classList.remove('fest'); }, 800); }
    } else if (G.utanSlag >= 120 || G.sett[nyckel()] >= 3) {
      G.slut = { vinnare: -1, hur: G.utanSlag >= 120 ? 'langt' : 'upprepning' };
      prata(G.utanSlag >= 120 ? 'Oavgjort: 60 drag var utan att någon tog en pjäs.' : 'Oavgjort: samma ställning har kommit tre gånger.');
      slutKnapp();
    } else if (schack) {
      prata(G.mode === 'kotten' && pos.turn === 0 ? 'Schack! Din general är hotad. Rädda den!' : 'Schack! ' + namn(pos.turn) + ' måste rädda generalen.');
    } else if (G.mode === 'tva') {
      prata((pos.turn === 0 ? 'Röds' : 'Svarts') + ' tur.' + (tog ? ' En pjäs togs!' : ''));
    } else if (pos.turn === 0) {
      prata(tog && X.color(tog) === 0 ? 'Kotten tog din ' + PJAS[X.type(tog)].namn + '. Din tur.' : 'Din tur.');
    }
    rita();
    if (!G.slut && G.mode === 'kotten' && pos.turn === 1) kottenSpelar();
  }

  function slutKnapp() {
    var n = document.getElementById('nasta');
    n.textContent = 'Spela igen'; n.classList.remove('dold');
  }

  function kottenSpelar(direkt) {
    G.tanker = true;
    prata('Kotten tänker …');
    rita();
    return new Promise(function (res) {
      setTimeout(function () {
        var m = X.bestMove(G.pos, NIVA[G.niva]);
        G.tanker = false;
        if (m != null) {
          var tog = G.pos.b[m & 127];
          G.historia.push({ m: m, cap: G.pos.make(m) });
          G.sista = m; G.drag++;
          G.utanSlag = tog ? 0 : G.utanSlag + 1;
          var k = nyckel(); G.sett[k] = (G.sett[k] || 0) + 1;
          V.sma(tog ? 'plock' : 'plats');
          efterDrag(tog);
        }
        res(m);
      }, direkt ? 0 : 350);
    });
  }

  function lektionKoll(m, tog, flyttad) {
    var L = LEKTION[G.lektion], klar = false;
    if (L.mal.typ === 'ta') klar = (m & 127) === L.mal.ruta;
    else if (L.mal.typ === 'flytta') klar = X.type(flyttad) === L.mal.pjas;
    else if (L.mal.typ === 'matt') {
      G.pos.turn = 1;
      klar = !G.pos.legal().length && G.pos.inCheck(1);
      var schack = G.pos.inCheck(1);
      G.pos.turn = 0;
      if (!klar) {
        prata(schack ? 'Schack – men generalen kan fly. Försök igen: den ena vagnen stänger raden, den andra ger schack.' :
          'Inte schack än. Försök igen! Tips: en vagn står redan på rad två.');
        rita();
        setTimeout(function () { if (G.lektion >= 0 && !G.slut) lektion(G.lektion); }, 1800);
        return true;
      }
    }
    if (klar) {
      G.slut = { vinnare: 0, hur: 'lektion' };
      prata(G.lektion < LEKTION.length - 1 ? 'Bra! Nu nästa pjäs.' : 'Schack matt! Nu kan du reglerna. Spela mot Kotten!');
      var n = document.getElementById('nasta');
      n.textContent = G.lektion < LEKTION.length - 1 ? 'Nästa' : 'Spela mot Kotten';
      n.classList.remove('dold');
      V.rapport('lektion', G.lektion + 1);
    } else if (L.mal.typ === 'ta' && tog) {
      prata('Du tog en pjäs, men inte den rätta. Börja om och prova igen.');
      setTimeout(function () { if (G.lektion >= 0) lektion(G.lektion); }, 1500);
    } else {
      prata(L.text);
    }
    rita();
    return true;
  }

  function angra() {
    if (G.tanker || G.mode === 'lektion' || !G.historia.length) return;
    var steg = G.mode === 'kotten' ? (G.pos.turn === 0 ? 2 : 1) : 1;
    while (steg-- > 0 && G.historia.length) {
      var h = G.historia.pop();
      var k = nyckel(); if (G.sett[k]) G.sett[k]--;
      G.pos.unmake(h.m, h.cap);
      G.drag--;
    }
    G.slut = null; G.vald = -1; G.mal = [];
    G.sista = G.historia.length ? G.historia[G.historia.length - 1].m : null;
    document.getElementById('nasta').classList.add('dold');
    prata('Ångrat. Din tur.');
    rita();
  }

  /* ---------------- drawing ---------------- */
  var S = 60, M = 34;
  function X0(c) { return M + c * S; }
  function Y0(r) { return M + r * S; }
  function el(tag, a, p, t) {
    var e = document.createElementNS(NS, tag);
    for (var k in a) e.setAttribute(k, a[k]);
    if (t != null) e.textContent = t;
    if (p) p.appendChild(e);
    return e;
  }

  function rita() {
    var svg = document.getElementById('bradet');
    svg.innerHTML = '';
    var W = 2 * M + 8 * S, H = 2 * M + 9 * S;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    el('rect', { x: 4, y: 4, width: W - 8, height: H - 8, rx: 16, class: 'tra' }, svg);
    var g = el('g', { class: 'linjer' }, svg);
    for (var r = 0; r < 10; r++) el('line', { x1: X0(0), y1: Y0(r), x2: X0(8), y2: Y0(r) }, g);
    for (var c = 0; c < 9; c++) {
      if (c === 0 || c === 8) el('line', { x1: X0(c), y1: Y0(0), x2: X0(c), y2: Y0(9) }, g);
      else { el('line', { x1: X0(c), y1: Y0(0), x2: X0(c), y2: Y0(4) }, g); el('line', { x1: X0(c), y1: Y0(5), x2: X0(c), y2: Y0(9) }, g); }
    }
    [[0, 2], [7, 9]].forEach(function (rr) {
      el('line', { x1: X0(3), y1: Y0(rr[0]), x2: X0(5), y2: Y0(rr[1]) }, g);
      el('line', { x1: X0(5), y1: Y0(rr[0]), x2: X0(3), y2: Y0(rr[1]) }, g);
    });
    el('text', { x: X0(2), y: Y0(4.5) + 10, class: 'flod' }, svg, '楚 河');
    el('text', { x: X0(6), y: Y0(4.5) + 10, class: 'flod' }, svg, '漢 界');
    el('text', { x: X0(4), y: Y0(4.5) + 6, class: 'flodsv' }, svg, 'floden');

    var pos = G.pos;
    if (G.sista != null) {
      [G.sista >> 7, G.sista & 127].forEach(function (sq) {
        el('rect', { x: X0(sq % 9) - 28, y: Y0((sq / 9) | 0) - 28, width: 56, height: 56, rx: 10, class: 'sista' }, svg);
      });
    }
    var kungHot = pos.inCheck(pos.turn) ? pos.kpos[pos.turn] : -1;
    for (var sq = 0; sq < 90; sq++) {
      var p = pos.b[sq], x = X0(sq % 9), y = Y0((sq / 9) | 0);
      var hit = el('rect', { x: x - S / 2, y: y - S / 2, width: S, height: S, class: 'ruta', 'data-sq': sq }, svg);
      if (p) {
        var t = X.type(p), sida = X.color(p);
        var pg = el('g', { class: 'pjas ' + (sida === 0 ? 'rod' : 'svart') + (sq === G.vald ? ' vald' : '') + (sq === kungHot ? ' hotad' : '') }, svg);
        el('circle', { cx: x, cy: y, r: 27, class: 'skiva' }, pg);
        el('circle', { cx: x, cy: y, r: 22, class: 'ring' }, pg);
        el('text', { x: x, y: y + (G.namn ? 4 : 10), class: 'tecken' }, pg, sida === 0 ? PJAS[t].r : PJAS[t].s);
        if (G.namn) el('text', { x: x, y: y + 21, class: 'svnamn' + (PJAS[t].namn.length > 7 ? ' lang' : '') }, pg, PJAS[t].namn);
        hit.setAttribute('aria-label', (sida === 0 ? 'röd ' : 'svart ') + PJAS[t].namn);
      }
      if (G.mal.indexOf(sq) >= 0) {
        el(p ? 'circle' : 'circle', p ? { cx: x, cy: y, r: 29, class: 'malring' } : { cx: x, cy: y, r: 10, class: 'malprick' }, svg);
      }
    }
    var info = document.getElementById('tur');
    if (G.mode === 'lektion') info.textContent = '';
    else info.textContent = G.slut ? '' : (G.mode === 'kotten' ? (pos.turn === 0 ? 'Din tur (röd)' : 'Kottens tur (svart)') : (pos.turn === 0 ? 'Röds tur' : 'Svarts tur'));
    document.getElementById('angra').classList.toggle('dold', G.mode === 'lektion');
  }

  /* ---------------- menu ---------------- */
  function meny() {
    var lista = document.getElementById('pjaslista');
    [5, 4, 3, 2, 1, 6, 7].forEach(function (t) {
      var d = document.createElement('div');
      d.className = 'pjasinfo';
      d.innerHTML = '<span class="mini rod" lang="zh">' + PJAS[t].r + '</span><span class="mini svart" lang="zh">' + PJAS[t].s +
        '</span><span><b>' + PJAS[t].namn[0].toUpperCase() + PJAS[t].namn.slice(1) + '</b> – ' + PJAS[t].lang + '</span>';
      lista.appendChild(d);
    });
    var nb = document.querySelectorAll('#nivaer .knapp');
    for (var i = 0; i < nb.length; i++) {
      nb[i].addEventListener('click', function () {
        G.niva = this.dataset.niva;
        for (var j = 0; j < nb.length; j++) nb[j].classList.toggle('vald', nb[j] === this);
        V.sma('knapp');
      });
    }
    document.getElementById('larDig').addEventListener('click', function () { lektion(0); });
    document.getElementById('motKotten').addEventListener('click', function () { nytt('kotten'); });
    document.getElementById('tvaSpelare').addEventListener('click', function () { nytt('tva'); });
    document.getElementById('hem').addEventListener('click', function () { G.lektion = -1; V.visa('meny'); V.kotte(document.getElementById('menyKotte')); });
    document.getElementById('angra').addEventListener('click', angra);
    document.getElementById('namnKnapp').addEventListener('click', function () {
      G.namn = !G.namn; this.textContent = G.namn ? 'Göm svenska namn' : 'Visa svenska namn'; rita();
    });
    document.getElementById('nasta').addEventListener('click', function () {
      if (G.mode === 'lektion') { if (G.lektion < LEKTION.length - 1) lektion(G.lektion + 1); else nytt('kotten', 'snall'); }
      else nytt(G.mode);
    });
    document.getElementById('bradet').addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-sq]') : null;
      if (!t) {
        /* a tap on a piece's text or on a marker: find the point under it */
        var svg = this, pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
        var q = pt.matrixTransform(svg.getScreenCTM().inverse());
        var c = Math.round((q.x - M) / S), r = Math.round((q.y - M) / S);
        if (c >= 0 && c <= 8 && r >= 0 && r <= 9) tryck(r * 9 + c);
        return;
      }
      tryck(+t.getAttribute('data-sq'));
    });
    V.ursprung(document.getElementById('ursprung'), URSPRUNG);
    V.kotte(document.getElementById('menyKotte'));
  }
  meny();

  function sqOf(a) { return typeof a === 'number' ? a : a[0] * 9 + a[1]; }
  window.__xq = {
    start: function (mode, niva) { nytt(mode || 'kotten', niva || 'snall'); return this.state(); },
    lesson: function (i) { lektion(i || 0); return this.state(); },
    tap: function (r, c) { return tryck(r * 9 + c); },
    /* move from [r,c] to [r,c] (as a person would) */
    move: function (f, t) {
      var fs = sqOf(f), ts = sqOf(t);
      if (!tryck(fs)) return false;
      return tryck(ts);
    },
    legal: function () { return G.pos.legal().map(function (m) { return [[(m >> 7) / 9 | 0, (m >> 7) % 9], [(m & 127) / 9 | 0, (m & 127) % 9]]; }); },
    /* the engine's choice for the side to move (for tests: let Red play with a deeper search) */
    best: function (depth, ms) {
      var m = X.bestMove(G.pos, { depth: depth || 3, ms: ms || 0 });
      return m == null ? null : [[(m >> 7) / 9 | 0, (m >> 7) % 9], [(m & 127) / 9 | 0, (m & 127) % 9]];
    },
    kotten: function () { return kottenSpelar(true); },
    next: function () { document.getElementById('nasta').click(); return this.state(); },
    undo: function () { angra(); return this.state(); },
    state: function () {
      var rows = [];
      for (var r = 0; r < 10; r++) {
        var s = '';
        for (var c = 0; c < 9; c++) { var p = G.pos.b[r * 9 + c]; s += p ? '.KAEHRCP'[X.type(p)][X.color(p) ? 'toLowerCase' : 'toString']() : '.'; }
        rows.push(s);
      }
      return { mode: G.mode, level: G.niva, turn: G.pos.turn === 0 ? 'red' : 'black', board: rows,
        check: G.pos.inCheck(G.pos.turn), over: G.slut, thinking: G.tanker, moves: G.drag, lesson: G.lektion,
        selected: G.vald, text: document.getElementById('prat').textContent, errs: window.__errs.slice() };
    }
  };
})();
