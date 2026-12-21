/* A small terminal easter egg. Press "/" or use the footer button. */
(() => {
  'use strict';
  const dlg = document.getElementById('term');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  const out = document.getElementById('term-out');
  const form = document.getElementById('term-form');
  const input = document.getElementById('term-input');
  const chips = dlg.querySelector('.term-chips');
  const CAL = 'https://calendar.app.google/vGkWmHKibQThERD59';
  const history = []; let hi = 0, greeted = false;

  const line = (html, cls = '') => { const p = document.createElement('p'); if (cls) p.className = cls; p.innerHTML = html; out.append(p); out.scrollTop = out.scrollHeight; };
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const go = (id) => { dlg.close(); const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: window.WMK && window.WMK.reduced() ? 'auto' : 'smooth' }); };

  const CMDS = {
    help: () => {
      line('<span class="o">Commands</span>');
      [['whoami', 'the short version'], ['work', 'AgriERP for Vann Brothers'], ['stack', 'how my team ships'], ['experience', 'where I have done it'], ['products', 'razacar, SymposAI, DivAuctions'], ['play', 'harvest the backlog'], ['call', 'book a call'], ['email', 'send me an email'], ['linkedin', 'open LinkedIn'], ['clear', 'clear the screen'], ['exit', 'close']].forEach(([c, d]) => line(`  <span class="c">${c.padEnd(11)}</span><span class="m">${d}</span>`));
    },
    whoami: () => {
      line('Wajeeh Misbah Khan. Engineering lead in Karachi, Pakistan.');
      line('I lead engineering teams that ship faster with AI.', 'o');
      line('Technical Lead on AgriERP at Folio3. Five years of healthcare master data SaaS at Innovit before that. Founder of DivDash, co-founder of <span style="font-family:Futura,Jost,sans-serif">razacar</span>.');
    },
    stack: () => {
      ['● ticket approved', '● AI agent writes code and tests, opens a pull request', '● developer reviews', '● pipeline builds once', '● same package promoted: QA → UAT → production', '✓ shipped, daily'].forEach((s, i) => setTimeout(() => line(s, i === 5 ? 'c' : ''), i * 220));
    },
    work: () => go('work'),
    experience: () => go('path'),
    products: () => go('build'),
    razacar: () => { window.open('https://razacar.com/', '_blank', 'noopener'); line('Opening razacar.com', 'm'); },
    symposai: () => { window.open('https://symposai.com/', '_blank', 'noopener'); line('Opening symposai.com', 'm'); },
    play: () => { dlg.close(); window.WMK && window.WMK.playHarvest && window.WMK.playHarvest(); },
    call: () => { window.open(CAL, '_blank', 'noopener'); line('Opening the booking page. Talk soon.', 'c'); },
    email: () => { location.href = 'mailto:wajeehmisbahkhan@gmail.com'; line('Opening your mail app: <a href="mailto:wajeehmisbahkhan@gmail.com">wajeehmisbahkhan@gmail.com</a>', 'm'); },
    divauctions: () => { window.open('https://divauctions.divdash.com/', '_blank', 'noopener'); line('Opening divauctions.divdash.com', 'm'); },
    linkedin: () => { window.open('https://www.linkedin.com/in/wajeehmisbahkhan/', '_blank', 'noopener'); line('Opening LinkedIn', 'm'); },
    github: () => { window.open('https://github.com/wajeehmisbahkhan', '_blank', 'noopener'); line('Opening GitHub', 'm'); },
    ls: () => line('work/  experience/  products/  harvest.exe  book-a-call.lnk'),
    date: () => line(new Date().toString()),
    hello: () => line('Hello! Type <span class="c">help</span> to look around.'),
    sudo: () => line('Nice try. Nothing here ships with sudo. It ships through the pipeline.', 'o'),
    shake: () => { window.WMK && window.WMK.burst && window.WMK.burst(36); line('The trees have been shaken.', 'c'); },
    clear: () => { out.innerHTML = ''; },
    exit: () => dlg.close(),
  };
  CMDS.hi = CMDS.hello; CMDS.about = CMDS.whoami; CMDS.cd = () => line('Try <span class="c">work</span>, <span class="c">experience</span> or <span class="c">products</span>.');

  const run = (raw) => {
    const cmd = raw.trim(); if (!cmd) return;
    history.push(cmd); hi = history.length;
    line(`<span class="c">wajeeh@karachi</span> $ ${esc(cmd)}`);
    const name = cmd.toLowerCase().split(/\s+/)[0].replace(/^\//, '');
    (CMDS[name] || (() => line(`command not found: ${esc(name)}. Try <span class="c">help</span>.`, 'm')))();
  };

  ['help', 'whoami', 'stack', 'play', 'call'].forEach((c) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = c;
    b.addEventListener('click', () => { run(c); window.WMK && window.WMK.buzz(6); });
    chips.append(b);
  });

  const open = () => {
    if (dlg.open) return;
    dlg.showModal();
    if (!greeted) { greeted = true; line('Welcome. Type <span class="c">help</span>, or tap a command below.', 'm'); }
    if (matchMedia('(hover: hover)').matches) input.focus();
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); run(input.value); input.value = ''; });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' && history.length) { hi = Math.max(0, hi - 1); input.value = history[hi]; e.preventDefault(); }
    if (e.key === 'ArrowDown') { hi = Math.min(history.length, hi + 1); input.value = history[hi] || ''; e.preventDefault(); }
  });
  dlg.querySelector('.term-x').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  document.querySelectorAll('.term-open').forEach((b) => b.addEventListener('click', open));
  addEventListener('keydown', (e) => {
    const t = e.target;
    const typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey) { e.preventDefault(); open(); }
  });
})();
