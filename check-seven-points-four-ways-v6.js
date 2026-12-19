// check-seven-points-four-ways-v6.js
// Run:  node check-seven-points-four-ways-v6.js
// It must sit in the same folder as seven-points-four-ways-v6.html.
// It reads the block between CORE-BEGIN and CORE-END out of that page and tests
// that very code, so what is checked here is what draws the plate.

var fs = require('fs'), path = require('path');
var file = process.argv[2] || path.join(__dirname, 'seven-points-four-ways-v6.html');
var html = fs.readFileSync(file, 'utf8');
var m = html.match(/\/\/ CORE-BEGIN([\s\S]*?)\/\/ CORE-END/);
if (!m) { console.log('FAIL  could not find the CORE block in ' + file); process.exit(1); }
var C = new Function(m[1] + '; return CORE;')();

var pass = 0, fail = 0;
function ok(cond, text) { if (cond) pass++; else fail++; console.log((cond ? 'pass  ' : 'FAIL  ') + text); }
var names = C.ORDER, P = C.P;
var pairs = [];
names.forEach(function (a, i) { names.slice(i + 1).forEach(function (b) { pairs.push([a, b]); }); });

// ---------- A. The seven points and the seven lines ----------
ok(names.length === 7 && names.map(function (n) { return P[n].join(''); }).sort().join() === '001,010,011,100,101,110,111',
   'A1  the seven triples are exactly the seven triples of 0s and 1s that are not 000');
ok(C.LINES.length === 7 && C.LINES.every(function (l) { return l.p.length === 3; }), 'A2  there are seven lines with three points on each');
ok(names.every(function (n) { return C.LINES.filter(function (l) { return l.p.indexOf(n) >= 0; }).length === 3; }), 'A3  every point lies on exactly three lines');
ok(pairs.every(function (pr) { return C.LINES.filter(function (l) { return l.p.indexOf(pr[0]) >= 0 && l.p.indexOf(pr[1]) >= 0; }).length === 1; }),
   'A4  every two points lie together on exactly one line (21 pairs)');
ok(C.LINES.every(function (l) { var s = C.xor3(C.xor3(P[l.p[0]], P[l.p[1]]), P[l.p[2]]); return s.join('') === '000'; }),
   'A5  on every line the three triples add up to 000');

// ---------- B. The rule the instrument uses ----------
ok(pairs.every(function (pr) { var t = C.third(pr[0], pr[1]); return t && t !== pr[0] && t !== pr[1]; }),
   'B1  for every pair, the sum place by place is one of the other five points');
ok(pairs.every(function (pr) { var t = C.third(pr[0], pr[1]), l = C.LINES[C.lineIndex(pr[0], pr[1])]; return l.p.indexOf(t) >= 0; }),
   'B2  for every pair, that point is the third point of the line through the pair');
ok(pairs.every(function (pr) { var t = C.third(pr[0], pr[1]); return C.third(pr[0], t) === pr[1] && C.third(pr[1], t) === pr[0]; }),
   'B3  any two points of a line give back the third');

// ---------- C. The two circuits ----------
var bits = [[0, 0], [0, 1], [1, 0], [1, 1]];
ok(bits.every(function (b) { return C.stair(b[0], b[1]).lamp === (b[0] ^ b[1]); }), 'C1  panel C: the staircase lamp is lit exactly when the two switches differ (4 cases)');
ok(bits.every(function (b) { return C.idea(b[0], b[1]).lamp === (b[0] ^ b[1]); }), 'C1b panel D, the idea: the lamp is lit exactly when the two control bits differ (4 cases)');
ok(bits.every(function (b) { var t = C.idea(b[0], b[1]); return !(t.up && t.lo); }), 'C1c panel D, the idea: the two routes are never both complete');
ok(bits.every(function (b) { var t = C.idea(b[0], b[1]), g = C.cmos(b[0], b[1]); return (t.up || t.lo) === g.high && t.lamp === g.lamp; }),
   'C1d panel D: the idea and the gate as built agree in every case, and a route of the idea is complete exactly when the gate is tied to high');
