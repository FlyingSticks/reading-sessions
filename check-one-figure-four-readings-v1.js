// check-one-figure-four-readings-v1.js
// Run:  node check-one-figure-four-readings-v1.js
// It must sit in the same folder as one-figure-four-readings-v1.html.
// It reads the block between CORE-BEGIN and CORE-END out of that page and tests
// that very code, so what is checked here is what draws the plate.

var fs = require('fs'), path = require('path');
var file = process.argv[2] || path.join(__dirname, 'one-figure-four-readings-v1.html');
var html = fs.readFileSync(file, 'utf8');
var m = html.match(/\/\/ CORE-BEGIN([\s\S]*?)\/\/ CORE-END/);
if (!m) { console.log('FAIL  could not find the CORE block in ' + file); process.exit(1); }
var C = new Function(m[1] + '; return CORE;')();

var pass = 0, fail = 0;
function ok(cond, text) { if (cond) pass++; else fail++; console.log((cond ? 'pass  ' : 'FAIL  ') + text); }

// A repeatable supply of "random" numbers.
var seed = 20261209;
function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
function between(a, b) { return a + (b - a) * rnd(); }
function dist2(p, q) { return Math.hypot(p[0] - q[0], p[1] - q[1]); }
function size(f) { return 1 + Math.max.apply(null, ['T3', 'T4', 'T5', 'T6'].map(function (n) { return Math.hypot(f[n][0], f[n][1]); })); }

// ---------- A. The default figure ----------
var G = C.GLASS, f0 = C.figure(C.DEFAULT.eye, C.DEFAULT.S);
var names = ['T3', 'T4', 'T5', 'T6', 'T1', 'T2', 'K', 'E', 'J'];
ok(names.every(function (n) { var p = f0[n]; return p && p[0] > G.x0 && p[0] < G.x1 && p[1] > G.y0 && p[1] < G.y1; }),
   'A1  default figure: all nine named points lie inside the frame of the glass');
var minGap = 1e9;
names.forEach(function (a, i) { names.slice(i + 1).forEach(function (b) { minGap = Math.min(minGap, dist2(f0[a], f0[b])); }); });
ok(minGap > 0.3, 'A2  default figure: no two named points are closer than 0.3 (closest: ' + minGap.toFixed(3) + ')');
ok(Math.abs(f0.cr + 1) < 1e-9, 'A3  default figure: cross-ratio (T1, T2; E, J) = ' + f0.cr.toFixed(12));

// ---------- B. Sections 4 and 5, for many eyes and many tetrahedra ----------
var worstGap = 0, worstLand = 0, worstCR = 0, worstCR2 = 0, minArea = 1e9, trials = 0, skipped = 0;
function trial(eye, S) {
  var f = C.figure(eye, S), sc = size(f);
  if (!f.T1 || !f.T2 || !f.K || !f.E || !f.J) { skipped++; return; }
  var far = Math.max.apply(null, ['T1', 'T2', 'K', 'E', 'J'].map(function (n) { return Math.hypot(f[n][0], f[n][1]); }));
  if (far > 200 * sc) { skipped++; return; }               // a point near infinity: arithmetic too coarse to judge
  // the other two sides of the diagonal triangle
  var a1 = C.meet2(C.line2(f.T1, f.K), C.line2(f.T4, f.T6)), a2 = C.meet2(C.line2(f.T1, f.K), C.line2(f.T5, f.T3));
  var b1 = C.meet2(C.line2(f.T2, f.K), C.line2(f.T4, f.T5)), b2 = C.meet2(C.line2(f.T2, f.K), C.line2(f.T6, f.T3));
  if (!a1 || !a2 || !b1 || !b2) { skipped++; return; }
  if ([a1, a2, b1, b2].some(function (p) { return Math.hypot(p[0], p[1]) > 200 * sc; })) { skipped++; return; }
  trials++;
  f.rays.forEach(function (r) {
    worstGap = Math.max(worstGap, r.touchA.gap, r.touchB.gap);
    worstLand = Math.max(worstLand, dist2(r.glass, f[r.name]) / sc);
  });
  worstCR = Math.max(worstCR, Math.abs(f.cr + 1));
  worstCR2 = Math.max(worstCR2, Math.abs(C.crossRatio(f.T1, f.K, a1, a2) + 1), Math.abs(C.crossRatio(f.T2, f.K, b1, b2) + 1));
  var area = Math.abs((f.T2[0] - f.T1[0]) * (f.K[1] - f.T1[1]) - (f.T2[1] - f.T1[1]) * (f.K[0] - f.T1[0])) / (sc * sc);
  minArea = Math.min(minArea, area);
}
// the plate's own tetrahedron, with the eye anywhere the sliders reach
for (var i = 0; i < 4000; i++) trial([between(-1.2, 1.2), between(-0.8, 0.8), -2], C.DEFAULT.S);
// other tetrahedra and other eye distances
for (i = 0; i < 4000; i++) {
  var S = {}; ['S3', 'S4', 'S5', 'S6'].forEach(function (n) { S[n] = [between(-4, 4), between(-3, 3), between(0.5, 5)]; });
  trial([between(-1.5, 1.5), between(-1, 1), -between(1, 4)], S);
}
console.log('      (' + trials + ' figures tested, ' + skipped + ' set aside because a point ran off toward infinity)');
ok(trials > 7000, 'B0  enough figures were tested');
ok(worstGap < 1e-8, 'B1  section 4: the ray from the eye meets both edge lines of its pair (largest gap ' + worstGap.toExponential(2) + ')');
ok(worstLand < 1e-8, 'B2  section 4: each ray lands on the glass at T1, T2 or K (largest miss ' + worstLand.toExponential(2) + ')');
ok(worstCR < 1e-6, 'B3  section 5: (T1, T2; E, J) = -1 (largest departure ' + worstCR.toExponential(2) + ')');
ok(worstCR2 < 1e-6, 'B4  section 5: the same on line T1 K and on line T2 K (largest departure ' + worstCR2.toExponential(2) + ')');
ok(minArea > 0, 'B5  section 6: T1, T2, K were never on one line (smallest triangle ' + minArea.toExponential(2) + ')');

