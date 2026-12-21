/* Wajeeh Misbah Khan · site interactions. No dependencies. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const FINE = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = () => RM.matches;
  const buzz = (p) => { try { if (!reduced() && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch (_) {} };
  window.WMK = { buzz, reduced };

  /* ---------- split headlines into words ---------- */
  let wi = 0;
  const splitNode = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/( +)/).forEach((part) => {
          if (!part) return;
          if (/^ +$/.test(part)) { frag.append(' '); return; }
          const w = document.createElement('span'); w.className = 'w';
          const inner = document.createElement('span'); inner.textContent = part; inner.style.setProperty('--i', wi++);
          w.append(inner); frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) splitNode(n);
    });
  };
  $$('.split').forEach((h) => { wi = 0; splitNode(h); });

  /* ---------- reveal on view ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const sibs = el.parentElement ? [...el.parentElement.children].filter((c) => c.classList.contains('reveal')) : [];
      const idx = Math.max(0, sibs.indexOf(el));
      el.style.transitionDelay = reduced() ? '0ms' : Math.min(idx * 70, 420) + 'ms';
      el.classList.add('in');
      io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  $$('.reveal, .split').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) { requestAnimationFrame(() => el.classList.add('in')); setTimeout(() => el.classList.add('in'), 60); }
    else io.observe(el);
  });

  /* ---------- orchard rows ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const trees = (id, count, y0, r, wave) => {
    const g = document.getElementById(id); if (!g) return;
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * (1440 / count);
      const y = y0 + Math.sin(i * wave) * 8;
      const trunk = document.createElementNS(NS, 'rect');
      trunk.setAttribute('x', x - 3); trunk.setAttribute('y', y); trunk.setAttribute('width', 6); trunk.setAttribute('height', r * 1.2);
      trunk.setAttribute('fill', '#5B4632'); g.append(trunk);
      [[0, 0, r], [-r * .55, r * .25, r * .7], [r * .55, r * .25, r * .7]].forEach(([dx, dy, rr]) => {
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('cx', x + dx); c.setAttribute('cy', y - r * .3 + dy); c.setAttribute('r', rr); g.append(c);
      });
      if (id === 'row2' && i % 2 === 0) {
        for (let b = 0; b < 3; b++) {
          const bl = document.createElementNS(NS, 'circle');
          bl.setAttribute('class', 'blossom'); bl.setAttribute('r', 2.6);
          bl.setAttribute('cx', x - r * .6 + b * r * .6); bl.setAttribute('cy', y - r * .5 + (b % 2) * 8); g.append(bl);
        }
      }
    }
  };
  trees('row2', 16, 150, 20, 1.3);
  trees('row3', 10, 185, 32, 0.9);

  /* ---------- scroll-linked state ---------- */
  const top = $('#top-bar');
  const bar = $('.progress span');
  const dock = $('.dock');
  const arch = $('#portrait');
  const layers = $$('.orchard .layer');
  const orchard = $('.orchard');
  const timeline = $('.timeline');
  const metaTheme = $('meta[name="theme-color"]');
  const sections = $$('main section[id]');
  const navLinks = $$('.top nav a, .dock a[href^="#"]');
  let lastY = scrollY, tiltX = 0, tiltY = 0, ticking = false;

  const onScroll = () => {
    const y = scrollY, vh = innerHeight;
    const max = document.documentElement.scrollHeight - vh;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    top.classList.toggle('scrolled', y > 20);
    if (dock) {
      const down = y > lastY + 4, up = y < lastY - 4;
      if (down && y > 300) dock.classList.add('hide');
      else if (up || y < 300) dock.classList.remove('hide');
    }
    lastY = y;

    // header colour follows whatever is under it
    const under = sections.find((s) => { const r = s.getBoundingClientRect(); return r.top <= 40 && r.bottom > 40; });
    top.classList.toggle('dark', !!under && under.dataset.theme === '#1F3B2D');
    // active section + theme colour
    let current = sections[0];
    for (const s of sections) if (s.getBoundingClientRect().top <= vh * 0.4) current = s;
    if (current) {
      navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + current.id));
      const t = current.dataset.theme; if (t && metaTheme.content !== t) metaTheme.content = t;
    }

    if (!reduced()) {
      if (arch) arch.style.setProperty('--py', `${Math.min(y, vh) * 0.08}px`);
      if (orchard) {
        const r = orchard.getBoundingClientRect();
        if (r.bottom > 0 && r.top < vh) {
          const p = (vh - r.top) / (vh + r.height); // 0..1 through viewport
          layers.forEach((l, i) => {
            const depth = [18, 40, 70][i];
            l.style.transform = `translate3d(${tiltX * (i + 1) * 6}px, ${(0.5 - p) * depth}px, 0)`;
          });
        }
      }
    }
    if (timeline) {
      const r = timeline.getBoundingClientRect();
      const g = Math.min(1, Math.max(0, (vh * 0.6 - r.top) / r.height));
      timeline.style.setProperty('--grow', reduced() ? 1 : g.toFixed(3));
    }
    pinProducts();
    ticking = false;
  };
  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { setupPin(); queue(); });

  /* ---------- pinned horizontal products ---------- */
  const build = $('#build');
  const track = $('.products');
  const wide = matchMedia('(min-width: 901px)');
  function setupPin() {
    if (!build || !track) return;
    const on = wide.matches && !reduced();
    build.classList.toggle('pinned', on);
    if (!on) { track.style.removeProperty('--tx'); return; }
    const extra = Math.max(0, track.scrollWidth - innerWidth + 48);
    build.style.setProperty('--pin-h', `${innerHeight + extra}px`);
    build.dataset.extra = extra;
  }
  function pinProducts() {
    if (!build || !build.classList.contains('pinned')) return;
    const r = build.getBoundingClientRect();
    const extra = +build.dataset.extra || 0;
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
    track.style.setProperty('--tx', `${-p * extra}px`);
  }
  setupPin();
  wide.addEventListener?.('change', setupPin);
  RM.addEventListener?.('change', () => { setupPin(); queue(); });

  /* ---------- portrait tilt: mouse and phone ---------- */
  const setTilt = (nx, ny) => { // -1..1
    if (reduced() || !arch) return;
    tiltX = nx; tiltY = ny;
    arch.style.setProperty('--ry', `${nx * 6}deg`);
    arch.style.setProperty('--rx', `${-ny * 5}deg`);
    arch.style.setProperty('--px', `${-nx * 14}px`);
    queue();
  };
  if (FINE.matches) {
    addEventListener('pointermove', (e) => {
      if (scrollY > innerHeight) return;
      setTilt((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    }, { passive: true });
  }
  const onOrient = (e) => {
    if (e.gamma == null) return;
    const nx = Math.max(-1, Math.min(1, e.gamma / 25));
    const ny = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
    setTilt(nx, ny);
  };
  // shake to harvest
  let lastShake = 0;
  const onMotion = (e) => {
    const a = e.accelerationIncludingGravity; if (!a) return;
    const m = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
    if (m > 26 && Date.now() - lastShake > 1500) { lastShake = Date.now(); burst(28); buzz([20, 40, 20]); }
  };
  const hint = $('.tilt-hint');
  const needsPermission = typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';
  if (!FINE.matches && 'DeviceOrientationEvent' in window) {
    if (needsPermission && hint) {
      hint.hidden = false;
      hint.addEventListener('click', async () => {
        try {
          const a = await DeviceOrientationEvent.requestPermission();
          if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) await DeviceMotionEvent.requestPermission();
          if (a === 'granted') { addEventListener('deviceorientation', onOrient); addEventListener('devicemotion', onMotion); }
        } catch (_) {}
        hint.hidden = true; buzz(10);
      });
    } else {
      addEventListener('deviceorientation', onOrient, { passive: true });
      addEventListener('devicemotion', onMotion, { passive: true });
    }
  }

  /* ---------- nut burst (shake, double tap portrait) ---------- */
  const burstBox = $('.harvest-burst');
  const COLORS = ['#D9A066', '#B98552', '#9DB86B', '#C4572E'];
  function burst(n = 22) {
    if (reduced() || !burstBox) return;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i');
      s.style.left = Math.random() * 100 + 'vw';
      s.style.background = COLORS[i % COLORS.length];
      s.style.setProperty('--x', (Math.random() * 120 - 60) + 'px');
      s.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
      s.style.setProperty('--d', (1.8 + Math.random() * 1.6) + 's');
      s.style.animationDelay = Math.random() * 0.5 + 's';
      burstBox.append(s);
      setTimeout(() => s.remove(), 4200);
    }
  }
  window.WMK.burst = burst;
  if (arch) arch.addEventListener('dblclick', () => { burst(); buzz(15); });

  /* ---------- magnetic buttons and ripples ---------- */
  if (FINE.matches) {
    $$('.magnetic').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        if (reduced()) return;
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
    $$('.tilt').forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        if (reduced()) return;
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        c.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px)`;
      });
      c.addEventListener('pointerleave', () => { c.style.transform = ''; });
    });
  }
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.btn, .dock a');
    if (!b) return;
    buzz(8);
    if (reduced() || !b.classList.contains('btn')) return;
    const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height);
    const s = document.createElement('span'); s.className = 'ripple';
    s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    b.append(s); setTimeout(() => s.remove(), 650);
  });

  /* ---------- swipe carousel dots ---------- */
  $$('.swipe[data-dots]').forEach((sw) => {
    const dots = document.getElementById(sw.dataset.dots); if (!dots) return;
    const items = [...sw.children];
    items.forEach(() => dots.append(document.createElement('i')));
    const update = () => {
      const c = sw.scrollLeft + sw.clientWidth / 2;
      let best = 0, bd = Infinity;
      items.forEach((it, i) => { const d = Math.abs(it.offsetLeft + it.offsetWidth / 2 - c); if (d < bd) { bd = d; best = i; } });
      [...dots.children].forEach((d, i) => d.classList.toggle('on', i === best));
    };
    let last = -1;
    sw.addEventListener('scroll', () => { requestAnimationFrame(() => { update(); const on = [...dots.children].findIndex((d) => d.classList.contains('on')); if (on !== last) { if (last !== -1) buzz(6); last = on; } }); }, { passive: true });
    update();
  });

  /* ---------- video facade ----------
     Privacy extensions and ad blockers often block linkedin.com frames;
     Chrome then collapses the frame to nothing. If the player has no size
     shortly after loading, put the cover back as a link to LinkedIn. */
  const facade = $('.video-facade');
  const POST = 'https://www.linkedin.com/posts/how-vann-brothers-unified-farm-operations-ugcPost-7530634180083290112-Fuqx/';
  if (facade) facade.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = 'https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:7530634180083290112';
    f.title = 'Video: How Vann Brothers unified farm operations with AgriERP';
    f.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture');
    facade.replaceWith(f);
    let settled = false;
    const check = () => {
      if (settled || !f.isConnected) return;
      if (f.offsetHeight > 0) { settled = true; return; }
      settled = true;
      const a = document.createElement('a');
      a.className = 'video-facade blocked';
      a.href = POST; a.target = '_blank'; a.rel = 'noopener';
      a.innerHTML = '<span class="v-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span>'
        + '<span class="v-title">Watch it on LinkedIn</span>'
        + '<span class="v-who">Your browser blocked LinkedIn\'s player here, usually because of an ad or privacy blocker. The video opens on LinkedIn in a new tab.</span>'
        + '<span class="v-note">Opens linkedin.com</span>';
      f.replaceWith(a);
      a.focus();
    };
    setTimeout(check, 1200);
    setTimeout(check, 3500);
  });

  /* ---------- share ---------- */
  const share = $('.share');
  if (share && navigator.share) {
    share.hidden = false;
    share.addEventListener('click', () => navigator.share({ title: document.title, text: 'I lead engineering teams that ship faster with AI.', url: location.href }).catch(() => {}));
  }

  onScroll();
})();
