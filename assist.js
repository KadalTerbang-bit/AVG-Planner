/* Voice commands + hand gestures.
 * Nothing here changes the plan on its own: every voice command is shown first and only
 * applied after you confirm (tap ✓ or show 👍). Camera and microphone run only while switched on.
 */

/* ======================= Voice command parser ======================= */
const VoiceParser = (() => {
  const ID_UNITS = { nol: 0, kosong: 0, satu: 1, se: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9 };
  const EN_UNITS = { zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
    thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  const EN_TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  const SCALES = { ribu: 1e3, thousand: 1e3, rb: 1e3, k: 1e3, juta: 1e6, jt: 1e6, million: 1e6, mio: 1e6, miliar: 1e9, milyar: 1e9, billion: 1e9, m: 1e9 };

  // Spelled-out numbers -> digits. Handles Indonesian and English, and splits two numbers said in a row:
  // "sembilan ratus tiga puluh lima puluh lot" -> "930 50 lot" ; "nine hundred thirty fifty lots" -> "930 50 lots"
  function wordsToNumbers(text) {
    const toks = text.split(/\s+/), out = [];
    let total = 0, h = 0, te = 0, u = 0, active = false, hasH = false, hasT = false, hasU = false;
    const reset = () => { total = 0; h = 0; te = 0; u = 0; active = false; hasH = hasT = hasU = false; };
    const flush = () => { if (active) out.push(String(total + h + te + u)); reset(); };
    for (let i = 0; i < toks.length; i++) {
      const w = toks[i];
      let digit = null, tens = null;
      if (w in ID_UNITS && w !== 'se') digit = ID_UNITS[w];
      else if (w in EN_UNITS && EN_UNITS[w] < 10) digit = EN_UNITS[w];
      else if (w in EN_UNITS) tens = EN_UNITS[w];          // ten..nineteen
      else if (w === 'sepuluh') tens = 10; else if (w === 'sebelas') tens = 11;
      else if (w in EN_TENS) tens = EN_TENS[w];
      if (digit !== null) { if (hasU || (hasT && te % 10)) flush(); u = digit; hasU = true; active = true; continue; }
      if (tens !== null) { if (hasT || hasU) flush(); te = tens; hasT = true; active = true; continue; }
      if (w === 'seratus') { if (hasH || hasT || hasU) flush(); h = 100; hasH = true; active = true; continue; }
      if (w === 'seribu') { if (active) flush(); total = 1000; active = true; continue; }
      if (active && w === 'belas' && hasU && !hasT) { te = 10 + u; u = 0; hasU = false; hasT = true; continue; }
      if (active && w === 'puluh' && hasU) {
        if (hasT) { const d = u; u = 0; hasU = false; flush(); te = d * 10; hasT = true; active = true; continue; }
        te = u * 10; u = 0; hasU = false; hasT = true; continue;
      }
      if (active && (w === 'ratus' || w === 'hundred') && (hasU || hasT) && !hasH) {
        if (hasT && hasU) { const d = u; u = 0; hasU = false; flush(); h = d * 100; hasH = true; active = true; continue; }
        h = (te + u) * 100; te = 0; u = 0; hasT = hasU = false; hasH = true; continue;
      }
      if (active && (w === 'ribu' || w === 'thousand')) { total = (total + h + te + u) * 1000; h = te = u = 0; hasH = hasT = hasU = false; continue; }
      if (active && (w === 'and' || w === 'dan')) { const nx = toks[i + 1] || ''; if (nx in EN_UNITS || nx in EN_TENS) continue; }
      flush(); out.push(w);
    }
    flush();
    return out.join(' ');
  }

  // Parse a spoken/recognised number in the app language. Returns NaN when it isn't one.
  function parseNum(tok, lang) {
    let s = String(tok).replace(/^rp\.?/i, '').replace(/%$/, '');
    if (!/^\d[\d.,]*$/.test(s)) return NaN;
    if (lang === 'id') { if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) || /^\d+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, ''); }
    else { if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) || /^\d+(\.\d+)?$/.test(s)) s = s.replace(/,/g, ''); else s = s.replace(/\./g, '').replace(',', '.'); }
    const v = parseFloat(s);
    return isFinite(v) ? v : NaN;
  }

  function normalise(text, lang) {
    let s = ' ' + String(text).toLowerCase() + ' ';
    s = s.replace(/rupiah/g, ' ').replace(/\brp\.?\s*/g, ' ');
    s = s.replace(/rata[-\s]?rata/g, 'ratarata').replace(/per\s?sen|percent|per cent/g, ' persen ').replace(/(\d)\s*%/g, '$1 persen ');
    s = s.replace(/(\d)\s*(juta|jt|ribu|rb|miliar|milyar|million|thousand|billion|k)\b/g, '$1 $2');
    s = s.replace(/(\d)\s*(lot|lots)\b/g, '$1 lot');
    s = s.replace(/[!?;]/g, ' ').replace(/,(\s|$)/g, ' ').replace(/\.(\s|$)/g, ' ');
    s = s.replace(/\b(koma|point)\b\s*(\d+)/g, ',$2').replace(/(\d)\s+,(\d)/g, '$1,$2');
    s = wordsToNumbers(s.trim());
    if (lang !== 'id') s = s.replace(/(\d),(\d+)\b/g, (m, a, b) => b.length === 3 ? m : a + '.' + b);
    return s.replace(/\s+/g, ' ').trim();
  }

  // Read numbers (with optional scale word and unit) from a token list
  function readQuantities(toks, lang) {
    const q = [];
    for (let i = 0; i < toks.length; i++) {
      const v = parseNum(toks[i], lang);
      if (!isFinite(v)) continue;
      let val = v, j = i + 1, unit = null;
      if (toks[j] in SCALES) { val *= SCALES[toks[j]]; unit = 'amt'; j++; }
      if (toks[j] === 'lot' || toks[j] === 'lots') { unit = 'lots'; j++; }
      else if (toks[j] === 'persen') { unit = 'pct'; j++; }
      else if (toks[j] === 'lembar' || toks[j] === 'shares' || toks[j] === 'saham') { unit = 'shares'; j++; }
      const before = toks[i - 1] || '';
      q.push({ v: val, unit, at: /^(di|at|harga|@|price)$/.test(before), idx: i });
      i = j - 1;
    }
    return q;
  }

  function parse(text, lang) {
    const s = normalise(text, lang);
    const toks = s.split(' ');
    const has = re => re.test(s);
    // undo / export / remove last
    if (has(/\b(undo|urungkan|batalkan perubahan)\b/)) return { type: 'undo' };
    if (has(/\b(ekspor|export|expor)\b/)) return { type: 'export' };
    if (has(/\b(hapus|remove|delete)\b/)) return { type: 'removeLast', side: has(/\b(jual|sell)\b/) ? 'sell' : 'buy' };
    const q = readQuantities(toks, lang);
    // buy / sell tranche
    const buy = has(/\b(beli|buy|bid|tambah beli)\b/), sell = has(/\b(jual|sell|offer)\b/);
    // "jual 1200 sisanya" / "sell 1200 the rest" → a Leftover tranche
    if ((buy || sell) && q.length >= 1 && has(/\b(sisa|sisanya|leftover|rest|remaining|remainder)\b/)) {
      const price = q.find(x => x.at && !x.unit) || q.find(x => !x.unit) || q[0];
      return { type: 'tranche', side: sell ? 'sell' : 'buy', price: price.v, mode: 'left', value: '' };
    }
    if ((buy || sell) && q.length >= 1) {
      let price = q.find(x => x.at && !x.unit) || q.find(x => !x.unit);
      const size = q.find(x => x !== price && x.unit) || q.find(x => x !== price);
      if (!price || !size) return { type: 'unknown', text: s };
      let mode = size.unit === 'pct' ? 'pct' : size.unit === 'amt' ? 'amt' : size.unit === 'shares' ? 'lots' : 'lots';
      let value = size.unit === 'shares' ? Math.floor(size.v / 100) : size.v;
      if (!size.unit && size.v >= 1e5) mode = 'amt';   // a big bare number is a rupiah amount
      return { type: 'tranche', side: sell ? 'sell' : 'buy', price: price.v, mode, value };
    }
    if (has(/\b(kas|cash|modal|saldo)\b/) && q.length) return { type: 'set', field: 'cash', value: q[q.length - 1].v };
    if (has(/\b(penutupan|close|closing|last price)\b/) && q.length) return { type: 'set', field: 'close', value: q[q.length - 1].v };
    if (has(/\b(ratarata|average|avg)\b/) && q.length) return { type: 'set', field: 'avg', value: q[q.length - 1].v };
    if (has(/\bvolume\b/) && q.length) { const x = q[q.length - 1]; return { type: 'set', field: 'shares', value: x.unit === 'lots' || (!x.unit && x.v < 1e5 && has(/\blot\b/)) ? x.v * 100 : x.v }; }
    // ticker: "kode saham VICI" / "ticker v i c i"
    const kw = toks.map((w, i) => /^(kode|ticker|saham|stock|code)$/.test(w) ? i : -1).filter(i => i >= 0).pop();
    if (kw !== undefined) {
      const rest = toks.slice(kw + 1);
      let code = /^[a-z]{4}$/.test(rest[0] || '') ? rest[0] : '';
      if (!code) { const letters = []; for (const w of rest) { if (/^[a-z]$/.test(w)) letters.push(w); else break; } code = letters.join(''); }
      if (/^[a-z]{4}$/.test(code)) return { type: 'set', field: 'tk', value: code.toUpperCase() };
    }
    return { type: 'unknown', text: s };
  }
  // A whole spoken sentence can hold several commands:
  // "jual 1100 20 persen, lalu jual 1200 sisanya" → two sell tranches.
  // A clause without "beli"/"jual" inherits it from the clause before ("jual 1100 20 persen dan 1200 sisanya").
  // A price with no size is joined to the next clause ("jual 1.150 … 40 persen").
  function parseAll(text, lang) {
    const whole = parse(text, lang);
    const clauses = String(text).split(/\s*(?:\b(?:dan|lalu|terus|kemudian|habis itu|setelah itu|and then|then|and|also|juga)\b|[;\n]|\.\s+(?=[A-Za-z]))\s*/i).map(x => x.trim()).filter(Boolean);
    if (clauses.length <= 1) return { cmds: whole.type === 'unknown' ? [] : [whole], unknown: whole.type === 'unknown' ? [text] : [] };
    const cmds = [], unknown = [];
    let verb = '', carry = '';
    for (let i = 0; i < clauses.length; i++) {
      let c = (carry ? carry + ' ' : '') + clauses[i];
      carry = '';
      const v = /\b(beli|buy|jual|sell)\b/i.exec(c);
      const ownCmd = /\b(kas|cash|modal|saldo|penutupan|close|closing|rata|average|avg|volume|kode|ticker|code|hapus|remove|delete|ekspor|export|undo|urungkan)\b/i.test(c);
      if (v) verb = v[1]; else if (verb && !ownCmd && /\d|sisa|rest|leftover|\b(se|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|forty|fifty|hundred)\b/i.test(c)) c = verb + ' ' + c;
      const r = parse(c, lang);
      if (r.type !== 'unknown') { cmds.push(r); continue; }
      if (i < clauses.length - 1) { carry = c; continue; }   // maybe the size comes in the next clause
      unknown.push(clauses[i]);
    }
    // if splitting found nothing better, fall back to reading it as one command
    if (!cmds.length && whole.type !== 'unknown') return { cmds: [whole], unknown: [] };
    return { cmds, unknown };
  }
  return { parse, parseAll, normalise, parseNum };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = { VoiceParser };

