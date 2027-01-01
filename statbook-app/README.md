# Statbook (web / PWA bundle)

Offline statistics, guided EDA, dataset drift check, and Python/Jupyter notebook workbench. This folder is the standalone web bundle that is deployed to Vercel.

**Live app: https://dataprism-studio.vercel.app**

## Run locally

```bash
python3 serve.py --lan
```

Then open the printed address, or open `index.html` directly in a browser. After the first load the app works fully offline (service worker + vendored Excel reader); your data never leaves your device.

Highlights: Auto report, guided 7-step EDA with `.py`/`.ipynb` export, hypothesis tests with one-tap **Copy APA** results, SVG/PNG download on every chart, three built-in synthetic sample datasets in the Data tab, regression and advanced tools, and a How-to-use guide in English and Burmese.

Source, tests, screenshots and release automation live in the repository root `README.md`. Do not edit `index.html` here by hand — it is generated from `src/` by `node build.mjs`.
