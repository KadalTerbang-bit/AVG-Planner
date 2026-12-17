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
After changing any file, raise `VERSION` in `sw.js` (e.g. `avgplanner-v2`) so installed copies refresh.

## Files
- `index.html` – app UI and calculations
- `parser.js` – reads the "Formula Perhitungan" report layout from OCR text and cross-checks
  each row (Avg × Volume + Fee = Stock Value)
- `sw.js` – offline caching
- `vendor/` – Tesseract.js 5.1.1 engine + English model (Apache-2.0)
