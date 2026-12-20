# Average Price Planner (offline PWA)

Scan a portfolio report screenshot, check the numbers, plan one or more buys and see the
new average price. Runs fully offline on Android and PC once installed. OCR runs on the
device (Tesseract.js) and no image ever leaves the phone or PC.

## Put it online once (GitHub Pages, free)
Service workers need https, so the app must be served from a web address once. After that it works offline.
1. Create a new public GitHub repository, e.g. `avg-planner`.
2. Upload **all files in this folder** (keep the `vendor/` and `icons/` folders).
3. Repository → Settings → Pages → Source: "Deploy from a branch" → branch `main`, folder `/ (root)` → Save.
4. After ~1 minute the app is at `https://<your-username>.github.io/avg-planner/`.

## Install
- **Android:** open the link in Chrome → wait for "✓ Works offline" (top right, ~11 MB first download)
  → ⋮ menu → *Add to Home screen* / *Install app*.
- **PC (Chrome or Edge):** open the link → install icon in the address bar.
- Test it: turn on airplane mode and scan a screenshot.

## Run on PC without GitHub
In this folder: `python -m http.server 8000`, then open http://localhost:8000 (localhost counts as secure).

## Updating
Upload the changed files to the repository (Add file → Upload files; same names overwrite).
Installed copies pick up changes to index.html / parser.js the next time they open online.
If you change anything in `vendor/` or `icons/`, also raise `VERSION` in `sw.js`.

## Files
- `index.html` – app UI and calculations
- `assist.js` – voice commands (Web Speech API; on-device when the phone supports it, Google online only after you agree) and hand gestures (MediaPipe Hands, Apache 2.0, runs on the device; files in `vendor/hands/`)
- `i18n.js` – English / Bahasa Indonesia texts (switch in the header; Excel exports follow the chosen language)
- `parser.js` – reads both report layouts ("Formula Perhitungan" and "Mapping Rumus Perhitungan")
  from OCR text. Numbers are matched to columns using the report's own formulas
  (Avg × Volume = Stock Value, Close × Volume = Market Value, Market − Stock Value = Gain),
  so a single misread number is rebuilt from the others. Tickers that OCR garbles are
  recovered from company names seen in earlier scans.
- `sw.js` – offline caching
- Buy planner (size tranches by lots, % of cash or Rp amount), sell planner (lots, % of position or Rp to raise), and Excel export (ExcelJS, MIT licence) with a Buy Plan and a Sell Plan sheet
- Smart planner: target cash (buy) or net proceeds (sell), start/end price, number of tranches and tick gap; follows IDX tick sizes (fraksi harga) and fills the planners
- Open Excel plan: re-opens any .xlsx exported by the app (exact restore from a hidden `_plan` sheet; falls back to reading the visible sheets)
- `vendor/` – Tesseract.js 5.1.1 engine + English model (Apache-2.0)
