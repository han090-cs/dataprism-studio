#!/usr/bin/env node
/* Statbook unit / golden tests. Run: node tests/run.mjs
   Reference values computed with SciPy 1.11.4 (scipy.stats) on 2027-01-02;
   VIF references from the definition 1/(1-R^2) via NumPy lstsq (same date).
   Modules under test are the exact src/ files the build concatenates. */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const M = require('../src/math.js');
Object.assign(globalThis, M);           // eda-math.js reads math helpers as globals, as in the browser
const P = require('../src/parser.js');
const E = require('../src/eda-math.js');
const C = require('../src/charts.js');
globalThis.clamp = (x, a, b) => Math.min(b, Math.max(a, x));  // core.js helper ui.js generators use
const U = require('../src/ui.js');

let pass = 0, fail = 0;
function ok(name, cond, extra = '') {
  if (cond) { pass++; } else { fail++; console.log('FAIL', name, extra); }
}
function near(name, got, want, tol = 1e-6) {
  ok(name, Math.abs(got - want) <= tol, `got ${got} want ${want} tol ${tol}`);
}

/* ---- distributions vs SciPy ---- */
near('normCdf(1.96)', M.normCdf(1.96), 0.9750021048517795, 1e-9);
near('normSf(2.5)', M.normSf(2.5), 0.006209665325776132, 1e-9);
near('normInv(.975)', M.normInv(0.975), 1.959963984540054, 1e-6);
near('t two-sided p (t=2.3,df=14)', 2 * M.tSf(2.3, 14), 0.0373502744975128, 1e-9);
near('tCdf(-1.5,9)', M.tCdf(-1.5, 9), 0.08392532802853743, 1e-9);
near('tInv(.975,14)', M.tInv(0.975, 14), 2.1447866879169273, 1e-5);
near('chi2Sf(11.07,5)', M.chi2Sf(11.07, 5), 0.050009618622405425, 1e-9);
near('chi2Cdf(3.2,4)', M.chi2Cdf(3.2, 4), 0.47506905321389586, 1e-9);
near('chi2Inv(.95,5)', M.chi2Inv(0.95, 5), 11.070497693516351, 1e-4);
near('fSf(4.2,3,20)', M.fSf(4.2, 3, 20), 0.018557419834826214, 1e-9);
near('fCdf(2,5,10)', M.fCdf(2.0, 5, 10), 0.8358050491002613, 1e-9);
near('ptukey(3.5,4,20)', M.ptukey(3.5, 4, 20), 0.9050415494536981, 1e-4);

/* ---- correlation / regression vs SciPy ---- */
const x = [1, 2, 3, 4, 5, 6, 7, 8], y = [2.1, 3.9, 6.2, 7.8, 10.1, 11.9, 14.2, 15.8];
near('pearson r', M.pearson(x, y), 0.9994225456633874, 1e-9);
const sp = E.edaSpearman(x, [3, 1, 4, 2, 6, 5, 8, 7]);
near('spearman rho', sp.r, 0.8333333333333335, 1e-9);
near('spearman p', sp.p, 0.01017554012345675, 1e-6);
const fit = M.olsFit(x.map(v => [1, v]), y);
near('ols slope', fit.beta[1], 1.9857142857142858, 1e-9);
near('ols intercept', fit.beta[0], 0.06428571428571317, 1e-9);
near('ols r2', fit.r2, 0.9994225456633876 ** 2, 1e-9);

/* ---- VIF vs NumPy definition ---- */
const X = [[1, 1, 1.1, 3], [1, 2, 1.9, 1], [1, 3, 3.2, 4], [1, 4, 3.8, 1],
           [1, 5, 5.1, 5], [1, 6, 5.9, 9], [1, 7, 7.2, 2], [1, 8, 7.8, 6]];
const vif = M.vifValues(X);
near('vif x1', vif[0], 215.08951196084507, 1e-4);
near('vif x2', vif[1], 214.34844257421048, 1e-4);
near('vif x3', vif[2], 1.2962996843982983, 1e-6);
ok('vif single predictor empty', M.vifValues([[1, 1], [1, 2], [1, 3]]).length === 0);

