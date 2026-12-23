// check-the-rules-of-a-supply.js
// Checks the arithmetic stated on the-rules-of-a-supply.html.
// Run from the folder that holds both files:  node check-the-rules-of-a-supply.js
// Rebuilt 23 December 2026. It replaces an earlier script of the same name that was not kept.
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/the-rules-of-a-supply.html', 'utf8');
const text = html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
let pass = 0, fail = 0;
function check(name, ok) { if (ok) pass++; else { fail++; console.log('FAIL: ' + name); } }
const range = n => [...Array(n).keys()];
const isPrime = n => n > 1 && range(n).slice(2).every(d => n % d !== 0);
const noReciprocal = n => range(n).filter(a => a !== 0 && !range(n).some(b => (a * b) % n === 1));

// 1. Rules 1 to 7 and 9 hold on every clock from size 2 to 17, by trying every case.
for (let n = 2; n <= 17; n++) {
  let ok = true;
  for (const a of range(n)) for (const b of range(n)) {
    if ((a + b) % n !== (b + a) % n || (a * b) % n !== (b * a) % n) ok = false;
    for (const c of range(n)) {
      if (((a + b) % n + c) % n !== (a + (b + c) % n) % n) ok = false;
      if (((a * b) % n * c) % n !== (a * ((b * c) % n)) % n) ok = false;
      if ((a * ((b + c) % n)) % n !== ((a * b) % n + (a * c) % n) % n) ok = false;
    }
  }
  for (const a of range(n)) if (range(n).filter(b => (a + b) % n === 0).length !== 1) ok = false;
  check('rules 1 to 7 and 9 on the clock of ' + n, ok);
}

// 2. Rule 8 holds exactly when the size is prime, and the page's table agrees row by row.
const rows = [...html.matchAll(/<tr><td>(\d+)<\/td><td>(prime|composite)<\/td><td>([^<]+)<\/td><td>([^<]+)<\/td><\/tr>/g)];
check('the table of sizes has 16 rows, for sizes 2 to 17', rows.length === 16);
for (const r of rows) {
  const n = +r[1], none = noReciprocal(n);
  const want = none.length ? none.join(', ') : 'none';
  check('table row for size ' + n,
    (r[2] === 'prime') === isPrime(n) &&
    r[3] === (isPrime(n) ? 'all nine' : 'all but rule 8') &&
    r[4] === want && (none.length === 0) === isPrime(n));
}

// 3. The worked examples in the supply of 7.
const m7 = v => ((v % 7) + 7) % 7;
check('3 + 5 reduces to 1', m7(3 + 5) === 1);
check('3 + 4 reduces to 0', m7(3 + 4) === 0);
check('3 x 4 reduces to 5', m7(3 * 4) === 5);
check('3 x 5 reduces to 1', m7(3 * 5) === 1);
check('2 x (3 + 4) and 2 x 3 + 2 x 4 both reduce to 0', m7(2 * m7(3 + 4)) === 0 && m7(2 * 3 + 2 * 4) === 0);
check('opposites: 1 with 6, 2 with 5, 3 with 4', [[1, 6], [2, 5], [3, 4]].every(p => m7(p[0] + p[1]) === 0));
check('reciprocals: 1 with 1, 2 with 4, 3 with 5, 6 with 6', [[1, 1], [2, 4], [3, 5], [6, 6]].every(p => m7(p[0] * p[1]) === 1));
check('2 - 3 is 2 + 4 = 6', m7(2 - 3) === 6 && m7(2 + 4) === 6);
check('6 divided by 3 is 6 x 5, which reduces to 2, and 2 x 3 = 6', m7(6 * 5) === 2 && m7(2 * 3) === 6);
const by3 = [1, 2, 3, 4, 5, 6].map(v => m7(3 * v)).join(', ');
check('multiplying by 3 gives 3, 6, 2, 5, 1, 4, as the page says', by3 === '3, 6, 2, 5, 1, 4' && text.includes('The results are ' + by3));
const by2 = [1, 2, 3, 4, 5].map(v => (2 * v) % 6).join(', ');
check('on the clock of 6, multiplying by 2 gives 2, 4, 0, 2, 4, as the page says', by2 === '2, 4, 0, 2, 4' && text.includes('are ' + by2));

// 4. The supply of 11 and the renamed supply of 3.
check('in the supply of 11 the opposite of 3 is 8 and its reciprocal is 4', (3 + 8) % 11 === 0 && (3 * 4) % 11 === 1);
check('supply of 3: 1 + 1 = 2, 2 + 1 reduces to 0, 2 x 2 reduces to 1', (1 + 1) % 3 === 2 && (2 + 1) % 3 === 0 && (2 * 2) % 3 === 1);

console.log(pass + ' of ' + (pass + fail) + ' assertions pass');
process.exit(fail ? 1 : 0);