ok(bits.every(function (b) { var g = C.cmos(b[0], b[1]), k = [[0, 1], [1, 0], [1, 1], [0, 0]].map(function (x) { return x[0] === b[0] && x[1] === b[1]; });
     return g.routes.every(function (r, i) { return r.complete === k[i]; }); }),
   'C1e panel D, as built: the four routes are complete for 0,1 then 1,0 then 1,1 then 0,0, one route for each row of the + table');
ok(bits.every(function (b) { return C.cmos(b[0], b[1]).lamp === (b[0] ^ b[1]); }), 'C2  panel D, as built: the output of the gate is 1 exactly when the two bits differ (4 cases)');
ok(bits.every(function (b) { var g = C.cmos(b[0], b[1]); return g.routes.filter(function (r) { return r.complete; }).length === 1; }),
   'C3  panel D: in every case exactly one of the four routes is complete');
ok(bits.every(function (b) { var g = C.cmos(b[0], b[1]); return g.high !== g.low; }),
   'C3b panel D: the output is always tied to high or to low, never to both and never to neither');
ok(bits.every(function (b) { var g = C.cmos(b[0], b[1]); return g.high === ((b[0] ^ b[1]) === 1) && g.low === (b[0] === b[1]); }),
   'C3c panel D: tied to high exactly when the bits differ, to low exactly when they match');
ok(C.cmos(0, 0).routes.every(function (r) { return (r.to === 'high' && r.kind === 0) || (r.to === 'low' && r.kind === 1); }),
   'C3d panel D: the routes to high use only the kind that closes on 0, the routes to low only the kind that closes on 1');
ok(pairs.every(function (pr) {
  var a = P[pr[0]], b = P[pr[1]], want = P[C.third(pr[0], pr[1])];
  return [0, 1, 2].every(function (i) { return C.stair(a[i], b[i]).lamp === want[i] && C.idea(a[i], b[i]).lamp === want[i] && C.cmos(a[i], b[i]).lamp === want[i]; });
}), 'C4  for every pair, the three lamps of panel C and of both drawings of panel D spell the third point');

// ---------- D. The two drawings ----------
function area(A, B, D) { return Math.abs((B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0])); }
function onCircle(c, p) { return Math.abs(Math.hypot(p[0] - c.cx, p[1] - c.cy) - c.r); }
[['A', C.TILE], ['B', C.CIRC]].forEach(function (x) {
  var q = x[1].pos, straight = C.LINES.filter(function (l) { return !l.seventh; });
  ok(straight.length === 6 && straight.every(function (l) { return area(q[l.p[0]], q[l.p[1]], q[l.p[2]]) < 1e-6; }),
     'D   panel ' + x[0] + ': each of the six straight lines passes through its three points');
  ok(area(q.T1, q.T2, q.K) > 100, 'D   panel ' + x[0] + ': T1, T2 and K are not on one straight line');
  ok(['T1', 'T2', 'K'].every(function (n) { return onCircle(x[1].arc, q[n]) < 1e-6; }), 'D   panel ' + x[0] + ': the arc passes through T1, T2 and K');
  var minGap = 1e9; names.forEach(function (a, i) { names.slice(i + 1).forEach(function (b) { minGap = Math.min(minGap, Math.hypot(q[a][0] - q[b][0], q[a][1] - q[b][1])); }); });
  ok(minGap > 20, 'D   panel ' + x[0] + ': no two points are closer than 20 (closest: ' + minGap.toFixed(1) + ')');
  ok(names.every(function (n) { return q[n][0] > 10 && q[n][0] < 370 && q[n][1] > 10; }), 'D   panel ' + x[0] + ': all seven points lie inside the frame');
});
var t = C.TILE.pos;
ok(Math.abs(t.T5[1] - t.K[1]) < 1e-9 && Math.abs(t.T6[1] - t.K[1]) < 1e-9, 'D   panel A: T5, K and T6 are level, on the horizon');
ok(['T4', 'T1', 'T2', 'T3'].every(function (n) { return t[n][1] > t.K[1]; }), 'D   panel A: the four corners of the tile are below the horizon');