/* ---- KS drift vs SciPy (D exact; p is the Stephens asymptotic form) ---- */
const ks = E.edaKs2([1.2, 2.3, 1.9, 2.8, 2.1, 1.6, 2.4, 2.0],
                    [2.9, 3.4, 3.1, 4.0, 3.3, 2.7, 3.8, 3.0, 3.5]);
near('ks D', ks.d, 0.8888888888888888, 1e-12);
ok('ks p small (scipy asymp 0.000305)', ks.p > 0 && ks.p < 0.002, 'p=' + ks.p);
const ksSame = E.edaKs2([1, 2, 3, 4], [1, 2, 3, 4]);
ok('ks identical D=0 p=1', ksSame.d === 0 && ksSame.p === 1);
near('ks ties D (scipy)', E.edaKs2([1, 2, 2, 3], [2, 2, 4, 5]).d, 0.5, 1e-12);

/* ---- chi-square / Kruskal / Shapiro vs SciPy ---- */
const chi = E.edaChi([[20, 15, 10], [12, 18, 25]]);
near('chi2 stat', chi.x2, 7.779089597271417, 1e-9);
near('chi2 p', chi.p, 0.020454654905891503, 1e-9);
const kw = E.edaKruskal([[1, 2, 3, 4], [2, 3, 4, 5], [10, 11, 12, 13]]);
near('kruskal H', kw.H, 7.939045936395763, 1e-6);
near('kruskal p', kw.p, 0.018882438510726615, 1e-6);
const sw = M.swilk([0.5, 1.2, 1.8, 2.1, 2.4, 2.9, 3.3, 3.8, 4.2, 5.0]);
near('shapiro W', sw.W, 0.9913622140884399, 1e-3);
ok('shapiro p high', sw.p > 0.9, 'p=' + sw.p);

/* ---- parser: CSV structure ---- */
let r = P.parseCSV('a,b\n1,2\n3,4\n');
ok('csv comma', r.delim === ',' && r.rows.length === 3 && r.rows[2][1] === '4');
r = P.parseCSV('a;b\n1;2\n');
ok('csv semicolon', r.delim === ';' && r.rows[1][0] === '1');
r = P.parseCSV('a\tb\n1\t2\n');
ok('csv tab', r.delim === '\t');
r = P.parseCSV('name,note\n"Smith, J","said ""hi"""\n');
ok('csv quoted', r.rows[1][0] === 'Smith, J' && r.rows[1][1] === 'said "hi"');
r = P.parseCSV('# comment\nsep=;\na;b\n1;2\n');
ok('csv sep= + comment', r.delim === ';' && r.rows.length === 2);
r = P.parseCSV('﻿a,b\r\n1,2\r\n');
ok('csv BOM+CRLF', r.rows[0][0] === 'a' && r.rows.length === 2);

/* ---- parser: numbers, currency, Myanmar digits ---- */
near('parseNum plain', P.parseNum('1234.5', ','), 1234.5);
near('parseNum thousands', P.parseNum('1,234,567', ','), 1234567);
near('parseNum $ currency', P.parseNum('$1,234.50', ','), 1234.50);
near('parseNum MMK suffix', P.parseNum('5000 MMK', ','), 5000);
near('parseNum kyat suffix', P.parseNum('2500kyat', ','), 2500);
near('parseNum percent', P.parseNum('45%', ','), 45);
near('parseNum accounting negative', P.parseNum('(1,200)', ','), -1200);
near('parseNum european decimal', P.parseNum('1.234,5', ';'), 1234.5);
near('parseNum myanmar digits', P.parseNum('၁၂၃၄', ','), 1234);
near('parseNum myanmar decimal', P.parseNum('၁၂.၅', ','), 12.5);
near('parseNum fullwidth digits', P.parseNum('１２３', ','), 123);
near('parseNum exponent', P.parseNum('1.5e3', ','), 1500);
ok('parseNum text null', P.parseNum('hello', ',') === null);
ok('parseNum empty null', P.parseNum('', ',') === null);
ok('isMissing NA', P.isMissing('N/A') && P.isMissing('') && !P.isMissing('0'));
ok('normDigits myanmar', P.normDigits('၂၀၂၇') === '2027');

/* ---- APA reporting format ---- */
const apaEq = (name, got, want) => ok(name, got === want, `got "${got}" want "${want}"`);
apaEq('apa Welch example', M.apaResult({ apa: 't', apaLabel: "Welch's", stat: 3.181, df: 74.24, p: 0.0021, effect: { value: 0.714 } }),
  "Welch's t(74.2) = 3.18, p = .002, d = 0.71");