/* ======================= Gesture classifier ======================= */
// Takes 21 MediaPipe hand landmarks ({x, y, z}, image coords, y grows downwards).
const GestureClassifier = (() => {
  const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function classify(lm) {
    if (!lm || lm.length < 21) return 'None';
    const w = lm[0], palm = d(lm[0], lm[9]) || 1e-6;
    const ext = (tip, pip) => d(lm[tip], w) > d(lm[pip], w) * 1.12 && d(lm[tip], lm[pip]) > palm * 0.25;
    const idx = ext(8, 6), mid = ext(12, 10), rng = ext(16, 14), pnk = ext(20, 18);
    // thumb is "out" when it is long, fairly straight, and its tip is away from the palm centre
    const thumbLen = d(lm[2], lm[4]), thumbStraight = thumbLen / ((d(lm[2], lm[3]) + d(lm[3], lm[4])) || 1e-6);
    const thumbOut = thumbLen > palm * 0.45 && thumbStraight > 0.88 && d(lm[4], lm[9]) > palm * 0.62;
    const nExt = [idx, mid, rng, pnk].filter(Boolean).length;
    const tdx = lm[4].x - lm[2].x, tdy = lm[4].y - lm[2].y;
    const curled = nExt === 0;
    if (curled && thumbOut && Math.abs(tdy) > Math.abs(tdx) * 1.2) return tdy < 0 ? 'Thumb_Up' : 'Thumb_Down';
    if (curled && !thumbOut) return 'Closed_Fist';
    if (nExt === 4 && thumbOut) return 'Open_Palm';
    if (idx && mid && !rng && !pnk) return 'Victory';
    if (idx && !mid && !rng && !pnk && lm[8].y < lm[5].y - palm * 0.3) return 'Pointing_Up';
    return 'None';
  }
  return { classify };
})();
if (typeof module !== 'undefined' && module.exports) module.exports.GestureClassifier = GestureClassifier;

