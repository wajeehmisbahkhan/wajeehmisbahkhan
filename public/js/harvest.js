/* Harvest the backlog · a tiny original catch game. */
(() => {
  'use strict';
  const canvas = document.getElementById('harvest');
  if (!canvas) return;
  const box = canvas.parentElement;
  const ctx = canvas.getContext('2d');
  const W = 640, H = 420;
  const overlay = document.getElementById('h-overlay');
  const title = document.getElementById('h-title');
  const bestEl = document.getElementById('h-best');
  const startBtn = document.getElementById('h-start');
  const scoreEl = document.getElementById('h-score');
  const livesEl = document.getElementById('h-lives');
  const buzz = (p) => window.WMK && window.WMK.buzz(p);
  const KEY = 'wmk-harvest-best';
  let best = +(localStorage.getItem(KEY) || 0);

  const TYPES = [
    { kind: 'almond', w: 14, h: 20, lbs: 5, fill: '#D9A066', mark: '#B47A45', weight: 5 },
    { kind: 'walnut', w: 20, h: 20, lbs: 8, fill: '#B98552', mark: '#7E5634', weight: 3 },
    { kind: 'pistachio', w: 14, h: 18, lbs: 3, fill: '#C7C08A', mark: '#8DB062', weight: 4 },
    { kind: 'bug', w: 20, h: 16, lbs: 0, fill: '#C4572E', mark: '#1B2A22', weight: 2 },
  ];
  const pickType = () => {
    const total = TYPES.reduce((s, t) => s + t.weight, 0);
    let r = Math.random() * total;
    for (const t of TYPES) { if ((r -= t.weight) < 0) return t; }
    return TYPES[0];
  };

  let dpr = 1;
  const fit = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  };

  const state = { playing: false, paused: false, score: 0, lives: 3, items: [], pops: [], hopper: { x: W / 2, w: 96 }, target: W / 2, spawn: 0, t: 0, speed: 1 };
  const keys = { left: false, right: false };

  const reset = () => {
    Object.assign(state, { score: 0, lives: 3, items: [], pops: [], spawn: 0, t: 0, speed: 1 });
    state.hopper.x = state.target = W / 2;
    hud();
  };
  const hud = () => {
    scoreEl.textContent = `${state.score} lbs`;
    livesEl.textContent = '●'.repeat(state.lives) + '○'.repeat(3 - state.lives);
    livesEl.setAttribute('aria-label', `${state.lives} lives left`);
  };

  /* drawing */
  const treeRow = () => {
    ctx.fillStyle = '#204232';
    for (let i = 0; i < 9; i++) {
      const x = i * 80 + 20, y = 18 + (i % 2) * 6;
      ctx.beginPath(); ctx.arc(x, y, 46, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#2F5A40';
    for (let i = 0; i < 9; i++) {
      const x = i * 80 + 60, y = 6 + (i % 2) * 8;
      ctx.beginPath(); ctx.arc(x, y, 38, 0, Math.PI * 2); ctx.fill();
    }
  };
  const ground = () => {
    ctx.fillStyle = '#16301F'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(185,195,154,.07)'; ctx.lineWidth = 2;
    for (let x = -H; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + H * 0.4, 0); ctx.stroke(); }
    ctx.fillStyle = '#1F3B2D'; ctx.fillRect(0, H - 26, W, 26);
  };
  const drawItem = (it) => {
    const t = it.type;
    ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.rot);
    if (t.kind === 'bug') {
      ctx.fillStyle = t.fill; ctx.beginPath(); ctx.ellipse(0, 0, 10, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = t.mark; ctx.fillRect(-1, -8, 2, 16);
      ctx.beginPath(); ctx.arc(0, -9, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = t.mark; ctx.lineWidth = 1.5;
      for (const s of [-1, 1]) for (const yy of [-3, 1, 5]) { ctx.beginPath(); ctx.moveTo(s * 9, yy); ctx.lineTo(s * 14, yy + 2); ctx.stroke(); }
    } else if (t.kind === 'walnut') {
      ctx.fillStyle = t.fill; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = t.mark; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, -10); ctx.bezierCurveTo(4, -4, -4, 4, 0, 10); ctx.stroke();
      ctx.beginPath(); ctx.arc(-4, -2, 2, 0, Math.PI * 2); ctx.arc(4, 3, 2, 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.fillStyle = t.fill; ctx.beginPath(); ctx.ellipse(0, 0, t.w / 2, t.h / 2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = t.mark; ctx.lineWidth = 1.4;
      if (t.kind === 'almond') { ctx.beginPath(); ctx.moveTo(-2, -6); ctx.lineTo(1, 6); ctx.stroke(); }
      else { ctx.fillStyle = t.mark; ctx.beginPath(); ctx.ellipse(0, 1, 3, 6, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
  };
  const drawHopper = () => {
    const { x, w } = state.hopper, y = H - 62;
    ctx.fillStyle = '#C4572E';
    ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y); ctx.lineTo(x + w * 0.32, y + 34); ctx.lineTo(x - w * 0.32, y + 34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#E9A07F'; ctx.fillRect(x - w / 2 - 4, y - 4, w + 8, 6);
    ctx.fillStyle = '#1F3B2D'; ctx.fillRect(x - 6, y + 34, 12, 10);
  };
  const drawPops = () => {
    ctx.font = '600 15px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
    state.pops.forEach((p) => { ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y); });
    ctx.globalAlpha = 1;
  };
  function draw() {
    ground(); treeRow();
    state.items.forEach(drawItem);
    drawHopper(); drawPops();
  }

  /* loop */
  let last = 0, raf = 0;
  const step = (now) => {
    raf = requestAnimationFrame(step);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (!state.playing || state.paused) { draw(); return; }
    state.t += dt;
    state.speed = 1 + state.t / 28;
    // input
    if (keys.left) state.target -= 520 * dt;
    if (keys.right) state.target += 520 * dt;
    state.target = Math.max(state.hopper.w / 2, Math.min(W - state.hopper.w / 2, state.target));
    state.hopper.x += (state.target - state.hopper.x) * Math.min(1, dt * 16);
    // spawn
    state.spawn -= dt;
    if (state.spawn <= 0) {
      state.items.push({ type: pickType(), x: 30 + Math.random() * (W - 60), y: 40, vy: 80 + Math.random() * 50, rot: Math.random() * 3, vr: (Math.random() - .5) * 4 });
      state.spawn = Math.max(0.32, 1.05 - state.t / 45) * (0.7 + Math.random() * 0.6);
    }
    // move + collide
    const hy = H - 62, hx = state.hopper.x, hw = state.hopper.w;
    for (let i = state.items.length - 1; i >= 0; i--) {
      const it = state.items[i];
      it.vy += 120 * dt * state.speed; it.y += it.vy * dt * state.speed; it.rot += it.vr * dt;
      if (it.y > hy - 4 && it.y < hy + 18 && Math.abs(it.x - hx) < hw / 2) {
        state.items.splice(i, 1);
        if (it.type.kind === 'bug') { loseLife(it.x, 'bug!'); }
        else { state.score += it.type.lbs; state.pops.push({ x: it.x, y: hy - 10, text: `+${it.type.lbs}`, color: '#F3EEE3', life: 1 }); buzz(8); hud(); }
        continue;
      }
      if (it.y > H - 20) {
        state.items.splice(i, 1);
        if (it.type.kind !== 'bug') loseLife(it.x, 'missed');
      }
    }
    state.pops.forEach((p) => { p.y -= 40 * dt; p.life -= dt * 1.4; });
    state.pops = state.pops.filter((p) => p.life > 0);
    draw();
  };
  const loseLife = (x, text) => {
    state.lives -= 1; hud(); buzz([40, 30, 40]);
    state.pops.push({ x, y: H - 90, text, color: '#E9A07F', life: 1 });
    box.animate && !window.WMK.reduced() && box.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 220 });
    if (state.lives <= 0) end();
  };
  const end = () => {
    state.playing = false; box.classList.remove('playing');
    const isBest = state.score > best;
    if (isBest) { best = state.score; try { localStorage.setItem(KEY, best); } catch (_) {} }
    title.textContent = isBest && best > 0 ? `New best: ${state.score} lbs harvested` : `Release slipped at ${state.score} lbs`;
    bestEl.textContent = `Best: ${best} lbs`;
    startBtn.textContent = 'Run another shift';
    overlay.hidden = false; startBtn.focus({ preventScroll: true });
    if (isBest && window.WMK) window.WMK.burst(30);
  };
  const start = () => {
    reset(); state.playing = true; state.paused = false; overlay.hidden = true; box.classList.add('playing');
    canvas.setAttribute('tabindex', '0'); canvas.focus({ preventScroll: true });
    last = performance.now();
  };
  startBtn.addEventListener('click', start);
  if (best) bestEl.textContent = `Best: ${best} lbs`;

  /* input */
  const toCanvasX = (clientX) => { const r = canvas.getBoundingClientRect(); return ((clientX - r.left) / r.width) * W; };
  box.addEventListener('pointerdown', (e) => { if (state.playing) { state.target = toCanvasX(e.clientX); } });
  box.addEventListener('pointermove', (e) => { if (state.playing && (e.pointerType === 'mouse' || e.buttons || e.pressure)) state.target = toCanvasX(e.clientX); });
  const typing = (e) => e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  addEventListener('keydown', (e) => {
    if (!state.playing || typing(e) || document.querySelector('dialog[open]')) return;
    if (['ArrowLeft', 'a', 'A'].includes(e.key)) { keys.left = true; e.preventDefault(); }
    if (['ArrowRight', 'd', 'D'].includes(e.key)) { keys.right = true; e.preventDefault(); }
    if (e.key === 'Escape' || e.key === 'p') { state.paused = !state.paused; }
  });
  addEventListener('keyup', (e) => {
    if (['ArrowLeft', 'a', 'A'].includes(e.key)) keys.left = false;
    if (['ArrowRight', 'd', 'D'].includes(e.key)) keys.right = false;
  });

  // pause when hidden or scrolled away
  document.addEventListener('visibilitychange', () => { if (document.hidden) state.paused = true; else state.paused = false; });
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } state.paused = false; }
    else { state.paused = true; cancelAnimationFrame(raf); raf = 0; }
  }, { threshold: 0.2 }).observe(box);

  window.WMK = window.WMK || {};
  window.WMK.playHarvest = () => { document.getElementById('play').scrollIntoView({ behavior: window.WMK.reduced && window.WMK.reduced() ? 'auto' : 'smooth' }); setTimeout(start, 500); };

  fit(); hud();
  addEventListener('resize', fit);
})();
