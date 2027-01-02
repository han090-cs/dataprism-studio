# Statbook

Offline statistics, 9-step guided EDA, reusable cleaning recipes, dataset drift check, and Python/Jupyter notebook workbench — built for Web/PWA, Desktop (Electron), and Android (Capacitor).

## Folders
- `statbook-app/`: standalone Web/PWA bundle (`index.html`, `manifest.webmanifest`, `sw.js`, icons, `serve.py`, launcher scripts). Ready for Vercel, GitHub Pages, Blood HTTP server, or local Python.
- `statbook-native/`: Electron desktop (Windows/macOS/Linux) and Capacitor Android APK build kit with GitHub Actions workflows.

## Highlights
- **12 Focused Tabs (Zero Duplication):** Workspace (`Auto report`, `Data`, `EDA`), Analysis (`Explore`, `Charts`, `Hypothesis tests`, `Confidence intervals`, `Regression`, `Advanced`), Reference (`Probability`, `AI assistant`, `How to use` EN/MM).
- **9-Step Guided EDA (`EDA` tab):**
  1. `Overview` · 2. `Quality` (one-tap fixes + robust Mahalanobis multivariate outliers + group/regression/KNN imputation) · 3. `Distributions` · 4. `Time` (trend, missing periods, duplicate dates, weekday/month patterns) · 5. `Relationships` (Benjamini–Hochberg adjusted + Simpson's paradox hidden-groups scan) · 6. `Target` · 7. `Findings` (Markdown / HTML) · 8. `Recipe & code` (reusable `.json` recipe + verified pandas `.py` script + Jupyter `.ipynb` notebook with scikit-learn 5-fold CV baseline & Colab loader) · 9. `Drift` (compare against a 2nd CSV/Excel with two-sample KS & Chi-Square).
- **Smart Data Preparation (`Data` tab):** Multi-sheet Excel, CSV/TSV/semicolon/JSON, currency (`MMK`, `USD`, `THB`, `SGD`, etc.) & Myanmar digit parsing, Undo stack, `log(1 + x)`, `Low / Medium / High` tertile binning, and numeric `ratio / difference / sum / product` — all recorded into the cleaning recipe and Python export.
- **All-Device Minimalist UI:** Fixed left sidebar on desktop, compact mobile bar with slide-out drawer on phones/tablets, Day Mode default + Light/Dark toggle, and 100% offline SVG charts.

## Run locally
```bash
cd statbook-app
python3 serve.py --lan
```
