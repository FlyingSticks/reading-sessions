// check-the-sight-plane-v1.js
// Run:  node check-the-sight-plane-v1.js
// Reads the-sight-plane-v1.html (must sit beside this file), extracts the CORE block,
// and checks every numerical claim the page makes. Arithmetic checks the figure-first
// argument; it is not part of it.

var fs = require('fs'), path = require('path');
var html = fs.readFileSync(path.join(__dirname, 'the-sight-plane-v1.html'), 'utf8');
var m = html.match(/\/\*CORE-START\*\/([\s\S]*?)\/\*CORE-END\*\//);
if (!m) { console.log('CORE block not found'); process.exit(1); }
var CORE = (new Function(m[1] + '; return CORE;'))();

var pass = 0, fail = 0;
function ok(cond, label) { if (cond) pass++; else { fail++; console.log('FAIL  ' + label); } }
function near(a, b, label, tol) { ok(Math.abs(a - b) < (tol || 1e-9), label + '  (' + a + ' vs ' + b + ')'); }
var sub = CORE.sub, len = CORE.len, off = CORE.offLine, cr = CORE.cr;

// ---------- 1. the solid, in its own coordinates ----------
var W = CORE.W3, E = W.E;
[['A','R','B','S'], ['A','B','R','S'], ['A','S','R','B']].forEach(function (q) {
  var s = CORE.sightLine(E, W[q[0]], W[q[1]], W[q[2]], W[q[3]]);
  ok(off(s[0], W[q[0]], W[q[1]]) < 1e-9, 'sight line touches line ' + q[0] + q[1]);
  ok(off(s[1], W[q[2]], W[q[3]]) < 1e-9, 'sight line touches line ' + q[2] + q[3]);
  ok(off(E, s[0], s[1]) < 1e-9, 'E and the two touch points are in one line, pair ' + q.join(''));
  ok(len(sub(s[0], s[1])) > 0.1, 'the two touch points are different points, pair ' + q.join(''));
});
// opposite edge lines do not meet (the six corners are not in one plane)
function vol(a, b, c, d) { return CORE.dot(sub(b, a), CORE.cross(sub(c, a), sub(d, a))); }
ok(Math.abs(vol(W.A, W.B, W.R, W.S)) > 0.1, 'A, B, R, S are not in one plane');

// ---------- 2. the sight-plane frame ----------
var P = CORE.build();
near(len(P.E), 0, 'E is the origin of the frame');
['T1','T2','T3','T4','T5','T6','J','K'].forEach(function (k) { near(P[k][2], 0, k + ' lies in the sight plane'); });
['A','B','R','S'].forEach(function (k) { ok(Math.abs(P[k][2]) > 0.1, 'corner ' + k + ' is off the sight plane'); });
ok(P.A[2] > 0 && P.R[2] > 0 && P.B[2] < 0 && P.S[2] < 0, 'A and R on one side, B and S on the other');
near(P.A[2], 0.90, 'height of A as printed', 0.005);
near(P.B[2], -0.82, 'height of B as printed', 0.005);
near(P.R[2], 2.76, 'height of R as printed', 0.005);
near(P.S[2], -0.25, 'height of S as printed', 0.005);
ok(Math.abs(P.T7[2]) > 0.1 && Math.abs(P.T8[2]) > 0.1, 'the third sight line leaves the sight plane');
// frame keeps distances
near(len(sub(P.A, P.B)), len(sub(W.A, W.B)), 'frame keeps the length of AB');
near(len(sub(P.R, P.S)), len(sub(W.R, W.S)), 'frame keeps the length of RS');

// ---------- 3. edges pierce where the page says ----------
var EDGE = { T1: ['A','R'], T2: ['B','S'], T3: ['A','B'], T4: ['R','S'], T5: ['A','S'], T6: ['R','B'] };
Object.keys(EDGE).forEach(function (t) {
  var a = P[EDGE[t][0]], b = P[EDGE[t][1]];
  ok(off(P[t], a, b) < 1e-9, t + ' lies on line ' + EDGE[t].join(''));
  var between = CORE.dot(sub(P[t], a), sub(P[t], b)) < 0;
  var opposite = a[2] * b[2] < 0;
  ok(between === opposite, t + ': on the edge itself exactly when its corners are on opposite sides');
});
ok(CORE.dot(sub(P.T1, P.A), sub(P.T1, P.R)) > 0, 'T1 is on AR extended');
ok(CORE.dot(sub(P.T2, P.B), sub(P.T2, P.S)) > 0, 'T2 is on BS extended');

// ---------- 4. the section: four lines, six points ----------
Object.keys(CORE.FACES).forEach(function (f) {
  var t = CORE.FACES[f];
  ok(off(P[t[1]], P[t[0]], P[t[2]]) < 1e-9, 'face ' + f + ': its three T points are in one line');
  t.forEach(function (k) { var e = EDGE[k]; ok(f.indexOf(e[0]) >= 0 && f.indexOf(e[1]) >= 0, k + ' belongs to an edge of face ' + f); });
});
Object.keys(CORE.CORNERS).forEach(function (c) {
  var t = CORE.CORNERS[c];
  ok(off(P[t[1]], P[t[0]], P[t[2]]) > 1e-3, 'corner ' + c + ': its three T points are not in one line');
  t.forEach(function (k) { ok(EDGE[k].indexOf(c) >= 0, k + ' belongs to an edge at corner ' + c); });
});
ok(off(P.E, P.T1, P.T2) < 1e-9, 'E on line T1 T2');
ok(off(P.E, P.T3, P.T4) < 1e-9, 'E on line T3 T4');
ok(off(P.E, P.T5, P.T6) > 1e-3, 'line T5 T6 misses E (Fano\'s fact, in this figure)');
ok(off(P.J, P.T1, P.T2) < 1e-9 && off(P.J, P.T5, P.T6) < 1e-9, 'J is where T1 T2 crosses T5 T6');
ok(off(P.K, P.T3, P.T4) < 1e-9 && off(P.K, P.T5, P.T6) < 1e-9, 'K is where T3 T4 crosses T5 T6');
ok(len(sub(P.J, P.K)) > 1e-3 && len(sub(P.J, P.E)) > 1e-3 && len(sub(P.K, P.E)) > 1e-3, 'E, J, K are three different points');

// ---------- 5. step 3: harmonic on the purple line ----------
near(cr(P.T5, P.T6, P.J, P.K), -1, 'cross-ratio (T5, T6; J, K) = -1');
near(cr(P.J, P.K, P.T5, P.T6), -1, 'cross-ratio (J, K; T5, T6) = -1 (the other way round)');
near(cr(P.T1, P.T2, P.E, CORE.lineMeet(P.T1, sub(P.T2, P.T1), P.T5, sub(P.T6, P.T5))), -1, 'on line T1 T2: (T1, T2; E, J) = -1');

// ---------- 6. step 4: every picture plane ----------
var count = 0;
for (var deg = -60; deg <= 40; deg += 5) {
  for (var c = 1.2; c <= 3.4001; c += 0.2) {
    var th = deg * Math.PI / 180, q = CORE.picture(P, th, c), tag = ' at turn ' + deg + ', slide ' + c.toFixed(1);
    ['O','W','Q','U','N','pA','pB','pR','pS'].forEach(function (k) { near(CORE.dot(q.m, q[k]), c, k + ' lies on the picture plane' + tag); });
    ['O','W','Q','U'].forEach(function (k) { near(q[k][2], 0, k + ' lies on the trace' + tag); });
    ok(Math.abs(q.N[2]) > 1e-3, 'N is off the trace' + tag);
    ok(off(q.O, q.pA, q.pR) < 1e-9 && off(q.O, q.pB, q.pS) < 1e-9, 'pictures of AR and BS pass through O' + tag);
    ok(off(q.W, q.pA, q.pB) < 1e-9 && off(q.W, q.pR, q.pS) < 1e-9, 'pictures of AB and RS pass through W' + tag);
    ok(off(q.Q, q.pA, q.pS) < 1e-9, 'picture of AS passes through Q' + tag);
    ok(off(q.U, q.pR, q.pB) < 1e-9, 'picture of RB passes through U' + tag);
    ok(off(q.N, q.pA, q.pS) < 1e-9 && off(q.N, q.pR, q.pB) < 1e-9, 'pictures of AS and RB cross at N' + tag);
    near(cr(q.O, q.W, q.Q, q.U), -1, 'cross-ratio (O, W; Q, U) = -1' + tag, 1e-8);
    count++;
  }
}
ok(count === 21 * 12, 'picture-plane grid covered (' + count + ' positions)');

// trace laid on the purple line
var pp = CORE.purplePlane(P), qp = CORE.picture(P, pp.th, pp.c);
near(len(sub(qp.O, P.J)), 0, 'purple preset: O lands on J');
near(len(sub(qp.W, P.K)), 0, 'purple preset: W lands on K');
near(len(sub(qp.Q, P.T5)), 0, 'purple preset: Q lands on T5');
near(len(sub(qp.U, P.T6)), 0, 'purple preset: U lands on T6');
ok(pp.th * 180 / Math.PI > -60 && pp.th * 180 / Math.PI < 40 && pp.c > 1.2 && pp.c < 3.4, 'purple preset is inside the slider ranges');
// default picture plane as printed
var q0 = CORE.picture(P, 0, 2.742);
near(q0.O[0], 2.742, 'default trace position');
ok(q0.N[2] < 0, 'default: N is on the side of B and S');

// ---------- 7. the seven-point plane ----------
var F = CORE.FANO;
ok(F.lines.length === 7, 'seven lines');
F.lines.forEach(function (L, i) { ok(L.length === 3 && new Set(L).size === 3, 'line ' + i + ' has three points'); });
for (var a = 0; a < 7; a++) for (var b = a + 1; b < 7; b++) {
  var n = F.lines.filter(function (L) { return L.indexOf(a) >= 0 && L.indexOf(b) >= 0; }).length;
  ok(n === 1, 'points ' + a + ', ' + b + ' lie on exactly one line');
}
for (var i = 0; i < 7; i++) for (var j = i + 1; j < 7; j++) {
  var s = F.lines[i].filter(function (x) { return F.lines[j].indexOf(x) >= 0; }).length;
  ok(s === 1, 'lines ' + i + ', ' + j + ' share exactly one point');
}
for (var p = 0; p < 7; p++) ok(F.lines.filter(function (L) { return L.indexOf(p) >= 0; }).length === 3, 'three lines through point ' + p);
// section reading: the seven lines are the instrument's seven
function setOf(L, pts) { return L.map(function (x) { return pts[x]; }).sort().join(','); }
var secLines = F.lines.map(function (L) { return setOf(L, F.section.pts); });
var want = Object.keys(CORE.FACES).map(function (f) { return CORE.FACES[f].slice().sort().join(','); })
  .concat(['E,T1,T2', 'E,T3,T4', 'E,T5,T6']);
want.forEach(function (w) { ok(secLines.indexOf(w) >= 0, 'section reading contains the line {' + w + '}'); });
F.section.names.forEach(function (nm, i) {
  var s = secLines[i];
  if (nm.indexOf('face ') === 0) ok(s === CORE.FACES[nm.slice(5)].slice().sort().join(','), 'section reading: "' + nm + '" names the right line');
});
ok(secLines[3] === 'E,T1,T2' && secLines[4] === 'E,T3,T4' && secLines[5] === 'E,T5,T6', 'section reading: the three lines through E are named in order');
// picture reading: A, B, R, S a four-corner figure whose three crossings are O, W, N, all on one line
var pc = F.picture.pts, idx = {}; pc.forEach(function (k, i) { idx[k] = i; });
function lineThrough(x, y) { return F.lines.filter(function (L) { return L.indexOf(idx[x]) >= 0 && L.indexOf(idx[y]) >= 0; })[0]; }
function third(x, y) { return pc[lineThrough(x, y).filter(function (z) { return z !== idx[x] && z !== idx[y]; })[0]]; }
ok(third('A','R') === 'O' && third('B','S') === 'O', 'picture reading: AR and BS meet at O');
ok(third('A','B') === 'W' && third('R','S') === 'W', 'picture reading: AB and RS meet at W');
ok(third('A','S') === 'N' && third('R','B') === 'N', 'picture reading: AS and RB meet at N');
ok(!!lineThrough('O','W') && third('O','W') === 'N', 'picture reading: O, W, N lie on one line');
['A','B','R','S'].forEach(function (x) { ['A','B','R','S'].forEach(function (y) { if (x < y) { var t = third(x, y); ok(['A','B','R','S'].indexOf(t) < 0, 'no three of A, B, R, S on a line (' + x + y + ')'); } }); });
F.picture.names.forEach(function (nm, i) {
  var mm = nm.match(/^line ([A-Z])([A-Z])$/);
  if (mm) ok(F.lines[i].indexOf(idx[mm[1]]) >= 0 && F.lines[i].indexOf(idx[mm[2]]) >= 0, 'picture reading: "' + nm + '" names the right line');
});

// ---------- 8. the fifteen-point space (arithmetic with 1 + 1 = 0) ----------
var pts15 = []; for (var v = 1; v < 16; v++) pts15.push(v);                 // nonzero 4-bit vectors
var corners = [1, 2, 4, 8];
function onFace(v, miss) { return (v & miss) === 0; }                       // face opposite a corner: that coordinate is 0
var offFaces = pts15.filter(function (v) { return corners.every(function (cn) { return !onFace(v, cn); }); });
ok(pts15.length === 15, 'fifteen points');
ok(offFaces.length === 1 && offFaces[0] === 15, 'exactly one point lies on no face of the tetrahedron');
var eye = 15, mids = [];
for (var x = 0; x < 4; x++) for (var y = x + 1; y < 4; y++) mids.push(corners[x] ^ corners[y]);
ok(mids.length === 6, 'six edge lines, each with one further point');
var pairs = [[1 ^ 2, 4 ^ 8], [1 ^ 4, 2 ^ 8], [1 ^ 8, 2 ^ 4]];
pairs.forEach(function (pq) { ok((pq[0] ^ pq[1]) === eye, 'the eye is in line with the further points of two opposite edges'); });
function parity(v) { var c = 0; while (v) { c ^= v & 1; v >>= 1; } return c; }
var plane = pts15.filter(function (v) { return parity(v) === 0; });
ok(plane.length === 7, 'the plane through the eye and the six further points has seven points');
ok(plane.indexOf(eye) >= 0 && mids.every(function (mi) { return plane.indexOf(mi) >= 0; }), 'all three sight lines lie in that one plane');

// ---------- 9. page text agrees with the numbers ----------
ok(html.indexOf('check-the-sight-plane-v1.js') >= 0, 'page names this check file');
ok(/value="2\.74"/.test(html), 'slider default matches the default trace position');

console.log((fail ? 'FAILED ' : 'passed ') + pass + '/' + (pass + fail));
process.exit(fail ? 1 : 0);
