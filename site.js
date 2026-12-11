{
  document.documentElement.classList.replace('no-js', 'js');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- days under review (local dates) ---------- */
  const filed = new Date(2026, 10, 9);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.max(0, Math.round((today - filed) / 86400000));
  $$('.days').forEach(el => { el.textContent = days; });

  /* ---------- chapter rail + source chip ---------- */
  const chapters = $$('main > section[id]');
  const railLinks = $$('.rail a');
  const nowSrc = $('#now-src');
  const chObs = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const id = en.target.id;
      railLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + id));
      nowSrc.textContent = en.target.dataset.src || '';
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  chapters.forEach(c => chObs.observe(c));

  /* ---------- gut check, top and bottom ---------- */
  let first = store.get('gut1');
  const setPressed = (box, v) => $$('.choice', box).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  const showWas = () => {
    $('#gut-was').textContent = first ? `At the front door, you said: ${first}.` : 'You didn’t answer at the front door. That’s fine.';
  };
  if (first) { setPressed($('#gut1'), first); $('#gut1-out').textContent = `Locked in: ${first}. We’ll ask again on the way out.`; }
  showWas();
  $$('#gut1 .choice').forEach(b => b.addEventListener('click', () => {
    first = b.dataset.v; store.set('gut1', first); setPressed($('#gut1'), first);
    $('#gut1-out').textContent = `Locked in: ${first}. We’ll ask again on the way out.`;
    showWas();
  }));
  $$('#gut2 .choice').forEach(b => b.addEventListener('click', () => {
    const v = b.dataset.v; setPressed($('#gut2'), v);
    let msg;
    if (!first) msg = `You said ${v}. Walk back to the front door and see if your first instinct would have matched.`;
    else if (first === v) msg = `Same answer as at the front door: ${v}. You held your ground.`;
    else msg = `You moved from ${first} to ${v}. That’s what evidence is supposed to do.`;
    $('#gut2-out').textContent = msg;
  }));

  /* ---------- reveal-on-view for the pills ---------- */
  const revObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revObs.unobserve(e.target); } }), { threshold: .4 });
  $$('.pills').forEach(p => revObs.observe(p));

  /* ---------- 3. guess, then reveal ---------- */
  {
    const MAX = 20, panel = $('#guess'), range = $('#g-range'), out = $('#g-out'), ghost = $('#ghost');
    const setGhost = () => { const g = +range.value; out.textContent = g; ghost.style.width = (g / MAX * 100) + '%'; };
    range.addEventListener('input', setGhost); setGhost();
    const reveal = guessed => {
      panel.classList.add('revealed');
      $('#g-controls').classList.add('done');
      const g = +range.value;
      let msg;
      if (!guessed) { ghost.style.display = 'none'; msg = 'The 25 mg group dropped 12 points, compared with 5.4 for 1 mg.'; }
      else if (Math.abs(g - 12) <= 1) msg = `You guessed ${g}. Close: the real drop was 12 points.`;
      else if (g < 12) msg = `You guessed ${g}. The real drop was bigger: 12 points.`;
      else msg = `You guessed ${g}. The real drop was smaller: 12 points.`;
      $('#g-result').textContent = msg + ' Same therapist support in every group.';
    };
    $('#g-reveal').addEventListener('click', () => reveal(true));
    $('#g-skip').addEventListener('click', () => reveal(false));
  }

  /* ---------- 4. the window: rewire a brain while it's open ---------- */
  {
    const svg = $('#net'), box = $('#win'), msg = $('#win-msg'), state = $('#win-state'), timerBar = $('#timer'), tally = $('#win-tally');
    const btnOpen = $('#win-open'), btnClose = $('#win-close');
    // a side view of a brain (front on the left), in a 600 x 420 box
    const CEREBRUM = 'M120 250C78 215 70 140 120 95C170 48 260 30 340 38C430 46 510 90 528 160C540 205 525 250 490 268C465 280 430 282 405 280C380 300 340 318 300 318C250 318 200 305 180 282C170 268 160 262 150 262C138 262 128 258 120 250Z';
    const STEM = 'M358 296C366 330 370 362 364 404L398 404C394 366 398 330 408 296Z';
    const CEREBELLUM = 'M392 290C420 270 488 270 502 300C514 328 478 352 440 350C402 348 382 318 392 290Z';
    const nodes = [[152, 132], [228, 92], [318, 80], [408, 96], [478, 160], [134, 212], [214, 172], [300, 140], [390, 168], [470, 222], [250, 252], [338, 206], [410, 236], [222, 272]];
    const start = [[0, 1], [1, 2], [2, 3], [3, 4], [5, 6], [6, 7], [8, 9], [10, 11], [11, 12], [13, 10]];
    const DUR = 15000;
    let sd = 7;
    const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    // folds: short wandering curves clipped to the brain
    let folds = '';
    for (let k = 0; k < 90; k++) {
      let x = 80 + r() * 460, y = 36 + r() * 285, a = r() * Math.PI * 2, d = `M${x.toFixed(0)} ${y.toFixed(0)}`;
      for (let j = 0; j < 5; j++) {
        a += (r() - .5) * 2.4;
        const cx = x + Math.cos(a) * 12, cy = y + Math.sin(a) * 12;
        a += (r() - .5) * 2.2;
        x = cx + Math.cos(a) * 12; y = cy + Math.sin(a) * 12;
        d += `Q${cx.toFixed(0)} ${cy.toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)}`;
      }
      folds += `<path d="${d}"/><path class="hl" transform="translate(1.2 -1.6)" d="${d}"/>`;
    }
    const folia = Array.from({ length: 8 }, (_, k) => `<path d="M380 ${284 + k * 9}Q440 ${266 + k * 11} 512 ${292 + k * 8}"/>`).join('');
    const dend = nodes.map(([x, y], i) => {
      sd = 31 + i * 17; let s = '';
      for (let k = 0; k < 5; k++) {
        const a = k / 5 * Math.PI * 2 + r() * .9, L = 16 + r() * 12;
        const mx = x + Math.cos(a) * L * .55, my = y + Math.sin(a) * L * .55, ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L;
        const b = a + (r() > .5 ? .7 : -.7);
        s += `M${x} ${y}L${ex.toFixed(1)} ${ey.toFixed(1)}M${mx.toFixed(1)} ${my.toFixed(1)}L${(mx + Math.cos(b) * L * .45).toFixed(1)} ${(my + Math.sin(b) * L * .45).toFixed(1)}`;
      }
      return s;
    });
    svg.innerHTML = `<defs>
        <clipPath id="brain-clip"><path d="${CEREBRUM}"/></clipPath>
        <radialGradient id="brain-glow" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#B79BFF" stop-opacity=".55"/><stop offset=".55" stop-color="#FF6FD8" stop-opacity=".22"/><stop offset="1" stop-color="#FF8A2E" stop-opacity=".08"/></radialGradient>
        <radialGradient id="soma-glow"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="#C9B2FF" stop-opacity=".65"/><stop offset="1" stop-color="#B79BFF" stop-opacity="0"/></radialGradient>
      </defs>
      <g class="brain" aria-hidden="true">
        <path class="b-stem" d="${STEM}"/>
        <path class="b-cb" d="${CEREBELLUM}"/><g class="b-folia" clip-path="url(#cb-clip)">${folia}</g>
        <clipPath id="cb-clip"><path d="${CEREBELLUM}"/></clipPath>
        <path class="b-body" d="${CEREBRUM}"/>
        <path class="b-glow" d="${CEREBRUM}" fill="url(#brain-glow)"/>
        <g class="b-folds" clip-path="url(#brain-clip)">${folds}</g>
        <path class="b-sulc" d="M165 262C220 236 290 228 360 214C380 210 396 200 408 192M318 40C300 85 330 115 310 150C296 178 316 200 300 226"/>
        <path class="b-edge" d="${CEREBRUM}"/>
      </g>
      <g id="net-e"></g><g id="net-p" aria-hidden="true"></g>
      <line id="net-drag" x1="0" y1="0" x2="0" y2="0" aria-hidden="true"/>
      <g id="net-n">${nodes.map(([x, y], i) => `<g class="n" data-n="${i}" tabindex="0" role="button" aria-label="Neuron ${i + 1}"><circle class="halo" cx="${x}" cy="${y}" r="26" fill="url(#soma-glow)"/><path class="dd" d="${dend[i]}"/><circle class="soma" cx="${x}" cy="${y}" r="9"/><circle class="nuc" cx="${x}" cy="${y}" r="3.4"/><circle class="tap" cx="${x}" cy="${y}" r="24"/></g>`).join('')}</g>`;
    const eG = $('#net-e', svg), pG = $('#net-p', svg), dragLine = $('#net-drag', svg);
    let edges, phase, sel, t0, raf, added, removed;
    const key = (a, b) => a < b ? a + '-' + b : b + '-' + a;
    // each connection bends a little, like an axon, not a ruler line
    const curve = (a, b) => {
      const [x1, y1] = nodes[a], [x2, y2] = nodes[b], mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1;
      const s = ((a * 7 + b * 3) % 2 ? 1 : -1) * .18;
      return [x1, y1, mx - dy * s, my + dx * s, x2, y2];
    };
    const qd = c => `M${c[0]} ${c[1]}Q${c[2].toFixed(1)} ${c[3].toFixed(1)} ${c[4]} ${c[5]}`;
    const setTally = () => { tally.textContent = `Built ${added} · Cut ${removed}`; };
    const draw = () => {
      eG.innerHTML = edges.map((e, i) => {
        const d = qd(curve(e.a, e.b));
        return `<path class="e ${e.k}" d="${d}"/>` + (e.k !== 'gone' ? `<path class="hit" data-e="${i}" d="${d}"><title>Connection: click to cut it</title></path>` : '');
      }).join('');
      $$('.n', svg).forEach((g, i) => g.classList.toggle('sel', sel === i));
      pG.innerHTML = edges.map((e, i) => e.k === 'gone' ? '' : `<circle class="pz ${e.k}" r="${e.k === 'old' ? 2.6 : 3.6}" data-e="${i}"/>`).join('');
      setTally();
    };
    const say = t => { msg.textContent = t; };
    const focusNode = i => { const g = svg.querySelector(`.n[data-n="${i}"]`); if (g) g.focus({ preventScroll: true }); };
    const connect = (a, b) => {
      const k = key(a, b), ex = edges.find(e => key(e.a, e.b) === k);
      if (ex && ex.k !== 'gone') say('Those two are already wired together.');
      else if (ex) { ex.k = 'new'; added++; say('Rebuilt a connection you cut.'); }
      else { edges.push({ a, b, k: 'new', t: performance.now() }); added++; say(`New connection grown. ${added} so far.`); }
    };
    const pickNode = i => {
      if (phase !== 'open') { say(phase === 'done' ? 'The window closed. What you built stayed. Hit "Try again" to reset.' : 'Locked: as we get older, these windows get hard to reopen. Use the master key first.'); return; }
      if (sel === null) { sel = i; draw(); say('Now pick a second neuron, or drag from one neuron to another.'); focusNode(i); return; }
      if (sel === i) { sel = null; draw(); focusNode(i); return; }
      connect(sel, i); sel = null; draw(); focusNode(i);
    };
    const pickEdge = i => {
      if (phase !== 'open') return;
      const e = edges[i];
      if (e.k === 'old') { e.k = 'gone'; removed++; say('Cut. That old connection is gone.'); }
      else if (e.k === 'new') { edges.splice(i, 1); added--; say('Undid that one.'); }
      draw();
    };
    // drag from one neuron to another to grow a connection (a plain click still works)
    const toSvg = ev => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
    const nearest = p => { let best = -1, bd = 30; nodes.forEach(([x, y], i) => { const d = Math.hypot(x - p.x, y - p.y); if (d < bd) { bd = d; best = i; } }); return best; };
    let drag = null, skipClick = false;
    svg.addEventListener('pointerdown', ev => {
      const n = ev.target.closest('.n');
      if (!n || phase !== 'open') return;
      drag = { from: +n.dataset.n, moved: false, id: ev.pointerId };
    });
    svg.addEventListener('pointermove', ev => {
      if (!drag) return;
      const p = toSvg(ev), [x, y] = nodes[drag.from];
      if (!drag.moved && Math.hypot(p.x - x, p.y - y) < 14) return;
      if (!drag.moved) { drag.moved = true; try { svg.setPointerCapture(drag.id); } catch (e) {} }
      dragLine.setAttribute('x1', x); dragLine.setAttribute('y1', y);
      dragLine.setAttribute('x2', p.x.toFixed(1)); dragLine.setAttribute('y2', p.y.toFixed(1));
      svg.classList.add('dragging');
      const t = nearest(p);
      $$('.n', svg).forEach((g, i) => g.classList.toggle('target', i === t && i !== drag.from));
    });
    const endDrag = ev => {
      if (!drag) return;
      const d = drag; drag = null;
      svg.classList.remove('dragging');
      $$('.n.target', svg).forEach(g => g.classList.remove('target'));
      if (!d.moved) return; // a click: handled by the click event
      skipClick = true; setTimeout(() => { skipClick = false; }, 0);
      const t = nearest(toSvg(ev));
      if (t >= 0 && t !== d.from) { sel = null; connect(d.from, t); draw(); }
      else say('Let go on another neuron to connect them.');
    };
    svg.addEventListener('pointerup', endDrag);
    svg.addEventListener('pointercancel', () => { drag = null; svg.classList.remove('dragging'); });
    svg.addEventListener('click', ev => {
      if (skipClick) return;
      const n = ev.target.closest('.n'); if (n) return pickNode(+n.dataset.n);
      const h = ev.target.closest('.hit'); if (h) pickEdge(+h.dataset.e);
    });
    svg.addEventListener('keydown', ev => {
      const n = ev.target.closest('.n');
      if (n && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); pickNode(+n.dataset.n); }
    });
    // signals travel down every live connection; only animates while the panel is on screen
    let visible = false, praf = 0;
    const pulse = now => {
      praf = 0;
      if (!visible || reduce) return;
      const speed = phase === 'open' ? 1 / 900 : phase === 'done' ? 1 / 1300 : 1 / 2600;
      $$('.pz', pG).forEach(c => {
        const i = +c.dataset.e, e = edges[i]; if (!e) return;
        const q = curve(e.a, e.b), dir = (e.a + e.b) % 2 ? 1 : -1;
        let t = ((now * speed + i * .37) % 1); if (dir < 0) t = 1 - t;
        const u = 1 - t, x = u * u * q[0] + 2 * u * t * q[2] + t * t * q[4], y = u * u * q[1] + 2 * u * t * q[3] + t * t * q[5];
        c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1));
        c.style.opacity = Math.sin(Math.PI * t).toFixed(2);
      });
      praf = requestAnimationFrame(pulse);
    };
    new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && !praf) praf = requestAnimationFrame(pulse); }).observe(svg);
    const reset = () => {
      edges = start.map(([a, b]) => ({ a, b, k: 'old' }));
      phase = 'closed'; sel = null; added = 0; removed = 0;
      box.className = 'panel'; state.textContent = 'Locked';
      timerBar.style.width = '0'; svg.style.setProperty('--p', 0);
      btnOpen.textContent = 'Use the master key'; btnOpen.disabled = false; btnClose.disabled = true;
      draw();
    };
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / DUR);
      timerBar.style.width = ((1 - p) * 100) + '%';
      svg.style.setProperty('--p', (1 - p * p).toFixed(3));
      if (p >= 1) close(); else raf = requestAnimationFrame(tick);
    };
    const open = () => {
      if (phase === 'done') { reset(); return; }
      phase = 'open'; box.className = 'panel open'; state.textContent = 'Window open';
      btnOpen.disabled = true; btnClose.disabled = false;
      say('Open. Drag from one neuron to another to grow a connection, or click an old grey one to cut it.');
      t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
      draw();
    };
    const close = () => {
      cancelAnimationFrame(raf);
      phase = 'done'; sel = null; box.className = 'panel done'; state.textContent = 'Closed again';
      edges.forEach(e => { if (e.k === 'new') e.k = 'kept'; });
      timerBar.style.width = '0'; svg.style.setProperty('--p', 0);
      btnOpen.disabled = false; btnOpen.textContent = 'Try again'; btnClose.disabled = true;
      draw();
      say(added || removed
        ? `Closed. You built ${added} and removed ${removed}, and those changes stayed. What happens while it’s open is what sticks.`
        : 'Closed, and nothing changed. The window only matters if something happens while it’s open.');
    };
    btnOpen.addEventListener('click', open);
    btnClose.addEventListener('click', close);
    reset();
  }

  /* ---------- 5. the blind test ---------- */
  {
    const caps = $('#caps');
    const kinds = ['real', 'real', 'real', 'empty', 'empty', 'empty'];
    caps.innerHTML = kinds.map((k, i) => `<div class="capx ${k}" data-i="${i}"><span class="lab">${k === 'real' ? 'Real' : 'Empty'}</span></div>`).join('');
    let mixed = false;
    $('#mix').addEventListener('click', () => {
      const els = $$('.capx', caps);
      const before = els.map(e => e.getBoundingClientRect().left);
      if (!mixed) {
        const order = [4, 1, 5, 0, 3, 2];
        els.forEach((e, i) => { e.style.order = order[i]; $('.lab', e).textContent = '?'; });
        caps.classList.add('mixed'); mixed = true;
      } else {
        els.forEach((e, i) => { e.style.order = ''; $('.lab', e).textContent = kinds[i] === 'real' ? 'Real' : 'Empty'; });
        caps.classList.remove('mixed'); mixed = false;
      }
      $('#blind').classList.toggle('off', mixed);
      $('#mix').setAttribute('aria-pressed', String(mixed));
      $('.sw-l', $('#mix')).textContent = mixed ? 'Turn the lights on' : 'Turn the lights off';
      $('#mix-l').textContent = mixed ? 'Lights off and shuffled: nobody can tell which capsule is real.' : 'Lights on: you can see which capsule is real.';
      if (!reduce) els.forEach((e, i) => {
        const dx = before[i] - e.getBoundingClientRect().left;
        e.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.2,.8,.2,1)' });
      });
    });

    const grid = $('#dotgrid');
    grid.innerHTML = Array.from({ length: 100 }, (_, i) => `<circle cx="${16 + (i % 10) * 32}" cy="${16 + Math.floor(i / 10) * 32}" r="12"/>`).join('');
    const dots = $$('circle', grid), range = $('#c-range'), out = $('#c-out');
    const showGuess = () => { const g = +range.value; out.textContent = g + '%'; dots.forEach((d, i) => d.classList.toggle('g', i < g)); };
    range.addEventListener('input', showGuess); showGuess();
    $('#c-reveal').addEventListener('click', () => {
      const g = +range.value;
      $('#c-controls').classList.add('done');
      dots.forEach(d => d.classList.remove('g'));
      const fill = i => { if (i >= 72) return; dots[i].classList.add('on'); };
      if (reduce) for (let i = 0; i < 72; i++) fill(i);
      else for (let i = 0; i < 72; i++) setTimeout(() => fill(i), i * 14);
      $('#pct').textContent = '72%';
      $('#pct-l').textContent = 'of guesses were right. Each dot is 1% of guesses.';
      const d = 72 - g;
      $('#c-result').textContent = Math.abs(d) <= 5
        ? `You guessed ${g}%. Close. People could usually tell, so expectation was in play.`
        : `You guessed ${g}%. The real number was 72%: people could usually tell, so expectation was in play.`;
    });
  }

  /* ---------- 6. try to separate them ---------- */
  {
    const svg = $('#venn'), msg = $('#venn-msg');
    const R = 112, CY = 200, REST = [266, 374];
    const LIM = [[R + 8, REST[0]], [REST[1], 640 - R - 8]]; // each circle can only be pulled outward
    const pos = REST.slice(), vel = [0, 0];
    let drag = -1, tries = 0, wasApart = false, raf = 0;
    svg.innerHTML = `
      <g class="c" data-c="0" tabindex="0" role="slider" aria-label="The drug circle" aria-valuemin="${LIM[0][0]}" aria-valuemax="${LIM[0][1]}">
        <circle r="${R}" cy="${CY}" fill="#A88EFF" fill-opacity=".18" stroke="#A88EFF" stroke-width="3"/>
        <text text-anchor="end" x="20" y="${CY - R - 18}" font-size="24" font-weight="600" fill="#C9B2FF">The drug</text>
      </g>
      <g class="c" data-c="1" tabindex="0" role="slider" aria-label="The experience and expectation circle" aria-valuemin="${LIM[1][0]}" aria-valuemax="${LIM[1][1]}">
        <circle r="${R}" cy="${CY}" fill="#D9822B" fill-opacity=".16" stroke="#D9822B" stroke-width="3"/>
        <text text-anchor="start" x="-40" y="${CY - R - 46}" font-size="24" font-weight="600" fill="#FFB070">Experience +</text><text text-anchor="start" x="-40" y="${CY - R - 18}" font-size="24" font-weight="600" fill="#FFB070">expectation</text>
      </g>
      <g id="mid" pointer-events="none"><text text-anchor="middle" y="${CY - 4}" font-size="24" font-weight="700" fill="#F5ECE2">the</text><text text-anchor="middle" y="${CY + 26}" font-size="24" font-weight="700" fill="#F5ECE2">medicine</text></g>`;
    const gs = $$('.c', svg), mid = $('#mid', svg);
    const render = () => {
      gs.forEach((g, i) => { g.setAttribute('transform', `translate(${pos[i]},0)`); g.setAttribute('aria-valuenow', Math.round(pos[i])); });
      const gap = pos[1] - pos[0], overlap = Math.max(0, 2 * R - gap), base = 2 * R - (REST[1] - REST[0]);
      mid.setAttribute('transform', `translate(${(pos[0] + pos[1]) / 2},0)`);
      mid.style.opacity = Math.min(1, overlap / base).toFixed(2);
      if (overlap <= 0 && !wasApart) { wasApart = true; tries++; msg.textContent = 'Pulled apart. Now let go.'; }
    };
    const spring = () => {
      let moving = false;
      for (let i = 0; i < 2; i++) {
        if (i === drag) continue;
        vel[i] = vel[i] * .78 + (REST[i] - pos[i]) * .11; pos[i] += vel[i];
        if (Math.abs(vel[i]) > .05 || Math.abs(REST[i] - pos[i]) > .3) moving = true; else { pos[i] = REST[i]; vel[i] = 0; }
      }
      render();
      if (moving || drag >= 0) raf = requestAnimationFrame(spring);
      else if (wasApart) { wasApart = false; msg.textContent = tries > 1 ? `Still snapping back (${tries} tries). If the brain rewires while you experience things, the experience is part of the medicine.` : 'They snap right back. If the brain rewires while you experience things, the experience is part of the medicine.'; }
    };
    const kick = () => { cancelAnimationFrame(raf); if (reduce && drag < 0) { pos[0] = REST[0]; pos[1] = REST[1]; render(); if (wasApart) { wasApart = false; msg.textContent = 'They snap right back. If the brain rewires while you experience things, the experience is part of the medicine.'; } return; } raf = requestAnimationFrame(spring); };
    const toX = ev => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()).x; };
    let off = 0;
    gs.forEach((g, i) => {
      g.addEventListener('pointerdown', ev => { drag = i; off = toX(ev) - pos[i]; g.setPointerCapture(ev.pointerId); kick(); });
      g.addEventListener('pointermove', ev => { if (drag !== i) return; pos[i] = Math.max(LIM[i][0], Math.min(LIM[i][1], toX(ev) - off)); vel[i] = 0; render(); });
      const up = () => { if (drag === i) { drag = -1; kick(); } };
      g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
      g.addEventListener('keydown', ev => {
        const step = ev.shiftKey ? 40 : 20;
        if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
          ev.preventDefault(); drag = i;
          pos[i] = Math.max(LIM[i][0], Math.min(LIM[i][1], pos[i] + (ev.key === 'ArrowRight' ? step : -step))); render();
        }
      });
      g.addEventListener('keyup', ev => { if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { drag = -1; kick(); } });
    });
    render();
  }

  /* ---------- sources ---------- */
  {
    const S = [
      { t: 's', tag: 'SCHOLARLY', c: 'Goodwin, Guy M., et al. “Single-Dose Psilocybin for a Treatment-Resistant Episode of Major Depression.” <i>The New England Journal of Medicine</i>, vol. 387, no. 18, 3 Nov. 2022, pp. 1637-48.', u: 'https://doi.org/10.1056/NEJMoa2206443', use: 'The trial behind the chart: 233 adults, one dose, 12 vs 5.4 points.' },
      { t: 's', tag: 'SCHOLARLY', c: 'Szigeti, Balázs, et al. “Self-Blinding Citizen Science to Explore Psychedelic Microdosing.” <i>eLife</i>, vol. 10, Mar. 2021, e62878.', u: 'https://doi.org/10.7554/eLife.62878', use: 'The strongest argument against: the placebo problem.' },
      { t: 'p', tag: 'POPULAR', c: 'Hopkin, Karen. “Psychedelics Can Reopen Periods of Heightened Brain Plasticity.” <i>BrainFacts.org</i>, Society for Neuroscience, 15 May 2024.', u: 'https://www.brainfacts.org/thinking-sensing-and-behaving/brain-development/2024/psychedelics-can-reopen-periods-of-heightened-brain-plasticity--051524', use: 'How it might work: critical periods and the “master key.”' },
      { t: 'p', tag: 'POPULAR', c: 'Pollan, Michael. “The Trip Treatment.” <i>The New Yorker</i>, vol. 90, no. 47, 9 Feb. 2015, pp. 36+.', u: 'https://research.ebsco.com/plink/33f8b412-5187-3aa1-bc06-0c1db4e06d11', use: 'The hopeful view: judge it “by its fruits.”' },
      { t: 'p', tag: 'POPULAR', c: 'Kuntz, Leah. “NDA Submission Complete: COMP360 Psilocybin for Treatment-Resistant Depression.” <i>Psychiatric Times</i>, 11 Nov. 2026.', u: 'https://www.psychiatrictimes.com/view/nda-submission-complete-comp360-psilocybin-for-treatment-resistant-depression', use: 'Background: the FDA filing.' },
      { t: 'p', tag: 'POPULAR', c: 'Stone, Will. “FDA Gives Thumbs Down to MDMA for Now, Demanding Further Research.” <i>NPR</i>, 9 Aug. 2024.', u: 'https://www.npr.org/sections/shots-health-news/2024/08/09/nx-s1-5068634/mdma-therapy-fda-decision-ptsd-psychedelic-treatment', use: 'Background: the 2024 MDMA rejection.' },
      { t: 'x', tag: 'PRESS', c: 'Compass Pathways. “Compass Pathways Completes COMP360 Psilocybin New Drug Application to U.S. FDA for Treatment-Resistant Depression.” 9 Nov. 2026.', u: 'https://ir.compasspathways.com/News--Events-/news/news-details/2026/Compass-Pathways-Completes-COMP360-Psilocybin-New-Drug-Application-to-U-S--FDA-for-Treatment-Resistant-Depression/default.aspx', use: 'Current status: still under review, still Schedule I.' }
    ];
    const list = $('#src-list');
    list.innerHTML = S.map(s => `<li class="src" data-t="${s.t}"><span class="tag"><b class="${s.t === 's' ? 'scholarly' : 'popular'}">${s.tag}</b></span><p class="cit">${s.c}</p><p class="use">${esc(s.use)}</p><a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.u.startsWith('https://doi.org') ? s.u.replace('https://', '') : new URL(s.u).hostname.replace(/^www\./, '') + ' ↗')}</a></li>`).join('');
    $$('.filters .chip').forEach(b => b.addEventListener('click', () => {
      $$('.filters .chip').forEach(x => x.classList.toggle('on', x === b));
      $$('.src', list).forEach(li => { li.hidden = !(b.dataset.f === 'all' || li.dataset.t === b.dataset.f); });
    }));
  }

  /* ---------- gallery arrows ---------- */
  {
    const gal = $('#gal');
    const step = dir => { const w = gal.querySelector('img').getBoundingClientRect().width + 18; gal.scrollBy({ left: dir * w, behavior: reduce ? 'auto' : 'smooth' }); };
    $('#gal-prev').addEventListener('click', () => step(-1));
    $('#gal-next').addEventListener('click', () => step(1));
    gal.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } });
  }

  /* =====================================================================
     THE MUSHROOM HOUSE
     Outside at night, you walk up to the round door. Inside, it's first person:
     nine rooms laid out like a maze, and the path turns left and right through
     glowing archways, one room per step of the argument.
     ===================================================================== */
  const DEG = Math.PI / 180;

  /* ---------- outside: the mushroom house at night ---------- */
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const tourEl = $('#tour'), ext = $('#ext'), extSvg = $('#ext svg'), copy = $('#tour-copy');
  const leaf = $('#door-leaf'), flash = $('#flash'), vp = $('#vp'), cam = $('#cam');
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  $('#stars').innerHTML = Array.from({ length: 170 }, () => `<circle cx="${(rnd() * 4400 - 1400).toFixed(0)}" cy="${(rnd() * 1300 - 650).toFixed(0)}" r="${(rnd() * 1.7 + .3).toFixed(1)}" opacity="${(rnd() * .7 + .2).toFixed(2)}"/>`).join('');
  const FLY = ['#FFB45C', '#FF6FD8', '#6FF2E6', '#FFD27A', '#B79BFF'];
  $('#flies').innerHTML = Array.from({ length: 34 }, (_, i) => `<circle class="fly" cx="${(700 + rnd() * 800).toFixed(0)}" cy="${(420 + rnd() * 520).toFixed(0)}" r="${(rnd() * 2.6 + 1.4).toFixed(1)}" fill="${FLY[i % FLY.length]}" style="animation-delay:${(-rnd() * 9).toFixed(1)}s;animation-duration:${(5 + rnd() * 7).toFixed(1)}s"/>`).join('');
  let narrow = false, vb0 = [0, 0, 1000, 1000], zo = [.5, .5], lastZoom = -1;
  const fitExt = () => {
    const SW = innerWidth, SH = innerHeight;
    narrow = SW < 1100;
    let vbW = 1000 * SW / SH, vbH = 1000;
    if (vbW < 780) { vbW = 780; vbH = vbW * SH / SW; }
    const hx = narrow ? .5 : .66;
    vb0 = [1080 - hx * vbW, 1000 - vbH, vbW, vbH];
    extSvg.setAttribute('viewBox', vb0.map(v => v.toFixed(1)).join(' '));
    ext.style.display = '';
    // the zoom centers on the door: find it as a fraction of the screen
    const d = $('#door-glow').getBoundingClientRect(), e = ext.getBoundingClientRect();
    zo = [(d.left + d.width / 2 - e.left) / e.width, (d.top + d.height * .6 - e.top) / e.height];
    lastZoom = -1;
  };
  const tourProgress = () => {
    const span = tourEl.offsetHeight - innerHeight;
    return span > 0 ? Math.min(1, Math.max(0, (scrollY - tourEl.offsetTop) / span)) : 0;
  };
  let inTour = true;
  const drawExt = () => {
    const p = reduce ? 0 : tourProgress();
    inTour = scrollY < tourEl.offsetTop + tourEl.offsetHeight;
    if (!inTour) { ext.style.display = 'none'; flash.style.display = 'none'; return; }
    ext.style.display = ''; flash.style.display = '';
    // zoom toward the door by shrinking the SVG's viewBox, not with a CSS scale(48): a scaled layer made the
    // browser keep the house drawn 48x too big (about 1 GB), which went black when you scrolled back to the start
    const z = smooth(.1, .9, p), S = Math.pow(48, z * z);
    // the fireflies and glows freeze once you start walking in: animated, each one gets its own GPU layer drawn at the zoom
    ext.classList.toggle('zooming', p > .06);
    if (Math.abs(S - lastZoom) > 1e-4) {
      lastZoom = S;
      const [x0, y0, w, h] = vb0, px = x0 + zo[0] * w, py = y0 + zo[1] * h;
      extSvg.setAttribute('viewBox', `${(px - zo[0] * w / S).toFixed(2)} ${(py - zo[1] * h / S).toFixed(2)} ${(w / S).toFixed(2)} ${(h / S).toFixed(2)}`);
    }
    leaf.style.transform = `scaleX(${(1 - smooth(.42, .66, p)).toFixed(3)})`;
    ext.style.opacity = (1 - smooth(.86, .96, p)).toFixed(3);
    flash.style.opacity = (smooth(.7, .86, p) * (1 - smooth(.9, 1, p))).toFixed(3);
    copy.style.opacity = (1 - smooth(.02, .16, p)).toFixed(3);
    copy.style.transform = `translateY(${(-p * 220).toFixed(1)}px)`;
  };

  /* ---------- inside: a maze of first-person rooms ---------- */
  const rooms = $$('main > .room');
  const H3 = 860, D3 = 1700, EYE = 110, ZD = .62 * D3;
  const R3 = [
    { sign: 'Front door', wall: ['#2C170F', '#140907'], g1: 'rgba(255,140,50,.42)', g2: 'rgba(255,90,40,.22)', light: '#FF9A3C', gill: 'rgba(255,165,90,.26)', pool: 'rgba(255,130,50,.26)', shrooms: ['#E2552B', '#FF8A3D', '#C9412A'], spores: ['#FFB45C', '#FF7A3C', '#FFD27A'], n: 18 },
    { sign: 'Waiting room', wall: ['#28140E', '#120807'], g1: 'rgba(255,150,70,.3)', g2: 'rgba(200,80,60,.2)', light: '#FFA552', gill: 'rgba(255,160,90,.2)', pool: 'rgba(255,140,60,.2)', shrooms: ['#D9682E', '#B8402A'], spores: ['#FFB45C', '#FF8A5C'], n: 14, extra: 'pills', fake: true },
    { sign: 'The lab', wall: ['#0E1F22', '#061012'], g1: 'rgba(70,235,220,.3)', g2: 'rgba(255,140,60,.2)', light: '#6FF2E6', gill: 'rgba(100,240,230,.18)', pool: 'rgba(70,220,210,.2)', shrooms: ['#3FD6C8', '#FF8A3D', '#2FB8AA'], spores: ['#6FF2E6', '#FFB45C'], n: 18, extra: 'tubes', fake: true },
    { sign: 'The window', wall: ['#1E1230', '#0C0716'], g1: 'rgba(170,120,255,.34)', g2: 'rgba(255,110,200,.22)', light: '#B79BFF', gill: 'rgba(195,155,255,.22)', pool: 'rgba(160,120,255,.22)', shrooms: ['#9C6BFF', '#FF6FD8', '#7A5CFF'], spores: ['#C9B2FF', '#FF6FD8', '#6FF2E6'], n: 22, extra: 'ports' },
    { sign: 'The dark room', wall: ['#0C0706', '#040202'], g1: 'rgba(255,110,40,.14)', g2: 'rgba(140,30,10,.12)', light: '#FF7A2A', gill: 'rgba(255,120,60,.07)', pool: 'rgba(255,100,40,.14)', shrooms: ['#6A2416'], spores: ['#FF5A2A'], n: 7, flicker: 'hard', extra: 'bulb' },
    { sign: 'Living room', wall: ['#2C0F24', '#140611'], g1: 'rgba(255,80,200,.34)', g2: 'rgba(255,150,60,.28)', light: '#FF6FD8', gill: 'rgba(255,130,225,.24)', pool: 'rgba(255,90,200,.22)', shrooms: ['#FF4FB8', '#FF8A3D', '#B06BFF', '#4FE0D2'], spores: ['#FF6FD8', '#FFB45C', '#6FF2E6', '#C9B2FF'], n: 28, extra: 'mandala', shift: true, fake: true },
    { sign: 'Treatment room', wall: ['#2E2013', '#161009'], g1: 'rgba(255,205,130,.34)', g2: 'rgba(255,175,95,.2)', light: '#FFD08A', gill: 'rgba(255,215,160,.15)', pool: 'rgba(255,200,120,.24)', shrooms: ['#E8A85C', '#D99550'], spores: ['#FFE0A8'], n: 9, flicker: 'none' },
    { sign: 'The hallway', W: 1000, wall: ['#22150F', '#100907'], g1: 'rgba(255,150,70,.26)', g2: 'rgba(255,100,160,.16)', light: '#FFA552', gill: 'rgba(255,160,90,.18)', pool: 'rgba(255,140,60,.18)', shrooms: ['#FF8A3D'], spores: ['#FFB45C', '#FF6FD8'], n: 12, extra: 'frames' },
    { sign: 'The way out', wall: ['#241911', '#110B07'], g1: 'rgba(255,230,190,.32)', g2: 'rgba(150,200,255,.22)', light: '#FFE7C2', gill: 'rgba(255,230,200,.16)', pool: 'rgba(255,230,190,.22)', shrooms: ['#E8B87C', '#9FC6FF'], spores: ['#FFF1D6', '#BFD8FF'], n: 12, extra: 'daylight', flicker: 'none' }
  ];

  /* the maze: each room's way out goes left (L), right (R) or straight on (S) */
  const EXITS = 'RLLRRLSLS';
  const toW = (L, x, z) => [L.ox + x * L.c + z * L.s, L.oz - x * L.s + z * L.c];
  const LAY = [];
  {
    let ox = 0, oz = 0, ps = 0;
    R3.forEach((r, i) => {
      const L = { ox, oz, ps, W: r.W || 1500, e: EXITS[i], c: Math.cos(ps * DEG), s: Math.sin(ps * DEG) };
      LAY.push(L);
      [ox, oz] = toW(L, L.e === 'S' ? 0 : (L.e === 'L' ? -1 : 1) * L.W / 2, L.e === 'S' ? -D3 : -ZD);
      ps += L.e === 'L' ? 90 : L.e === 'R' ? -90 : 0;
    });
  }
  // the walking line through each room (a cubic curve in the room's own coordinates)
  const ctrl = L => {
    if (L.e === 'S') return [[0, 0], [0, -D3 / 3], [0, -2 * D3 / 3], [0, -D3]];
    const sx = L.e === 'L' ? -1 : 1;
    return [[0, 0], [0, -ZD * .7], [sx * L.W / 2 * .45, -ZD], [sx * L.W / 2, -ZD]];
  };
  const bez = (q, t, j) => { const u = 1 - t; return u * u * u * q[0][j] + 3 * u * u * t * q[1][j] + 3 * u * t * t * q[2][j] + t * t * t * q[3][j]; };
  const PX = [], PZ = [], PL = [], RS = [];
  {
    let len = 0;
    LAY.forEach((L, i) => {
      const q = ctrl(L);
      RS.push(len);
      for (let k = i ? 1 : 0; k <= 40; k++) {
        const [x, z] = toW(L, bez(q, k / 40, 0), bez(q, k / 40, 1));
        if (PX.length) len += Math.hypot(x - PX[PX.length - 1], z - PZ[PZ.length - 1]);
        PX.push(x); PZ.push(z); PL.push(len);
      }
    });
    RS.push(len);
  }
  const TOTAL = RS[RS.length - 1];
  const at = s => {
    const n = PX.length - 1;
    if (s <= 0) return [PX[0], PZ[0]];
    if (s >= TOTAL) { const dx = PX[n] - PX[n - 1], dz = PZ[n] - PZ[n - 1], m = Math.hypot(dx, dz), e = s - TOTAL; return [PX[n] + dx / m * e, PZ[n] + dz / m * e]; }
    let lo = 0, hi = n;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (PL[mid] <= s) lo = mid; else hi = mid; }
    const f = (s - PL[lo]) / (PL[hi] - PL[lo] || 1);
    return [PX[lo] + (PX[hi] - PX[lo]) * f, PZ[lo] + (PZ[hi] - PZ[lo]) * f];
  };
  // face where the path is about to go, so the camera starts turning before the corner
  const headAt = s => { const [x0, z0] = at(s), [x1, z1] = at(s + 380); return Math.atan2(-(x1 - x0), -(z1 - z0)) / DEG; };

  // Faces are built at K of their size and scaled up in 3D: they are soft gradients, so a third of the
  // pixels looks the same but costs a ninth of the GPU tile memory (the cause of the old scroll glitches).
  const K = .34;
  const face = (cls, w, h, tf, inner = '', st = '') => `<div class="f ${cls}" style="width:${(w * K).toFixed(1)}px;height:${(h * K).toFixed(1)}px;margin:${(-h * K / 2).toFixed(1)}px 0 0 ${(-w * K / 2).toFixed(1)}px;transform:${tf} scale(${(1 / K).toFixed(4)});${st}">${inner ? `<div class="fi" style="width:${w}px;height:${h}px;transform:scale(${K})">${inner}</div>` : ''}</div>`;
  const bb = (cls, x, y, z, inner = '', st = '') => `<div class="${cls}" style="transform:translate3d(${x.toFixed(0)}px,${y.toFixed(0)}px,${z.toFixed(0)}px);${st}">${inner}</div>`;
  const SHROOM = `<svg viewBox="-60 -40 220 190" class="sh"><ellipse cx="50" cy="70" rx="105" ry="80" fill="var(--c)" opacity=".28"/><ellipse cx="50" cy="126" rx="40" ry="5" fill="var(--c)" opacity=".45"/><path d="M42 58Q37 96 35 128H65Q63 96 58 58Z" fill="#EAD7C3" opacity=".9"/><path d="M4 62Q8 14 50 10Q92 14 96 62Q50 74 4 62Z" fill="var(--c)"/><path d="M14 40Q30 18 50 16" stroke="#fff" stroke-opacity=".45" stroke-width="3" fill="none"/><g fill="#fff" opacity=".55"><circle cx="34" cy="34" r="5"/><circle cx="62" cy="28" r="6"/><circle cx="76" cy="46" r="4"/></g><path d="M8 62Q50 74 92 62" stroke="#fff" stroke-opacity=".35" fill="none"/></svg>`;
  const holeMask = dx => { const m = `radial-gradient(ellipse calc(240px*var(--k)) calc(310px*var(--k)) at ${dx}% 68%,transparent 98%,#000 100%)`; return `-webkit-mask-image:${m};mask-image:${m}`; };
  // glowing mycelium threads on the floor, plus a trail of light along the way through
  const floorArt = (L, q) => {
    const W = L.W; let d = '';
    const grow = (x, y, a, n, depth) => {
      let p = `M${x.toFixed(0)} ${y.toFixed(0)}`;
      for (let j = 0; j < n; j++) {
        a += (rnd() - .5) * .9; x += Math.cos(a) * 46; y += Math.sin(a) * 46;
        p += `L${x.toFixed(0)} ${y.toFixed(0)}`;
        if (depth < 2 && rnd() < .3) grow(x, y, a + (rnd() > .5 ? .8 : -.8), Math.max(3, n - j - 2), depth + 1);
      }
      d += p;
    };
    for (let k = 0; k < 8; k++) {
      const side = k % 3;
      if (side === 0) grow(0, rnd() * D3, (rnd() - .5) * .8, 9, 0);
      else if (side === 1) grow(W, rnd() * D3, Math.PI + (rnd() - .5) * .8, 9, 0);
      else grow(rnd() * W, 0, Math.PI / 2 + (rnd() - .5) * .8, 9, 0);
    }
    const P = ([x, z]) => `${(x + W / 2).toFixed(0)} ${(z + D3).toFixed(0)}`;
    const trail = `M${P(q[0])}C${P(q[1])} ${P(q[2])} ${P(q[3])}`;
    return `<svg class="myc" width="${W}" height="${D3}" viewBox="0 0 ${W} ${D3}"><path class="m-glow" d="${d}"/><path class="m-core" d="${d}"/><path class="trail-glow" d="${trail}"/><path class="trail" d="${trail}"/></svg>`;
  };
  cam.innerHTML = R3.map((r, i) => {
    seed = 101 + i * 37;
    const L = LAY[i], W = L.W, zc = -D3 / 2, q = ctrl(L);
    const vars = `--w1:${r.wall[0]};--w2:${r.wall[1]};--g1:${r.g1};--g2:${r.g2};--l:${r.light};--gill:${r.gill};--pool:${r.pool}`;
    const nx = R3[i + 1];
    const doorTo = `<div class="sign"><span>${nx ? String(i + 2).padStart(2, '0') : '→'}</span>${nx ? nx.sign : 'Outside'}</div>`;
    const arch = dx => `<div class="ring" style="left:${dx}%"></div>${doorTo.replace('class="sign"', `class="sign" style="left:${dx}%"`)}`;
    const fake = dx => `<div class="fake" style="left:${dx}%"></div>`;
    // door position along each wall, in % of that wall's width (null = no door)
    const dL = L.e === 'L' ? 62 : null, dR = L.e === 'R' ? 38 : null;
    const deco = dx => {
      const ok = p => dx === null || Math.abs(p - dx) > 24;
      let s = '';
      if (r.extra === 'ports') [24, 50, 78].filter(ok).slice(0, 2).forEach(p => { s += `<i class="port" style="left:${p - 9}%;top:20%"></i>`; });
      if (r.extra === 'frames') [16, 44, 72].filter(ok).forEach(p => { s += `<i class="frame" style="left:${p - 7}%"></i>`; });
      return s;
    };
    // a dead-end archway on a blank wall makes it feel like a maze
    const sideL = dL !== null ? arch(dL) : (r.fake && L.e === 'R' ? fake(44) : '') + deco(null);
    const sideR = dR !== null ? arch(dR) : (r.fake && L.e === 'L' ? fake(56) : '') + deco(null);
    let back = L.e === 'S' ? arch(50) : fake(50);
    if (r.extra === 'mandala') back += '<div class="mandala"></div>';
    let s = `<div class="r3" data-i="${i}" style="${vars};transform:translate3d(${L.ox.toFixed(0)}px,0,${L.oz.toFixed(0)}px) rotateY(${L.ps}deg)">`;
    s += face('floor', W, D3, `translate3d(0,${H3 / 2}px,${zc}px) rotateX(90deg)`, floorArt(L, q));
    s += face('ceil', W, D3, `translate3d(0,${-H3 / 2}px,${zc}px) rotateX(-90deg)`);
    s += face('wall side', D3, H3, `translate3d(${-W / 2}px,0,${zc}px) rotateY(90deg)`, dL !== null ? arch(dL) + deco(dL) : sideL, dL !== null ? holeMask(dL) : '');
    s += face('wall side', D3, H3, `translate3d(${W / 2}px,0,${zc}px) rotateY(-90deg)`, dR !== null ? arch(dR) + deco(dR) : sideR, dR !== null ? holeMask(dR) : '');
    s += face('wall back', W, H3, `translate3d(0,0,${-D3}px)`, back, L.e === 'S' ? holeMask(50) : '');
    if (r.extra === 'daylight') s += face('day', 4200, 2600, `translate3d(0,0,${-D3 - 900}px)`);
    const lights = r.extra === 'bulb' ? [[0, -H3 * .3, zc]] : [[-W * .3, -H3 * .26, -D3 * .3], [W * .3, -H3 * .2, -D3 * .62], [0, -H3 * .36, -D3 * .92]];
    lights.forEach(([x, y, z], k) => { s += bb(`orb${r.extra === 'bulb' ? ' bulb' : ''}${r.flicker === 'none' ? ' steady' : r.flicker === 'hard' ? ' hard' : ''}${r.shift && k !== 1 ? ' shift' : ''}`, x, y, z, '', `animation-delay:${(-rnd() * 5).toFixed(1)}s`); });
    // keep mushrooms out of the doorway on the side you leave by
    const spot = (dir, lo, span) => {
      let z = D3 * (lo + span * rnd());
      if ((L.e === 'L' && dir < 0) || (L.e === 'R' && dir > 0)) if (Math.abs(z - ZD) < 360) z = z < ZD ? ZD - 380 - rnd() * 200 : Math.min(D3 - 120, ZD + 380 + rnd() * 120);
      return -z;
    };
    r.shrooms.forEach((c, k) => {
      const big = 150 + rnd() * 260, dir = k % 2 ? 1 : -1;
      s += bb('shroom', dir * (W / 2 - 120 - rnd() * 160), H3 / 2, spot(dir, .18, .62), SHROOM, `--c:${c};--sw:${(big * .77).toFixed(0)}px;--sh:${big.toFixed(0)}px`);
      if (r.n > 10) { const sm = 60 + rnd() * 70; s += bb('shroom', -dir * (W / 2 - 90 - rnd() * 120), H3 / 2, spot(-dir, .15, .7), SHROOM, `--c:${r.shrooms[(k + 1) % r.shrooms.length]};--sw:${(sm * .77).toFixed(0)}px;--sh:${sm.toFixed(0)}px`); }
    });
    // a cluster of small glowing mushrooms marks the way out
    const [gx, gz] = L.e === 'S' ? [W / 2 - 150, -D3 + 140] : [(L.e === 'L' ? -1 : 1) * (W / 2 - 110), -ZD + 330];
    [[0, 0, 95], [60, -50, 70], [-40, 60, 55]].forEach(([ax, az, h], k) => { s += bb('shroom', gx + (L.e === 'R' ? -ax : ax), H3 / 2, gz + az, SHROOM, `--c:${r.light};--sw:${(h * .77).toFixed(0)}px;--sh:${h}px`); });
    for (let k = 0; k < Math.ceil(r.n / 2); k++) s += bb('sp', (rnd() - .5) * W * .9, (rnd() - .55) * H3 * .8, -D3 * (.05 + .95 * rnd()), '<i></i>', `--c:${r.spores[k % r.spores.length]};--d:${(5 + rnd() * 7).toFixed(1)}s;--dl:${(-rnd() * 8).toFixed(1)}s`);
    if (r.extra === 'pills') [[-260, -40, .4], [40, -150, .55], [300, -10, .7]].forEach(([x, y, z], k) => { s += bb('pill3', x, y, -D3 * z, `<i style="animation-delay:${-k * 3}s"></i>`); });
    if (r.extra === 'tubes') [[-W / 2 + 110, .3], [-W / 2 + 110, .85], [W / 2 - 110, .4], [W / 2 - 110, .75]].forEach(([x, z]) => { s += bb('tube', x, H3 / 2, -D3 * z); });
    return s + '</div>';
  }).join('');
  const r3 = $$('.r3', cam);
  let PERS = 720, Bs = [], curS = 0, look = [0, 0], lookT = [0, 0], here3 = { x: 0, z: 0, h: 0 };
  const figs = $$('.room .fig-col');
  const fitSticky = () => {
    // fits under the 60px bar: pin it whole. Taller than the window: let it scroll fully in, then pin by its bottom edge.
    figs.forEach(f => { const top = Math.min(96, innerHeight - f.offsetHeight - 12); f.style.top = top === 96 ? '' : `${Math.round(top)}px`; });
  };
  const layoutWorld = () => {
    fitSticky();
    PERS = Math.max(innerWidth / 2, 380);
    vp.style.perspective = PERS + 'px';
    const vh = innerHeight;
    Bs = rooms.map(r => r.getBoundingClientRect().top + scrollY - vh * .6);
    Bs.push($('#sources').getBoundingClientRect().top + scrollY - vh * .6);
  };
  // scroll position to distance walked along the maze path
  const targetS = () => {
    const sc = scrollY;
    if (!Bs.length || sc < Bs[0]) return [0, 0];
    for (let i = 0; i < rooms.length; i++) {
      if (sc < Bs[i + 1]) {
        const t = (sc - Bs[i]) / (Bs[i + 1] - Bs[i]);
        const f = reduce ? .5 : t + .8 / (2 * Math.PI) * Math.sin(2 * Math.PI * t); // linger mid-room, hurry through doors
        return [RS[i] + f * (RS[i + 1] - RS[i]), 0];
      }
    }
    const out = Math.min(1, (sc - Bs[rooms.length]) / innerHeight);
    return [TOTAL + .3 * D3 * out, out];
  };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') lookT = [e.clientX / innerWidth - .5, e.clientY / innerHeight - .5]; }, { passive: true });
  let lastT = 0, onMap = null;
  const frame = now => {
    requestAnimationFrame(frame);
    if (document.hidden) { lastT = 0; return; }
    const dt = lastT ? Math.min(100, now - lastT) : 16; lastT = now;
    const [ts, out] = targetS();
    // follow the scroll on real time (not per frame), so dropped frames never make the camera fall behind
    curS = reduce ? ts : ts + (curS - ts) * Math.exp(-dt / 90);
    if (Math.abs(ts - curS) < .2) curS = ts;
    const lk = 1 - Math.exp(-dt / 350);
    look = look.map((v, i) => v + (lookT[i] - v) * lk);
    const [x, z] = at(curS), head = headAt(curS), still = reduce ? 0 : 1;
    const bob = Math.sin(curS / 150) * 7 * still;
    const roll = (Math.sin(curS / 320) * .6 + Math.sin(now / 1700) * .35) * still;
    const yaw = -head + look[0] * 9 * still;
    const pitch = (look[1] * 6 + Math.sin(now / 2300) * .6) * still;
    cam.style.transform = `translateZ(${PERS}px) rotateZ(${roll.toFixed(3)}deg) rotateX(${pitch.toFixed(3)}deg) rotateY(${yaw.toFixed(3)}deg) translate3d(${(-x).toFixed(1)}px,${(-(EYE + bob)).toFixed(1)}px,${(-z).toFixed(1)}px)`;
    here3 = { x, z, h: head };
    let cur = 0;
    while (cur < R3.length - 1 && curS >= RS[cur + 1]) cur++;
    r3.forEach((el, i) => {
      // the room you're in, the next two along the path, and the last one for a moment after its doorway
      const show = (i >= cur && i <= cur + 2) || (i === cur - 1 && curS - RS[cur] < 260);
      // visibility (not display) keeps each room's layers built, so a room appearing ahead costs no rebuild
      const v = show ? 'visible' : 'hidden';
      if (el.style.visibility !== v) el.style.visibility = v;
    });
    if (onMap) onMap();
    const op = inTour ? smooth(.86, .98, reduce ? 1 : tourProgress()) : 1 - .55 * out;
    vp.style.opacity = op.toFixed(3);
    // fully faded out (outside the house): drop the maze from the GPU so its rooms don't sit in memory
    const vv = op < .005 ? 'hidden' : '';
    if (vp.style.visibility !== vv) vp.style.visibility = vv;
  };

  /* ---------- one scroll + layout loop ---------- */
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => { ticking = false; drawExt(); });
  }, { passive: true });
  let layoutRaf = 0;
  const relayout = () => { cancelAnimationFrame(layoutRaf); layoutRaf = requestAnimationFrame(() => { fitExt(); drawExt(); layoutWorld(); }); };
  fitExt(); drawExt(); layoutWorld();
  requestAnimationFrame(frame);
  addEventListener('resize', relayout);
  new ResizeObserver(relayout).observe($('#house-main'));
  document.fonts && document.fonts.ready.then(relayout);

  /* ---------- plaques slide in as you enter each room ---------- */
  const inObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); inObs.unobserve(e.target); } }), { threshold: .12 });
  rooms.forEach(r => inObs.observe(r));

  /* ---------- where am I + the live map of the maze ---------- */
  const here = $('#here'), planBtn = $('#plan-btn'), planPop = $('#plan-pop'), mini = $('#plan-mini');
  let activeRoom = null, drawMini, setMapLive;
  {
    const boxes = LAY.map(L => {
      const cs = [[-L.W / 2, 0], [L.W / 2, 0], [L.W / 2, -D3], [-L.W / 2, -D3]].map(([x, z]) => toW(L, x, z));
      const xs = cs.map(c => c[0]), zs = cs.map(c => c[1]);
      return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
    });
    const pad = 260, mx0 = Math.min(...boxes.map(b => b.x0)) - pad, mx1 = Math.max(...boxes.map(b => b.x1)) + pad;
    const mz0 = Math.min(...boxes.map(b => b.z0)) - pad, mz1 = Math.max(...boxes.map(b => b.z1)) + pad;
    mini.setAttribute('viewBox', `${mx0.toFixed(0)} ${mz0.toFixed(0)} ${(mx1 - mx0).toFixed(0)} ${(mz1 - mz0).toFixed(0)}`);
    const route = PX.filter((_, k) => k % 2 === 0).map((x, k) => `${x.toFixed(0)},${PZ[k * 2].toFixed(0)}`).join(' ');
    mini.innerHTML = boxes.map((b, i) => `<g class="rm${R3[i].extra === 'bulb' ? ' dk' : ''}" data-id="${rooms[i].id}" tabindex="0" role="link" aria-label="Walk to ${R3[i].sign}"><rect class="fl" x="${b.x0}" y="${b.z0}" width="${b.x1 - b.x0}" height="${b.z1 - b.z0}" rx="40"/><text class="lbn" x="${(b.x0 + b.x1) / 2}" y="${(b.z0 + b.z1) / 2 - 40}" text-anchor="middle">${String(i + 1).padStart(2, '0')}</text><text class="lbl" x="${(b.x0 + b.x1) / 2}" y="${(b.z0 + b.z1) / 2 + 120}" text-anchor="middle">${R3[i].sign}</text></g>`).join('') +
      `<polyline class="route" points="${route}"/><g id="mm-me"><circle class="p" r="150"/><path class="arw" d="M0 -150L90 70L0 25L-90 70Z"/></g>`;
    const me = $('#mm-me', mini);
    const place = () => { me.setAttribute('transform', `translate(${here3.x.toFixed(0)} ${here3.z.toFixed(0)}) rotate(${(-here3.h).toFixed(1)})`); };
    drawMini = () => { $$('.rm', mini).forEach(g => g.classList.toggle('on', g.dataset.id === activeRoom)); place(); };
    setMapLive = on => { onMap = on ? place : null; };
  }
  const hereObs = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const i = rooms.indexOf(e.target);
    activeRoom = i >= 0 ? e.target.id : null;
    here.textContent = i >= 0 ? `Room ${i + 1} · ${R3[i].sign}` : (e.target.id === 'tour' ? 'Map' : 'Outside');
    if (!planPop.hidden) drawMini();
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section[id]').forEach(s => hereObs.observe(s));
  const setPop = open => {
    planPop.hidden = !open; planBtn.setAttribute('aria-expanded', String(open));
    setMapLive(open);
    if (open) drawMini();
  };
  planBtn.addEventListener('click', e => { e.stopPropagation(); setPop(planPop.hidden); });
  document.addEventListener('click', e => { if (!planPop.hidden && !planPop.contains(e.target)) setPop(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !planPop.hidden) { setPop(false); planBtn.focus(); } });
  const goRoom = id => { setPop(false); const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); };
  mini.addEventListener('click', e => { const g = e.target.closest('.rm'); if (g) { e.stopPropagation(); goRoom(g.dataset.id); } });
  mini.addEventListener('keydown', e => { const g = e.target.closest('.rm'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); goRoom(g.dataset.id); } });

  /* ---------- treatment room: stops in the room ---------- */
  {
    const steps = $$('#guidance .step'), parts = $$('#troom .zone, #troom .hs');
    const setStep = n => {
      steps.forEach(s => s.classList.toggle('on', s.dataset.step === n));
      parts.forEach(p => p.classList.toggle('on', p.dataset.step === n));
    };
    steps.forEach(s => { s.addEventListener('mouseenter', () => setStep(s.dataset.step)); s.addEventListener('focusin', () => setStep(s.dataset.step)); });
    $$('#troom .hs').forEach(h => {
      const go = () => {
        const st = steps.find(s => s.dataset.step === h.dataset.step);
        setStep(h.dataset.step);
        st.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
        st.focus({ preventScroll: true });
      };
      h.addEventListener('click', go);
      h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
    const stepObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setStep(e.target.dataset.step); }), { rootMargin: '-40% 0px -45% 0px' });
    steps.forEach(s => stepObs.observe(s));
  }

  /* ---------- pass it on ---------- */
  $('#copy-link').addEventListener('click', async () => {
    const u = location.href.split('#')[0], out = $('#copy-out');
    try {
      await Promise.race([navigator.clipboard.writeText(u), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 1200))]);
      out.textContent = 'Link copied. Send it to someone who’d disagree with you.';
    }
    catch (e) { out.textContent = 'Copy this link: ' + u; }
  });
}