apaEq('apa Student integer df', M.apaResult({ apa: 't', apaLabel: "Student's", stat: -1.5, df: 38, p: 0.142, effect: { value: -0.49 } }),
  "Student's t(38) = -1.50, p = .142, d = -0.49");
apaEq('apa paired p<.001', M.apaResult({ apa: 't', stat: 5.204, df: 24, p: 0.00003, effect: { value: 1.04 } }),
  't(24) = 5.20, p < .001, d = 1.04');
apaEq('apa p boundary .001', M.apaP(0.001), 'p = .001');
apaEq('apa p just below .001', M.apaP(0.0009), 'p < .001');
apaEq('apa p near 1', M.apaP(0.9997), 'p > .999');
apaEq('apa df fractional rounds to 1dp', M.apaDf(74.26), '74.3');
apaEq('apa df integer stays integer', M.apaDf(74), '74');
apaEq('apa ANOVA F', M.apaResult({ apa: 'F', stat: 4.567, df: [2, 87], p: 0.013, effect: { value: 0.095 } }),
  'F(2, 87) = 4.57, p = .013, η² = .10');
apaEq('apa chi-square with N', M.apaResult({ apa: 'chi2', apaN: 180, stat: 9.876, df: 2, p: 0.0072, effect: { value: 0.234 } }),
  'χ²(2, N = 180) = 9.88, p = .007, V = .23');
apaEq('apa correlation r', M.apaResult({ apa: 'r', apaLabel: 'r', stat: 3.1, df: 38, p: 0.0036, effect: { value: 0.449 } }),
  'r(38) = .45, p = .004');
apaEq('apa Spearman negative r_s', M.apaResult({ apa: 'r', apaLabel: 'r_s', stat: -2.2, df: 28, p: 0.036, effect: { value: -0.392 } }),
  'r_s(28) = -.39, p = .036');
apaEq('apa Mann-Whitney U', M.apaResult({ apa: 'U', apaStat: 123.5, stat: -2.876, df: null, p: 0.004, effect: { value: -0.42 } }),
  'U = 123.50, z = -2.88, p = .004, r = -.42');
apaEq('apa Kruskal H', M.apaResult({ apa: 'H', stat: 11.234, df: 3, p: 0.0106, effect: { value: 0.061 } }),
  'H(3) = 11.23, p = .011, ε² = .06');
ok('apa null when not applicable', M.apaResult({ stat: 1.2, df: 5, p: 0.3 }) === null);
ok('apa null on non-finite stat', M.apaResult({ apa: 't', stat: Infinity, df: 5, p: 0 }) === null);

/* ---- chart download: standalone SVG + filename slug ---- */
const svgOut = C.standaloneSVG('<svg viewBox="0 0 100 50" width="100" height="50" role="img" aria-label="Histogram"><rect class="bar" x="1" y="2" width="3" height="4"/></svg>',
  { '--accent': '#0b6e8a', '--surface': '#ffffff', '--ink2': '#52627a' });
ok('standalone svg has xmlns', svgOut.includes('xmlns="http://www.w3.org/2000/svg"'));
ok('standalone svg inlines theme vars', svgOut.includes('--accent:#0b6e8a') && svgOut.includes('--surface:#ffffff'));
ok('standalone svg inlines chart css', svgOut.includes('.bar{fill:var(--accent)'));
ok('standalone svg has background rect', svgOut.includes('<rect width="100%" height="100%" fill="var(--surface)"/>'));
ok('standalone svg keeps viewBox', svgOut.includes('viewBox="0 0 100 50"'));
ok('chart slug', C.chartSlug('Histogram of posttest!') === 'histogram-of-posttest' && C.chartSlug('') === 'chart');

