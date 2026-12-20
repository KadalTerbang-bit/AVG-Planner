/* Portfolio report parser (v2)
 * Turns OCR text of a portfolio report row into a holding, for both report layouts:
 *   A) "Formula Perhitungan":  No | TICK - Name | Avg | Close | Volume | Fee | Stock Value | Fee | Market Value | Gain
 *   B) "Mapping Rumus":        Buy Date range | TICK - Name | Buy Price | Market Price | Volume | Gross Buy | Market Value | Gain
 *
 * Instead of trusting column positions, every number on the row is matched to a role
 * (avg, close, volume, fees, stock value, market value, gain) so that the report's own
 * formulas hold:  StockValue = Avg x Volume (+ fee),  MarketValue = Close x Volume (- fee),
 * Gain = MarketValue - StockValue. A value that OCR garbled is rebuilt from the others.
 * Numbers use Indonesian format: 2.493.200 / 262,71 / (590.156.600) / "-" = 0.
 */
(function (root) {
  'use strict';

  /* ---------- number tokens ---------- */

  // Fix OCR letter/digit confusions inside a chunk that is mostly digits
  function fixDigits(chunk) {
    const digits = (chunk.match(/\d/g) || []).length;
    const letters = chunk.replace(/[\d.,()\-\s]/g, '').length;
    if (digits === 0 || letters > digits / 2) return chunk;
    return chunk.replace(/[Oo]/g, '0').replace(/[lI|!]/g, '1').replace(/[Ss]/g, '5').replace(/B/g, '8');
  }

  // Parse one chunk into a number, or null if it isn't a clean number
  function parseChunk(chunk) {
    let s = fixDigits(chunk.trim());
    let neg = false;
    if (/^\(.*\)?$/.test(s) || /^\(?.*\)$/.test(s)) { neg = true; s = s.replace(/[()]/g, ''); }
    if (/^-\d/.test(s)) { neg = true; s = s.slice(1); }
    s = s.replace(/[.,]$/, '');
    let v = null;
    if (/^\d{1,3}(\.\d{3})+(,\d{1,4})?$/.test(s)) v = parseFloat(s.replace(/\./g, '').replace(',', '.'));      // 1.234.567,89
    else if (/^\d+(,\d{1,4})?$/.test(s)) v = parseFloat(s.replace(',', '.'));                                   // 930,00 / 26
    else if (/^\d{1,3}(\.\d{3})*\.\d{1,2}$/.test(s)) {                                                        // 864.81 (dot misread as decimal)
      const i = s.lastIndexOf('.');
      v = parseFloat(s.slice(0, i).replace(/\./g, '') + '.' + s.slice(i + 1));
    }
    if (v === null || !isFinite(v)) return null;
    return neg ? -v : v;
  }

  const DATE_RE = /\b\d{1,2}\s*\/\s*\d{1,2}\s*\/\s*\d{2,4}\b/g;

  function isNumericish(chunk) {
    const c = fixDigits(chunk);
    const digits = (c.match(/\d/g) || []).length;
    return digits > 0 && c.replace(/[\d.,()\-]/g, '').length <= digits / 3;
  }

  // Possible values of a numeric chunk. A clean chunk has one reading; a chunk whose
  // separators OCR mangled ("324.044618", "4.12550") gets an integer and a 2-decimal reading.
  function candidates(chunk) {
    const strict = parseChunk(chunk);
    let s = fixDigits(chunk);
    const neg = /^\(|\)$/.test(s) || /^-\d/.test(s);
    if (strict !== null) {
      const dec = /[.,]\d{1,2}\)?$/.test(s);
      return [{ v: strict, dec, clean: true }];
    }
    const d = s.replace(/[^\d]/g, '');
    if (!d) return [];
    const n = parseInt(d, 10) * (neg ? -1 : 1);
    const out = [{ v: n, dec: false, clean: false }];
    if (d.length >= 3) out.push({ v: n / 100, dec: true, clean: false });
    return out;
  }

  // Split the numeric part of a row into chunks; null marks a non-numeric gap
  function chunksIn(text) {
    return text.replace(DATE_RE, ' ').split(/\s+/).filter(Boolean)
      .map(c => (isNumericish(c) ? c : null));
  }

  function numbersIn(text) {
    return text.replace(DATE_RE, ' ').split(/\s+/).filter(Boolean)
      .map(parseChunk).filter(v => v !== null);
  }

  /* ---------- role solver ---------- */

  const ROLES = ['avg', 'close', 'volume', 'buyFee', 'stockValue', 'sellFee', 'marketValue', 'gain'];
  const near = (a, b, tol) => Math.abs(a - b) <= tol;

  function relations(r) {
    const ok = {};
    const fee = r.buyFee || 0, sfee = r.sellFee || 0;
    if (r.avg != null && r.volume != null && r.stockValue != null)
      ok.sv = near(r.avg * r.volume + fee, r.stockValue, r.volume * 0.006 + r.stockValue * 0.0005 + 1);
    if (r.close != null && r.volume != null && r.marketValue != null)
      ok.mv = near(r.close * r.volume - sfee, r.marketValue, r.marketValue * 0.0035 + r.volume * 0.006 + 1);
    if (r.stockValue != null && r.marketValue != null && r.gain != null)
      ok.gain = near(r.marketValue - r.stockValue, r.gain, Math.abs(r.stockValue) * 0.0005 + 2);
    return ok;
  }

  function plausible(role, c) {
    const v = c.v;
    switch (role) {
      case 'avg': case 'close': return v > 0 && v < 1e6;
      case 'volume': return v >= 100 && Number.isInteger(v) && !c.dec;
      case 'buyFee': case 'sellFee': return v >= 0 && Number.isInteger(v) && !c.dec;
      case 'stockValue': case 'marketValue': return v > 0 && !c.dec;
      default: return !c.dec; // gain (may be negative)
    }
  }

  // Order-preserving assignment of chunks to roles that best satisfies the report's formulas
  function solve(chunks) {
    let best = null;
    const cur = {}, meta = {};
    function score() {
      const rel = relations(cur);
      let s = 0;
      for (const k in rel) s += rel[k] ? 4 : -1.5;
      for (const k in cur) {
        s += 0.6;
        if (!meta[k].clean) s -= 0.25;
        if ((k === 'avg' || k === 'close') && meta[k].dec) s += 0.3;
      }
      if (cur.volume != null && cur.volume % 100 === 0) s += 0.5;
      if (cur.avg != null && cur.close != null) s += 0.5;
      if (cur.volume == null) s -= 3;
      if (cur.buyFee != null && cur.stockValue == null) s -= 1;
      if (cur.sellFee != null && cur.marketValue == null) s -= 1;
      return s;
    }
    function dfs(i, minRole) {
      if (i >= chunks.length) {
        const s = score();
        if (!best || s > best.s) best = { s, r: Object.assign({}, cur) };
        return;
      }
      dfs(i + 1, minRole); // skip this chunk (garbage)
      if (chunks[i] === null) return;
      const options = [[chunks[i], 1]];
      if (chunks[i + 1]) options.push([chunks[i] + chunks[i + 1], 2]); // a number OCR split in two
      for (const [text, used] of options) {
        for (const c of candidates(text)) {
          for (let k = minRole; k < ROLES.length; k++) {
            const role = ROLES[k];
            if (!plausible(role, c)) continue;
            cur[role] = c.v; meta[role] = c;
            dfs(i + used, k + 1);
            delete cur[role]; delete meta[role];
          }
        }
      }
    }
    dfs(0, 0);
    return best ? best.r : {};
  }

  // Fill roles OCR lost, using the formulas; remember which ones were rebuilt
  function complete(r) {
    const derived = [];
    const fee = r.buyFee || 0, sfee = r.sellFee || 0;
    const set = (k, v) => { if (r[k] == null && isFinite(v)) { r[k] = v; derived.push(k); } };
    for (let pass = 0; pass < 2; pass++) {
      if (r.stockValue == null && r.marketValue != null && r.gain != null) set('stockValue', r.marketValue - r.gain);
      if (r.marketValue == null && r.stockValue != null && r.gain != null) set('marketValue', r.stockValue + r.gain);
      if (r.volume == null && r.stockValue != null && r.avg > 0) set('volume', Math.round((r.stockValue - fee) / r.avg));
      if (r.volume == null && r.marketValue != null && r.close > 0) set('volume', Math.round((r.marketValue + sfee) / r.close));
      if (r.avg == null && r.stockValue != null && r.volume > 0) set('avg', Math.round((r.stockValue - fee) / r.volume * 100) / 100);
      if (r.close == null && r.marketValue != null && r.volume > 0) set('close', Math.round((r.marketValue + sfee) / r.volume * 100) / 100);
    }
    return derived;
  }

  /* ---------- ticker / name ---------- */

  const normName = s => String(s || '').toLowerCase().replace(/\b(pt|tbk|thk|tok|tbx)\b\.?/g, '').replace(/[^a-z]/g, '');
  function similar(a, b) {
    a = a.slice(0, 14); b = b.slice(0, 14);
    if (!a || !b) return 0;
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return 1 - dp[a.length][b.length] / Math.max(a.length, b.length);
  }

  const TICKER_FIX = { '0': 'O', '1': 'I', '5': 'S', '8': 'B', '!': 'I', '|': 'I', '2': 'Z' };

  // Returns {ticker, name, rest} or null. known = [{ticker, name}] learned from earlier scans.
  function splitIdentity(line, known) {
    const clean = line.replace(DATE_RE, ' ');
    // first number-like chunk that starts the numeric columns
    const m = /^(.*?[A-Za-z]{3,}[^\d]*?)\s+(\(?\d[\d.,]*\)?\s.*)$/.exec(clean.trim() + ' ');
    if (!m) return null;
    let head = m[1].trim(), rest = m[2];
    let ticker = '', name = head;
    const tm = /(?:^|\s)[^A-Za-z0-9\s]?([A-Za-z0-9!|]{2,5})[)\]}.,]?\s*[-–—~«»:]+\s*(.+)$/.exec(head);
    const loose = tm ? null : /^(.*?)(\S+)\s+[-–—]+\s+([A-Za-z].+)$/.exec(head);   // e.g. "v)C| - Victoria ..."
    if (loose) name = loose[3].trim();
    if (tm) {
      name = tm[2].trim();
      // Real tickers are all capitals; mixed case ("viCl") means OCR garbled it -> re-read later
      const t = tm[1].split('').map(c => TICKER_FIX[c] || c).join('');
      if (/^[A-Z]{4}$/.test(t)) ticker = t;
    }
    name = name.replace(/^[^A-Za-z]+/, '').replace(/\s+/g, ' ').replace(/\bT[a-z0-9]{1,2}[a-z]?\.?$/, 'Tbk.').trim();
    // Recover a garbled ticker from a company name seen before
    let fromName = false;
    if (known && known.length) {
      const nn = normName(name);
      let bestK = null, bestS = 0;
      for (const k of known) { const s = similar(nn, normName(k.name)); if (s > bestS) { bestS = s; bestK = k; } }
      if (bestK && bestS >= 0.7 && !ticker) { if (ticker !== bestK.ticker) fromName = true; ticker = bestK.ticker; }
    }
    return { ticker, name, rest, fromName };
  }

  /* ---------- row + report ---------- */

  function parseLine(line, known) {
    if (/\b(TOTAL|GRAND)\b/i.test(line)) return null;
    const id = splitIdentity(line, known);
    if (!id || id.name.length < 3) return null;
    // Total/subtotal lines ("Total for Dec 2026") even when OCR mangles the word TOTAL
    if (/\bfor\s+(jan|feb|mar|apr|ma[yi]|jun|jul|aug|agu|sep|o[ck]t|nov|de[cs])/i.test(id.name)) return null;
    // Every IDX-listed company name ends in "Tbk"; without a readable ticker, require that suffix
    if (!id.ticker && !/\bT[a-z0-9]{1,2}[a-z_.]?\.?$/i.test(id.name)) return null;
    const chunks = chunksIn(id.rest);
    const nums = numbersIn(id.rest);
    if (chunks.filter(Boolean).length < 3) return null;
    if (!chunks.some(c => c && c.replace(/[^\d]/g, '').length >= 4)) return null;   // header rows like (1) (2) (3)
    const r = solve(chunks.slice(0, 14));
    if (r.volume == null && r.stockValue == null) return null;
    if (r.volume != null && r.volume < 100) return null;
    const observedRel = relations(r);
    const fixed = [];
    // Formulas say the avg (or close) is the misread value: rebuild it from Stock/Market Value
    if (r.avg != null && r.volume > 0 && r.stockValue != null && observedRel.sv === false && observedRel.gain) {
      r.avg = Math.round((r.stockValue - (r.buyFee || 0)) / r.volume * 100) / 100; fixed.push('avg');
    }
    if (r.close != null && r.volume > 0 && r.marketValue != null && observedRel.mv === false && observedRel.gain) {
      r.close = Math.round((r.marketValue + (r.sellFee || 0)) / r.volume * 100) / 100; fixed.push('close');
    }
    const derived = complete(r).concat(fixed);
    const rel = relations(r);
    const keyDerived = derived.some(k => k === 'avg' || k === 'close' || k === 'volume');
    const relVals = Object.values(rel);
    const allHold = relVals.length >= 2 && relVals.every(Boolean);   // every formula on the row checks out
    const out = {
      ticker: id.ticker || '????', name: id.name, tickerFromName: id.fromName, tickerMissing: !id.ticker,
      avg: r.avg ?? NaN, close: r.close ?? NaN, volume: r.volume ?? NaN, buyFee: r.buyFee || 0,
      stockValue: r.stockValue ?? NaN, marketValue: r.marketValue ?? NaN, gain: r.gain ?? NaN,
      derived,
      verified: allHold && !keyDerived && !!((observedRel.sv && observedRel.gain !== false) || (observedRel.mv && observedRel.gain && observedRel.sv !== false)),
      repaired: allHold && derived.length > 0 && Object.values(observedRel).some(Boolean),
      preciseAvg: NaN
    };
    // sanity: avg and close of the same stock are never ~50x apart
    if (isFinite(out.avg) && isFinite(out.close) && out.close > 0 && (out.avg / out.close > 50 || out.close / out.avg > 50)) {
      out.verified = false; out.repaired = false;
    }
    if (isFinite(out.stockValue) && out.volume > 0 && (rel.sv || rel.gain)) {
      const p = (out.stockValue - out.buyFee) / out.volume;
      if (!isFinite(out.avg) || Math.abs(p - out.avg) / out.avg < 0.003) out.preciseAvg = p;
    }
    return out;
  }

  // Multi-account reports have one section per broker/account:
  //   "A. Trust Sekuritas" / "PT Nusantara Gemilang Optima" / "Securities : Trust Sekuritas" ... rows ... "Grand Total ..."
  function parseReport(text, known) {
    const lines = String(text || '').split(/\r?\n/);
    const holdings = [];
    let cash = NaN, section = '', owner = '', sectionNo = 0, grandTotal = null;
    for (const line of lines) {
      const sec = /^\s*([A-Z])\s*[.)]\s+([A-Za-z][\w .&-]{1,40})\s*$/.exec(line);
      if (sec && !/[\d]{3}/.test(line)) { section = sec[2].trim(); owner = ''; sectionNo++; continue; }
      const own = /^\s*(PT|CV)\.?\s+[A-Za-z][A-Za-z .&-]{2,60}$/i.exec(line);
      if (own && section) { owner = line.trim().replace(/\s+/g, ' '); continue; }
      const brk = /^\s*(Securities|Sekuritas|Broker)\s*[:;]\s*(.+)$/i.exec(line);
      if (brk) { if (!section) { section = brk[2].trim(); sectionNo++; } continue; }
      if (/\bGrand\s*Total\b/i.test(line)) {
        const n = numbersIn(line);
        if (n.length >= 3) grandTotal = { volume: n[0], stockValue: n[1], marketValue: n[2], gain: n[3] };
        continue;
      }
      if (/RDN|Cash Balance|Available/i.test(line) && !/[A-Z]{4}\s*[-–—]\s*[A-Za-z]/.test(line)) {
        const big = numbersIn(line).filter(v => v >= 1000);
        if (big.length) cash = big[big.length - 1];
        continue;
      }
      const r = parseLine(line, known);
      if (!r) continue;
      if (section) { r.section = section; r.owner = owner; r.sectionNo = sectionNo; }
      // the same stock may appear once per account; only skip true duplicates within one section
      if (!holdings.some(h => h.ticker === r.ticker && h.ticker !== '????' && (h.sectionNo || 0) === (r.sectionNo || 0))) holdings.push(r);
    }
    return { holdings, cash, grandTotal };
  }

  // Quality score of a parse, used to pick the best of several OCR passes
  function quality(res) {
    return res.holdings.reduce((s, h) => s + 1 + (h.verified ? 3 : h.repaired ? 2 : 0) + (h.tickerMissing ? -0.5 : 0), 0);
  }

  const api = { parseReport, parseLine, parseChunk, quality, similar, normName };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PortfolioParser = api;
})(typeof self !== 'undefined' ? self : this);
