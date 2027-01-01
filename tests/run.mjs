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

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
