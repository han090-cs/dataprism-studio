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
