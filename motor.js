/* Xiangqi rules and search (no DOM). Board: 10 rows x 9 columns, sq = r * 9 + c.
   Row 0 is Black's back rank (top), row 9 Red's (bottom); the river lies between rows 4 and 5.
   Pieces: 0 empty; Red 1..7, Black 9..15 (8 + type). Types: 1 general, 2 advisor, 3 elephant,
   4 horse, 5 chariot, 6 cannon, 7 soldier. Side 0 = Red, 1 = Black. A move is (from << 7) | to.
   Win: the side to move with no legal move loses (checkmate, and also stalemate, as in xiangqi). */
(function (root) {
  'use strict';
  var K = 1, A = 2, E = 3, H = 4, R = 5, C = 6, P = 7;
  var VAL = [0, 0, 20, 20, 40, 90, 45, 10];
  var MATE = 100000;

  function color(p) { return p >> 3; }
  function type(p) { return p & 7; }
  function inPalace(r, c, side) { return c >= 3 && c <= 5 && (side === 0 ? r >= 7 && r <= 9 : r >= 0 && r <= 2); }
  function ownHalf(r, side) { return side === 0 ? r >= 5 : r <= 4; }

  function Pos(cells, turn) {
    this.b = cells.slice();
    this.turn = turn || 0;
    this.kpos = [-1, -1];
    for (var i = 0; i < 90; i++) if (type(this.b[i]) === K) this.kpos[color(this.b[i])] = i;
  }

  Pos.start = function () {
    var b = new Array(90).fill(0);
    var back = [R, H, E, A, K, A, E, H, R];
    for (var c = 0; c < 9; c++) { b[c] = 8 + back[c]; b[81 + c] = back[c]; }
    b[2 * 9 + 1] = 8 + C; b[2 * 9 + 7] = 8 + C; b[7 * 9 + 1] = C; b[7 * 9 + 7] = C;
    for (c = 0; c < 9; c += 2) { b[3 * 9 + c] = 8 + P; b[6 * 9 + c] = P; }
    return new Pos(b, 0);
  };

  /* pseudo-legal moves of one side, pushed to out */
  Pos.prototype.gen = function (side, out, capturesOnly) {
    var b = this.b;
    function add(f, t) {
      var q = b[t];
      if (q && color(q) === side) return;
      if (capturesOnly && !q) return;
      out.push((f << 7) | t);
    }
    for (var f = 0; f < 90; f++) {
      var p = b[f];
      if (!p || color(p) !== side) continue;
      var r = (f / 9) | 0, c = f - r * 9, t = type(p), i, nr, nc;
      if (t === K) {
        for (i = 0; i < 4; i++) {
          nr = r + [1, -1, 0, 0][i]; nc = c + [0, 0, 1, -1][i];
          if (inPalace(nr, nc, side)) add(f, nr * 9 + nc);
        }
      } else if (t === A) {
        for (i = 0; i < 4; i++) {
          nr = r + [1, 1, -1, -1][i]; nc = c + [1, -1, 1, -1][i];
          if (inPalace(nr, nc, side)) add(f, nr * 9 + nc);
        }
      } else if (t === E) {
        for (i = 0; i < 4; i++) {
          var dr = [1, 1, -1, -1][i], dc = [1, -1, 1, -1][i];
          nr = r + 2 * dr; nc = c + 2 * dc;
          if (nr < 0 || nr > 9 || nc < 0 || nc > 8 || !ownHalf(nr, side)) continue;
          if (b[(r + dr) * 9 + c + dc]) continue;   /* the elephant's eye is blocked */
          add(f, nr * 9 + nc);
        }
      } else if (t === H) {
        for (i = 0; i < 8; i++) {
          var a = [2, 2, -2, -2, 1, -1, 1, -1][i], d = [1, -1, 1, -1, 2, 2, -2, -2][i];
          nr = r + a; nc = c + d;
          if (nr < 0 || nr > 9 || nc < 0 || nc > 8) continue;
          var lr = r + (a === 2 || a === -2 ? a / 2 : 0), lc = c + (d === 2 || d === -2 ? d / 2 : 0);
          if (b[lr * 9 + lc]) continue;              /* the horse's leg is blocked */
          add(f, nr * 9 + nc);
        }
      } else if (t === R || t === C) {
        for (i = 0; i < 4; i++) {
          var sr = [1, -1, 0, 0][i], sc = [0, 0, 1, -1][i], screen = false;
          nr = r + sr; nc = c + sc;
          while (nr >= 0 && nr <= 9 && nc >= 0 && nc <= 8) {
            var s = nr * 9 + nc, q = b[s];
            if (!screen) {
              if (!q) { if (!capturesOnly) out.push((f << 7) | s); }
              else if (t === R) { if (color(q) !== side) out.push((f << 7) | s); break; }
              else screen = true;
            } else if (q) {
              if (color(q) !== side) out.push((f << 7) | s);
              break;
            }
            nr += sr; nc += sc;
          }
        }
      } else if (t === P) {
        var fw = side === 0 ? -1 : 1;
        nr = r + fw;
        if (nr >= 0 && nr <= 9) add(f, nr * 9 + c);
        if (!ownHalf(r, side)) {
          if (c > 0) add(f, r * 9 + c - 1);
          if (c < 8) add(f, r * 9 + c + 1);
        }
      }
    }
    return out;
  };

  /* is the general of `side` attacked (the facing generals count as an attack)? */
  Pos.prototype.inCheck = function (side) {
    var k = this.kpos[side];
    if (k < 0) return false;
    var b = this.b, r = (k / 9) | 0, c = k - r * 9, en = side ^ 1, i;
    for (i = 0; i < 4; i++) {
      var sr = [1, -1, 0, 0][i], sc = [0, 0, 1, -1][i], nr = r + sr, nc = c + sc, seen = 0;
      while (nr >= 0 && nr <= 9 && nc >= 0 && nc <= 8) {
        var q = b[nr * 9 + nc];
        if (q) {
          if (seen === 0) {
            if (color(q) === en && (type(q) === R || (type(q) === K && sc === 0))) return true;
            seen = 1;
          } else {
            if (color(q) === en && type(q) === C) return true;
            break;
          }
        }
        nr += sr; nc += sc;
      }
    }
    for (i = 0; i < 8; i++) {
      var a = [2, 2, -2, -2, 1, -1, 1, -1][i], d = [1, -1, 1, -1, 2, 2, -2, -2][i];
      var hr = r - a, hc = c - d;
      if (hr < 0 || hr > 9 || hc < 0 || hc > 8) continue;
      var hp = b[hr * 9 + hc];
      if (!hp || color(hp) !== en || type(hp) !== H) continue;
      var lr = hr + (a === 2 || a === -2 ? a / 2 : 0), lc = hc + (d === 2 || d === -2 ? d / 2 : 0);
      if (!b[lr * 9 + lc]) return true;
    }
    var fwEn = en === 0 ? -1 : 1;   /* enemy soldiers move this way */
    var pr = r - fwEn;
    if (pr >= 0 && pr <= 9) { var pp = b[pr * 9 + c]; if (pp && color(pp) === en && type(pp) === P) return true; }
    for (i = -1; i <= 1; i += 2) {
      var sc2 = c + i;
      if (sc2 < 0 || sc2 > 8) continue;
      var sp = b[r * 9 + sc2];
      if (sp && color(sp) === en && type(sp) === P && !ownHalf(r, en)) return true;
    }
    return false;
  };

  Pos.prototype.make = function (m) {
    var f = m >> 7, t = m & 127, p = this.b[f], cap = this.b[t];
    this.b[t] = p; this.b[f] = 0;
    if (type(p) === K) this.kpos[color(p)] = t;
    if (cap && type(cap) === K) this.kpos[color(cap)] = -1;
    this.turn ^= 1;
    return cap;
  };
  Pos.prototype.unmake = function (m, cap) {
    var f = m >> 7, t = m & 127, p = this.b[t];
    this.b[f] = p; this.b[t] = cap;
    if (type(p) === K) this.kpos[color(p)] = f;
    if (cap && type(cap) === K) this.kpos[color(cap)] = t;
    this.turn ^= 1;
  };

  Pos.prototype.legal = function (capturesOnly) {
    var side = this.turn, ms = this.gen(side, [], capturesOnly), out = [];
    for (var i = 0; i < ms.length; i++) {
      var cap = this.make(ms[i]);
      if (!this.inCheck(side)) out.push(ms[i]);
      this.unmake(ms[i], cap);
    }
    return out;
  };

  /* static evaluation from Red's point of view */
  Pos.prototype.evalRed = function () {
    var s = 0, b = this.b;
    for (var i = 0; i < 90; i++) {
      var p = b[i];
      if (!p) continue;
      var t = type(p), side = color(p), r = (i / 9) | 0, c = i - r * 9, v = VAL[t];
      if (t === P && !ownHalf(r, side)) {
        var deep = side === 0 ? 4 - r : r - 5;
        v += 10 + (4 - Math.abs(c - 4)) * 2 + (deep < 4 ? deep * 2 : 2);
      } else if (t === H) {
        v += (4 - Math.abs(c - 4)) + (side === 0 ? 9 - r : r) * 0.6;
      } else if (t === C && (c === 4)) {
        v += 3;
      } else if (t === R) {
        v += (side === 0 ? 9 - r : r) * 0.3;
      }
      s += side === 0 ? v : -v;
    }
    return s;
  };

  function orderKey(pos, m) {
    var cap = pos.b[m & 127];
    return cap ? 1000 + VAL[type(cap)] * 10 - VAL[type(pos.b[m >> 7])] : 0;
  }
  function sortMoves(pos, ms, first) {
    var keyed = ms.map(function (m) { return [m === first ? 1e9 : orderKey(pos, m), m]; });
    keyed.sort(function (x, y) { return y[0] - x[0]; });
    return keyed.map(function (k) { return k[1]; });
  }

  function Search(pos, deadline) { this.pos = pos; this.deadline = deadline; this.nodes = 0; this.stop = false; }

  Search.prototype.quiesce = function (alpha, beta, qd) {
    var pos = this.pos;
    var stand = (pos.turn === 0 ? 1 : -1) * pos.evalRed();
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    if (qd <= 0) return stand;
    var ms = sortMoves(pos, pos.gen(pos.turn, [], true));
    for (var i = 0; i < ms.length; i++) {
      var side = pos.turn, cap = pos.make(ms[i]);
      if (pos.inCheck(side)) { pos.unmake(ms[i], cap); continue; }
      var sc = type(cap) === K ? MATE : -this.quiesce(-beta, -alpha, qd - 1);
      pos.unmake(ms[i], cap);
      if (sc >= beta) return sc;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  };

  Search.prototype.negamax = function (depth, alpha, beta, ply) {
    var pos = this.pos;
    if ((++this.nodes & 1023) === 0 && this.deadline && Date.now() > this.deadline) this.stop = true;
    if (this.stop) return 0;
    var ms = pos.legal();
    if (!ms.length) return -MATE + ply;
    var inCheck = pos.inCheck(pos.turn);
    if (depth <= 0 && !inCheck) return this.quiesce(alpha, beta, 4);
    if (depth <= 0) depth = 1;   /* look one more move when in check */
    ms = sortMoves(pos, ms);
    var best = -Infinity;
    for (var i = 0; i < ms.length; i++) {
      var cap = pos.make(ms[i]);
      var sc = -this.negamax(depth - 1, -beta, -alpha, ply + 1);
      pos.unmake(ms[i], cap);
      if (this.stop) return 0;
      if (sc > best) best = sc;
      if (sc > alpha) alpha = sc;
      if (alpha >= beta) break;
    }
    return best;
  };

  /* Best move for the side to move. opts: {depth, ms (time budget), noise, quiet (no quiescence at the leaves)} */
  function bestMove(pos, opts) {
    opts = opts || {};
    var root = pos.legal();
    if (!root.length) return null;
    var deadline = opts.ms ? Date.now() + opts.ms : 0;
    var s = new Search(pos, deadline);
    var maxDepth = opts.depth || 2, noise = opts.noise || 0;
    var bestM = root[0], scores = null;
    for (var d = 1; d <= maxDepth; d++) {
      var ordered = sortMoves(pos, root, bestM), sc = [], alpha = -Infinity;
      for (var i = 0; i < ordered.length; i++) {
        var cap = pos.make(ordered[i]), v;
        if (opts.quiet) {
          /* only looks at its own move: what it takes, and whether the other side can still move */
          v = pos.legal().length ? (pos.turn === 1 ? 1 : -1) * pos.evalRed() : MATE;
        } else {
          v = -s.negamax(d - 1, -Infinity, noise ? Infinity : -alpha, 1);
        }
        pos.unmake(ordered[i], cap);
        if (s.stop) break;
        sc.push([v, ordered[i]]);
        if (v > alpha) alpha = v;
      }
      if (s.stop && d > 1) break;
      scores = sc;
      sc.sort(function (x, y) { return y[0] - x[0]; });
      bestM = sc[0][1];
      if (sc[0][0] >= MATE - 100) break;
    }
    if (noise && scores) {
      var pick = scores.map(function (x) { return [x[0] + (x[0] >= MATE - 100 ? 0 : Math.random() * noise), x[1]]; });
      pick.sort(function (x, y) { return y[0] - x[0]; });
      return pick[0][1];
    }
    return bestM;
  }

  root.XQ = { Pos: Pos, bestMove: bestMove, type: type, color: color, MATE: MATE,
    K: K, A: A, E: E, H: H, R: R, C: C, P: P };
})(typeof globalThis !== 'undefined' ? globalThis : this);
