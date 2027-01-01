# DataPrism Studio

All-device, 100% offline **EDA, Statistics, Feature Engineering, Drift Check & ML Notebook Workbench** — combining a full SPSS/JASP-grade browser statistics engine with an interactive Auto-EDA & Python/Jupyter ML Export Studio.

## What's Inside
- `dataprism-app/` — Ready-to-run Web & PWA bundle (`index.html`, `manifest.webmanifest`, `sw.js`, DataPrism icons, `serve.py`, plus `start-linux.sh`, `start-mac.command`, `start-windows.bat`). Works directly on Vercel, GitHub Pages, Blood HTTP server, or offline via Python.
- `dataprism-native/` — Build kit for **Windows / macOS / Linux Desktop** (Electron) and **Android APK** (Capacitor + GitHub Actions workflows).

## Highlights
1. **Modern All-Device UI/UX:** Clean Day Mode default with instant Light/Dark theme toggle, glass pill navigation, touch-friendly 42px+ mobile controls, safe-area support for iOS/Android, and 100% offline SVG charts (never disappear when dragging or swiping).
2. **Full Statistics & Guided EDA Suite:** Auto Report, Data Cleaning (with Undo), 6-step Guided EDA, Explore, Charts, Probability, Hypothesis Tests, Confidence Intervals, Regression, Advanced (2-Way ANOVA, PCA, K-Means, Time-Series Forecasting), Local AI Assistant, Physics/Chemistry calculators, and Bilingual EN/MM Guide.
3. **New `Studio & ML` Tab:**
   - **Insights & Free-Text Profiler:** Data Quality Score (0–100), Shapiro-Wilk normality overview, Auto-Generated EDA Questions, and offline SVG Top Keywords chart for text columns.
   - **Feature Creator:** `log1p`, `sqrt`, `z-score`, `Ratio A/B`, `Diff A-B`, and `Low/Med/High` Quantile Binning — wired directly into live dataset + Undo stack.
   - **Target Mode & Exact VIF:** Regression/Classification signal ranking (`|Spearman rho|`, `η²`, `Cramér's V`), Class Imbalance & Leakage alerts, and exact Variance Inflation Factor table.
   - **Dataset Drift Check:** Upload a 2nd CSV/TSV/Excel to test distribution drift via 2-Sample KS & Chi-Square tests.
   - **Reproducible Export:** Pin X/Y comparisons, toggle Colab-ready loader, and export **`.py`**, **`.ipynb`** (with scikit-learn 5-fold CV Auto ML Baseline), **Clean `.csv`**, and **Standalone HTML / PDF Report**.
4. **Smart Currency & Formatted Number Parsing:** Automatically parses `"410,000 MMK"`, `"$1,250.50"`, `"62.5%"`, and accounting negatives `"(120)"` as Numeric.

## Quick Start
- **Web / Local (Linux/Mac):** `cd dataprism-app && python3 serve.py` (add `--lan` to open from your phone on the same Wi-Fi).
- **Blood Server (`~/auto_eda`):** copy `dataprism-app/index.html` to `~/auto_eda/index.html` and run `blood run`.
- **Vercel / GitHub Pages:** deploy the `dataprism-app/` folder directly (zero build step needed).
- **Desktop / Android APK:** see `dataprism-native/README-NATIVE.md`.
