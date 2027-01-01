# Statbook

Offline statistics, guided EDA, dataset drift check, and Python/Jupyter notebook workbench that runs in any browser, on desktop (Electron), or on Android (Capacitor). Your data never leaves your device: there is no account, no login, and no cloud upload.

**Live app: https://dataprism-studio.vercel.app**

![Statbook Auto report on desktop](docs/screenshot-desktop.png)

![Statbook hypothesis test with APA result on a phone](docs/screenshot-mobile.png)

## Features

| Area | What it does |
| --- | --- |
| Auto report | Summarizes every column, tests relationships and group differences automatically, and suggests next steps |
| Data | CSV / TSV / semicolon / JSON / multi-sheet Excel import, currency and Myanmar-digit parsing, cleaning steps with Undo, log and tertile transforms, ratio/difference feature creation |
| Sample datasets | Three built-in synthetic practice sets in the Data tab (Student Survey, Agriculture / Weather with outliers, Messy Sales with formatted MMK prices and missing cells), one tap to load |
| Guided EDA | 7 steps: Overview, Quality (one-click fixes), Distributions, Relationships (Benjamini–Hochberg adjusted), Target ranking, Findings (Markdown / HTML / reproducible `.py` and `.ipynb` export), and Drift (two-sample KS and chi-square against a second file) |
| Explore & Charts | Detailed column tables, histograms, Q–Q plots, box plots, scatter, bars, line and group-mean interval charts |
| Chart download | Every chart has a small **Save** button (top-right) that downloads it as a standalone **SVG** or a 2× **PNG**, offline, with the current theme colors baked in |
| Hypothesis tests | t-tests (Welch / Student / paired / one-sample / summary numbers), one-way ANOVA with Tukey HSD, Mann–Whitney, Kruskal–Wallis, Wilcoxon, chi-square, Fisher exact, correlation, proportions, normality and variance tests, Friedman, McNemar |
| Copy APA | t-test, ANOVA, chi-square, correlation, Mann–Whitney and Kruskal–Wallis result cards show an APA-style line (for example `Welch's t(74.2) = 3.18, p = .002, d = 0.71`) with a one-tap **Copy APA** button |
| Confidence intervals | Means, differences, proportions, spread, medians, plus sample-size and power planning |
| Regression & Advanced | Simple / multiple / logistic regression with diagnostics, two-way ANOVA, Cronbach's alpha, PCA, k-means, time-series decomposition, ACF/PACF and forecasting |
| Reference | Probability distributions and simulation, physics & chemistry calculators, an AI assistant panel, and a How-to-use guide in English and Burmese |
| Large files | Files over 50,000 rows ask first (English + Burmese): load a seeded random sample of 50,000 rows, load everything, or cancel. CSV parsing, the correlation matrix, bootstrap confidence intervals and KS drift run in an inline Web Worker (built from a Blob, so the single file still works offline) with an identical main-thread fallback |
| Auto-save | Your working session (dataset + cleaning log) auto-saves on this device only (IndexedDB, localStorage fallback) and offers **Resume last session** on the next visit, with Discard. Very large datasets are not auto-saved; use Save project instead. Nothing is uploaded — no account, no cloud |
| English / Burmese verdicts | An **EN / မြန်မာ** toggle (mobile bar + sidebar, remembered) switches the plain-language verdicts in the Auto report and EDA between English and natural Burmese; statistical terms stay in English. Burmese uses the Padauk font when the device has it, otherwise Noto Sans Myanmar / the system Myanmar font (no font file is bundled, keeping the offline file small) |
| Everywhere | Fixed sidebar on desktop, slide-out drawer on phone/tablet, light/dark themes, installable PWA, fully offline after first load (Excel reader is vendored locally, not fetched from a CDN) |

## Run locally

```bash
cd statbook-app
python3 serve.py --lan
```

Or open `statbook-app/index.html` directly in a browser.

## Folders

- `statbook-app/`: standalone Web/PWA bundle (`index.html`, `manifest.webmanifest`, `sw.js`, icons, `serve.py`, launcher scripts). This is what is deployed to Vercel.
- `statbook-native/`: Electron desktop (Windows/macOS/Linux) and Capacitor Android APK build kit.
- `src/`: the app source modules (see Develop below). `docs/`: README screenshots. `tests/`: unit/golden tests. `vendor/`: vendored SheetJS.

