/* Appearance: themes, colours, fonts, sizes. Stored on this device only (localStorage "avgTheme").
 * Party mode cycles colours slowly (one full cycle ≈ 30 s) and never flashes: animation stays far
 * below the 3-flashes-per-second limit used in photosensitive-epilepsy guidelines (WCAG 2.3.1). */
(function () {
  'use strict';
  const KEYS = ['bg', 'card', 'card2', 'line', 'text', 'muted', 'accent', 'good', 'bad', 'warn', 'input', 'sunken'];
  const PRESETS = {
    midnight: { name: 'Midnight', c: { bg: '#0b1220', card: '#111a2e', card2: '#16223b', line: '#24324f', text: '#e6edf7', muted: '#8fa0bd', accent: '#10b981', good: '#22c55e', bad: '#ef4444', warn: '#f59e0b', input: '#0a1324', sunken: '#0d1628' } },
    light: { name: 'Light', c: { bg: '#f3f5f9', card: '#ffffff', card2: '#eef1f6', line: '#d5dbe6', text: '#111827', muted: '#5b6678', accent: '#059669', good: '#15803d', bad: '#dc2626', warn: '#b45309', input: '#f8fafc', sunken: '#f5f7fb' } },
    amoled: { name: 'AMOLED black', c: { bg: '#000000', card: '#0a0a0a', card2: '#141414', line: '#262626', text: '#f5f5f5', muted: '#9ca3af', accent: '#22d3ee', good: '#4ade80', bad: '#f87171', warn: '#fbbf24', input: '#050505', sunken: '#0d0d0d' } },
    ocean: { name: 'Ocean', c: { bg: '#071a2b', card: '#0c2539', card2: '#113049', line: '#1d4463', text: '#e3f2fd', muted: '#88a9c3', accent: '#38bdf8', good: '#34d399', bad: '#fb7185', warn: '#fcd34d', input: '#06192a', sunken: '#0a2133' } },
    forest: { name: 'Forest', c: { bg: '#0d1a12', card: '#13251a', card2: '#1a3023', line: '#2a4734', text: '#e7f3ea', muted: '#93b19c', accent: '#84cc16', good: '#4ade80', bad: '#f87171', warn: '#facc15', input: '#0b1810', sunken: '#102016' } },
    sunset: { name: 'Sunset', c: { bg: '#1c0f1a', card: '#2a1526', card2: '#341b2f', line: '#4d2a46', text: '#fdeef4', muted: '#c59ab5', accent: '#fb923c', good: '#4ade80', bad: '#f43f5e', warn: '#facc15', input: '#190c17', sunken: '#22111f' } },
    nord: { name: 'Nord', c: { bg: '#2e3440', card: '#3b4252', card2: '#434c5e', line: '#4c566a', text: '#eceff4', muted: '#a3adbf', accent: '#88c0d0', good: '#a3be8c', bad: '#bf616a', warn: '#ebcb8b', input: '#2b303b', sunken: '#353b48' } },
    vampire: { name: 'Vampire', c: { bg: '#1e1f29', card: '#282a36', card2: '#313443', line: '#44475a', text: '#f8f8f2', muted: '#a4a8c4', accent: '#bd93f9', good: '#50fa7b', bad: '#ff5555', warn: '#f1fa8c', input: '#1b1c24', sunken: '#23242f' } },
    solarDark: { name: 'Solar dark', c: { bg: '#002b36', card: '#073642', card2: '#0b4150', line: '#1d5866', text: '#eee8d5', muted: '#93a1a1', accent: '#2aa198', good: '#859900', bad: '#dc322f', warn: '#b58900', input: '#00252f', sunken: '#04303c' } },
    solarLight: { name: 'Solar light', c: { bg: '#fdf6e3', card: '#fffbef', card2: '#f5eedb', line: '#e4dcc4', text: '#073642', muted: '#657b83', accent: '#268bd2', good: '#859900', bad: '#dc322f', warn: '#b58900', input: '#fffdf6', sunken: '#faf3df' } },
    amber: { name: 'Terminal amber', c: { bg: '#0a0700', card: '#120d02', card2: '#1a1304', line: '#3a2a07', text: '#ffb000', muted: '#b07a00', accent: '#ff9900', good: '#ffd24d', bad: '#ff5a36', warn: '#ffcc00', input: '#080500', sunken: '#0f0a01' }, font: 'mono' },
    sakura: { name: 'Sakura', c: { bg: '#fff5f8', card: '#ffffff', card2: '#ffe8ef', line: '#f5cbd8', text: '#4a2333', muted: '#9a6b7d', accent: '#e8558a', good: '#16a34a', bad: '#dc2626', warn: '#c2410c', input: '#fffafc', sunken: '#fff0f4' }, font: 'rounded' },
    contrast: { name: 'High contrast', c: { bg: '#000000', card: '#000000', card2: '#1a1a1a', line: '#ffffff', text: '#ffffff', muted: '#e0e0e0', accent: '#ffff00', good: '#00ff66', bad: '#ff4d4d', warn: '#ffcc00', input: '#000000', sunken: '#0d0d0d' } },
    chaos: { name: 'Chaos 🌀', c: { bg: '#0d0221', card: '#1b0a3a', card2: '#2b1060', line: '#ff2bd6', text: '#fffbe6', muted: '#ffd6f5', accent: '#00f0ff', good: '#39ff14', bad: '#ff3864', warn: '#ffe600', input: '#120530', sunken: '#170838' }, font: 'comic', cards: 'glass', chaos: true },
    party: { name: 'Party 🎉', c: { bg: '#12002b', card: '#1d0640', card2: '#2a0b5c', line: '#5b21b6', text: '#fdf4ff', muted: '#d8b4fe', accent: '#ff3ec8', good: '#39ff88', bad: '#ff4d6d', warn: '#ffe14d', input: '#14002e', sunken: '#1a0538' }, font: 'comic', cards: 'glass', party: true }
  };
  const FONTS = {
    system: 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif',
    rounded: 'ui-rounded,"SF Pro Rounded","Nunito","Varela Round",system-ui,sans-serif',
    serif: 'Georgia,"Noto Serif","Times New Roman",serif',
    mono: 'ui-monospace,"Cascadia Mono","Roboto Mono",Consolas,monospace',
    condensed: '"Roboto Condensed","Arial Narrow","Helvetica Neue",sans-serif-condensed,sans-serif',
    comic: '"Comic Neue","Comic Sans MS","Chalkboard SE","Segoe Print",cursive,sans-serif'
  };
  const DEFAULT = { preset: 'midnight', colors: {}, font: 'system', fs: 15, radius: 14, density: 'normal', cards: 'bordered', bg: 'solid', boldNum: false, hideHints: false, noMotion: false, chaosLevel: 2 };
  let T;
  try { T = Object.assign({}, DEFAULT, JSON.parse(localStorage.getItem('avgTheme') || '{}')); } catch (e) { T = Object.assign({}, DEFAULT); }
  const saveT = () => { try { localStorage.setItem('avgTheme', JSON.stringify(T)); } catch (e) {} };
  const root = document.documentElement;
  const tr = k => (typeof t === 'function' ? t(k) : k);

  // readable text colour on top of the accent
  function onColor(hex) {
    const n = parseInt(hex.slice(1), 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
    const L = [r, g, b].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
    return 0.2126 * L[0] + 0.7152 * L[1] + 0.0722 * L[2] > 0.35 ? '#0b0f14' : '#ffffff';
  }
  const colors = () => Object.assign({}, PRESETS[T.preset] ? PRESETS[T.preset].c : PRESETS.midnight.c, T.colors);

  /* ---------- Chaos mode ----------
   * Colours of small elements (borders, badges, accent) change at most 2× per second — under the
   * 3-flashes-per-second limit of WCAG 2.3.1 — and the background never flashes. Everything else is
   * movement: wobbling cards, shaking numbers, rainbow headings, shuffling fonts and confetti. */
  const NEON = ['#ff2bd6', '#00f0ff', '#39ff14', '#ffe600', '#ff7a00', '#b026ff', '#00ffa3', '#ff3864'];
  const FONT_POOL = ['comic', 'mono', 'serif', 'rounded', 'condensed', 'system'];
  const CHAOS_MS = 500;                      // fixed: 2 changes per second, never faster
  let chaosTimer = 0, confettiTimer = 0;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function chaosTick() {
    const lvl = T.chaosLevel || 2;
    root.style.setProperty('--accent', pick(NEON));
    root.style.setProperty('--warn', pick(NEON));
    root.style.setProperty('--line', pick(NEON));
    document.querySelectorAll('.card').forEach(c => {
      c.style.borderColor = pick(NEON);
      c.style.setProperty('--wob', ((Math.random() * 2 - 1) * lvl * 0.6).toFixed(2) + 'deg');
      if (lvl >= 3) c.style.fontFamily = FONTS[pick(FONT_POOL)];
    });
    if (lvl >= 2) document.querySelectorAll('h2').forEach(h => { h.style.letterSpacing = (Math.random() * 3).toFixed(1) + 'px'; });
  }
  function confetti() {
    const lvl = T.chaosLevel || 2, n = [0, 3, 6, 10][lvl];
    for (let i = 0; i < n; i++) {
      const el = document.createElement('div');
      el.className = 'confetti'; el.textContent = pick(['🎉', '✨', '💸', '📈', '📉', '🚀', '🌀', '💎', '🔥']);
      el.style.left = (Math.random() * 100) + 'vw'; el.style.animationDuration = (4 + Math.random() * 4) + 's';
      el.style.fontSize = (14 + Math.random() * 18) + 'px';
      document.body.appendChild(el); setTimeout(() => el.remove(), 9000);
    }
  }
  function stopChaos() {
    clearInterval(chaosTimer); clearInterval(confettiTimer); chaosTimer = confettiTimer = 0;
    document.querySelectorAll('.card').forEach(c => { c.style.borderColor = ''; c.style.removeProperty('--wob'); c.style.fontFamily = ''; });
    document.querySelectorAll('h2').forEach(h => { h.style.letterSpacing = ''; });
    document.querySelectorAll('.confetti').forEach(e => e.remove());
  }

  let partyRaf = 0;
  function apply() {
    const c = colors();
    KEYS.forEach(k => root.style.setProperty('--' + k, c[k]));
    root.style.setProperty('--onAccent', onColor(c.accent));
    root.style.setProperty('--fs', T.fs + 'px');
    root.style.setProperty('--radius', T.radius + 'px');
    root.style.setProperty('--font', FONTS[T.font] || FONTS.system);
    root.style.setProperty('--pad', { compact: '10px', normal: '14px', roomy: '20px' }[T.density] || '14px');
    root.style.setProperty('--gap', { compact: '10px', normal: '14px', roomy: '20px' }[T.density] || '14px');
    const dotCol = `color-mix(in srgb, ${c.text} 9%, transparent)`;
    root.style.setProperty('--bgimg', {
      solid: 'none',
      gradient: `radial-gradient(1200px 600px at 10% -10%, color-mix(in srgb, ${c.accent} 18%, transparent), transparent), radial-gradient(900px 500px at 110% 10%, color-mix(in srgb, ${c.accent} 10%, transparent), transparent)`,
      dots: `radial-gradient(${dotCol} 1px, transparent 1.5px)`,
      grid: `linear-gradient(${dotCol} 1px, transparent 1px), linear-gradient(90deg, ${dotCol} 1px, transparent 1px)`
    }[T.bg] || 'none');
    document.body && (document.body.style.backgroundSize = T.bg === 'dots' ? '18px 18px' : T.bg === 'grid' ? '28px 28px' : '');
    ['glass', 'flat', 'shadow'].forEach(x => root.classList.toggle(x, T.cards === x));
    root.classList.toggle('boldnum', !!T.boldNum);
    root.classList.toggle('nohints', !!T.hideHints);
    root.classList.toggle('nomotion', !!T.noMotion);
    const party = !!(PRESETS[T.preset] && PRESETS[T.preset].party) && !T.noMotion;
    root.classList.toggle('party', party);
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const chaos = !!(PRESETS[T.preset] && PRESETS[T.preset].chaos) && !T.noMotion && !reduce;
    root.classList.toggle('chaos', chaos);
    root.classList.toggle('chaos3', chaos && T.chaosLevel >= 3);
    stopChaos();
    if (chaos) { chaosTick(); chaosTimer = setInterval(chaosTick, CHAOS_MS); confettiTimer = setInterval(confetti, 2500); }
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', c.bg);
    cancelAnimationFrame(partyRaf);
    if (party && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      // smooth hue drift of the accent: 30 s per cycle, no brightness jumps → no flashing
      const t0 = performance.now();
      const step = now => {
        const h = ((now - t0) / 30000 * 360) % 360;
        root.style.setProperty('--accent', `hsl(${h.toFixed(1)} 95% 62%)`);
        root.style.setProperty('--good', `hsl(${((h + 120) % 360).toFixed(1)} 90% 60%)`);
        partyRaf = requestAnimationFrame(step);
      };
      partyRaf = requestAnimationFrame(step);
    }
  }
  apply();   // as early as possible, before the page is drawn

  /* ---------- the Appearance panel ---------- */
  const $ = id => document.getElementById(id);
  const COLOR_LABELS = { accent: 'Accent', bg: 'Background', card: 'Cards', card2: 'Buttons', line: 'Borders', text: 'Text', muted: 'Secondary text', good: 'Gain / positive', bad: 'Loss / negative', warn: 'Warnings', input: 'Input boxes', sunken: 'Inner boxes' };

  function renderPanel() {
    $('themeList').innerHTML = Object.entries(PRESETS).map(([k, p]) =>
      `<button class="swatch ${T.preset === k ? 'sel' : ''}" data-preset="${k}"><i><b style="background:${p.c.bg}"></b><b style="background:${p.c.card}"></b><b style="background:${p.c.accent}"></b></i>${tr(p.name)}</button>`).join('');
    $('themeList').querySelectorAll('[data-preset]').forEach(b => b.onclick = () => {
      const p = PRESETS[b.dataset.preset];
      if (p.chaos && !T.chaosOk && !confirm(tr('Chaos changes colours up to 2 times per second and moves things around. If flashing or motion affects you, choose another theme. Turn it on?'))) return;
      if (p.chaos) T.chaosOk = true;
      T.preset = b.dataset.preset; T.colors = {};
      if (p.font) T.font = p.font; else if (['comic', 'mono', 'rounded'].includes(T.font)) T.font = 'system';
      T.cards = p.cards || (T.cards === 'glass' ? 'bordered' : T.cards);
      saveT(); apply(); renderPanel();
    });
    const c = colors();
    $('colorList').innerHTML = ['accent', 'bg', 'card', 'card2', 'line', 'text', 'muted', 'good', 'bad', 'warn', 'input', 'sunken'].map(k =>
      `<label><input type="color" data-color="${k}" value="${c[k]}">${tr(COLOR_LABELS[k])}</label>`).join('');
    $('colorList').querySelectorAll('[data-color]').forEach(inp => inp.oninput = () => { T.colors[inp.dataset.color] = inp.value; saveT(); apply(); });
    $('thFont').value = T.font; $('thFs').value = T.fs; $('thFsV').textContent = T.fs + 'px';
    $('thRad').value = T.radius; $('thRadV').textContent = T.radius + 'px';
    $('thDensity').value = T.density; $('thCards').value = T.cards; $('thBg').value = T.bg;
    $('thChaos').value = T.chaosLevel || 2; $('chaosRow').style.display = PRESETS[T.preset] && PRESETS[T.preset].chaos ? '' : 'none';
    $('thBoldNum').checked = T.boldNum; $('thHints').checked = T.hideHints; $('thNoMotion').checked = T.noMotion;
  }
  const bind = (id, key, conv) => $(id).addEventListener(id === 'thFs' || id === 'thRad' ? 'input' : 'change', () => {
    const el = $(id); T[key] = conv ? conv(el) : el.value; saveT(); apply();
    $('thFsV').textContent = T.fs + 'px'; $('thRadV').textContent = T.radius + 'px';
  });
  if ($('themeModal')) {
    bind('thFont', 'font'); bind('thFs', 'fs', el => +el.value); bind('thRad', 'radius', el => +el.value);
    bind('thDensity', 'density'); bind('thCards', 'cards'); bind('thBg', 'bg');
    bind('thChaos', 'chaosLevel', el => +el.value);
    bind('thBoldNum', 'boldNum', el => el.checked); bind('thHints', 'hideHints', el => el.checked); bind('thNoMotion', 'noMotion', el => el.checked);
    $('themeBtn').onclick = () => { renderPanel(); $('themeModal').style.display = 'block'; };
    $('themeClose').onclick = () => { $('themeModal').style.display = 'none'; };
    $('themeModal').addEventListener('click', e => { if (e.target.id === 'themeModal') $('themeModal').style.display = 'none'; });
    $('thReset').onclick = () => { T = Object.assign({}, DEFAULT); saveT(); apply(); renderPanel(); $('thMsg').textContent = tr('Back to the default look.'); };
    $('thCopy').onclick = async () => {
      const code = 'AVGTHEME:' + btoa(unescape(encodeURIComponent(JSON.stringify(T))));
      try { await navigator.clipboard.writeText(code); $('thMsg').textContent = tr('Theme code copied. Paste it in a chat to share.'); }
      catch (e) { prompt(tr('Copy this theme code:'), code); }
    };
    $('thPaste').onclick = async () => {
      let code = '';
      try { code = await navigator.clipboard.readText(); } catch (e) {}
      if (!/^AVGTHEME:/.test(code)) code = prompt(tr('Paste a theme code:')) || '';
      try {
        const raw = JSON.parse(decodeURIComponent(escape(atob(code.replace(/^AVGTHEME:/, '').trim()))));
        // keep only known settings and valid colours
        const clean = Object.assign({}, DEFAULT);
        if (PRESETS[raw.preset]) clean.preset = raw.preset;
        clean.colors = {};
        for (const k of KEYS) if (raw.colors && /^#[0-9a-f]{6}$/i.test(raw.colors[k] || '')) clean.colors[k] = raw.colors[k];
        if (FONTS[raw.font]) clean.font = raw.font;
        if (raw.fs >= 12 && raw.fs <= 20) clean.fs = Math.round(raw.fs);
        if (raw.radius >= 0 && raw.radius <= 28) clean.radius = Math.round(raw.radius);
        if (['compact', 'normal', 'roomy'].includes(raw.density)) clean.density = raw.density;
        if (['bordered', 'flat', 'shadow', 'glass'].includes(raw.cards)) clean.cards = raw.cards;
        if (['solid', 'gradient', 'dots', 'grid'].includes(raw.bg)) clean.bg = raw.bg;
        if ([1, 2, 3].includes(raw.chaosLevel)) clean.chaosLevel = raw.chaosLevel;
        clean.boldNum = !!raw.boldNum; clean.hideHints = !!raw.hideHints; clean.noMotion = !!raw.noMotion;
        T = clean; saveT(); apply(); renderPanel(); $('thMsg').textContent = tr('Theme applied.');
      } catch (e) { if (code) $('thMsg').textContent = tr('That is not a valid theme code.'); }
    };
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopChaos(); else apply(); });
  window.AppTheme = { apply, renderPanel };
})();