/* ======================= UI (browser only) ======================= */
if (typeof window !== 'undefined' && typeof document !== 'undefined' && document.getElementById('assistBar')) (function () {
  'use strict';
  let pending = null;          // { desc, apply }
  const undoStack = [];
  const FIELDS = ['tk', 'avg', 'shares', 'close', 'cash'];

  const bar = $('assistBar'), panel = $('assistPanel');
  function showPanel(html) { panel.innerHTML = html; panel.style.display = 'block'; }
  function hidePanel() { panel.style.display = 'none'; panel.innerHTML = ''; }

  /* ---------- undo ---------- */
  function snapshot() {
    return { buys: JSON.parse(JSON.stringify(S.buys)), sells: JSON.parse(JSON.stringify(S.sells)), form: FIELDS.reduce((o, k) => (o[k] = $(k).value, o), {}) };
  }
  function restore(sn) {
    S.buys = sn.buys; S.sells = sn.sells; FIELDS.forEach(k => { $(k).value = sn.form[k]; });
    const h = S.holdings[S.sel]; if (h) { h.ticker = sn.form.tk || h.ticker; h.avg = parseFloat(sn.form.avg); h.volume = parseFloat(sn.form.shares); h.close = parseFloat(sn.form.close); }
    renderBuys(); renderSells(); renderHoldings(); recalc();
  }
  function undo() {
    const sn = undoStack.pop();
    if (!sn) { flash(t('Nothing to undo.')); return; }
    restore(sn); flash(t('↶ Undone.')); updateUndo();
  }
  function updateUndo() { $('undoBtn').style.display = undoStack.length ? '' : 'none'; }
  $('undoBtn').onclick = undo;

  function flash(msg, cls) {
    showPanel(`<div class="ap-msg ${cls || ''}">${msg}</div>`);
    clearTimeout(flash.tm); flash.tm = setTimeout(() => { if (!pending) hidePanel(); }, 2600);
  }

  /* ---------- describe + apply a parsed command ---------- */
  const fmtMode = (side, c) => c.mode === 'left' ? t('Leftover to maximum') : c.mode === 'lots' ? `${nf(c.value)} lot` : c.mode === 'plots' ? `${nf(c.value, c.value % 1 ? 2 : 0)}% ${t('of lots held')}` : c.mode === 'pct' ? `${nf(c.value, c.value % 1 ? 2 : 0)}% ${t(side === 'buy' ? 'of cash' : 'of lots held')}` : `Rp ${nf(c.value)}`;
  function describe(c) {
    if (c.type === 'tranche') return t(c.side === 'buy' ? 'Add buy tranche: <b>{p}</b> · <b>{s}</b>' : 'Add sell tranche: <b>{p}</b> · <b>{s}</b>', { p: nf(c.price, c.price % 1 ? 2 : 0), s: fmtMode(c.side, c) }) + (typeof tickNote === 'function' && tickNote(c.price) ? `<br><span class="warnc">⚠ ${tickNote(c.price)}</span>` : '');
    if (c.type === 'set') {
      const names = { cash: 'Cash available', close: 'Close price', avg: 'Avg price', shares: 'Volume (shares)', tk: 'Ticker' };
      return t('Set <b>{f}</b> to <b>{v}</b>', { f: t(names[c.field]), v: c.field === 'tk' ? esc(c.value) : nf(c.value, c.value % 1 ? 2 : 0) });
    }
    if (c.type === 'removeLast') return t(c.side === 'buy' ? 'Remove the last buy tranche' : 'Remove the last sell tranche');
    if (c.type === 'export') return t('Export the plan to Excel');
    if (c.type === 'undo') return t('Undo the last voice change');
    return '';
  }
  function applyCmd(c, noSnap) {
    if (c.type === 'undo') { undo(); return; }
    if (c.type === 'export') { exportExcel(false); return; }
    if (!noSnap) { undoStack.push(snapshot()); if (undoStack.length > 30) undoStack.shift(); }
    if (c.type === 'tranche') {
      const list = c.side === 'buy' ? S.buys : S.sells;
      const row = { price: String(c.price), mode: c.mode, value: String(c.value) };
      const empty = list.findIndex(x => x.price === '' && x.value === '');
      if (empty >= 0) list[empty] = row; else list.push(row);
      c.side === 'buy' ? renderBuys() : renderSells();
    } else if (c.type === 'set') {
      $(c.field).value = c.value;
      $(c.field).dispatchEvent(new Event('input'));
    } else if (c.type === 'removeLast') {
      const list = c.side === 'buy' ? S.buys : S.sells;
      if (list.length > 1) list.pop(); else list[0] = { price: '', mode: list[0].mode, value: '' };
      c.side === 'buy' ? renderBuys() : renderSells();
    }
    recalc(); updateUndo();
  }

  function askConfirm(res, heard) {
    const cmds = res.cmds || [];
    if (!cmds.length) {
      pending = null;
      showPanel(`<div class="ap-msg"><div class="ap-heard">“${esc(heard)}”</div><span class="warnc">${t('Sorry, I didn\'t understand that.')}</span><div class="ap-ex">${t('Try: <b>“beli 930 50 lot”</b>, <b>“buy 900 30 percent”</b>, <b>“jual 1100 10 juta”</b>, <b>“kas 50 juta”</b>, <b>“undo”</b>.')}</div>
        <div class="row" style="margin-top:8px"><button class="btn small" id="apClose">${t('Close')}</button></div></div>`);
      $('apClose').onclick = hidePanel; return;
    }
    pending = { cmds };
    const list = cmds.length === 1 ? describe(cmds[0]) : '<ol style="margin:4px 0 0 18px;padding:0">' + cmds.map(c => `<li>${describe(c)}</li>`).join('') + '</ol>';
    const skipped = res.unknown && res.unknown.length ? `<div class="hint warnc" style="margin-top:6px">${t('Not understood, skipped: {x}', { x: res.unknown.map(u => '“' + esc(u) + '”').join(', ') })}</div>` : '';
    showPanel(`<div class="ap-msg"><div class="ap-heard">“${esc(heard)}”</div><div class="ap-desc">${list}</div>${skipped}
      <div class="row" style="margin-top:10px"><button class="btn primary small" id="apOk">✓ ${t('Confirm')}</button><button class="btn small" id="apNo">✕ ${t('Cancel')}</button></div>
      <div class="hint" style="margin-top:6px">${t('Or show 👍 to confirm, 👎 to cancel (gestures on).')}</div></div>`);
    $('apOk').onclick = confirmPending; $('apNo').onclick = cancelPending;
  }
  function confirmPending() {
    if (!pending) return false;
    const cmds = pending.cmds; pending = null; hidePanel();
    const changes = cmds.filter(c => c.type !== 'undo' && c.type !== 'export');
    if (changes.length) { undoStack.push(snapshot()); if (undoStack.length > 30) undoStack.shift(); }
    cmds.forEach(c => applyCmd(c, true));
    flash('✓ ' + (cmds.length === 1 ? describe(cmds[0]) : t('{n} changes applied', { n: cmds.length })), 'ok');
    return true;
  }
  function cancelPending() { if (!pending) return false; pending = null; flash(t('Cancelled.')); return true; }

  /* ---------- speech recognition ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, listening = false;
  const voiceLang = () => (LANG === 'id' ? 'id-ID' : 'en-US');

  async function startVoice() {
    if (listening) { if (finishListening) finishListening(true); else rec && rec.stop(); return; }
    if (!SR) { flash(t('Voice input is not supported in this browser. Use Chrome.'), 'bad'); return; }
    const lang = voiceLang();
    let local = false;
    if (typeof SR.available === 'function') {
      try {
        const st = await SR.available({ langs: [lang], processLocally: true });
        if (st === 'available') local = true;
        else if (st === 'downloadable' || st === 'downloading') {
          showPanel(`<div class="ap-msg">${t('Downloading the on-device voice pack for {l}… (one time)', { l: lang })}</div>`);
          const ok = await SR.install({ langs: [lang], processLocally: true }).catch(() => false);
          if (ok) { flash(t('Voice pack ready. Tap 🎤 again to speak.'), 'ok'); return; }
        }
      } catch (e) { /* fall through to the online question */ }
    }
    if (!local && !S.voiceOnline) {
      showPanel(`<div class="ap-msg">${t('On-device speech recognition for <b>{l}</b> isn\'t available on this device.', { l: lang })}<br>
        ${t('Use Google\'s online speech recognition instead? <b>Your voice is sent to Google</b> to be turned into text; nothing else from the app is sent.')}
        <div class="row" style="margin-top:10px"><button class="btn primary small" id="apOnline">${t('Use online')}</button><button class="btn small" id="apNoOnline">${t('Cancel')}</button></div></div>`);
      $('apOnline').onclick = () => { S.voiceOnline = true; save(); hidePanel(); listen(false); };
      $('apNoOnline').onclick = hidePanel;
      return;
    }
    listen(local);
  }

  // Keeps listening through natural pauses. It stops after a longer silence (shorter once the
  // words already make a complete command), when you tap Done or 🎤 again, or after 30 seconds.
  let finishListening = null;
  function listen(local) {
    let finals = [], interim = '', done = false, silenceTimer = 0, started = Date.now(), restarts = 0;
    const text = () => (finals.join(' ') + ' ' + interim).replace(/\s+/g, ' ').trim();
    const finish = (submit) => {
      if (done) return; done = true; clearTimeout(silenceTimer); finishListening = null;
      listening = false; $('micBtn').classList.remove('on');
      try { rec && rec.stop(); } catch (e) {}
      const txt = text();
      if (submit && txt) handleText(txt); else hidePanel();
    };
    finishListening = finish;
    const armSilence = () => {
      clearTimeout(silenceTimer);
      const r = VoiceParser.parseAll(text(), LANG);
      const complete = r.cmds.length && !r.unknown.length;
      silenceTimer = setTimeout(() => finish(true), complete ? 2200 : 4000);
    };
    const start = () => {
      rec = new SR();
      rec.lang = voiceLang(); rec.interimResults = true; rec.maxAlternatives = 1; rec.continuous = true;
      if (local && 'processLocally' in rec) rec.processLocally = true;
      rec.onresult = e => {
        interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const tr = e.results[i][0].transcript;
          if (e.results[i].isFinal) finals.push(tr.trim()); else interim += tr;
        }
        const live = $('apLive'); if (live) live.textContent = text();
        armSilence();
      };
      rec.onerror = e => {
        if (e.error === 'no-speech' || e.error === 'aborted') return;   // keep waiting; onend decides
        done = true; listening = false; $('micBtn').classList.remove('on'); clearTimeout(silenceTimer);
        const m = { 'not-allowed': t('Microphone permission was denied.'), 'service-not-allowed': t('Speech recognition is not allowed here.'), 'network': t('No connection for online speech recognition.') }[e.error] || e.error;
        flash(esc(m), 'bad');
      };
      // some phones end the session after a pause even in continuous mode: start again until we're done
      rec.onend = () => {
        if (done) return;
        if (Date.now() - started > 30000 || restarts > 8) { finish(true); return; }
        restarts++; try { start(); } catch (e) { finish(true); }
      };
      try { rec.start(); } catch (e) { flash(esc(e.message), 'bad'); done = true; }
    };
    listening = true; $('micBtn').classList.add('on');
    showPanel(`<div class="ap-msg"><span class="ap-dot"></span> ${t('Listening…')} <span class="hint">${local ? t('(on-device)') : t('(online)')}</span>
      <div class="ap-heard" id="apLive"></div>
      <div class="hint">${t('Pause as you like. Tap Done when you have finished.')}</div>
      <div class="row" style="margin-top:8px"><button class="btn primary small" id="apDone">✓ ${t('Done')}</button><button class="btn small" id="apStop">✕ ${t('Cancel')}</button></div></div>`);
    $('apDone').onclick = () => finish(true); $('apStop').onclick = () => finish(false);
    silenceTimer = setTimeout(() => finish(true), 8000);   // nothing said at all
    start();
  }

  function handleText(text) { askConfirm(VoiceParser.parseAll(text, LANG), text); }
  window.__assistTest = { handleText, confirmPending, cancelPending, undo, gesture: g => onGesture(g) };   // used by automated tests
  $('micBtn').onclick = startVoice;

  /* ---------- hand gestures (camera) ---------- */
  let hands = null, stream = null, camOn = false, busy = false, raf = 0;
  let stableG = 'None', stableSince = 0, lastFire = 0;
  const HOLD_MS = 700, COOLDOWN_MS = 1500;
  const G_ICON = { Thumb_Up: '👍', Thumb_Down: '👎', Victory: '✌', Pointing_Up: '☝', Closed_Fist: '✊', Open_Palm: '✋' };

  function onGesture(g) {
    if (g === 'Thumb_Up') { if (!confirmPending()) flash('👍 ' + t('Nothing to confirm.')); }
    else if (g === 'Thumb_Down') { if (!cancelPending()) undo(); }
    else if (g === 'Victory') startVoice();
    else if (g === 'Pointing_Up') window.scrollBy({ top: -window.innerHeight * 0.6, behavior: 'smooth' });
    else if (g === 'Closed_Fist') window.scrollBy({ top: window.innerHeight * 0.6, behavior: 'smooth' });
    else if (g === 'Open_Palm') stopCam();
  }

  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(s); });
  }

  async function startCam() {
    if (camOn) { stopCam(); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { flash(t('Camera is not available in this browser.'), 'bad'); return; }
    $('camBtn').classList.add('on');
    showPanel(`<div class="ap-msg">${t('Starting camera and hand tracking… (first time downloads ~13 MB)')}</div>`);
    try {
      if (!window.Hands) await loadScript('vendor/hands.js');
      if (!hands) {
        hands = new window.Hands({ locateFile: f => 'vendor/' + f });
        hands.setOptions({ maxNumHands: 1, modelComplexity: 0, minDetectionConfidence: 0.6, minTrackingConfidence: 0.5 });
        hands.onResults(onResults);
        await hands.initialize();
      }
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } }, audio: false });
      const v = $('camVideo'); v.srcObject = stream; await v.play();
      camOn = true; $('camBox').style.display = 'block';
      hidePanel(); flash(t('Gestures on: 👍 confirm · 👎 cancel/undo · ✌ voice · ☝/✊ scroll · ✋ stop'), 'ok');
      loop();
    } catch (e) {
      console.error(e); stopCam();
      flash(esc(e && e.name === 'NotAllowedError' ? t('Camera permission was denied.') : t('Could not start gestures: {e}', { e: e.message || e })), 'bad');
    }
  }

  function loop() {
    if (!camOn) return;
    raf = requestAnimationFrame(loop);
    const v = $('camVideo');
    if (busy || v.readyState < 2) return;
    busy = true;
    hands.send({ image: v }).catch(() => {}).finally(() => { busy = false; });
  }

  function onResults(res) {
    const lm = res.multiHandLandmarks && res.multiHandLandmarks[0];
    const g = GestureClassifier.classify(lm);
    const now = performance.now();
    if (g !== stableG) { stableG = g; stableSince = now; }
    const held = now - stableSince;
    const lbl = $('camLabel');
    if (g === 'None') { lbl.textContent = lm ? '…' : t('show a hand'); lbl.className = lm ? '' : 'txt'; $('camRing').style.width = '0%'; return; }
    lbl.textContent = G_ICON[g] || g; lbl.className = '';
    $('camRing').style.width = Math.min(100, held / HOLD_MS * 100) + '%';
    if (held >= HOLD_MS && now - lastFire > COOLDOWN_MS) { lastFire = now; stableSince = now + COOLDOWN_MS; onGesture(g); }
  }

  function stopCam() {
    camOn = false; cancelAnimationFrame(raf);
    if (stream) { stream.getTracks().forEach(tr => tr.stop()); stream = null; }
    $('camBox').style.display = 'none'; $('camBtn').classList.remove('on');
  }
  $('camBtn').onclick = startCam;
  document.addEventListener('visibilitychange', () => { if (document.hidden && camOn) stopCam(); });
})();