// ---------- C. The triples are a true code for the picture on the glass ----------
// Find the one 3x3 table M that sends the triples of T4, T5, T6, T3 to those four points
// of the glass, then ask whether it sends the other five triples to the other five points.
function codeMiss(f) {
  var h = function (p) { return [p[0], p[1], 1]; };
  var A = h(f.T4), B = h(f.T5), Cc = h(f.T6), D = h(f.T3);
  var d = C.det3(A, B, Cc);
  var a = C.det3(D, B, Cc) / d, b = C.det3(A, D, Cc) / d, c = C.det3(A, B, D) / d;   // D = a A + b B + c C
  var worst = 0;
  ['T1', 'T2', 'K', 'E', 'J'].forEach(function (n) {
    var t = C.TRIPLES[n];
    var v = [0, 1, 2].map(function (k) { return t[0] * a * A[k] + t[1] * b * B[k] + t[2] * c * Cc[k]; });
    worst = Math.max(worst, dist2([v[0] / v[2], v[1] / v[2]], f[n]) / size(f));
  });
  return worst;
}
var worstCode = codeMiss(f0);
for (i = 0; i < 500; i++) {
  var ff = C.figure([between(-1.2, 1.2), between(-0.8, 0.8), -2], C.DEFAULT.S);
  if (['T1', 'T2', 'K', 'E', 'J'].every(function (n) { return ff[n] && Math.hypot(ff[n][0], ff[n][1]) < 50; })) worstCode = Math.max(worstCode, codeMiss(ff));
}
ok(worstCode < 1e-7, 'C1  section 6: the triples of T1, T2, K, E, J name the points the drawing shows (largest miss ' + worstCode.toExponential(2) + ')');

// ---------- D. The number 2 ----------
var T = C.TRIPLES, sum = C.add(T.T1, T.T2), dif = C.sub(T.T1, T.T2);
ok(sum.join() === T.E.join(), 'D1  T1 + T2 = (' + sum.join(', ') + '), the triple of E');
ok(dif.join() === T.J.join(), 'D2  T1 - T2 = (' + dif.join(', ') + '), the triple of J');
ok(Math.abs(C.det3(T.T1, T.T2, T.K)) === 2, 'D3  over the real numbers T1, T2, K are not on one line: their test number is ' + C.det3(T.T1, T.T2, T.K) + ', not 0');
ok(Math.abs(C.det3(T.T1, T.T2, T.K)) % 2 === 0, 'D4  over 0 and 1 that test number is 0, so T1, T2, K are on one line');
ok(C.mod2(sum).join() === T.K.join(), 'D5  over 0 and 1, T1 + T2 = (' + C.mod2(sum).join(', ') + '), the triple of K');
ok(C.mod2(T.E).join() === T.K.join() && C.mod2(T.J).join() === T.K.join(), 'D6  over 0 and 1, E and J both become the triple of K');

