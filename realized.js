/* Realized buy/sell tracker.
   Planned tranches are copied here ("tracked"); the user ticks them when filled or types the lots
   actually bought/sold. Totals per portfolio (account) and overall. Stored on this device only. */
(function () {
  'use strict';
  const KEY = 'avgRealized';
  let R = { items: [] };
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(R)); } catch (e) {} };

  const fin = v => { const x = typeof v === 'number' ? v : parseFloat(v); return isFinite(x) ? x : NaN; };
  const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, '').slice(0, n);
  function clean(it) {
    if (!it || typeof it !== 'object') return null;
    const price = fin(it.price), plan = fin(it.plan);
    if (!(price > 0) || !(plan >= 0)) return null;
    return {
      id: str(it.id || (Date.now().toString(36) + Math.random().toString(36).slice(2, 7)), 24),
      date: /^\d{4}-\d{2}-\d{2}$/.test(it.date) ? it.date : new Date().toISOString().slice(0, 10),
      acct: str(it.acct, 60), owner: str(it.owner, 60),
      ticker: str(it.ticker, 8).toUpperCase().replace(/[^A-Z0-9]/g, '') || '?',
      side: it.side === 'sell' ? 'sell' : 'buy',
      price, fill: fin(it.fill) > 0 ? fin(it.fill) : price,
      plan: Math.floor(plan), lots: fin(it.lots) >= 0 ? Math.floor(fin(it.lots)) : 0,
      avg: fin(it.avg), held: fin(it.held), fee: fin(it.fee) >= 0 && fin(it.fee) < 0.2 ? fin(it.fee) : 0,
      feeInAvg: it.feeInAvg !== false,
      step: str(it.step, 24)
    };
  }
  try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && Array.isArray(v.items)) R = { items: v.items.map(clean).filter(Boolean) }; } catch (e) { console.warn(e); }
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const acctName = a => a || t('Main portfolio');

  /* ---------- maths ---------- */
  function calc(it) {
    const shs = it.lots * 100, px = it.fill > 0 ? it.fill : it.price, gross = px * shs, fee = gross * it.fee;
    if (it.side === 'buy') return { shs, gross, fee, cash: gross + fee, costAdd: it.feeInAvg ? gross + fee : gross };
    const net = gross - fee, cost = isFinite(it.avg) ? it.avg * shs : NaN;
    return { shs, gross, fee, net, cost, pl: net - cost };
  }
  function stats(items) {
    const o = { bLots: 0, bPlan: 0, cash: 0, sLots: 0, sPlan: 0, net: 0, pl: 0, cost: 0, n: items.length, done: 0 };
    items.forEach(it => {
      const c = calc(it);
      if (it.lots >= it.plan && it.plan > 0) o.done++;
      if (it.side === 'buy') { o.bLots += it.lots; o.bPlan += it.plan; o.cash += c.cash; }
      else { o.sLots += it.lots; o.sPlan += it.plan; o.net += c.net; if (isFinite(c.pl)) { o.pl += c.pl; o.cost += c.cost; } }
    });
    o.netCash = o.net - o.cash;
    return o;
  }
  // average after the realized buys, from the position the buy plan started from
  function avgAfter(items) {
    const buys = items.filter(i => i.side === 'buy');
    const base = buys.find(i => isFinite(i.avg) && isFinite(i.held));
    if (!base) return NaN;
    let cost = base.avg * base.held, shs = base.held;
    buys.forEach(i => { const c = calc(i); cost += c.costAdd; shs += c.shs; });
    return shs > 0 ? cost / shs : NaN;
  }

  /* ---------- copy the current plan in ---------- */
  function track(what) {
    const L = window.LAST || (typeof LAST !== 'undefined' ? LAST : null);
    const h = S.holdings[S.sel];
    if (!L || !(L.A > 0)) return msg(t('Fill in the current position and the plan first.'), true);
    const tk = (L.tk || (h && h.ticker) || '?').toUpperCase();
    const date = new Date().toISOString().slice(0, 10);
    const single = h && !h.combined ? (h.section || '') : '';
    const singleOwner = h && !h.combined ? (h.owner || '') : '';
    const accs = h && h.combined ? S.holdings.filter(x => !x.combined && x.ticker === h.ticker && (x.sectionNo || 0) > 0 && x.volume > 0) : [];
    const out = [];
    if (what !== 'sell' && L.B && L.B.act.length) {
      if (accs.length >= 2) {
        // buys for the combined line are shared out in proportion to each account's holding
        const held = accs.map(a => Math.floor(a.volume / 100)), got = held.map(() => 0);
        let cum = 0;
        L.B.act.forEach(r => {
          cum += r.lots;
          const target = splitExact(cum, held);
          target.forEach((v, i) => { const l = v - got[i]; got[i] = v;
            if (l > 0) out.push({ side: 'buy', acct: accs[i].section || '', owner: accs[i].owner || '', price: r.p, plan: l, fee: feeOf(accs[i]).buy / 100,
              avg: isFinite(accs[i].preciseAvg) ? accs[i].preciseAvg : accs[i].avg, held: accs[i].volume }); });
        });
      } else L.B.act.forEach(r => out.push({ side: 'buy', acct: single, owner: singleOwner, price: r.p, plan: r.lots, avg: L.A, held: L.S0 }));
    }
    if (what !== 'buy' && L.SP && L.SP.act.length) {
      if (L.ACC) L.ACC.rows.forEach(a => (a.tr || []).forEach(x => out.push({ side: 'sell', acct: a.name, owner: a.owner, price: x.p, plan: x.lots, avg: a.avg, fee: a.fee })));
      else L.SP.act.forEach(r => out.push({ side: 'sell', acct: single, owner: singleOwner, price: r.p, plan: r.lots, avg: L.baseAvg }));
    }
    const rows = out.filter(o => o.plan > 0);
    if (!rows.length) return msg(t(what === 'buy' ? 'The buy plan has no tranches with lots yet.' : what === 'sell' ? 'The sell plan has no tranches with lots yet.' : 'The plan has no tranches with lots yet.'), true);
    let added = 0, updated = 0;
    rows.forEach(o => {
      const it = clean(Object.assign({ id: newId(), date, ticker: tk, lots: 0, fee: o.side === 'buy' ? L.bf : L.sf, feeInAvg: L.feeInAvg }, o, { fee: isFinite(o.fee) ? o.fee : o.side === 'buy' ? L.bf : L.sf }));
      const ex = R.items.find(x => x.ticker === it.ticker && x.acct === it.acct && x.side === it.side && x.price === it.price);
      if (ex) {
        ex.plan = it.plan; ex.date = date;
        if (!ex.lots) { ex.avg = it.avg; ex.held = it.held; ex.fee = it.fee; ex.fill = it.price; }
        updated++;
      } else { R.items.push(it); added++; }
    });
    store(); render();
    msg(t('{a} tranche(s) added and {u} updated in Realized for {t}.', { a: added, u: updated, t: tk }));
    return true;
  }

  // add tranches from another planner (e.g. the multi-step plan); same merge rules as track()
  function addRows(rows, tk) {
    let added = 0, updated = 0;
    const date = new Date().toISOString().slice(0, 10);
    rows.filter(o => o.plan > 0).forEach(o => {
      const it = clean(Object.assign({ id: newId(), date, ticker: tk, lots: 0, feeInAvg: S.feeInAvg }, o));
      if (!it) return;
      const ex = R.items.find(x => x.ticker === it.ticker && x.acct === it.acct && x.side === it.side && x.price === it.price && (x.step || '') === (it.step || ''));
      if (ex) { ex.plan = it.plan; ex.date = it.date; if (!ex.lots) { ex.avg = it.avg; ex.held = it.held; ex.fee = it.fee; ex.fill = it.price; } updated++; }
      else { R.items.push(it); added++; }
    });
    store(); render();
    return { added, updated };
  }

  /* ---------- view ---------- */
  let flash = '', flashBad = false;
  function msg(text, bad) {
    flash = text; flashBad = !!bad;
    const el = document.getElementById('rlMsg'); if (el) el.innerHTML = text ? `<span class="${bad ? 'warnc' : 'good'}">${esc(text)}</span>` : '';
    const ps = document.getElementById('exportStatus');
    if (ps && document.getElementById('realView').style.display === 'none') ps.innerHTML = text ? `<span class="${bad ? 'warnc' : 'good'}">${esc(text)}</span> ` + (bad ? '' : `<a href="#" id="rlGo">${esc(t('Open Realized →'))}</a>`) : '';
    const go = document.getElementById('rlGo'); if (go) go.onclick = e => { e.preventDefault(); showTab('real'); };
    return !bad;
  }
  const statusOf = it => it.lots <= 0 ? ['', t('open')] : it.lots < it.plan ? ['warn', t('partly filled')] : it.lots > it.plan ? ['warn', t('over plan')] : ['ok', t('filled')];

  function statBox(k, v, sub, cls) { return `<div class="rl-stat"><div class="k">${esc(k)}</div><div class="v ${cls || ''}">${v}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div>`; }
  const plCls = v => v > 0 ? 'good' : v < 0 ? 'bad' : '';
  const sgn = v => (v > 0 ? '+' : '') + nf(v);
  function statsHtml(o) {
    const bPct = o.bPlan ? Math.round(o.bLots / o.bPlan * 100) : 0, sPct = o.sPlan ? Math.round(o.sLots / o.sPlan * 100) : 0;
    const bar = p => `<div class="rl-bar"><div style="width:${Math.min(100, p)}%"></div></div>`;
    return `<div class="rl-stats">
      ${o.bPlan ? statBox(t('Lots bought'), `${nf(o.bLots)} <span class="s">/ ${nf(o.bPlan)}</span>`, bar(bPct)) : ''}
      ${o.bPlan ? statBox(t('Cash used'), nf(o.cash), t('incl. fee')) : ''}
      ${o.sPlan ? statBox(t('Lots sold'), `${nf(o.sLots)} <span class="s">/ ${nf(o.sPlan)}</span>`, bar(sPct)) : ''}
      ${o.sPlan ? statBox(t('Cash gained'), nf(o.net), t('net of fee')) : ''}
      ${o.sPlan ? statBox(t('Realized profit'), sgn(o.pl), o.cost ? (o.pl >= 0 ? '+' : '') + nf(o.pl / o.cost * 100, 2) + '%' : '', plCls(o.pl)) : ''}
      ${o.bPlan && o.sPlan ? statBox(t('Net cash change'), sgn(o.netCash), t('cash gained − cash used'), plCls(o.netCash)) : ''}
    </div>`;
  }

  function rowHtml(it) {
    const c = calc(it), [cls, st] = statusOf(it);
    const full = it.plan > 0 && it.lots >= it.plan;
    return `<div class="rl-row" data-id="${esc(it.id)}">
      <input type="checkbox" data-rc="${esc(it.id)}" ${full ? 'checked' : ''} title="${esc(t('Fully filled'))}">
      <span class="rl-side rl-${it.side}">${esc(t(it.side === 'buy' ? 'BUY' : 'SELL'))}</span>
      <span>@</span><input type="number" inputmode="decimal" step="any" data-rp="${esc(it.id)}" value="${esc(it.fill)}" title="${esc(t('Actual price'))}">
      <input type="number" inputmode="numeric" step="1" min="0" data-rl="${esc(it.id)}" value="${esc(it.lots)}" title="${esc(t('Lots filled'))}">
      <span class="hint" style="white-space:nowrap">/ ${nf(it.plan)}</span>
      <button class="btn small ghost x" data-rx="${esc(it.id)}" title="${esc(t('Remove'))}">✕</button>
      <div class="info"><span class="badge ${cls}">${esc(st)}</span> <span id="rli-${esc(it.id)}">${infoHtml(it, c)}</span></div>
    </div>`;
  }
  function infoHtml(it, c) {
    c = c || calc(it);
    const planned = (it.step ? it.step + ' · ' : '') + t('planned @ {p} · {d}', { p: nf(it.price), d: it.date }) + (it.fill !== it.price ? ' · ' + t('filled @ {p}', { p: nf(it.fill) }) : '');
    if (!it.lots) return esc(planned);
    return (it.side === 'buy'
      ? t('cash used <b>{c}</b> (fee {f})', { c: nf(c.cash), f: nf(c.fee) })
      : t('cash gained <b>{n}</b> · profit <b class="{k}">{p}</b>', { n: nf(c.net), k: plCls(c.pl), p: isFinite(c.pl) ? sgn(c.pl) : '–' })) + ' · ' + esc(planned);
  }

  function render() {
    const cnt = document.getElementById('realCount'); if (!cnt) return;
    const open = R.items.filter(i => i.lots < i.plan).length;
    cnt.textContent = open ? String(open) : '';
    const tkSel = document.getElementById('rlTicker'), fSel = document.getElementById('rlFilter');
    const tks = [...new Set(R.items.map(i => i.ticker))].sort();
    const curT = tkSel.value;
    tkSel.innerHTML = `<option value="">${esc(t('All tickers'))}</option>` + tks.map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join('');
    tkSel.value = tks.includes(curT) ? curT : '';
    tkSel.style.display = tks.length > 1 ? '' : 'none';
    const f = fSel.value || 'all', tf = tkSel.value;
    const shown = R.items.filter(i => (!tf || i.ticker === tf) && (f === 'all' || (f === 'open' ? i.lots < i.plan : i.lots > 0)));
    const body = document.getElementById('rlBody');
    if (!R.items.length) {
      body.innerHTML = `<section class="card"><div class="empty">${esc(t('Nothing tracked yet. Make a buy or sell plan, then tap 📌 Track in Realized (or 📌 Add current plan above).'))}</div></section>`;
    } else {
      const scope = R.items.filter(i => !tf || i.ticker === tf);
      const accts = [...new Set(scope.map(i => i.acct))];
      let html = `<section class="card"><h2>${esc(accts.length > 1 ? t('Overall · {n} portfolios', { n: accts.length }) : t('Overall'))}${tf ? ' · ' + esc(tf) : ''}</h2>${statsHtml(stats(scope))}</section>`;
      accts.sort((a, b) => acctName(a).localeCompare(acctName(b))).forEach(a => {
        const its = scope.filter(i => i.acct === a), vis = shown.filter(i => i.acct === a);
        const owner = (its.find(i => i.owner) || {}).owner;
        html += `<section class="card"><h2>${esc(acctName(a))}${owner ? ` <span class="hint">· ${esc(owner)}</span>` : ''}</h2>${accts.length > 1 ? statsHtml(stats(its)) : ''}`;
        [...new Set(its.map(i => i.ticker))].sort().forEach(tk => {
          const ti = its.filter(i => i.ticker === tk), tv = vis.filter(i => i.ticker === tk);
          const st = stats(ti), aa = avgAfter(ti);
          const bits = [];
          if (st.bPlan) bits.push(t('bought {a}/{b} lot', { a: nf(st.bLots), b: nf(st.bPlan) }));
          if (st.bLots && isFinite(aa)) bits.push(t('avg after buys <b>{v}</b>', { v: nf(aa, 2) }));
          if (st.sPlan) bits.push(t('sold {a}/{b} lot', { a: nf(st.sLots), b: nf(st.sPlan) }));
          if (st.sLots) bits.push(t('profit <b class="{k}">{p}</b>', { k: plCls(st.pl), p: sgn(st.pl) }));
          const sorted = tv.slice().sort((x, y) => x.side !== y.side ? (x.side === 'buy' ? -1 : 1) : x.side === 'buy' ? y.price - x.price : x.price - y.price);
          html += `<div class="rl-tk"><h3>${esc(tk)}</h3><div class="hint">${bits.join(' · ')}</div>
            ${sorted.length ? sorted.map(rowHtml).join('') : `<div class="empty">${esc(t('No tranches match the filter.'))}</div>`}</div>`;
        });
        html += `</section>`;
      });
      body.innerHTML = html;
      bindRows(body);
    }
    const m = document.getElementById('rlMsg'); if (m) m.innerHTML = flash ? `<span class="${flashBad ? 'warnc' : 'good'}">${esc(flash)}</span>` : '';
  }

  const byId = id => R.items.find(i => i.id === id);
  function bindRows(box) {
    box.querySelectorAll('[data-rc]').forEach(el => el.onchange = () => { const it = byId(el.dataset.rc); if (!it) return; it.lots = el.checked ? Math.max(it.plan, it.lots) : 0; store(); render(); });
    box.querySelectorAll('[data-rl]').forEach(el => {
      el.oninput = () => { const it = byId(el.dataset.rl); if (!it) return; const v = Math.floor(fin(el.value)); it.lots = v >= 0 ? v : 0; store(); const inf = document.getElementById('rli-' + it.id); if (inf) inf.innerHTML = infoHtml(it); };
      el.onchange = () => render();
    });
    box.querySelectorAll('[data-rp]').forEach(el => {
      el.oninput = () => { const it = byId(el.dataset.rp); if (!it) return; const v = fin(el.value); it.fill = v > 0 ? v : it.price; store(); const inf = document.getElementById('rli-' + it.id); if (inf) inf.innerHTML = infoHtml(it); };
      el.onchange = () => render();
    });
    box.querySelectorAll('[data-rx]').forEach(el => el.onclick = () => { R.items = R.items.filter(i => i.id !== el.dataset.rx); store(); render(); });
  }

  /* ---------- Excel ---------- */
  async function exportXlsx() {
    const st = document.getElementById('rlStatus');
    if (!R.items.length) { st.textContent = t('Nothing to export yet.'); return; }
    st.textContent = t('Building workbook…');
    try {
      const ExcelJS = await loadExcel();
      const wb = new ExcelJS.Workbook(); wb.creator = 'Average Price Planner'; wb.created = new Date();
      const ws = xlSheet(wb, t('Realized'), t('Realized buy/sell'), 15);
      const all = stats(R.items);
      const BUY = t('Buy'), SELL = t('Sell');
      const accts = [...new Set(R.items.map(i => i.acct))].sort((x, y) => acctName(x).localeCompare(acctName(y)));
      const groups = [];
      accts.forEach(a => [...new Set(R.items.filter(i => i.acct === a).map(i => i.ticker))].sort().forEach(tk => groups.push({ a, tk, its: R.items.filter(i => i.acct === a && i.ticker === tk) })));
      const drowsData = R.items.slice().sort((x, y) => acctName(x.acct).localeCompare(acctName(y.acct)) || x.ticker.localeCompare(y.ticker) || (x.side < y.side ? -1 : x.side > y.side ? 1 : 0) || x.price - y.price);
      // layout is fixed first so every formula knows where the other tables are
      const overallRow = 4, overallN = 6;
      const pHead = overallRow + overallN + 2, p0 = pHead + 2, p1 = p0 + groups.length - 1, pTot = p1 + 1;
      const dHead = pTot + 2, d0 = dHead + 2, d1 = d0 + drowsData.length - 1;
      const rng = c => `$${c}$${d0}:$${c}$${d1}`;
      const sumifs = (col, r, side) => `SUMIFS(${rng(col)},${rng('B')},$A${r},${rng('C')},$B${r},${rng('D')},"${side}")`;
      // Overall block (sums of the per-portfolio table)
      xlInfo(ws, overallRow, 'Overall', [
        ['Lots bought', F(`C${pTot}`, all.bLots), XL.int], ['Cash used (incl. fee)', F(`E${pTot}`, all.cash), XL.int],
        ['Lots sold', F(`G${pTot}`, all.sLots), XL.int], ['Cash gained (net of fee)', F(`I${pTot}`, all.net), XL.int],
        ['Realized profit', F(`J${pTot}`, all.pl), XL.plInt], ['Net cash change', F(`K${pTot}`, all.netCash), XL.plInt]]);
      const head = (row, txt) => { const c = ws.getCell(row, 1); c.value = t(txt); c.font = { bold: true, size: 11, color: { argb: XL.darkGreen } }; };
      head(pHead, 'Per portfolio');
      const pcols = [{ h: 'Portfolio', w: 22 }, { h: 'Ticker', w: 9 }, { h: 'Lots bought', w: 12, f: XL.int }, { h: 'Planned buy lots', w: 12, f: XL.int },
        { h: 'Cash used', w: 15, f: XL.int }, { h: 'Avg after buys', w: 12, f: XL.dec2 }, { h: 'Lots sold', w: 12, f: XL.int }, { h: 'Planned sell lots', w: 12, f: XL.int },
        { h: 'Cash gained', w: 15, f: XL.int }, { h: 'Realized profit', w: 15, f: XL.plInt, pl: true }, { h: 'Net cash change', w: 15, f: XL.plInt, pl: true }];
      const prow = groups.map((g, gi) => {
        const R = p0 + gi, st = stats(g.its), aa = avgAfter(g.its);
        const base = g.its.find(i => i.side === 'buy' && isFinite(i.avg) && isFinite(i.held));
        const costCol = g.its.some(i => i.side === 'buy' && !i.feeInAvg) ? 'L' : 'M';
        const avgF = base ? F(`IF(C${R}=0,"",(${base.avg}*${base.held}+${sumifs(costCol, R, BUY)})/(${base.held}+C${R}*100))`, st.bLots && isFinite(aa) ? aa : '') : '';
        return [acctName(g.a), g.tk, F(sumifs('H', R, BUY), st.bLots), F(sumifs('G', R, BUY), st.bPlan), F(sumifs('M', R, BUY), st.cash), avgF,
          F(sumifs('H', R, SELL), st.sLots), F(sumifs('G', R, SELL), st.sPlan), F(sumifs('N', R, SELL), st.net), F(sumifs('O', R, SELL), st.pl), F(`I${R}-E${R}`, st.netCash)];
      });
      xlTable(ws, pHead + 1, pcols, prow, ['Total', null, F(`SUM(C${p0}:C${p1})`, all.bLots), F(`SUM(D${p0}:D${p1})`, all.bPlan), F(`SUM(E${p0}:E${p1})`, all.cash), null,
        F(`SUM(G${p0}:G${p1})`, all.sLots), F(`SUM(H${p0}:H${p1})`, all.sPlan), F(`SUM(I${p0}:I${p1})`, all.net), F(`SUM(J${p0}:J${p1})`, all.pl), F(`SUM(K${p0}:K${p1})`, all.netCash)]);
      head(dHead, 'Tranches');
      const dcols = [{ h: 'Date', w: 22 }, { h: 'Portfolio', w: 9 }, { h: 'Ticker', w: 12 }, { h: 'Side', w: 12 }, { h: 'Planned price', w: 15, f: XL.dec2 },
        { h: 'Actual price', w: 12, f: XL.dec2, inp: true }, { h: 'Planned lots', w: 12, f: XL.int, inp: true }, { h: 'Lots filled', w: 12, f: XL.int, inp: true }, { h: 'Status', w: 15 },
        { h: 'Fee', w: 15, f: XL.pct, inp: true }, { h: 'Average price', w: 15, f: XL.dec2, inp: true }, { h: 'Gross value', w: 15, f: XL.int },
        { h: 'Cash used', w: 15, f: XL.int }, { h: 'Cash gained', w: 15, f: XL.int }, { h: 'Realized profit', w: 15, f: XL.plInt, pl: true }];
      const [sOpen, sPart, sOver, sFull] = [t('open'), t('partly filled'), t('over plan'), t('filled')];
      const drows = drowsData.map((it, k) => { const R = d0 + k, c = calc(it), sideTxt = it.side === 'buy' ? BUY : SELL;
        return [it.date, acctName(it.acct), it.ticker, sideTxt, it.price, it.fill, it.plan, it.lots,
          F(`IF(H${R}<=0,"${sOpen}",IF(H${R}<G${R},"${sPart}",IF(H${R}>G${R},"${sOver}","${sFull}")))`, statusOf(it)[1]),
          it.fee, it.side === 'sell' && isFinite(it.avg) ? it.avg : '',
          F(`F${R}*H${R}*100`, c.gross),
          F(`IF(D${R}="${BUY}",L${R}*(1+J${R}),0)`, it.side === 'buy' ? c.cash : 0),
          F(`IF(D${R}="${SELL}",L${R}*(1-J${R}),0)`, it.side === 'sell' ? c.net : 0),
          F(`IF(AND(D${R}="${SELL}",ISNUMBER(K${R})),N${R}-K${R}*H${R}*100,0)`, it.side === 'sell' && isFinite(c.pl) ? c.pl : 0)]; });
      xlTable(ws, dHead + 1, dcols, drows, null);
      const widths = [22, 17, 10, 13, 14, 13, 12, 12, 13, 10, 13, 15, 15, 15, 15];
      widths.forEach((w, i) => ws.getColumn(i + 1).width = w);
      ws.views = [{ state: 'frozen', ySplit: 2, showGridLines: false }];
      const hid = wb.addWorksheet('_realized'); hid.state = 'veryHidden';
      const json = JSON.stringify({ app: 'avg-planner-realized', v: 1, items: R.items });
      for (let i = 0, k = 1; i < json.length; i += 30000, k++) hid.getCell(k, 1).value = json.slice(i, i + 30000);
      const buf = await wb.xlsx.writeBuffer();
      const name = `AVG Realized ${new Date().toISOString().slice(0, 10)}.xlsx`;
      const file = new File([buf], name, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(file), a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      st.innerHTML = t('Saved <b>{f}</b> to your Downloads.', { f: esc(name) });
    } catch (e) { console.error(e); st.innerHTML = `<span class="bad">${esc(t('Export failed:'))}</span> ` + esc(e && e.message || e); }
  }
  async function loadWorkbook(wb, fname) {
    const st = document.getElementById('rlStatus');
    const hid = wb.getWorksheet('_realized');
    let txt = ''; hid.eachRow(row => { const v = cellVal(row.getCell(1)); if (typeof v === 'string') txt += v; });
    let data; try { data = JSON.parse(txt); } catch (e) { data = null; }
    if (!data || data.app !== 'avg-planner-realized' || !Array.isArray(data.items)) { st.innerHTML = `<span class="bad">${esc(t('This file has no realized list from this app.'))}</span>`; return; }
    const items = data.items.slice(0, 2000).map(clean).filter(Boolean);
    const replace = R.items.length ? confirm(t('Replace the current realized list with the one in this file?\n\nOK = replace · Cancel = add to the current list')) : true;
    if (replace) R.items = items;
    else { const ids = new Set(R.items.map(i => i.id)); items.forEach(i => { if (!ids.has(i.id)) R.items.push(i); }); }
    store(); showTab('real'); render();
    st.innerHTML = t('Loaded {n} tranche(s) from <b>{f}</b>.', { n: items.length, f: esc(fname) });
  }

  /* ---------- tabs + wiring ---------- */
  function showTab(tab) {
    if (!['plan', 'steps', 'real'].includes(tab)) tab = 'plan';
    const real = tab === 'real';
    document.getElementById('planView').style.display = tab === 'plan' ? '' : 'none';
    document.getElementById('realView').style.display = real ? '' : 'none';
    document.getElementById('stepsView').style.display = tab === 'steps' ? '' : 'none';
    document.querySelectorAll('#tabs .tab').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    document.querySelectorAll('#sideDrawer .sd-item').forEach(b => b.classList.toggle('on', b.dataset.view === tab));
    document.body.classList.remove('sd-open');
    window.dispatchEvent(new CustomEvent('avgview', { detail: tab }));
    try { localStorage.setItem('avgTab', tab); } catch (e) {}
    if (typeof updateHoldBar === 'function') updateHoldBar();
    if (real) { flash = ''; render(); }
  }
  document.querySelectorAll('#tabs .tab').forEach(b => b.onclick = () => showTab(b.dataset.tab));
  document.getElementById('rlAdd').onclick = () => track(document.getElementById('rlAddWhat').value);
  document.getElementById('rlTrackBuy').onclick = () => track('buy');
  document.getElementById('rlTrackSell').onclick = () => track('sell');
  document.getElementById('rlFilter').onchange = render;
  document.getElementById('rlTicker').onchange = render;
  document.getElementById('rlExport').onclick = exportXlsx;
  document.getElementById('rlImport').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const ExcelJS = await loadExcel(); const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await f.arrayBuffer());
      if (!wb.getWorksheet('_realized')) throw new Error(t('This file has no realized list from this app.'));
      await loadWorkbook(wb, f.name);
    } catch (err) { document.getElementById('rlStatus').innerHTML = `<span class="bad">${esc(err.message || err)}</span>`; }
  };
  document.getElementById('rlClearDone').onclick = () => {
    const n = R.items.filter(i => i.plan > 0 && i.lots >= i.plan).length; if (!n) return;
    if (!confirm(t('Remove {n} fully filled tranche(s)? Their totals are removed too.', { n }))) return;
    R.items = R.items.filter(i => !(i.plan > 0 && i.lots >= i.plan)); store(); render();
  };
  document.getElementById('rlClearAll').onclick = () => {
    if (!R.items.length || !confirm(t('Remove all {n} tracked tranche(s)? This cannot be undone (export to Excel first to keep a copy).', { n: R.items.length }))) return;
    R.items = []; store(); render();
  };

  window.Realized = { track, render, loadWorkbook, showTab, addRows, get items() { return R.items; } };
  render();
  let start = 'plan'; try { start = localStorage.getItem('avgTab') || 'plan'; } catch (e) {}
  document.getElementById('sideTab').onclick = () => document.body.classList.add('sd-open');
  document.getElementById('sideShade').onclick = () => document.body.classList.remove('sd-open');
  document.querySelectorAll('#sideDrawer .sd-item').forEach(b => b.onclick = () => { showTab(b.dataset.view); scrollTo(0, 0); });
  window.Realized.addRows = addRows;
  window.__startTab = start;
})();
