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

  /* ---------- 4. open the window ---------- */
  {
    const svg = $('#net'), box = $('#win'), msg = $('#win-msg'), state = $('#win-state'), timerBar = $('#timer');
    const btnOpen = $('#win-open'), btnClose = $('#win-close');
    const nodes = [[80, 90], [210, 58], [350, 84], [505, 66], [128, 232], [276, 202], [424, 224], [540, 252], [206, 340], [384, 342]];
    const start = [[0, 1], [1, 2], [2, 3], [4, 5], [6, 7], [8, 9]];
    const DUR = 12000;
    let edges, phase, sel, t0, raf, added, removed;
    const key = (a, b) => a < b ? a + '-' + b : b + '-' + a;
    const reset = () => {
      edges = start.map(([a, b]) => ({ a, b, k: 'old' }));
      phase = 'closed'; sel = null; added = 0; removed = 0;
      box.className = 'panel'; state.textContent = 'Closed';
      timerBar.style.width = '0';
      btnOpen.textContent = 'Open the window'; btnClose.disabled = true;
      draw();
    };
    const draw = () => {
      const lines = edges.map((e, i) => {
        const [x1, y1] = nodes[e.a], [x2, y2] = nodes[e.b];
        return `<line class="e ${e.k}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>` +
          (e.k !== 'gone' ? `<line class="hit" data-e="${i}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><title>Connection</title></line>` : '');
      }).join('');
      const dots = nodes.map(([x, y], i) => `<g class="n${sel === i ? ' sel' : ''}" data-n="${i}" tabindex="0" role="button" aria-label="Neuron ${i + 1}"><circle cx="${x}" cy="${y}" r="16"/></g>`).join('');
      svg.innerHTML = lines + dots;
    };
    const say = t => { msg.textContent = t; };
    const pickNode = i => {
      if (phase !== 'open') { say(phase === 'done' ? 'The window closed. What you built stayed. Hit "Try again" to reset.' : 'Closed: connections are hard to change. Open the window first.'); return; }
      if (sel === null) { sel = i; draw(); say('Now pick a second neuron to connect.'); focusNode(i); return; }
      if (sel === i) { sel = null; draw(); focusNode(i); return; }
      const k = key(sel, i), ex = edges.find(e => key(e.a, e.b) === k);
      if (ex && ex.k !== 'gone') say('Those two are already connected.');
      else if (ex) { ex.k = 'new'; added++; say('Rebuilt a connection.'); }
      else { edges.push({ a: sel, b: i, k: 'new' }); added++; say(`New connection built. ${added} so far.`); }
      sel = null; draw(); focusNode(i);
    };
    const focusNode = i => { const g = svg.querySelector(`[data-n="${i}"]`); if (g) g.focus(); };
    const pickEdge = i => {
      if (phase !== 'open') return;
      const e = edges[i];
      if (e.k === 'old') { e.k = 'gone'; removed++; say('Connection removed.'); }
      else if (e.k === 'new') { edges.splice(i, 1); added--; say('Undid that one.'); }
      draw();
    };
    svg.addEventListener('click', ev => {
      const n = ev.target.closest('.n'); if (n) return pickNode(+n.dataset.n);
      const h = ev.target.closest('.hit'); if (h) pickEdge(+h.dataset.e);
    });
    svg.addEventListener('keydown', ev => {
      const n = ev.target.closest('.n');
      if (n && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); pickNode(+n.dataset.n); }
    });
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / DUR);
      timerBar.style.width = ((1 - p) * 100) + '%';
      if (p >= 1) close(); else raf = requestAnimationFrame(tick);
    };
    const open = () => {
      if (phase === 'done') { reset(); return; }
      phase = 'open'; box.className = 'panel open'; state.textContent = 'Open';
      btnOpen.disabled = true; btnClose.disabled = false;
      say('Open. Click two neurons to connect them, or click a grey line to remove it.');
      t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
      draw();
    };
    const close = () => {
      cancelAnimationFrame(raf);
      phase = 'done'; sel = null; box.className = 'panel done'; state.textContent = 'Closed again';
      edges.forEach(e => { if (e.k === 'new') e.k = 'kept'; });
      timerBar.style.width = '0';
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
        <circle r="${R}" cy="${CY}" fill="#2647C8" fill-opacity=".14" stroke="#2647C8" stroke-width="3"/>
        <text text-anchor="end" x="20" y="${CY - R - 18}" font-size="24" font-weight="600" fill="#2647C8">The drug</text>
      </g>
      <g class="c" data-c="1" tabindex="0" role="slider" aria-label="The experience and expectation circle" aria-valuemin="${LIM[1][0]}" aria-valuemax="${LIM[1][1]}">
        <circle r="${R}" cy="${CY}" fill="#D9822B" fill-opacity=".16" stroke="#D9822B" stroke-width="3"/>
        <text text-anchor="start" x="-40" y="${CY - R - 46}" font-size="24" font-weight="600" fill="#A4500F">Experience +</text><text text-anchor="start" x="-40" y="${CY - R - 18}" font-size="24" font-weight="600" fill="#A4500F">expectation</text>
      </g>
      <g id="mid" pointer-events="none"><text text-anchor="middle" y="${CY - 4}" font-size="24" font-weight="700" fill="#111827">the</text><text text-anchor="middle" y="${CY + 26}" font-size="24" font-weight="700" fill="#111827">medicine</text></g>`;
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
     THE HOUSE TOUR
     A model house (drawn in 3D with plain SVG polygons) turns into a floor
     plan as you scroll, then every chapter is a room with walls and a door,
     and a "you are here" dot walks the route.
     ===================================================================== */

  /* ---------- the plan: rooms, walls, furniture (plan units) ---------- */
  const PLAN = (() => {
    const rooms = [
      { id: 'top', name: 'Front door', r: [0, 600, 300, 900] },
      { id: 'problem', name: 'Waiting room', r: [300, 600, 700, 900] },
      { id: 'evidence', name: 'The lab', r: [700, 600, 1200, 900] },
      { id: 'window', name: 'The window', r: [750, 280, 1200, 600] },
      { id: 'catch', name: 'The dark room', r: [450, 280, 750, 600], dark: true },
      { id: 'answer', name: 'Living room', r: [0, 280, 450, 600] },
      { id: 'guidance', name: 'Treatment room', r: [0, 0, 520, 280] },
      { id: 'why-now', name: 'The hallway', r: [520, 0, 900, 280] },
      { id: 'take', name: 'The way out', r: [900, 0, 1200, 280] }
    ];
    // [orientation, line, from, to, openings [start, end, 'door' | 'win']]
    const walls = [
      ['h', 0, -6, 1206, [[120, 320, 'win'], [980, 1120, 'win']]],
      ['h', 280, 0, 1200, [[180, 260, 'door']]],
      ['h', 600, 0, 1200, [[950, 1030, 'door']]],
      ['h', 900, -6, 1206, [[110, 190, 'door'], [420, 580, 'win'], [850, 1050, 'win']]],
      ['v', 0, 0, 900, [[360, 520, 'win']]],
      ['v', 1200, 0, 900, [[100, 180, 'door'], [330, 420, 'win'], [470, 560, 'win']]],
      ['v', 520, 0, 280, [[100, 180, 'door']]],
      ['v', 900, 0, 280, [[100, 180, 'door']]],
      ['v', 450, 280, 600, [[400, 480, 'door']]],
      ['v', 750, 280, 600, [[400, 480, 'door']]],
      ['v', 300, 600, 900, [[700, 780, 'door']]],
      ['v', 700, 600, 900, [[700, 780, 'door']]]
    ];
    const WH = 70, T = 12, boxes = [], doors = [];
    const box = (x, y, w, d, z0, z1, k) => boxes.push({ x, y, w, d, z0, z1, k });
    const run = (o, c, a, b, z0, z1, k) => { // split long walls so they sort well
      const n = Math.max(1, Math.ceil((b - a) / 110)), L = (b - a) / n;
      for (let i = 0; i < n; i++) { const s = a + i * L; o === 'h' ? box(s, c - T / 2, L, T, z0, z1, k) : box(c - T / 2, s, T, L, z0, z1, k); }
    };
    walls.forEach(([o, c, a, b, ops]) => {
      let cur = a;
      ops.slice().sort((p, q) => p[0] - q[0]).forEach(([s, e, t]) => {
        if (s > cur) run(o, c, cur, s, 0, WH, 'wall');
        if (t === 'win') {
          run(o, c, s, e, 0, WH * .32, 'wall');
          run(o, c, s, e, WH * .84, WH, 'head');
          o === 'h' ? box(s, c - 1.5, e - s, 3, WH * .32, WH * .84, 'glass') : box(c - 1.5, s, 3, e - s, WH * .32, WH * .84, 'glass');
        } else doors.push({ o, c, s, e });
        cur = e;
      });
      if (b > cur) run(o, c, cur, b, 0, WH, 'wall');
    });
    [
      [30, 630, 140, 40, 26],
      [330, 625, 50, 50, 26], [400, 625, 50, 50, 26], [470, 625, 50, 50, 26], [540, 625, 50, 50, 26], [620, 625, 50, 50, 20],
      [340, 820, 50, 50, 26], [410, 820, 50, 50, 26], [480, 820, 50, 50, 26], [550, 820, 50, 50, 26],
      [730, 640, 200, 50, 38], [730, 800, 200, 50, 38], [1070, 660, 100, 140, 38],
      [1060, 320, 110, 60, 34], [1092, 392, 40, 36, 22], [790, 320, 34, 34, 46],
      [480, 296, 240, 30, 64], [560, 480, 80, 60, 28],
      [60, 320, 240, 60, 30], [330, 480, 60, 60, 30], [120, 490, 130, 46, 18],
      [40, 50, 200, 72, 30], [270, 60, 60, 60, 30], [380, 190, 110, 50, 34], [360, 40, 22, 22, 60],
      [600, 230, 160, 30, 24], [950, 230, 150, 30, 24]
    ].forEach(([x, y, w, d, h]) => box(x, y, w, d, 0, h, 'furn'));
    const rugs = [[170, 505, 58], [250, 505, 58]];
    const route = [[150, 960], [150, 740], [990, 740], [990, 440], [220, 440], [220, 140], [1270, 140]];
    return { rooms, boxes, doors, rugs, route, WH };
  })();

  /* ---------- renderer: plan units to screen ---------- */
  const DEG = Math.PI / 180;
  const makeCam = (c, W, H) => {
    const ct = Math.cos(c.th * DEG), st = Math.sin(c.th * DEG), cp = Math.cos(c.ph * DEG), sp = Math.sin(c.ph * DEG);
    const cx = W * c.ox, cy = H * c.oy;
    return {
      ct, st, cp, sp,
      p: (x, y, z = 0) => { const dx = x - c.fx, dy = y - c.fy, rx = dx * ct - dy * st, ry = dx * st + dy * ct; return [cx + c.s * rx, cy + c.s * (ry * cp - z * sp)]; },
      depth: (x, y, z) => { const dx = x - c.fx, dy = y - c.fy; return (dx * st + dy * ct) * sp + z * cp; }
    };
  };
  const pts = a => a.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ');
  const poly = (a, cls) => `<polygon class="${cls}" points="${pts(a)}"/>`;
  const SIDE = { wall: ['wa', 'wb'], head: ['wa', 'wb'], furn: ['fa', 'fb'], glass: ['gl', 'gl'] };
  const TOP = { wall: 'wt', head: 'wt', furn: 'ft', glass: 'gl' };

  function renderHouse(svg, cam, W, H, o = {}) {
    const C = makeCam(cam, W, H), P = C.p;
    let s = '';
    PLAN.rooms.forEach(r => {
      const [x0, y0, x1, y1] = r.r;
      s += `<g class="rm${o.active === r.id ? ' on' : ''}" data-id="${r.id}"${o.hit ? ` tabindex="0" role="link" aria-label="Walk to ${r.name}"` : ''}>${poly([P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], 'fl' + (r.dark ? ' dk' : ''))}</g>`;
    });
    PLAN.rugs.forEach(([x, y, r]) => { s += poly(Array.from({ length: 28 }, (_, i) => P(x + r * Math.cos(i / 28 * 2 * Math.PI), y + r * Math.sin(i / 28 * 2 * Math.PI))), 'rug'); });
    PLAN.doors.forEach(({ o: or, c, s: a, e }) => {
      const R = e - a, arc = Array.from({ length: 9 }, (_, i) => { const t = i / 8 * Math.PI / 2; return or === 'h' ? P(a + R * Math.cos(t), c + (c === 900 ? -1 : 1) * R * Math.sin(t)) : P(c + (c === 1200 ? -1 : 1) * R * Math.sin(t), a + R * Math.cos(t)); });
      s += `<polyline class="arc" points="${pts(arc)}"/>`;
    });
    if (o.route !== undefined && o.route > 0) s += `<polyline class="route" opacity="${o.route.toFixed(2)}" points="${pts(PLAN.route.map(([x, y]) => P(x, y, 1)))}"/>`;
    const solid = C.sp > .01;
    PLAN.boxes
      .map(b => [b, C.depth(b.x + b.w / 2, b.y + b.d / 2, (b.z0 + b.z1) / 2)])
      .sort((a, b) => a[1] - b[1])
      .forEach(([b]) => {
        const c4 = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.d], [b.x, b.y + b.d]];
        const top = c4.map(([x, y]) => P(x, y, b.z1));
        if (solid) {
          const bot = c4.map(([x, y]) => P(x, y, b.z0));
          [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([nx, ny], f) => {
            if (nx * C.st + ny * C.ct <= .001) return;
            const g = (f + 1) % 4;
            s += poly([bot[f], bot[g], top[g], top[f]], SIDE[b.k][ny ? 0 : 1]);
          });
        }
        s += poly(top, TOP[b.k]);
      });
    if (o.labels > 0) {
      s += `<g opacity="${o.labels.toFixed(2)}">`;
      PLAN.rooms.forEach((r, i) => {
        const [x0, y0, x1, y1] = r.r, [x, y] = P((x0 + x1) / 2, (y0 + y1) / 2);
        const dk = r.dark ? ' dk' : '';
        s += `<text class="lbn${dk}" x="${x.toFixed(1)}" y="${(y - 12).toFixed(1)}" text-anchor="middle">${String(i + 1).padStart(2, '0')}</text><text class="lbl${dk}" x="${x.toFixed(1)}" y="${(y + 8).toFixed(1)}" text-anchor="middle">${r.name}</text>`;
      });
      s += '</g>';
    }
    if (o.here) {
      const r = PLAN.rooms.find(q => q.id === o.here);
      if (r) { const [x0, y0, x1, y1] = r.r, [x, y] = P((x0 + x1) / 2, (y0 + y1) / 2 + 40); s += `<g class="start"><circle class="p" cx="${x}" cy="${y}" r="14"/><circle class="d" cx="${x}" cy="${y}" r="8"/></g>`; }
    }
    if (o.start > 0) {
      const [x, y] = P(150, 900, 0);
      s += `<g class="start" opacity="${o.start.toFixed(2)}"><circle class="p" cx="${x}" cy="${y}" r="16"/><circle class="d" cx="${x}" cy="${y}" r="9"/><text x="${x + 22}" y="${y + 36}">Start here</text></g>`;
    }
    svg.innerHTML = s;
  }

  /* ---------- the intro: model house to floor plan to front door ---------- */
  const tourEl = $('#tour'), stage = $('#stage'), houseSvg = $('#house'), copy = $('#tour-copy');
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let SW = 0, SH = 0, isoS = 1, topS = 1, narrow = false, behind = false, stackY = .7, tourP = -1;
  const keys = () => [
    { p: 0, fx: 600, fy: 450, th: -30, ph: 56, s: isoS, ox: narrow ? .5 : .69, oy: narrow ? stackY : .55 },
    { p: .4, fx: 600, fy: 450, th: 0, ph: 10, s: topS, ox: .5, oy: .54 },
    { p: .7, fx: 150, fy: 870, th: 0, ph: 0, s: topS * 2.4, ox: .5, oy: .52 },
    { p: 1, fx: 150, fy: 900, th: 0, ph: 0, s: topS * 18, ox: .5, oy: .5 }
  ];
  const fitTour = () => {
    SW = stage.clientWidth; SH = stage.clientHeight; narrow = SW < 1100;
    houseSvg.setAttribute('viewBox', `0 0 ${SW} ${SH}`);
    topS = Math.min(SW * .86 / 1200, (SH - 90) * .84 / 900);
    const C = makeCam({ fx: 600, fy: 450, th: -30, ph: 56, s: 1, ox: 0, oy: 0 }, 0, 0);
    const xs = [], ys = [];
    [[-6, -6], [1206, -6], [1206, 906], [-6, 906]].forEach(([x, y]) => [0, PLAN.WH].forEach(z => { const [a, b] = C.p(x, y, z); xs.push(a); ys.push(b); }));
    const bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
    if (narrow) {
      const cb = copy.lastElementChild.getBoundingClientRect().bottom - stage.getBoundingClientRect().top;
      const avail = SH - cb - 16;
      behind = avail < 180;
      stackY = behind ? .6 : (cb + avail / 2) / SH;
      isoS = Math.min(SW * .92 / bw, (behind ? SH * .6 : avail * .92) / bh);
    } else {
      behind = false;
      isoS = Math.min(SW * .52 / bw, SH * .8 / bh);
    }
    tourP = -1;
  };
  const camAt = (p, t) => {
    const K = keys();
    let i = 0; while (i < K.length - 2 && p > K[i + 1].p) i++;
    const a = K[i], b = K[i + 1], u = ease(Math.min(1, Math.max(0, (p - a.p) / (b.p - a.p))));
    const L = k => a[k] + (b[k] - a[k]) * u;
    const c = { fx: L('fx'), fy: L('fy'), th: L('th'), ph: L('ph'), ox: L('ox'), oy: L('oy'), s: a.s * Math.pow(b.s / a.s, u) };
    if (t !== undefined) { const w = 1 - smooth(0, .06, p); c.th += Math.sin(t / 2600) * 4 * w; c.ph += Math.sin(t / 3400) * 2 * w; }
    return c;
  };
  const tourProgress = () => {
    const span = tourEl.offsetHeight - innerHeight;
    return span > 0 ? Math.min(1, Math.max(0, (scrollY - tourEl.offsetTop) / span)) : 0;
  };
  const drawTour = (force, t) => {
    const p = reduce ? 0 : tourProgress();
    if (!force && p === tourP && t === undefined) return;
    tourP = p;
    if (scrollY > tourEl.offsetTop + tourEl.offsetHeight) return;
    renderHouse(houseSvg, camAt(p, reduce ? undefined : t), SW, SH, { labels: 1 - smooth(.42, .6, p), route: 1 - smooth(.8, .9, p), start: smooth(.45, .6, p) * (1 - smooth(.86, .95, p)) });
    houseSvg.style.opacity = behind ? (.16 + .84 * smooth(.04, .16, p)).toFixed(3) : '1';
    copy.style.opacity = (1 - smooth(.02, .16, p)).toFixed(3);
    copy.style.transform = `translateY(${(-p * 220).toFixed(1)}px)`;
    stage.style.opacity = (1 - smooth(.82, .97, p)).toFixed(3);
  };
  let swayRaf = 0, lastSway = 0;
  const sway = t => {
    swayRaf = 0;
    if (reduce || tourProgress() > .06 || document.hidden) return;
    if (t - lastSway > 33) { lastSway = t; drawTour(true, t); }
    swayRaf = requestAnimationFrame(sway);
  };
  const startSway = () => { if (!swayRaf && !reduce) swayRaf = requestAnimationFrame(sway); };

  /* ---------- rooms: walls, doors, windows ---------- */
  const rooms = $$('main > .room');
  const mainEl = $('#house-main');
  const INSET = 22, DOOR = 92, WT = 8;
  const WINDOWS = {
    problem: [['r', .3, .62]], evidence: [['l', .22, .5]], window: [['r', .14, .4], ['r', .52, .8]],
    answer: [['l', .3, .62]], guidance: [['r', .18, .42]], 'why-now': [], take: [['r', .3, .55]]
  };
  const ln = (x1, y1, x2, y2) => `<line class="w" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const doorSvg = (side, hx, tip, y, dir) => // dir 1 = swings down into the room
    `<g class="door ${side}" style="transform-origin:${hx}px ${y}px"><line class="leaf" x1="${hx}" y1="${y}" x2="${tip}" y2="${y}"/></g>` +
    `<path class="arc" d="M${tip} ${y} A${DOOR} ${DOOR} 0 0 ${side === 'l' ? 1 : 0} ${hx} ${y + dir * DOOR}"/>`;
  const doorList = [];
  const drawWalls = () => {
    doorList.length = 0;
    rooms.forEach(room => {
      const box = $('.room-box', room);
      let svg = $(':scope > .walls', box);
      if (!svg) { svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'walls'); svg.setAttribute('aria-hidden', 'true'); box.prepend(svg); }
      const w = box.clientWidth, h = box.clientHeight, y = WT / 2, side = room.dataset.door;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const d0 = side === 'l' ? INSET : w - INSET - DOOR, d1 = d0 + DOOR;
      let s = ln(0, y, d0, y) + ln(d1, y, w, y);
      [['l', WT / 2], ['r', w - WT / 2]].forEach(([sd, x]) => {
        let cur = 0;
        (WINDOWS[room.id] || []).filter(q => q[0] === sd).forEach(([, a, b]) => {
          s += ln(x, cur, x, a * h) + `<rect class="glass" x="${x - WT / 2}" y="${a * h}" width="${WT}" height="${(b - a) * h}"/><line class="glass" x1="${x}" y1="${a * h}" x2="${x}" y2="${b * h}"/>`;
          cur = b * h;
        });
        s += ln(x, cur, x, h);
      });
      s += doorSvg(side, side === 'l' ? d0 : d1, side === 'l' ? d1 : d0, y, 1);
      doorList.push({ room, box, at: 'top' });
      if (room.dataset.exit) {
        const ex = room.dataset.exit, yb = h - WT / 2, e0 = ex === 'l' ? INSET : w - INSET - DOOR, e1 = e0 + DOOR;
        s += ln(0, yb, e0, yb) + ln(e1, yb, w, yb) + doorSvg(ex, ex === 'l' ? e0 : e1, ex === 'l' ? e1 : e0, yb, 1);
        doorList.push({ room, box, at: 'bottom' });
      }
      svg.innerHTML = s;
    });
  };
  const updateDoors = () => {
    const vh = innerHeight;
    doorList.forEach((d, i) => {
      const r = d.box.getBoundingClientRect(), y = d.at === 'top' ? r.top : r.bottom;
      const g = $$('.door', d.box)[d.at === 'top' ? 0 : 1];
      if (g) g.classList.toggle('open', y < vh * .84 && y > -vh * .25);
    });
  };

  /* ---------- the walk: footprints + "you are here" ---------- */
  const walk = document.createElementNS(NS, 'svg');
  walk.id = 'walk'; walk.setAttribute('aria-hidden', 'true');
  walk.innerHTML = `<defs><mask id="walked" maskUnits="userSpaceOnUse"><path id="walk-m" fill="none" stroke="#fff" stroke-width="24"/></mask></defs>
    <path class="trail" id="trail"/><path class="trail on" id="trail-on" mask="url(#walked)"/>
    <g id="me" opacity="0"><path class="cone" d="M0 0L-24 44A50 50 0 0 0 24 44Z"/><circle class="halo" r="14"/><circle class="dot" r="10"/></g>`;
  mainEl.appendChild(walk);
  let route = [], cum = [], total = 0, mainTop = 0, walkCur = 0, walkTarget = 0, walkRaf = 0;
  const buildWalk = () => {
    const mr = mainEl.getBoundingClientRect();
    mainTop = mr.top + scrollY;
    const P = [];
    rooms.forEach((room, i) => {
      const box = $('.room-box', room), r = box.getBoundingClientRect(), cs = getComputedStyle(box);
      const L = r.left - mr.left, top = r.top - mr.top, w = r.width, h = r.height;
      const gut = parseFloat(cs.paddingLeft), pb = parseFloat(cs.paddingBottom);
      const dx = s => s === 'l' ? L + INSET + DOOR / 2 : L + w - INSET - DOOR / 2;
      const side = room.dataset.door, gx = side === 'l' ? L + gut / 2 : L + w - gut / 2;
      if (i === 0) P.push([dx(side), top - 60]);
      P.push([dx(side), top], [gx, top + 70], [gx, top + h - pb * .75]);
      const next = rooms[i + 1], ns = next ? next.dataset.door : room.dataset.exit;
      P.push([dx(ns), top + h]);
      if (!next) P.push([dx(ns), top + h + 80]);
    });
    route = P.filter((q, i) => !i || q[0] !== P[i - 1][0] || q[1] !== P[i - 1][1]);
    cum = [0]; total = 0;
    for (let i = 1; i < route.length; i++) { total += Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]); cum.push(total); }
    const d = 'M' + route.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L');
    walk.setAttribute('width', mr.width); walk.setAttribute('height', mainEl.scrollHeight);
    walk.setAttribute('viewBox', `0 0 ${mr.width} ${mainEl.scrollHeight}`);
    ['#trail', '#trail-on', '#walk-m'].forEach(s => $(s, walk).setAttribute('d', d));
    walkTarget = targetS(); walkCur = walkTarget; paintWalk();
  };
  const targetS = () => {
    if (!route.length) return 0;
    const ty = scrollY + innerHeight * .5 - mainTop;
    if (ty <= route[0][1]) return -1;
    for (let i = 1; i < route.length; i++) {
      const [, y0] = route[i - 1], [, y1] = route[i];
      if (ty <= y1 && y1 > y0) return cum[i - 1] + (cum[i] - cum[i - 1]) * (ty - y0) / (y1 - y0);
    }
    return total;
  };
  const pointAt = s => {
    let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
    const [x0, y0] = route[i - 1], [x1, y1] = route[i], seg = cum[i] - cum[i - 1] || 1, t = Math.min(1, Math.max(0, (s - cum[i - 1]) / seg));
    return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, Math.atan2(y1 - y0, x1 - x0)];
  };
  const paintWalk = () => {
    const me = $('#me', walk), s = Math.max(0, walkCur);
    $('#walk-m', walk).setAttribute('stroke-dasharray', `${s.toFixed(1)} ${(total + 200).toFixed(0)}`);
    if (!route.length) return;
    const [x, y, a] = pointAt(s);
    me.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${(a / DEG - 90).toFixed(1)})`);
    me.setAttribute('opacity', walkTarget < 0 ? '0' : '1');
  };
  const stepWalk = () => {
    walkRaf = 0;
    const tgt = Math.max(0, walkTarget), diff = tgt - walkCur;
    walkCur = reduce || Math.abs(diff) < .6 ? tgt : walkCur + diff * .14;
    paintWalk();
    if (walkCur !== tgt) walkRaf = requestAnimationFrame(stepWalk);
  };

  /* ---------- one scroll loop ---------- */
  let ticking = false;
  const onScroll = () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      drawTour(false);
      if (!reduce && tourProgress() < .06) startSway();
      updateDoors();
      walkTarget = targetS();
      if (!walkRaf) walkRaf = requestAnimationFrame(stepWalk);
    });
  };
  let layoutRaf = 0;
  const relayout = () => {
    cancelAnimationFrame(layoutRaf);
    layoutRaf = requestAnimationFrame(() => { fitTour(); drawTour(true); drawWalls(); updateDoors(); buildWalk(); });
  };
  fitTour(); drawTour(true); drawWalls(); updateDoors(); buildWalk(); startSway();
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', relayout);
  new ResizeObserver(relayout).observe(mainEl);
  document.fonts && document.fonts.ready.then(relayout);

  /* ---------- plaques slide in as you enter each room ---------- */
  const inObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); inObs.unobserve(e.target); } }), { threshold: .12 });
  rooms.forEach(r => inObs.observe(r));

  /* ---------- where am I + the floor plan popover ---------- */
  const here = $('#here'), planBtn = $('#plan-btn'), planPop = $('#plan-pop'), mini = $('#plan-mini');
  let activeRoom = null;
  const drawMini = () => {
    const W = 400, H = 300;
    mini.setAttribute('viewBox', `0 0 ${W} ${H}`);
    renderHouse(mini, { fx: 600, fy: 450, th: 0, ph: 0, s: Math.min(W / 1230, H / 930), ox: .5, oy: .5 }, W, H, { active: activeRoom, here: activeRoom, labels: 1, hit: true });
  };
  const hereObs = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const i = rooms.indexOf(e.target);
    activeRoom = i >= 0 ? e.target.id : null;
    here.textContent = i >= 0 ? `Room ${i + 1} · ${PLAN.rooms[i].name}` : (e.target.id === 'tour' ? 'Floor plan' : 'Outside');
    if (!planPop.hidden) drawMini();
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section[id]').forEach(s => hereObs.observe(s));
  const setPop = open => {
    planPop.hidden = !open; planBtn.setAttribute('aria-expanded', String(open));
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
