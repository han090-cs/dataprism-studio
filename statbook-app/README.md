# Statbook

Offline statistics, 9-step guided EDA, reusable cleaning recipes, dataset drift check, and Python/Jupyter notebook workbench — built for Web/PWA, Desktop (Electron), and Android (Capacitor).

## What is new
- **5 Eye-Comfort Themes:** Paper (crisp daylight), Warm Sand (low-blue-light sepia), Sage Mist (soft low-glare daylight), Slate Dusk (soft dark), and Pine Night (warm deep charcoal-green dark). Cycle quickly from the sidebar or pick with swatches in Settings.
- **Compact Settings Modal (zero extra tabs):** Themes, Guide language (`English / မြန်မာ`), default significance level (α), default confidence level, numeric precision (2–5 digits), custom missing tokens, browser auto-save toggle, and one-tap offline cache reset.
- **Chart Export (SVG & 2× PNG):** Every chart includes subtle SVG and 2× PNG download buttons with resolved theme colors.
- **One-Click Copy APA:** Hypothesis test result cards include a `Copy APA` button for instant paper/slide reporting.
- **Quick Jump (`Ctrl + K`):** Search and jump directly to any tab, EDA step, statistical test, CI, regression, or advanced tool.
- **Built-in Time-Series & Currency Sample:** Test `EDA → Time`, `Advanced → Forecast`, and formatted currency parsing (`MMK`, `%`) in one click from the `Data` tab.
- **Browser Session Auto-Save:** Automatically saves working datasets (up to 1.5 MB) and cleaning steps across refreshes or mobile app switches.

## Run locally
```bash
cd statbook-app
python3 serve.py --lan
```
