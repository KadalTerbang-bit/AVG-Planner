/* Portfolio report parser
 * Turns OCR text of the "Formula Perhitungan" portfolio report into holdings.
 * Row layout (columns):
 *   No | Stock ID (TICK - Name) | (1) Avg Price | (2) Close | (3) Volume |
 *   (4) Buy fee | (1)x(3)+(4) Stock Value | (5) Sell fee | Market Value | Gain/(Loss)
 * Numbers use Indonesian format: 2.493.200 (thousands dots), 262,71 (decimal comma),
 * (590.156.600) for negatives, "-" for zero.
 */
(function (root) {
  'use strict';

  // Parse one Indonesian-format number token, e.g. "2.493.200", "262,71", "(13.713.531)"
  function parseIdNum(tok) {
    if (tok == null) return NaN;
    let s = String(tok).trim();
    const neg = /^\(.*\)?$/.test(s) || /^-\d/.test(s);
    s = s.replace(/[()\s]/g, '').replace(/^-/, '');
    s = s.replace(/\./g, '').replace(',', '.');
    const v = parseFloat(s);
    return neg ? -v : v;
  }

  // Fix common OCR confusions that occur inside numbers (O->0, l/I/|->1)
  function cleanNumericNoise(text) {
    let prev;
    do { // repeat so runs like "1OO" become "100"
      prev = text;
      text = text
        .replace(/(?<=[\d.,])[Oo]|[Oo](?=[\d.,])/g, '0')
        .replace(/(?<=[\d.,])[lI|]|[lI|](?=[\d.,])/g, '1');
    } while (text !== prev);
    return text;
  }

  // Numeric tokens: 1.234.567 | 262,71 | 26 | (590.156.600) | standalone dashes (= zero fee)
  const NUM_RE = /\(?\d{1,3}(?:\.\d{3})+(?:,\d+)?\)?|\(?\d+,\d+\)?|\(?\d+\)?|(?<=\s)[-–—](?=\s|$)/g;

  function tokensOf(text) {
    const out = [];
    let m;
    NUM_RE.lastIndex = 0;
    while ((m = NUM_RE.exec(text)) !== null) {
      const t = m[0];
      out.push(/^[-–—]$/.test(t) ? { dash: true, v: 0 } : { dash: false, v: parseIdNum(t), raw: t });
    }
    return out;
  }

  // Ticker row: optional row number, 4-letter IDX code, dash, company name, then the numbers
  const ROW_RE = /(?:^|\s)([A-Z]{4})\s*[-–—]\s*([A-Za-z][^\d(]*?)\s+(?=\(?\d)(.*)$/;

  function parseLine(line) {
    const m = ROW_RE.exec(cleanNumericNoise(line));
    if (!m) return null;
    const ticker = m[1];
    const name = m[2].replace(/\s+/g, ' ').trim().replace(/\bT[o0b]k\.?$/, 'Tbk.');
    const toks = tokensOf(' ' + m[3] + ' ');
    // Positional list including dashes, and numbers-only list
    const nums = toks.filter(t => !t.dash).map(t => t.v);
    let r = { ticker, name, avg: NaN, close: NaN, volume: NaN, buyFee: 0, stockValue: NaN, marketValue: NaN, gain: NaN };

    if (toks.length >= 8) {
      // Full row, dashes preserved: avg, close, vol, fee, SV, sellfee, MV, gain
      const v = toks.map(t => t.v);
      [r.avg, r.close, r.volume, r.buyFee, r.stockValue, , r.marketValue, r.gain] = v;
    } else if (nums.length >= 6) {
      // Dashes lost by OCR: avg, close, vol, SV, MV, gain
      [r.avg, r.close, r.volume, r.stockValue, r.marketValue, r.gain] = nums;
    } else if (nums.length >= 3) {
      [r.avg, r.close, r.volume] = nums;
      if (nums.length >= 4) r.stockValue = nums[3];
    } else {
      return null;
    }

    // Cross-check: Stock Value = Avg x Volume + Fee  (formula (1)x(3)+(4))
    r.verified = false;
    r.preciseAvg = NaN;
    if (isFinite(r.stockValue) && r.volume > 0 && isFinite(r.avg)) {
      const implied = (r.stockValue - (r.buyFee || 0)) / r.volume;
      if (Math.abs(implied - r.avg) / r.avg < 0.002) {
        r.verified = true;
        r.preciseAvg = implied;
      }
    }
    // Cross-check: Market Value = Close x Volume - sell fee
    if (isFinite(r.marketValue) && r.volume > 0 && isFinite(r.close)) {
      r.closeVerified = Math.abs(r.close * r.volume - r.marketValue) / Math.max(1, r.marketValue) < 0.01;
    }
    return r;
  }

  function parseReport(text) {
    const lines = String(text || '').split(/\r?\n/);
    const holdings = [];
    let cash = NaN;
    for (const line of lines) {
      if (/RDN|Cash Balance|Kas|Available/i.test(line) && !/[A-Z]{4}\s*[-–—]\s*[A-Za-z]/.test(line)) {
        const nums = tokensOf(' ' + cleanNumericNoise(line) + ' ').filter(t => !t.dash).map(t => t.v);
        // last big number on the RDN line is the cash balance (first may be the row "No")
        const big = nums.filter(v => v >= 1000);
        if (big.length) cash = big[big.length - 1];
        continue;
      }
      if (/TOTAL/i.test(line)) continue;
      const r = parseLine(line);
      if (r && !holdings.some(h => h.ticker === r.ticker)) holdings.push(r);
    }
    return { holdings, cash };
  }

  const api = { parseReport, parseLine, parseIdNum };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PortfolioParser = api;
})(typeof self !== 'undefined' ? self : this);