// ---------- E. Panel B is another perspective view of panel A ----------
// Find the one perspective change (a 3 x 3 table M) that carries T4, T5, T6, T3 of panel A
// to the same four points of panel B, then apply it to T1, T2 and K.
(function () {
  var det3 = function (a, b, c) { return a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); };
  var h = function (p) { return [p[0], p[1], 1]; };
  function frame(A, B, Cc, D) {                 // columns scaled so that their sum is D
    var d = det3(A, B, Cc), l = [det3(D, B, Cc) / d, det3(A, D, Cc) / d, det3(A, B, D) / d];
    return [0, 1, 2].map(function (r) { return [A[r] * l[0], B[r] * l[1], Cc[r] * l[2]]; });
  }
  function inv(m) {
    var a = m[0], b = m[1], c = m[2], d = a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
    return [[(b[1] * c[2] - b[2] * c[1]) / d, (a[2] * c[1] - a[1] * c[2]) / d, (a[1] * b[2] - a[2] * b[1]) / d],
            [(b[2] * c[0] - b[0] * c[2]) / d, (a[0] * c[2] - a[2] * c[0]) / d, (a[2] * b[0] - a[0] * b[2]) / d],
            [(b[0] * c[1] - b[1] * c[0]) / d, (a[1] * c[0] - a[0] * c[1]) / d, (a[0] * b[1] - a[1] * b[0]) / d]];
  }
  var mul = function (m, v) { return m.map(function (r) { return r[0] * v[0] + r[1] * v[1] + r[2] * v[2]; }); };
  var a = C.TILE.pos, b = C.CIRC.pos;
  var FA = frame(h(a.T4), h(a.T5), h(a.T6), h(a.T3)), FB = frame(h(b.T4), h(b.T5), h(b.T6), h(b.T3)), FAi = inv(FA);
  var carry = function (p) { var v = mul(FB, mul(FAi, h(p))); return [v[0] / v[2], v[1] / v[2]]; };
  var worst4 = 0, worst3 = 0;
  ['T4', 'T5', 'T6', 'T3'].forEach(function (n) { var q = carry(a[n]); worst4 = Math.max(worst4, Math.hypot(q[0] - b[n][0], q[1] - b[n][1])); });
  ['T1', 'T2', 'K'].forEach(function (n) { var q = carry(a[n]); worst3 = Math.max(worst3, Math.hypot(q[0] - b[n][0], q[1] - b[n][1])); });
  ok(worst4 < 1e-7, 'E1  one perspective change carries T4, T5, T6, T3 of panel A to those of panel B (largest miss ' + worst4.toExponential(2) + ')');
  ok(worst3 < 1e-7, 'E2  the same change carries T1, T2 and K of panel A to those of panel B (largest miss ' + worst3.toExponential(2) + ')');
})();

// ---------- F. The choice of horizon ----------
(function () {
  var sets = C.LINES.map(function (l) { return l.p.slice().sort().join(); });
  var all = [0, 1, 2, 3, 4, 5, 6].map(function (h) { return C.relabel(h); });
  ok(all.every(function (R) { return names.map(function (n) { return R.g[n]; }).sort().join() === names.slice().sort().join(); }),
     'F1  for each of the seven horizons, the renaming uses each of the seven names exactly once');
  ok(all.every(function (R) { return C.LINES.every(function (l) { return sets.indexOf(l.p.map(function (n) { return R.g[n]; }).sort().join()) >= 0; }); }),
     'F2  for each horizon, the renaming carries every line to a line');
  ok(all.every(function (R, h) { return ['T5', 'K', 'T6'].map(function (n) { return R.g[n]; }).sort().join() === sets[h]; }),
     'F3  for each horizon, the three positions across the top of panel A receive the three points of the chosen line');
  ok(names.every(function (n) { return all[C.HORIZON0].g[n] === n; }), 'F4  the first choice of horizon renames nothing');
  ok(all.every(function (R) { return names.every(function (n) { return R.inv[R.g[n]] === n; }); }), 'F5  each renaming can be undone');
  ok([0, 1, 2, 3, 4, 5, 6].every(function (h) { var c = C.covector(h); return c && names.every(function (n) { return C.onLine(c, n) === (C.LINES[h].p.indexOf(n) >= 0); }); }),
     'F6  for each horizon, the bit test holds for its three points and for no others');
  ok(C.covector(C.HORIZON0).join('') === '001', 'F7  for the first horizon the test is: the third bit is 0');
  ok([0, 1, 2, 3, 4, 5, 6].every(function (h) { var four = names.filter(function (n) { return C.LINES[h].p.indexOf(n) < 0; }).map(function (n) { return C.CIRC.pos[n]; }); var k = C.hull(four).length; return k === 3 || k === 4; }),
     'F8  in panel B, the four points of each tile have an outline of three or four corners to shade');
  ok(all.map(function (R) { return C.LINES[6].p.map(function (n) { return R.g[n]; }).sort().join(); }).every(function (x, h) { return sets.indexOf(x) >= 0 && x !== sets[h]; }),
     'F9  for each horizon, the bent line of panel A is a line of the plane other than the horizon');
})();

