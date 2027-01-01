# Statbook

Offline statistics, guided EDA, dataset drift check, and Python/Jupyter notebook workbench that runs in any browser, on desktop (Electron), or on Android (Capacitor).

## Folders
- `statbook-app/`: standalone Web/PWA bundle (`index.html`, `manifest.webmanifest`, `sw.js`, icons, `serve.py`, launcher scripts). Ready for Vercel, GitHub Pages, Blood HTTP server, or local Python.
- `statbook-native/`: Electron desktop (Windows/macOS/Linux) and Capacitor Android APK build kit with GitHub Actions workflows.

## What is included
- **Zero overlapping tabs:** 13 focused tools organized into Workspace (`Auto report`, `Data`, `EDA`), Analysis (`Explore`, `Charts`, `Hypothesis tests`, `Confidence intervals`, `Regression`, `Advanced`), and Reference (`Probability`, `Physics & Chemistry`, `AI assistant`, `How to use` in English & Burmese).
- **Data preparation (`Data` tab):** multi-sheet Excel, CSV/TSV/semicolon/JSON, currency & Myanmar digit parsing, Undo stack, plus `log(1 + x)`, `Low / Medium / High` tertile binning, and numeric `ratio / difference / sum / product` feature creation.
- **7-step Guided EDA (`EDA` tab):** Overview, Quality (one-click fixes), Distributions, Relationships (Benjamini-Hochberg adjusted), Target ranking, Findings (Markdown, HTML, plus reproducible `.py` & `.ipynb` export with Colab loader and scikit-learn baseline), and **Drift** (compare against a 2nd CSV/Excel file with two-sample KS & Chi-Square).
- **All-device UI:** fixed left sidebar on desktop, slide-out drawer on mobile/tablet, crisp Day Mode default with Light/Dark toggle, and 100% offline SVG charts.

## Run locally
```bash
cd statbook-app
python3 serve.py --lan
```

## Develop (source layout)
The app is built from modules in `src/` — never edit `statbook-app/index.html`
or `statbook-native/app/index.html` by hand.

- `src/styles.css`, `src/head.html`, `src/body.html`, `src/pwa.js` — shell
- `src/math.js` — pure statistics (distributions, OLS, VIF, Shapiro–Wilk, Tukey)
- `src/parser.js` — CSV + number parsing (currency, Myanmar/Arabic/full-width digits)
- `src/dataset.js`, `src/charts.js`, `src/ui.js`, `src/panels.js`, `src/guide.js`,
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
