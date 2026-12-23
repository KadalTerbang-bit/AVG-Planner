/* Multi-step plan: an ordered list of Buy and Sell steps (buy, sell, buy again…).
   Each step starts from the position, average price and cash the previous step ended with.
   Selling does not change the average price (IDX convention); buying recalculates it.
   On Σ All accounts every step is shared out to the accounts, and each account runs the same
   path with its own fees and average. Plans are kept per holding on this device. */
(function () {
  'use strict';
  const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const fin = v => { const x = parseFloat(v); return isFinite(x) ? x : NaN; };
  const newStep = side => ({ id: rid(), side, open: true, max: { v: '', mode: 'pct' }, tgt: { net: '', profit: '' },
    tranches: [{ price: '', mode: side === 'buy' ? 'lots' : 'pct', value: '' }] });
  const store = () => { S.steps = S.steps || {}; S.stepsOwn = S.stepsOwn || {}; return S.steps; };
  const curH = () => S.holdings[S.sel] || null;
  const keyOf = h => planKey(h) || '_manual';

  // first visit for a holding: start from its simple plan (buys first, then sells)
  function initialSteps(h) {
    const k = planKey(h), p = k && S.plans && S.plans[k] && S.plans[k].buys ? S.plans[k] : (k === S.planKey ? grabPlan() : null);
    const steps = [];
    if (p) {
      const priced = l => (l || []).filter(x => parseFloat(x.price) > 0);
      if (priced(p.buys).length) { const s = newStep('buy'); s.tranches = clonePlanList(priced(p.buys)); if (p.buyMax) s.max = Object.assign({}, p.buyMax); steps.push(s); }
      if (priced(p.sells).length) { const s = newStep('sell'); s.tranches = clonePlanList(priced(p.sells)); if (p.sellMax) s.max = Object.assign({}, p.sellMax); if (p.sellTargets) s.tgt = Object.assign({}, p.sellTargets); steps.push(s); }
    }
    return steps.length ? steps : [newStep('buy')];
  }
  function ownSteps(h) { const st = store(), k = keyOf(h); if (!st[k]) st[k] = initialSteps(h); return st[k]; }

  /* ---------- engine ---------- */
  function startOf(h) {
    const sel = h === curH();
    const P = !sel && h.combined && hasExcl(h) ? combPos(h) : null;
    const avg = sel ? currentAvg() : P ? P.avg : (S.precise && isFinite(h.preciseAvg) ? h.preciseAvg : h.avg);
    const sh = sel ? num($('shares')) : P ? P.volume : h.volume;
    return { sh: isFinite(sh) ? sh : 0, avg: isFinite(avg) ? avg : 0, cash: num($('cash')), close: sel ? num($('close')) : h.close };
  }
  function feesOf(h) { if (!h) return { buy: parseFloat($('bfee').value) || 0, sell: parseFloat($('sfee').value) || 0 }; return feeOf(h); }

  // run the steps on one position; returns one result per step plus the end state
  function simulate(steps, start, fee) {
    let st = { sh: start.sh, avg: start.avg, cash: start.cash, pl: 0 };
    const keep = [S.buys, S.sells], out = [];
    try {
      steps.forEach(step => {
        const before = Object.assign({}, st);
        if (step.side === 'buy') {
          S.buys = clonePlanList(step.tranches);
          const B = planBuys(st.avg, st.sh, st.cash, fee.buy / 100, S.feeInAvg, maxFrom(step.max, st.sh / 100));
          if (B.act.length) st = { sh: B.totSh, avg: B.newAvg, cash: isFinite(st.cash) ? B.cashAfter : NaN, pl: st.pl };
          out.push({ step, side: 'buy', R: B, before, after: Object.assign({}, st), lots: B.addSh / 100, value: B.used, pl: 0 });
        } else {
          S.sells = clonePlanList(step.tranches);
          const SP = planSells(st.sh, st.avg, st.cash, fee.sell / 100, maxFrom(step.max, Math.floor(st.sh / 100)), { net: fin(step.tgt && step.tgt.net), profit: fin(step.tgt && step.tgt.profit) });
          st = { sh: st.sh - SP.soldLots * 100, avg: st.avg, cash: isFinite(st.cash) ? st.cash + SP.net : NaN, pl: st.pl + SP.pl };
          out.push({ step, side: 'sell', R: SP, before, after: Object.assign({}, st), lots: SP.soldLots, value: SP.net, pl: SP.pl });
        }
      });
    } finally { S.buys = keep[0]; S.sells = keep[1]; }
    return { res: out, end: st };
  }

  // Σ All accounts: share every step's tranches out to the accounts by their holding at that point
  function perAccount(sim, comb) {
    const accs = accountsOf(comb);
    const A = accs.map(h => { const s0 = startOf(h), f = feeOf(h); return { h, name: h.section || h.ticker, sh: s0.sh, avg: s0.avg, bf: f.buy / 100, sf: f.sell / 100, pl: 0, flow: 0 }; });
    const steps = sim.res.map(r => {
      const rows = A.map(a => ({ lots: 0, value: 0, pl: 0, tr: [], before: { sh: a.sh, avg: a.avg } }));
      const held = A.map(a => Math.floor(a.sh / 100)), got = held.map(() => 0), left = held.slice();
      const weights = held.some(x => x > 0) ? held : held.map(() => 1);
      let cum = 0;
      r.R.act.forEach(tr => {
        cum += tr.lots;
        const target = r.side === 'buy' ? splitExact(cum, weights) : splitByHoldings(cum, held);
        target.forEach((v, i) => {
          let l = Math.max(0, v - got[i]); if (r.side === 'sell') l = Math.min(l, left[i]);
          got[i] += l; if (r.side === 'sell') left[i] -= l;
          if (l <= 0) return;
          const a = A[i], gross = tr.p * l * 100, row = rows[i];
          if (r.side === 'buy') {
            const fee = gross * a.bf;
            a.avg = (a.avg * a.sh + (S.feeInAvg ? gross + fee : gross)) / (a.sh + l * 100); a.sh += l * 100; a.flow -= gross + fee; row.value += gross + fee;
          } else {
            const net = gross * (1 - a.sf), pl = net - a.avg * l * 100;
            a.sh -= l * 100; a.flow += net; a.pl += pl; row.value += net; row.pl += pl;
          }
          row.lots += l; row.tr.push({ p: tr.p, lots: l });
        });
      });
      rows.forEach((row, i) => { row.after = { sh: A[i].sh, avg: A[i].avg }; });
      return rows;
    });
    return { accs: A, steps };
  }

  // the plan shown for the selected holding: own steps, or (linked account) its share of Σ's steps
  function context() {
    const h = curH(), comb = parentCombined(h), own = store() && S.stepsOwn[keyOf(h)];
    if (h && comb && !own && isExcluded(h)) {
      const steps = ownSteps(comb).map(s => ({ id: s.id, side: s.side, open: s.open, max: { v: '', mode: 'pct' }, tgt: { net: '', profit: '' }, tranches: [] }));
      return { h, comb, linked: true, excluded: true, steps, sim: simulate(steps, Object.assign(startOf(h), { cash: NaN }), feesOf(h)) };
    }
    if (h && comb && !own) {
      const cs = ownSteps(comb), csim = simulate(cs, startOf(comb), feeOf(comb)), pa = perAccount(csim, comb);
      const idx = accountsOf(comb).indexOf(h);
      const steps = cs.map((s, si) => ({ id: s.id, side: s.side, open: s.open, max: { v: '', mode: 'pct' }, tgt: { net: '', profit: '' },
        tranches: idx >= 0 ? pa.steps[si][idx].tr.map(x => ({ price: String(x.p), mode: 'lots', value: String(x.lots) })) : [] }));
      // cash is shared on Σ All accounts, so an account's own view does not track it
      return { h, comb, linked: true, steps, sim: simulate(steps, Object.assign(startOf(h), { cash: NaN }), feesOf(h)) };
    }
    const steps = ownSteps(h), sim = simulate(steps, startOf(h || {}), feesOf(h));
    return { h, comb, linked: false, steps, sim, pa: h && h.combined && allAccountsOf(h).length >= 2 && accountsOf(h).length ? perAccount(sim, h) : null };
  }

  /* ---------- view ---------- */
  const sideTxt = s => t(s === 'buy' ? 'BUY' : 'SELL');
  const sgn = v => (v > 0 ? '+' : '') + nf(v);
  const lotsTxt = sh => nf(sh / 100);
  let CTX = null;

  function render() {
    const view = $('stepsView'); if (!view || view.style.display === 'none') return;
    CTX = context();
    const { h, comb, linked, steps } = CTX;
    const st0 = startOf(h || {}), f = feesOf(h);
    $('stHolding').innerHTML = h
      ? `<b>${esc(h.ticker)}</b> · ${h.combined ? 'Σ ' + esc(t('All accounts ({n})', { n: h.accounts })) : esc(h.section || h.name || '')}`
      : `<b>${esc($('tk').value || t('Manual entry'))}</b>`;
    $('stStart').innerHTML = t('Start: <b>{l} lot</b> · avg <b>{a}</b> · fees {b}% / {s}%', { l: lotsTxt(st0.sh), a: nf(st0.avg, 2), b: nf(f.buy, 4), s: nf(f.sell, 4) });
    if (document.activeElement !== $('stCash')) $('stCash').value = $('cash').value;
    $('stLink').innerHTML = CTX.excluded
      ? `<div class="linkbox off">${t('This account is left out of the Σ All accounts plan, so it gets no tranches from it.')}<div class="row" style="margin-top:6px"><button class="btn small ghost" id="stInclude">➕ ${t('Include it in the Σ plan again')}</button></div></div>`
      : linked
      ? `<div class="linkbox">🔗 ${t('This account follows the Σ All accounts step plan with its share of every tranche. Change the steps on Σ All accounts.')}
         <div class="row" style="margin-top:6px"><button class="btn small ghost" id="stUnlink">✂ ${t('Unlink and plan this account on its own')}</button></div></div>`
      : comb ? `<div class="linkbox off">${t('This account has its own step plan.')}<div class="row" style="margin-top:6px"><button class="btn small ghost" id="stRelink">🔗 ${t('Link to Σ All accounts again')}</button></div></div>`
      : h && h.combined && allAccountsOf(h).length >= 2 ? `<div class="linkbox">🔗 ${t('Every step is shared out to the ticked accounts by their holding at that point; each account uses its own fees and average. Untick an account to leave it out.')}${inclusionHtml(h)}</div>` : '';
    const inc = $('stInclude'); if (inc) inc.onclick = () => setIncluded(keyOf(h), true);
    const ul = $('stUnlink'); if (ul) ul.onclick = () => { S.stepsOwn[keyOf(h)] = true; store()[keyOf(h)] = CTX.steps.map(s => JSON.parse(JSON.stringify(s))); save(); render(); };
    const rl = $('stRelink'); if (rl) rl.onclick = () => { if (!confirm(t('Link this account to Σ All accounts again? Its own step plan is replaced by its share of the Σ steps.'))) return; delete S.stepsOwn[keyOf(h)]; save(); render(); };

    $('stList').innerHTML = steps.map((s, si) => stepHtml(s, si, steps.length, linked)).join('');
    $('stAddRow').style.display = linked ? 'none' : '';
    bind();
    update();
  }

  function stepHtml(s, si, n, linked) {
    const modes = s.side === 'buy' ? BUY_MODES : SELL_MODES, dis = linked ? 'disabled' : '';
    const head = `<div class="st-head">
        <button class="st-tog" data-tog="${si}" aria-label="${esc(t('Show or hide'))}">${s.open ? '▾' : '▸'}</button>
        <span class="rl-side rl-${s.side}">${esc(t('Step {n}', { n: si + 1 }))} · ${esc(sideTxt(s.side))}</span>
        <span class="st-sum" id="stSum${si}"></span>
        ${linked ? '' : `<span class="st-tools">
          <button class="btn small ghost" data-up="${si}" ${si === 0 ? 'disabled' : ''} title="${esc(t('Move up'))}">↑</button>
          <button class="btn small ghost" data-down="${si}" ${si === n - 1 ? 'disabled' : ''} title="${esc(t('Move down'))}">↓</button>
          <button class="btn small ghost" data-dup="${si}" title="${esc(t('Duplicate'))}">⧉</button>
          <button class="btn small ghost" data-delstep="${si}" ${n === 1 ? 'disabled' : ''} title="${esc(t('Remove step'))}">✕</button></span>`}
      </div>`;
    if (!s.open) return `<section class="card st-card st-${s.side}">${head}</section>`;
    const maxF = `<div><label>${t(s.side === 'buy' ? 'Maximum lots to buy' : 'Maximum lots to sell')}</label>
        <div class="row" style="gap:6px;flex-wrap:nowrap"><input type="number" inputmode="decimal" step="any" style="flex:1;min-width:80px" data-smax="${si}" value="${esc(s.max.v)}" placeholder="${esc(t('no limit'))}" ${dis}>
        <select data-smaxmode="${si}" style="width:auto" ${dis}><option value="pct" ${s.max.mode !== 'lots' ? 'selected' : ''}>${t('% of position')}</option><option value="lots" ${s.max.mode === 'lots' ? 'selected' : ''}>${t('Lots')}</option></select></div></div>`;
    const tgtF = s.side === 'sell' ? `<div><label>${t('Target net proceeds (Rp)')}</label><input type="number" inputmode="decimal" step="any" data-stgt="${si}" data-tk="net" value="${esc(s.tgt.net)}" placeholder="${esc(t('optional'))}" ${dis}></div>
        <div><label>${t('Target profit (Rp)')}</label><input type="number" inputmode="decimal" step="any" data-stgt="${si}" data-tk="profit" value="${esc(s.tgt.profit)}" placeholder="${esc(t('optional'))}" ${dis}></div>` : '';
    const rows = s.tranches.map((tr, i) => `
      <div class="buy">
        <div><label>${t(s.side === 'buy' ? 'Buy price #{n}' : 'Sell price #{n}', { n: i + 1 })}</label><input type="number" inputmode="decimal" step="any" data-s="${si}" data-i="${i}" data-k="price" value="${esc(tr.price)}" ${dis}></div>
        <div><label>${t('Size by')}</label><select data-s="${si}" data-i="${i}" data-k="mode" ${dis}>${modes.map(([v, l]) => `<option value="${v}" ${tr.mode === v ? 'selected' : ''}>${t(l)}</option>`).join('')}</select></div>
        <div><label>${modeLabel(s.side, tr.mode)}</label>${isLeft(tr.mode) ? `<input type="text" disabled value="${t('auto')}" style="opacity:.6">` : `<input type="number" inputmode="decimal" step="any" data-s="${si}" data-i="${i}" data-k="value" value="${esc(tr.value)}" ${dis}>`}</div>
        <button class="btn x" data-s="${si}" data-deltr="${i}" ${linked || s.tranches.length === 1 ? 'disabled style="opacity:.35"' : ''} title="${esc(t('Remove'))}">✕</button>
      </div><div class="tinfo" id="stInfo${si}_${i}"></div>`).join('');
    return `<section class="card st-card st-${s.side}">${head}
      <div class="fields" style="margin-top:8px">${maxF}${tgtF}</div>
      ${rows}
      ${linked ? '' : `<div class="row" style="margin-top:8px">
        <button class="btn small" data-addtr="${si}">+ ${t('Add tranche')}</button>
        <button class="btn small ghost" data-close="${si}">${t('Use close price')}</button>
        <button class="btn small ghost" data-stob="${si}">📷 ${t('From order book')}</button></div>`}
      <div class="st-res" id="stRes${si}"></div>
      <div id="stAcc${si}"></div>
    </section>`;
  }

  // recompute and refresh numbers only (inputs keep focus while typing)
  function update() {
    if (!CTX) return;
    const view = $('stepsView'); if (!view || view.style.display === 'none') return;
    const ownList = CTX.linked ? null : ownSteps(CTX.h);
    if (!CTX.linked) { CTX.steps = ownList; CTX.sim = simulate(ownList, startOf(CTX.h || {}), feesOf(CTX.h)); CTX.pa = CTX.h && CTX.h.combined && allAccountsOf(CTX.h).length >= 2 && accountsOf(CTX.h).length ? perAccount(CTX.sim, CTX.h) : null; }
    const { sim, pa } = CTX;
    sim.res.forEach((r, si) => {
      const b = r.before, a = r.after, buy = r.side === 'buy';
      const sum = $('stSum' + si);
      if (sum) sum.innerHTML = r.lots ? (buy ? t('{l} lot · cash used {c}', { l: nf(r.lots), c: nf(r.value) }) : t('{l} lot · net {c} · P/L <b class="{k}">{p}</b>', { l: nf(r.lots), c: nf(r.value), k: r.pl >= 0 ? 'good' : 'bad', p: sgn(r.pl) })) : `<span class="hint">${t('no lots yet')}</span>`;
      r.R.rows.forEach(x => {
        const el = $(`stInfo${si}_${x.i}`); if (!el) return;
        if (x.skip) { el.innerHTML = x.note ? `<span class="warnc">${esc(x.note)}</span>` : ''; return; }
        el.innerHTML = buy
          ? `→ <b>${nf(x.lots)} lot</b> · ${t('cash used')} <b>${nf(x.cashUsed)}</b> · ${t('avg after')} <b>${nf(x.avgAfter, 2)}</b>` + (x.note ? ` · <span class="${x.capped ? 'warnc' : 'hint'}">${esc(x.note)}</span>` : '') + (isValidTick(x.p) ? '' : ` · <span class="warnc">⚠ ${esc(t('not a valid tick price'))}</span>`)
          : `→ <b>${nf(x.lots)} lot</b> · ${t('net proceeds')} <b>${nf(x.net)}</b> · P/L <b class="${x.pl >= 0 ? 'good' : 'bad'}">${sgn(x.pl)}</b>` + (x.note ? ` · <span class="${x.capped ? 'warnc' : 'hint'}">${esc(x.note)}</span>` : '') + (isValidTick(x.p) ? '' : ` · <span class="warnc">⚠ ${esc(t('not a valid tick price'))}</span>`);
      });
      const res = $('stRes' + si);
      if (res) res.innerHTML = `<div class="rl-stats">
          <div class="rl-stat"><div class="k">${t('Lots')}</div><div class="v">${lotsTxt(b.sh)} → ${lotsTxt(a.sh)}</div></div>
          <div class="rl-stat"><div class="k">${t('Average price')}</div><div class="v">${nf(b.avg, 2)} → ${nf(a.avg, 2)}</div></div>
          <div class="rl-stat"><div class="k">${t('Cash')}</div><div class="v ${isFinite(a.cash) && a.cash < 0 ? 'bad' : ''}">${isFinite(a.cash) ? nf(b.cash) + ' → ' + nf(a.cash) : '–'}</div>${isFinite(a.cash) && a.cash < 0 ? `<div class="s bad">${t('Not enough cash')}</div>` : ''}</div>
          ${buy ? '' : `<div class="rl-stat"><div class="k">${t('Realized P/L')}</div><div class="v ${r.pl >= 0 ? 'good' : 'bad'}">${sgn(r.pl)}</div></div>`}
        </div>`;
      const acc = $('stAcc' + si);
      if (acc) acc.innerHTML = pa ? `<div class="tscroll"><table><thead><tr><th>${t('Account')}</th><th>${t('Lots')}</th><th>${t(buy ? 'Cash used' : 'Net proceeds')}</th>${buy ? '' : `<th>P/L</th>`}<th>${t('Lots after')}</th><th>${t('Avg after')}</th></tr></thead><tbody>` +
          pa.accs.map((ac, i) => { const x = pa.steps[si][i]; return `<tr><td>${esc(ac.name)}</td><td><b>${nf(x.lots)}</b></td><td>${nf(x.value)}</td>${buy ? '' : `<td class="${x.pl >= 0 ? 'good' : 'bad'}">${sgn(x.pl)}</td>`}<td>${lotsTxt(x.after.sh)}</td><td>${nf(x.after.avg, 2)}</td></tr>`; }).join('') +
          `</tbody></table></div>` : '';
    });
    const e = sim.end, s0 = startOf(CTX.h || {});
    const bought = sim.res.filter(r => r.side === 'buy').reduce((a, r) => a + r.lots, 0), sold = sim.res.filter(r => r.side === 'sell').reduce((a, r) => a + r.lots, 0);
    $('stEnd').innerHTML = `<div class="rl-stats">
        <div class="rl-stat"><div class="k">${t('Lots at the end')}</div><div class="v">${lotsTxt(e.sh)}</div><div class="s">${t('from {a} · +{b} bought · −{c} sold', { a: lotsTxt(s0.sh), b: nf(bought), c: nf(sold) })}</div></div>
        <div class="rl-stat"><div class="k">${t('Average price at the end')}</div><div class="v">${nf(e.avg, 2)}</div><div class="s">${t('from {a}', { a: nf(s0.avg, 2) })}</div></div>
        <div class="rl-stat"><div class="k">${t('Cash at the end')}</div><div class="v ${isFinite(e.cash) && e.cash < 0 ? 'bad' : ''}">${isFinite(e.cash) ? nf(e.cash) : '–'}</div><div class="s">${CTX.linked ? t('cash is tracked on Σ All accounts') : isFinite(s0.cash) ? t('from {a}', { a: nf(s0.cash) }) : t('enter cash above')}</div></div>
        <div class="rl-stat"><div class="k">${t('Realized P/L')}</div><div class="v ${e.pl >= 0 ? 'good' : 'bad'}">${sgn(e.pl)}</div></div>
      </div>`;
    save();
  }

  function bind() {
    const box = $('stList'), steps = () => ownSteps(CTX.h);
    const step = el => steps()[+el.dataset.s];
    box.querySelectorAll('input[data-k]').forEach(el => el.oninput = () => { step(el).tranches[+el.dataset.i][el.dataset.k] = el.value; update(); });
    box.querySelectorAll('select[data-k]').forEach(el => el.onchange = () => { const tr = step(el).tranches[+el.dataset.i]; tr.mode = el.value; tr.value = ''; render(); });
    box.querySelectorAll('[data-deltr]').forEach(el => el.onclick = () => { step(el).tranches.splice(+el.dataset.deltr, 1); render(); });
    box.querySelectorAll('[data-addtr]').forEach(el => el.onclick = () => { const s = steps()[+el.dataset.addtr], last = s.tranches[s.tranches.length - 1]; s.tranches.push({ price: '', mode: last ? last.mode : (s.side === 'buy' ? 'lots' : 'pct'), value: '' }); render(); });
    box.querySelectorAll('[data-close]').forEach(el => el.onclick = () => { const c = num($('close')); if (!isFinite(c)) return; const s = steps()[+el.dataset.close]; const e2 = s.tranches.find(x => x.price === '') || s.tranches[s.tranches.length - 1]; e2.price = String(c); render(); });
    box.querySelectorAll('[data-smax]').forEach(el => el.oninput = () => { steps()[+el.dataset.smax].max.v = el.value; update(); });
    box.querySelectorAll('[data-smaxmode]').forEach(el => el.onchange = () => { steps()[+el.dataset.smaxmode].max.mode = el.value; update(); });
    box.querySelectorAll('[data-stgt]').forEach(el => el.oninput = () => { steps()[+el.dataset.stgt].tgt[el.dataset.tk] = el.value; update(); });
    box.querySelectorAll('[data-tog]').forEach(el => el.onclick = () => { const s = (CTX.linked ? ownSteps(CTX.comb) : steps())[+el.dataset.tog]; if (s) s.open = !s.open; render(); });
    box.querySelectorAll('[data-up]').forEach(el => el.onclick = () => { const l = steps(), i = +el.dataset.up; [l[i - 1], l[i]] = [l[i], l[i - 1]]; render(); });
    box.querySelectorAll('[data-down]').forEach(el => el.onclick = () => { const l = steps(), i = +el.dataset.down; [l[i + 1], l[i]] = [l[i], l[i + 1]]; render(); });
    box.querySelectorAll('[data-dup]').forEach(el => el.onclick = () => { const l = steps(), i = +el.dataset.dup, c = JSON.parse(JSON.stringify(l[i])); c.id = rid(); l.splice(i + 1, 0, c); render(); });
    box.querySelectorAll('[data-delstep]').forEach(el => el.onclick = () => { const l = steps(), i = +el.dataset.delstep; if (l.length > 1 && confirm(t('Remove step {n}?', { n: i + 1 }))) { l.splice(i, 1); render(); } });
    box.querySelectorAll('[data-stob]').forEach(el => el.onclick = () => {
      const s = steps()[+el.dataset.stob];
      OB.plan = s.side;
      OB.onApply = (add, replace) => { const keep = replace ? [] : s.tranches.filter(x => parseFloat(x.price) > 0); s.tranches = keep.concat(add); if (!s.tranches.length) s.tranches = newStep(s.side).tranches; s.open = true; render(); };
      $('obFile').value = ''; $('obFile').click();
    });
  }

  /* ---------- Realized ---------- */
  function track() {
    if (!CTX) return;
    const h = CTX.h, tk = (h && h.ticker) || $('tk').value || '?';
    const rows = [];
    const date = new Date().toISOString().slice(0, 10);
    const push = (acct, owner, si, r, tr, avgBefore, held, fee) => rows.push({ side: r.side, acct, owner, price: tr.p, plan: tr.lots, step: t('Step {n}', { n: si + 1 }),
      avg: avgBefore, held, fee, date });
    if (CTX.pa) {
      CTX.sim.res.forEach((r, si) => CTX.pa.accs.forEach((a, i) => { const x = CTX.pa.steps[si][i];
        x.tr.forEach(tr => push(a.name, a.h.owner || '', si, r, tr, x.before.avg, x.before.sh, r.side === 'buy' ? a.bf : a.sf)); }));
    } else {
      const f = feesOf(h), acct = h && !h.combined ? (h.section || '') : '';
      CTX.sim.res.forEach((r, si) => r.R.act.forEach(tr => push(acct, h && h.owner || '', si, r, tr, r.before.avg, r.before.sh, (r.side === 'buy' ? f.buy : f.sell) / 100)));
    }
    if (!rows.length) { $('stStatus').innerHTML = `<span class="warnc">${esc(t('The steps have no tranches with lots yet.'))}</span>`; return; }
    const n = Realized.addRows(rows, tk);
    $('stStatus').innerHTML = `<span class="good">${esc(t('{a} tranche(s) added and {u} updated in Realized for {t}.', { a: n.added, u: n.updated, t: tk }))}</span> <a href="#" id="stGoReal">${esc(t('Open Realized →'))}</a>`;
    $('stGoReal').onclick = ev => { ev.preventDefault(); Realized.showTab('real'); };
  }

  /* ---------- Excel ---------- */
  // One sheet: start position, then each step's tranches with the running position as formulas.
  function stepsSheet(wb, name, title, start, fee, res) {
    const ws = xlSheet(wb, name, title, 15);
    const BUY = t('Buy'), SELL = t('Sell');
    const cols = [{ h: 'Step', w: 16 }, { h: 'Side', w: 7 }, { h: '#', w: 5 }, { h: 'Price', w: 11, f: XL.dec2 }, { h: 'Size by', w: 24 }, { h: 'Lots', w: 10, f: XL.int },
      { h: 'Shares', w: 11, f: XL.int }, { h: 'Gross value', w: 15, f: XL.int }, { h: 'Fee', w: 8, f: XL.pct }, { h: 'Fee (Rp)', w: 11, f: XL.int },
      { h: 'Cash flow', w: 15, f: XL.plInt }, { h: 'Lots after', w: 12, f: XL.int }, { h: 'Avg price after', w: 13, f: XL.dec2 }, { h: 'Realized P/L', w: 14, f: XL.plInt }, { h: 'Cash after', w: 15, f: XL.int }];
    const hr = ws.getRow(4);
    cols.forEach((c, i) => { const cell = hr.getCell(i + 1); cell.value = t(c.h); cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: XL.green } }; cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; ws.getColumn(i + 1).width = c.w; });
    hr.height = 30;
    const blue = { color: { argb: 'FF1D4ED8' } }, fillRow = (R, argb, bold) => { for (let c = 1; c <= cols.length; c++) { const cell = ws.getCell(R, c); cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb } }; if (bold) cell.font = Object.assign({}, cell.font || {}, { bold: true }); } };
    let R = 5;
    ws.getCell(R, 1).value = t('Start');
    xlSet(ws.getCell(R, 12), start.sh / 100, XL.int); ws.getCell(R, 12).font = blue;
    xlSet(ws.getCell(R, 13), start.avg, XL.dec2); ws.getCell(R, 13).font = blue;
    xlSet(ws.getCell(R, 15), isFinite(start.cash) ? start.cash : 0, XL.int); ws.getCell(R, 15).font = blue;
    xlSet(ws.getCell(R, 14), 0, XL.plInt);
    fillRow(R, XL.grey, true);
    let prev = R; R++;
    const subs = [];
    res.forEach((r, si) => {
      const head = ws.getCell(R, 1); head.value = `${t('Step {n}', { n: si + 1 })} · ${r.side === 'buy' ? BUY : SELL}`;
      fillRow(R, r.side === 'buy' ? 'FFD1FAE5' : 'FFFEE2E2', true); R++;
      const first = R;
      r.R.act.forEach(x => {
        const sideV = r.side === 'buy' ? BUY : SELL, p = `L${prev}`, m = `M${prev}`;
        ws.getCell(R, 1).value = t('Step {n}', { n: si + 1 }); ws.getCell(R, 2).value = sideV; ws.getCell(R, 3).value = x.i + 1;
        xlSet(ws.getCell(R, 4), x.p, XL.dec2); ws.getCell(R, 4).font = blue;
        ws.getCell(R, 5).value = modeLabel(r.side, x.mode);
        xlSet(ws.getCell(R, 6), x.lots, XL.int); ws.getCell(R, 6).font = blue;
        xlSet(ws.getCell(R, 7), F(`F${R}*100`, x.shs), XL.int);
        xlSet(ws.getCell(R, 8), F(`D${R}*G${R}`, x.gross), XL.int);
        xlSet(ws.getCell(R, 9), r.side === 'buy' ? fee.buy / 100 : fee.sell / 100, XL.pct); ws.getCell(R, 9).font = blue;
        xlSet(ws.getCell(R, 10), F(`H${R}*I${R}`, x.fee), XL.int);
        const flow = r.side === 'buy' ? -(x.gross + x.fee) : x.gross - x.fee;
        xlSet(ws.getCell(R, 11), F(`IF(B${R}="${BUY}",-(H${R}+J${R}),H${R}-J${R})`, flow), XL.plInt);
        xlSet(ws.getCell(R, 12), F(`${p}+IF(B${R}="${BUY}",F${R},-F${R})`, NaN), XL.int);
        xlSet(ws.getCell(R, 13), F(`IF(B${R}="${BUY}",(${m}*${p}*100+H${R}${S.feeInAvg ? `+J${R}` : ''})/(L${R}*100),${m})`, NaN), XL.dec2);
        xlSet(ws.getCell(R, 14), F(`IF(B${R}="${SELL}",H${R}-J${R}-${m}*G${R},0)`, r.side === 'sell' ? x.pl : 0), XL.plInt);
        xlSet(ws.getCell(R, 15), F(`O${prev}+K${R}`, NaN), XL.int);
        prev = R; R++;
      });
      const last = R - 1, has = r.R.act.length > 0;
      ws.getCell(R, 1).value = t('Subtotal {a}', { a: t('Step {n}', { n: si + 1 }) });
      if (has) {
        xlSet(ws.getCell(R, 6), F(`SUM(F${first}:F${last})`, r.lots), XL.int); xlSet(ws.getCell(R, 7), F(`SUM(G${first}:G${last})`, r.lots * 100), XL.int);
        xlSet(ws.getCell(R, 8), F(`SUM(H${first}:H${last})`, NaN), XL.int); xlSet(ws.getCell(R, 10), F(`SUM(J${first}:J${last})`, NaN), XL.int);
        xlSet(ws.getCell(R, 11), F(`SUM(K${first}:K${last})`, NaN), XL.plInt); xlSet(ws.getCell(R, 14), F(`SUM(N${first}:N${last})`, r.pl), XL.plInt);
      }
      xlSet(ws.getCell(R, 12), F(`L${prev}`, r.after.sh / 100), XL.int); xlSet(ws.getCell(R, 13), F(`M${prev}`, r.after.avg), XL.dec2); xlSet(ws.getCell(R, 15), F(`O${prev}`, NaN), XL.int);
      fillRow(R, XL.greenLight, true); subs.push(R); R++;
    });
    ws.getCell(R, 1).value = t('Total');
    const sumSubs = c => subs.length ? subs.map(x => c + x).join('+') : '0';
    xlSet(ws.getCell(R, 11), F(sumSubs('K'), NaN), XL.plInt); xlSet(ws.getCell(R, 14), F(sumSubs('N'), NaN), XL.plInt);
    xlSet(ws.getCell(R, 12), F(`L${prev}`, NaN), XL.int); xlSet(ws.getCell(R, 13), F(`M${prev}`, NaN), XL.dec2); xlSet(ws.getCell(R, 15), F(`O${prev}`, NaN), XL.int);
    fillRow(R, 'FFA7F3D0', true);
    for (let c = 1; c <= cols.length; c++) ws.getCell(R, c).border = { top: { style: 'medium', color: { argb: XL.green } }, bottom: { style: 'double', color: { argb: XL.green } } };
    ws.views = [{ state: 'frozen', ySplit: 4, showGridLines: false }];
    return ws;
  }
  async function exportXlsx() {
    if (!CTX) return;
    const st = $('stStatus'); st.textContent = t('Building workbook…');
    try {
      const ExcelJS = await loadExcel();
      const wb = new ExcelJS.Workbook(); wb.creator = 'Average Price Planner'; wb.created = new Date();
      const h = CTX.h, tk = (h && h.ticker) || $('tk').value || 'STOCK';
      const label = h ? (h.combined ? 'Σ ' + t('All accounts ({n})', { n: h.accounts }) : (h.section || h.name || '')) : '';
      stepsSheet(wb, t('Steps'), `${t('Multi-step plan')} · ${tk}${label ? ' · ' + label : ''}`, startOf(h || {}), feesOf(h), CTX.sim.res);
      if (CTX.pa) {
        const used = new Set([t('Steps').toLowerCase()]);
        CTX.pa.accs.forEach((a, i) => {
          const steps = CTX.steps.map((s, si) => ({ id: s.id, side: s.side, max: { v: '', mode: 'pct' }, tgt: { net: '', profit: '' },
            tranches: CTX.pa.steps[si][i].tr.map(x => ({ price: String(x.p), mode: 'lots', value: String(x.lots) })) }));
          const sim = simulate(steps, Object.assign(startOf(a.h), { cash: NaN }), feeOf(a.h));
          let n = `${t('Steps')} - ${a.name}`.replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31).trim(), k = 2;
          while (used.has(n.toLowerCase())) n = `${n.slice(0, 28)} ${k++}`; used.add(n.toLowerCase());
          stepsSheet(wb, n, `${t('Multi-step plan')} · ${tk} · ${a.name}`, Object.assign(startOf(a.h), { cash: NaN }), feeOf(a.h), sim.res);
        });
      }
      const buf = await wb.xlsx.writeBuffer();
      const name = `AVG Steps ${tk.replace(/[^A-Z0-9]/gi, '') || 'STOCK'} ${new Date().toISOString().slice(0, 10)}.xlsx`;
      const file = new File([buf], name, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(file), a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
      st.innerHTML = t('Saved <b>{f}</b> to your Downloads.', { f: esc(name) });
    } catch (e) { console.error(e); st.innerHTML = `<span class="bad">${esc(t('Export failed:'))}</span> ` + esc(e && e.message || e); }
  }

  /* ---------- wiring ---------- */
  $('stAddBuy').onclick = () => { ownSteps(curH()).push(newStep('buy')); render(); };
  $('stAddSell').onclick = () => { ownSteps(curH()).push(newStep('sell')); render(); };
  $('stExport').onclick = exportXlsx;
  $('stTrack').onclick = track;
  $('stCash').oninput = () => { $('cash').value = $('stCash').value; $('cash').dispatchEvent(new Event('input')); update(); };
  $('stCollapse').onclick = () => { if (CTX && !CTX.linked) { const l = ownSteps(CTX.h), open = l.some(s => s.open); l.forEach(s => s.open = !open); render(); } };
  window.addEventListener('holdingchange', render);
  window.addEventListener('avgview', e => { if (e.detail === 'steps') render(); });
  window.Steps = { render, update, simulate, context };
  // open the view the app was last on (Realized remembers it)
  if (window.Realized) Realized.showTab(window.__startTab || 'plan');
})();