// ---------- G. The freedoms of a drawing ----------
(function () {
  var sets = C.LINES.map(function (l) { return l.p.slice().sort().join(); });
  var key = function (t) { return t.join(''); }, byKey = {};
  names.forEach(function (n) { byKey[key(C.P[n])] = n; });
  var add = function (a, b) { return [(a[0] + b[0]) % 2, (a[1] + b[1]) % 2, (a[2] + b[2]) % 2]; };
  var vecs = names.map(function (n) { return C.P[n]; }), autos = [];
  // every renaming that carries lines to lines: send 100, 010, 001 to three triples u, v, w and extend by sums
  vecs.forEach(function (u) { vecs.forEach(function (v) { vecs.forEach(function (w) {
    var g = {}, seen = {}, good = true;
    names.forEach(function (n) { var b = C.P[n], t = [0, 0, 0]; if (b[0]) t = add(t, u); if (b[1]) t = add(t, v); if (b[2]) t = add(t, w);
      var m = byKey[key(t)]; if (!m || seen[m]) good = false; seen[m] = 1; g[n] = m; });
    if (good && C.LINES.every(function (l) { return sets.indexOf(l.p.map(function (n) { return g[n]; }).sort().join()) >= 0; })) autos.push(g);
  }); }); });
  ok(autos.length === 168, 'G1  there are exactly 168 renamings of the seven points that carry lines to lines (found ' + autos.length + ')');
  var img = function (g, i) { return sets.indexOf(C.LINES[i].p.map(function (n) { return g[n]; }).sort().join()); };
  var perHor = [0, 0, 0, 0, 0, 0, 0], perBent = [0, 0, 0, 0, 0, 0, 0];
  autos.forEach(function (g) { perHor[img(g, C.HORIZON0)]++; perBent[img(g, 6)]++; });
  ok(perHor.every(function (k) { return k === 24; }), 'G2  for each of the seven horizons there are exactly 24 of them');
  ok(perBent.every(function (k) { return k === 24; }), 'G3  each of the seven lines can be the bent line of panel A, in exactly 24 ways');
  var cross = function (p, q, r, t) { var d = (p[0] - q[0]) * (r[1] - t[1]) - (p[1] - q[1]) * (r[0] - t[0]);
    var a = p[0] * q[1] - p[1] * q[0], b = r[0] * t[1] - r[1] * t[0];
    return [(a * (r[0] - t[0]) - (p[0] - q[0]) * b) / d, (a * (r[1] - t[1]) - (p[1] - q[1]) * b) / d]; };
  var worst = 0;
  [C.TILE.pos, C.CIRC.pos].forEach(function (q) {
    var t5 = cross(q.T4, q.T1, q.T2, q.T3), t6 = cross(q.T4, q.T2, q.T1, q.T3), k = cross(q.T4, q.T3, t5, t6);
    [[t5, q.T5], [t6, q.T6], [k, q.K]].forEach(function (x) { worst = Math.max(worst, Math.hypot(x[0][0] - x[1][0], x[0][1] - x[1][1])); });
  });
  ok(worst < 1e-6, 'G4  in panels A and B, T5, T6 and K are where the straight lines through the four corners cross (largest miss ' + worst.toExponential(2) + ')');
})();

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