/* ---- built-in sample datasets (synthetic, seeded) ---- */
ok('three sample sets', U.SAMPLE_SETS.length === 3);
for (const s of U.SAMPLE_SETS) {
  const csv = s.gen(), lines = csv.split('\n');
  ok(`sample ${s.id} row count`, lines.length - 1 === s.rows && s.rows >= 100 && s.rows <= 300, `rows ${lines.length - 1}`);
  ok(`sample ${s.id} deterministic`, csv === s.gen());
  const parsed = P.parseCSV(csv);
  ok(`sample ${s.id} parses to grid`, parsed.rows.length === s.rows + 1 && parsed.rows.every(r => r.length === parsed.rows[0].length));
}
const sales = P.parseCSV(U.SAMPLE_SETS.find(s => s.id === 'sales').gen());
const priceI = sales.rows[0].indexOf('unit_price'), totalI = sales.rows[0].indexOf('total');
ok('messy sales prices all parse as numbers', sales.rows.slice(1).every(r => P.parseNum(r[priceI], ',') !== null));
ok('messy sales has missing totals', sales.rows.slice(1).some(r => P.isMissing(r[totalI])));
const agri = P.parseCSV(U.SAMPLE_SETS.find(s => s.id === 'agri').gen());
const rainI = agri.rows[0].indexOf('rainfall_mm');
const rains = agri.rows.slice(1).map(r => +r[rainI]).sort((a, b) => a - b);
ok('agri weather has rainfall outliers', rains[rains.length - 1] > 3 * rains[Math.floor(rains.length / 2)],
  `max ${rains[rains.length - 1]} median ${rains[Math.floor(rains.length / 2)]}`);

/* ---- Phase 3: sampling, worker ops golden-compare, MM strings ---- */
ok('sample indices under cap identity', E.sbSampleIndices(5, 50000).join() === '0,1,2,3,4');
const sidx = E.sbSampleIndices(100000, 50000);
ok('sample indices 100k->50k', sidx.length === 50000 && sidx[0] >= 0 && sidx[49999] < 100000
  && sidx.every((v, i) => i === 0 || v > sidx[i - 1]));
ok('sample indices deterministic', E.sbSampleIndices(100000, 50000).join() === sidx.join());
ok('sample indices no aliasing (both parities)', sidx.some(v => v % 2 === 0) && sidx.some(v => v % 2 === 1)
  && Math.abs(sidx.filter(v => v % 2 === 0).length - 25000) < 1000);
ok('large rows threshold', E.SB_LARGE_ROWS === 50000);

/* correlation matrix vs direct pearson/spearman on the same data */
const cA = [1, 2, 3, 4, 5, 6, 7, 8, null, 10], cB = [2.1, 3.9, 6.2, 7.8, 10.1, 11.9, 14.2, 15.8, 9, null];
const corrP = E.sbCorrMatrix([{ i: 0, v: cA }, { i: 1, v: cB }], 'pearson')[0];
near('corr matrix pearson golden', corrP.r, M.pearson(x, y), 1e-12);
ok('corr matrix complete pairs n', corrP.n === 8);
const corrS = E.sbCorrMatrix([{ i: 0, v: [1, 2, 3, 4, 5, 6, 7, 8] }, { i: 1, v: [3, 1, 4, 2, 6, 5, 8, 7] }], 'spearman')[0];
near('corr matrix spearman golden', corrS.r, sp.r, 1e-12);
near('corr matrix spearman p golden', corrS.p, sp.p, 1e-12);

/* bootstrap: seeded, deterministic, brackets the estimate */
const bootA = Array.from({ length: 60 }, (_, i) => 50 + 10 * Math.sin(i) + i * 0.1);
const bMean1 = E.sbBootstrap(bootA, { stat: 'mean', seed: 7, B: 500, alpha: 0.05 });
const bMean2 = E.sbBootstrap(bootA, { stat: 'mean', seed: 7, B: 500, alpha: 0.05 });
ok('bootstrap mean deterministic', bMean1.lo === bMean2.lo && bMean1.hi === bMean2.hi && bMean1.B === 500);
const bootMean = bootA.reduce((a, b) => a + b, 0) / bootA.length;
ok('bootstrap mean CI brackets mean', bMean1.lo < bootMean && bootMean < bMean1.hi, `${bMean1.lo} ${bootMean} ${bMean1.hi}`);
const bMed = E.sbBootstrap(bootA, { stat: 'median', seed: 11, B: 500, alpha: 0.05 });
ok('bootstrap median CI ordered', bMed.lo <= bMed.hi);