// ---------- E. The seven-point plane ----------
var seven = C.SEVEN.map(function (n) { return C.mod2(T[n]).join(''); });
var all7 = ['001', '010', '011', '100', '101', '110', '111'];
ok(seven.slice().sort().join() === all7.join(), 'E1  the seven triples are exactly the seven triples of 0s and 1s that are not all 0');
var lines = C.SIX_LINES.concat([C.SEVENTH]);
ok(lines.every(function (l) { return C.det3(C.mod2(T[l[0]]), C.mod2(T[l[1]]), C.mod2(T[l[2]])) % 2 === 0; }),
   'E2  over 0 and 1, each of the seven listed lines does carry its three points');
ok(C.SIX_LINES.every(function (l) { return C.det3(T[l[0]], T[l[1]], T[l[2]]) === 0; }),
   'E3  over the real numbers, each of the six quadrangle lines carries its three points');
ok(C.SEVEN.every(function (n) { return lines.filter(function (l) { return l.indexOf(n) >= 0; }).length === 3; }),
   'E4  with the seventh line, every point lies on exactly three lines');
ok(['T1', 'T2', 'K'].every(function (n) { return C.SIX_LINES.filter(function (l) { return l.indexOf(n) >= 0; }).length === 2; }) &&
   ['T3', 'T4', 'T5', 'T6'].every(function (n) { return C.SIX_LINES.filter(function (l) { return l.indexOf(n) >= 0; }).length === 3; }),
   'E5  without it, T1, T2, K lie on two lines each and T3, T4, T5, T6 on three');
var pairsOK = true;
C.SEVEN.forEach(function (a, x) { C.SEVEN.slice(x + 1).forEach(function (b) {
  if (lines.filter(function (l) { return l.indexOf(a) >= 0 && l.indexOf(b) >= 0; }).length !== 1) pairsOK = false; }); });
ok(pairsOK, 'E6  every two of the seven points lie together on exactly one of the seven lines');

// ---------- F. The flat case of section 7 ----------
// A square tile on a floor, 1.5 below the eye, turned so that no side is parallel to the glass.
// S4 S5 is parallel to S6 S3, and S4 S6 is parallel to S5 S3. The diagonals are S4 S3 and S5 S6.
var ang = 35 * Math.PI / 180, hu = [1.6 * Math.cos(ang), 0, 1.6 * Math.sin(ang)], hv = [-1.6 * Math.sin(ang), 0, 1.6 * Math.cos(ang)];
var centre = [0, -1.5, 2.4], eyeF = [0.3, 0, -2];
var tile = { S3: C.sub(C.sub(centre, hu), hv), S4: C.add(C.add(centre, hu), hv), S5: C.sub(C.add(centre, hu), hv), S6: C.add(C.sub(centre, hu), hv) };
var ft = C.figure(eyeF, tile);
var par = function (d, e) { var c = C.cross(d, e); return Math.sqrt(C.dot(c, c)) / Math.sqrt(C.dot(d, d) * C.dot(e, e)); };
ok(par(ft.rays[0].dir, C.sub(tile.S5, tile.S4)) < 1e-12, 'F1  flat case: the ray for the pair S4 S5, S6 S3 runs parallel to those two edge lines');
ok(par(ft.rays[1].dir, C.sub(tile.S6, tile.S4)) < 1e-12, 'F2  flat case: the ray for the pair S4 S6, S5 S3 runs parallel to those two edge lines');
ok(dist2(ft.rays[0].glass, ft.T1) < 1e-9 && dist2(ft.rays[1].glass, ft.T2) < 1e-9, 'F3  flat case: those two rays meet the glass at T1 and T2, the vanishing points');
ok(Math.abs(ft.T1[1] - eyeF[1]) < 1e-9 && Math.abs(ft.T2[1] - eyeF[1]) < 1e-9, 'F4  flat case: T1 and T2 lie at the height of the eye');
ok(par(ft.rays[2].dir, C.sub(centre, eyeF)) < 1e-12 && dist2(ft.rays[2].glass, ft.K) < 1e-9, 'F5  flat case: the third ray goes to the point where the two diagonals meet, and lands at K');
ok(Math.abs(ft.cr + 1) < 1e-9, 'F6  flat case: (T1, T2; E, J) = ' + ft.cr.toFixed(12));

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
