/* Order book reader: turns OCR words from an order-book screenshot
   (Ask | Lot | Freq  and/or  Freq | Lot | Bid, also both sides side by side)
   into price levels.  Everything runs on the device. */
(function (root) {
  'use strict';

  const tickSize = p => p < 200 ? 1 : p < 500 ? 2 : p < 2000 ? 5 : p < 5000 ? 10 : 25;

  // Order-book numbers are whole numbers; "2,021", "2.021" and "2 021" all mean 2021.
  function intOf(s) {
    const c = String(s).replace(/[Oo]/g, '0').replace(/[lI|]/g, '1').replace(/[Ss]/g, '5');
    if (!/^\d{1,3}([.,]\d{3})+$|^\d+$/.test(c)) return NaN;
    return parseInt(c.replace(/[.,]/g, ''), 10);
  }

  // For coloured text on a dark screen, the brightest channel separates text from
  // background better than luminance does (red and purple digits turn dark grey otherwise).
  function preprocess(img, targetW) {
    const scale = Math.max(1, Math.min(4, targetW / img.width));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    const g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height), a = d.data, n = a.length / 4;
    const hist = new Uint32Array(256); let sum = 0;
    for (let i = 0; i < a.length; i += 4) { const y = Math.max(a[i], a[i + 1], a[i + 2]); a[i] = y; hist[y]++; sum += y; }
    const invert = sum / n < 110;
    let wB = 0, sB = 0, best = 0, tot = 0, thr = 128;
    for (let t = 0; t < 256; t++) tot += t * hist[t];
    for (let t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; const wF = n - wB; if (!wF) break; sB += t * hist[t];
      const mB = sB / wB, mF = (tot - sB) / wF, v = wB * wF * (mB - mF) * (mB - mF); if (v > best) { best = v; thr = t; } }
    for (let i = 0; i < a.length; i += 4) {
      let y = a[i] > thr ? 255 : 0; if (invert) y = 255 - y;
      a[i] = a[i + 1] = a[i + 2] = y;
    }
    g.putImageData(d, 0, 0);
    return c;
  }

  // Tesseract.js result → flat word list with boxes
  function wordsOf(data) {
    const out = [];
    const push = w => out.push({ text: w.text, x0: w.bbox.x0, x1: w.bbox.x1, y0: w.bbox.y0, y1: w.bbox.y1 });
    if (data.words && data.words.length) data.words.forEach(push);
    else (data.blocks || []).forEach(b => (b.paragraphs || []).forEach(p => (p.lines || []).forEach(l => (l.words || []).forEach(push))));
    return out;
  }

  const median = xs => { const s = xs.slice().sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };

  // Fraction of consecutive steps that are exactly n ticks (1–3) in one direction
  function priceScore(vals) {
    const v = vals.filter(isFinite);
    if (v.length < 2) return { score: 0, dir: 0 };
    let up = 0, down = 0;
    for (let i = 1; i < v.length; i++) {
      const d = v[i] - v[i - 1], tk = tickSize(Math.min(v[i], v[i - 1]));
      if (d > 0 && d % tk === 0 && d <= 3 * tk) up++;
      if (d < 0 && -d % tk === 0 && -d <= 3 * tk) down++;
    }
    const n = v.length - 1;
    return up >= down ? { score: up / n, dir: 1 } : { score: down / n, dir: -1 };
  }

  function parse(words) {
    const W = words.map(w => ({ ...w, cx: (w.x0 + w.x1) / 2, cy: (w.y0 + w.y1) / 2, h: w.y1 - w.y0, t: String(w.text || '').trim() })).filter(w => w.t);
    // headers
    const hdr = { ask: [], bid: [], lot: [], freq: [] };
    W.forEach(w => {
      const s = w.t.toLowerCase().replace(/[^a-z]/g, '');
      if (/^(ask|offer|offr|jual)$/.test(s)) hdr.ask.push(w);
      else if (/^(bid|beli)$/.test(s)) hdr.bid.push(w);
      else if (/^(lot|lots|vol|volume)$/.test(s)) hdr.lot.push(w);
      else if (/^(freq|frek|frq|fre|frekuensi)$/.test(s)) hdr.freq.push(w);
    });
    const hdrY = Math.max(-Infinity, ...[...hdr.ask, ...hdr.bid, ...hdr.lot, ...hdr.freq].map(w => w.y1));

    // numeric tokens (join "2," + "021" style splits within a word gap later via text)
    const nums = W.map(w => ({ ...w, v: intOf(w.t.replace(/[^\dOolIS|.,]/g, '')) }))
                  .filter(w => isFinite(w.v) && w.cy > (isFinite(hdrY) ? hdrY : -Infinity));
    if (!nums.length) return { levels: [], side: null };
    const hMed = median(nums.map(w => w.h)) || 20;

    // rows by vertical position
    nums.sort((a, b) => a.cy - b.cy);
    const rows = [];
    nums.forEach(w => {
      const r = rows[rows.length - 1];
      if (r && Math.abs(r.cy - w.cy) < hMed * 0.7) { r.items.push(w); r.cy = (r.cy * (r.items.length - 1) + w.cy) / r.items.length; }
      else rows.push({ cy: w.cy, items: [w] });
    });

    // columns by horizontal position: cluster x-centres
    const xs = nums.map(w => w.cx).sort((a, b) => a - b);
    const span = xs[xs.length - 1] - xs[0] || 1;
    const cols = [];
    xs.forEach(x => { const c = cols[cols.length - 1]; if (c && x - c.max < Math.max(hMed * 2.2, span * 0.07)) { c.max = x; c.xs.push(x); } else cols.push({ min: x, max: x, xs: [x] }); });
    cols.forEach(c => c.cx = median(c.xs));
    // keep columns that appear in a fair share of rows (drops stray noise)
    const goodCols = cols.filter(c => c.xs.length >= Math.max(2, rows.length * 0.3));
    if (!goodCols.length) return { levels: [], side: null };
    const colOf = w => { let bi = -1, bd = Infinity; goodCols.forEach((c, i) => { const d = Math.abs(c.cx - w.cx); if (d < bd) { bd = d; bi = i; } }); return bd < Math.max(hMed * 3, span * 0.12) ? bi : -1; };
    const table = rows.map(r => { const cells = goodCols.map(() => NaN); r.items.forEach(w => { const i = colOf(w); if (i >= 0 && !isFinite(cells[i])) cells[i] = w.v; }); return cells; })
                      .filter(c => c.filter(isFinite).length >= 2);

    // role for each column
    const nC = goodCols.length, role = new Array(nC).fill(null);
    const nearest = (h, used) => { let bi = -1, bd = Infinity; goodCols.forEach((c, i) => { if (used.has(i)) return; const d = Math.abs(c.cx - h.cx); if (d < bd) { bd = d; bi = i; } }); return bi; };
    const used = new Set();
    [['ask', 'askPrice'], ['bid', 'bidPrice']].forEach(([k, r]) => hdr[k].forEach(h => { const i = nearest(h, used); if (i >= 0) { role[i] = r; used.add(i); } }));
    const colVals = i => table.map(c => c[i]);
    // price columns without headers: the ones that step by ticks
    if (!role.some(Boolean)) {
      const sc = goodCols.map((_, i) => ({ i, ...priceScore(colVals(i)) })).filter(s => s.score >= 0.6).sort((a, b) => b.score - a.score);
      if (sc.length >= 2 && nC >= 6) { // both sides: bid column holds the lower prices
        const [a, b] = sc.slice(0, 2), ma = median(colVals(a.i)), mb = median(colVals(b.i));
        role[a.i] = ma < mb ? 'bidPrice' : 'askPrice'; role[b.i] = ma < mb ? 'askPrice' : 'bidPrice';
      } else if (sc.length) role[sc[0].i] = sc[0].dir > 0 ? 'askPrice' : 'bidPrice'; // asks rise down the list, bids fall
    }
    // the lot/freq columns belong to the nearest price column; header words decide which is which
    const priceIdx = role.map((r, i) => r ? i : -1).filter(i => i >= 0);
    if (!priceIdx.length) return { levels: [], side: null };
    const sideCols = {};
    priceIdx.forEach(pi => sideCols[role[pi]] = { price: pi, others: [] });
    goodCols.forEach((c, i) => {
      if (role[i]) return;
      let bp = priceIdx[0]; priceIdx.forEach(pi => { if (Math.abs(goodCols[pi].cx - c.cx) < Math.abs(goodCols[bp].cx - c.cx)) bp = pi; });
      sideCols[role[bp]].others.push(i);
    });
    const isNear = (hs, i) => hs.some(h => nearest(h, new Set()) === i);
    const levels = [];
    for (const [r, sc] of Object.entries(sideCols)) {
      const side = r === 'askPrice' ? 'ask' : 'bid';
      let lotI = sc.others.find(i => isNear(hdr.lot, i)), freqI = sc.others.find(i => isNear(hdr.freq, i));
      if (freqI === lotI) freqI = undefined;
      if (lotI == null && freqI == null && sc.others.length) {
        // no headers: the column next to the price is lots (Ask|Lot|Freq, Freq|Lot|Bid)
        const byDist = sc.others.slice().sort((a, b) => Math.abs(goodCols[a].cx - goodCols[sc.price].cx) - Math.abs(goodCols[b].cx - goodCols[sc.price].cx));
        lotI = byDist[0]; freqI = byDist[1];
      } else if (lotI == null) lotI = sc.others.find(i => i !== freqI);
      else if (freqI == null) freqI = sc.others.find(i => i !== lotI);
      table.forEach(c => {
        const p = c[sc.price], lot = lotI != null ? c[lotI] : NaN, fq = freqI != null ? c[freqI] : NaN;
        if (!(p > 0) || !(lot > 0)) return;
        levels.push({ side, price: p, lots: lot, freq: isFinite(fq) ? fq : null });
      });
    }
    // drop OCR misreads: a price must be a valid tick and fit between its neighbours
    const clean = [];
    for (const side of ['bid', 'ask']) {
      const L = levels.filter(l => l.side === side);
      const seen = new Set();
      L.forEach((l, i) => {
        if (l.price % tickSize(l.price) !== 0 || seen.has(l.price)) return;
        const prev = L[i - 1], next = L[i + 1];
        if (prev && next && ((l.price - prev.price) * (next.price - l.price) < 0) && (next.price - prev.price) * (side === 'ask' ? 1 : -1) > 0) return;
        seen.add(l.price); clean.push(l);
      });
    }
    clean.sort((a, b) => a.side === b.side ? (a.side === 'ask' ? a.price - b.price : b.price - a.price) : a.side === 'bid' ? -1 : 1);
    const sides = [...new Set(clean.map(l => l.side))];
    return { levels: clean, side: sides.length === 1 ? sides[0] : sides.length ? 'both' : null };
  }

  // Several OCR passes vote: each value is the one most passes agree on (earlier passes win ties).
  // A price seen in only one pass is kept only when it fills a one-tick gap between agreed prices.
  function merge(results) {
    const by = new Map();
    results.forEach((r, pi) => r.levels.forEach(l => {
      const k = l.side + '|' + l.price;
      if (!by.has(k)) by.set(k, { side: l.side, price: l.price, n: 0, lots: [], freq: [] });
      const e = by.get(k); e.n++; e.lots.push([l.lots, pi]); if (l.freq != null) e.freq.push([l.freq, pi]);
    }));
    // OCR tends to drop digits ("6,242" → "242", "11" → "1"), so a reading that is part of a
    // longer reading counts as a vote for the longer one.
    const vote = arr => {
      if (!arr.length) return null;
      const c = new Map(); arr.forEach(([v, pi]) => { const x = c.get(v) || { n: 0, first: pi }; x.n++; c.set(v, x); });
      const cand = [...c.entries()].map(([v, x]) => ({ v, s: String(v), n: x.n, first: x.first }));
      cand.forEach(a => a.score = cand.filter(b => a.s.includes(b.s)).reduce((t, b) => t + b.n, 0));
      cand.sort((a, b) => b.score - a.score || b.s.length - a.s.length || a.first - b.first);
      return cand[0].v;
    };
    const all = [...by.values()];
    const strong = new Set(all.filter(e => e.n >= 2 || results.length === 1).map(e => e.side + '|' + e.price));
    const out = all.filter(e => {
      if (strong.has(e.side + '|' + e.price)) return true;
      const tk = tickSize(e.price);
      return strong.has(e.side + '|' + (e.price - tk)) && strong.has(e.side + '|' + (e.price + tk));
    }).map(e => ({ side: e.side, price: e.price, lots: vote(e.lots), freq: vote(e.freq) }));
    out.sort((a, b) => a.side === b.side ? (a.side === 'ask' ? a.price - b.price : b.price - a.price) : a.side === 'bid' ? -1 : 1);
    const sides = [...new Set(out.map(l => l.side))];
    return { levels: out, side: sides.length === 1 ? sides[0] : sides.length ? 'both' : null };
  }

  root.OrderBook = { preprocess, wordsOf, parse, merge, intOf, tickSize };
})(typeof window !== 'undefined' ? window : globalThis);