/* KS drift wrapper vs edaKs2 golden */
const ksWrap = E.sbKsDrift([{ name: 'v', a: [1.2, 2.3, 1.9, 2.8, 2.1, 1.6, 2.4, 2.0], b: [2.9, 3.4, 3.1, 4.0, 3.3, 2.7, 3.8, 3.0, 3.5] }])[0];
near('ks drift wrapper D golden', ksWrap.d, ks.d, 1e-12);
near('ks drift wrapper p golden', ksWrap.p, ks.p, 1e-12);

/* the inline worker program itself: run it with a fake self and compare
   every op against the main-thread computation (golden compare) */
const workerSrc = E.sbWorkerSource({
  lgamma: M.lgamma.toString(), betacf: M.betacf.toString(), betainc: M.betainc.toString(),
  sum: M.sum.toString(), mean: M.mean.toString(), quantile: M.quantile.toString(),
  ranks: M.ranks.toString(), pearson: M.pearson.toString(), rng: M.rng.toString(),
  parseCSV: P.parseCSV.toString(), edaKs2: E.edaKs2.toString(),
  sbCorrMatrix: E.sbCorrMatrix.toString(), sbBootstrap: E.sbBootstrap.toString(),
  sbKsDrift: E.sbKsDrift.toString()});
const wMsgs = [];
const fakeSelf = { postMessage: m => wMsgs.push(m) };
new Function('self', workerSrc)(fakeSelf);
const wRun = (op, payload) => { wMsgs.length = 0; fakeSelf.onmessage({ data: { id: 1, op, payload } }); return wMsgs[0]; };
let wm = wRun('parse', { text: 'a,b\n"Smith, J",2\n3,4\n' });
ok('worker parse ok + golden', wm.ok && JSON.stringify(wm.out) === JSON.stringify(P.parseCSV('a,b\n"Smith, J",2\n3,4\n')));
wm = wRun('corr', { cols: [{ i: 0, v: cA }, { i: 1, v: cB }], method: 'pearson' });
ok('worker corr golden', wm.ok && Math.abs(wm.out[0].r - corrP.r) < 1e-12 && wm.out[0].n === corrP.n);
wm = wRun('bootstrap', { a: bootA, o: { stat: 'mean', seed: 7, B: 500, alpha: 0.05 } });
ok('worker bootstrap golden', wm.ok && wm.out.lo === bMean1.lo && wm.out.hi === bMean1.hi);
wm = wRun('ks', { pairs: [{ name: 'v', a: [1, 2, 2, 3], b: [2, 2, 4, 5] }] });
ok('worker ks golden', wm.ok && Math.abs(wm.out[0].d - 0.5) < 1e-12);
wm = wRun('nope', {});
ok('worker unknown op errors cleanly', wm.ok === false && /unknown op/.test(wm.error));

/* bilingual verdict strings: every key has EN + MM, MM really is Burmese,
   placeholders match between languages, sbT fills them */
const mmKeys = Object.keys(E.SB_STR);
ok('mm string table size', mmKeys.length >= 30, 'keys ' + mmKeys.length);
for (const k of mmKeys) {
  const e = E.SB_STR[k];
  ok(`str ${k} has en+mm`, typeof e.en === 'string' && e.en.length > 0 && typeof e.mm === 'string' && e.mm.length > 0);
  if (k !== 'sampledLog') ok(`str ${k} mm is burmese`, /[\u1000-\u109F]/.test(e.mm), e.mm.slice(0, 40));
  const ph = s2 => (s2.match(/\{[a-z]+\}/g) || []).filter(t => t !== '{s}').sort().join(); /* {s} is the English plural only */
  ok(`str ${k} placeholders match`, ph(e.en) === ph(e.mm), ph(e.en) + ' vs ' + ph(e.mm));
}
ok('sbT fills placeholders', E.sbT('en', 'strongest', { a: 'x', b: 'y', r: '0.5', p: '= 0.01' }).includes('<b>x</b>'));
ok('sbT mm fills placeholders', E.sbT('mm', 'largeBody', { rows: '100,000' }).includes('100,000'));
ok('sbT unknown key falls back', E.sbT('mm', 'no-such-key') === 'no-such-key');
ok('strength mm words', E.sbStrengthMM(0.05).length > 0 && E.sbStrengthMM(0.9) !== E.sbStrengthMM(0.05));


console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