## Verification (SciPy checklist)

`node tests/run.mjs` runs 235 checks. Reference values were computed with SciPy 1.11.4 (`scipy.stats`, 2027-01-02); VIF references come from the definition 1/(1−R²) via NumPy `lstsq`.

- [x] Distributions vs SciPy: normal CDF/SF/inverse, t CDF/SF/inverse, chi-square CDF/SF/inverse, F CDF/SF, studentized range (Tukey)
- [x] Pearson r and Spearman ρ (statistic and p-value) vs SciPy
- [x] OLS slope, intercept and R² vs SciPy
- [x] VIF vs the NumPy definition
- [x] Two-sample KS drift statistic D exact vs SciPy (p is the Stephens asymptotic form), including ties
- [x] Chi-square statistic and p-value vs SciPy
- [x] Kruskal–Wallis H and p-value vs SciPy
- [x] Shapiro–Wilk W and p-value vs SciPy
- [x] CSV parsing: comma/semicolon/tab delimiters, quoted fields, `sep=` line, BOM + CRLF
- [x] Number parsing: thousands separators, `$` and `MMK`/`kyat` currency, percent, accounting negatives, European decimals, Myanmar and full-width digits
- [x] APA formatting: Welch/Student/paired t, ANOVA F, chi-square with N, Pearson r / Spearman r_s, Mann–Whitney U, Kruskal H; `p < .001` rule, fractional-df rounding, effect-size leading-zero rules
- [x] Chart download: standalone SVG carries xmlns, inlined theme variables and chart CSS, background and viewBox; filename slug
- [x] Sample datasets: row counts (180 / 208 / 220), deterministic seeded generation, messy-sales prices parse as numbers, agriculture rainfall outliers present
- [x] Worker ops golden-compared against the main thread (parse / correlation / bootstrap / KS run through the actual inline worker program in tests); seeded 50,000-row sampling is deterministic and does not alias with repeating patterns
- [x] Bilingual verdict strings: every key has English + Burmese, placeholders match, Burmese proofread as a separate pass
- [x] Build reproducibility in CI: `node build.mjs` regenerates both app folders byte-identically (`.github/workflows/test.yml`)

## Releases

Pushing a version tag builds the Android APK and the Linux AppImage and publishes both in a GitHub Release for that tag:

```bash
git tag v1.1.0
git push origin v1.1.0
```

`.github/workflows/release.yml` does the rest. Running that workflow manually from the Actions tab is a dry run: it builds the same APK and AppImage as workflow artifacts and publishes nothing. The APK is a debug-signed build (installable for personal use; a Play Store release would need a signing key).

## Develop (source layout)

The app is built from modules in `src/` — never edit `statbook-app/index.html`
or `statbook-native/app/index.html` by hand.

- `src/styles.css`, `src/head.html`, `src/body.html`, `src/pwa.js` — shell
- `src/math.js` — pure statistics (distributions, OLS, VIF, Shapiro–Wilk, Tukey) and APA result formatting
- `src/parser.js` — CSV + number parsing (currency, Myanmar/Arabic/full-width digits)
- `src/dataset.js`, `src/charts.js` (SVG charts + SVG/PNG download), `src/ui.js` (tabs, tests, sample datasets), `src/panels.js`, `src/guide.js`,
  `src/ai.js`, `src/advanced.js`, `src/data.js` — app sections, in build order
- `src/eda-math.js` — pure EDA math (KS drift, chi-square, Spearman, Kruskal, BH)
- `src/eda.js`, `src/export.js`, `src/boot.js` — EDA stages, Findings/.py/.ipynb
  export + drift, shell/boot
- `src/sw.js` — service worker template; `src/assets/` — manifest + icons
- `vendor/xlsx.full.min.js` — SheetJS 0.18.5 (Apache-2.0, see `vendor/LICENSE`),
  vendored so Excel import works offline; loaded on demand, precached by the SW

```bash
node build.mjs       # regenerate both app folders; SW cache version auto-bumps (content hash)
node tests/run.mjs   # unit/golden tests vs SciPy reference values
```
