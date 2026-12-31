/* The sliding banner. Slide 1 is the globe (banner.js). This file draws slide 2 (a mobile app)
   slide 3 (a cybersecurity shield), slide 4 (a design board) and slide 5 (a CRM), and moves between the five.
   Only the slide on screen is drawn. With reduced motion set, nothing moves by itself. */
{
  const STAY = 8;                     // seconds each slide stays
  const hero = document.querySelector('.hero'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slides = [...hero.querySelectorAll('.slide')], pitches = [...hero.querySelectorAll('.pitch')];
  const aim = window.BANNER_AIM;      // where the cursor or the tilt of the phone points, -1 to 1 each way
  const mouse = { x: 0, y: 0, at: -1e9, over: false };
  hero.addEventListener('pointermove', e => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.at = performance.now();
    mouse.over = true;
  });
  hero.addEventListener('pointerleave', () => { mouse.over = false; });

  /* ---- Slide 2: a phone that turns with the cursor, changing screens, with its features circling it ---- */
  const phone = hero.querySelector('.phone'),
    stage = phone.parentElement,
    reel = phone.querySelector('.reel'),
    feats = [...hero.querySelectorAll('.feat')];
  const pose = { x: 0, y: 0 };
  let screen = 0, turnAt = 0, spin = 0;
  // Moves the phone to screen n and lights up the matching feature
  const show = n => {
    screen = n % 3;
    reel.style.transform = `translateX(${-100 / 3 * screen}%)`;
    feats.forEach((f, i) => f.classList.toggle('lit', i % 3 === screen));
  };
  // Turns the phone toward the cursor and floats its features around it
  const drawPhone = (t, dt) => {
    const k = 1 - Math.exp(-dt * 4), u = phone.offsetWidth / 100;
    pose.x += (aim.x - pose.x) * k;
    pose.y += (aim.y - pose.y) * k;
    spin += dt * (.3 + Math.abs(aim.x - pose.x) * 1.5);
    if (!turnAt) turnAt = t + 2.8;
    if (t > turnAt) {
      turnAt = t + 2.8;
      show(screen + 1);
    }
    phone.style.transform = `translateY(${(Math.sin(t * .9) * 2 * u).toFixed(2)}px) rotateX(${(7 - pose.y * 15).toFixed(2)}deg) rotateY(${(-22 + pose.x * 32 + Math.sin(t * .5) * 3).toFixed(2)}deg) rotateZ(${(5 - pose.x * 3).toFixed(2)}deg)`;
    feats.forEach((el, i) => {
      const a = spin + i / feats.length * Math.PI * 2,
        x = Math.cos(a) * 118 + pose.x * 8,
        z = Math.sin(a) * 105,
        y = Math.sin(a * 2 + i) * 22 + (i % 2 ? 48 : -48) + pose.y * 8;
      el.style.transform = `translate(-50%,-50%) translate3d(${(x * u).toFixed(1)}px,${(y * u).toFixed(1)}px,${(z * u).toFixed(1)}px)`;
      el.style.opacity = (.62 + .38 * (z + 105) / 210).toFixed(2);
    });
  };

  /* ---- Slide 3: a shield inside a shell of cells. Threats fly in, hit the shell and break up;
     cells light up under the cursor, and a click sends out a pulse that clears every threat ---- */
  const canvas = hero.querySelector('#guard'), ctx = canvas.getContext('2d'), chips = [...hero.querySelectorAll('.chip')];
  const unit = v => {
    const l = Math.hypot(...v);
    return v.map(c => c / l);
  },
    dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cells = (() => {                // six- and five-sided cells: an icosahedron split up, then turned inside out
    const p = (1 + Math.sqrt(5)) / 2, N = 5, spots = new Map();
    const base = [[-1, p, 0], [1, p, 0], [-1, -p, 0], [1, -p, 0], [0, -1, p], [0, 1, p], [0, -1, -p], [0, 1, -p], [p, 0, -1], [p, 0, 1], [-p, 0, -1], [-p, 0, 1]];
    const sides = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (const s of sides) {
      const [a, b, c] = s.map(i => base[i]), at = (i, j) => unit(a.map((v, n) => v + (b[n] - v) * i / N + (c[n] - v) * j / N));
      const face = (...v) => {
        const mid = unit([0, 1, 2].map(n => v[0][n] + v[1][n] + v[2][n]));
        for (const q of v) {
          const key = q.map(n => Math.round(n * 1e3) + 0).join();
          if (!spots.has(key)) spots.set(key, { n: q, ring: [], heat: 0 });
          spots.get(key).ring.push(mid);
        }
      };
      for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) {
        face(at(i, j), at(i + 1, j), at(i, j + 1));
        if (i + j < N - 1) face(at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
      }
    }
    return [...spots.values()].map(c => {
      const e = unit(c.ring[0].map((v, i) => v - c.n[i] * dot(c.ring[0], c.n))),
        f = [c.n[1] * e[2] - c.n[2] * e[1], c.n[2] * e[0] - c.n[0] * e[2], c.n[0] * e[1] - c.n[1] * e[0]];
      c.ring = c.ring.sort((a, b) => Math.atan2(dot(a, f), dot(a, e)) - Math.atan2(dot(b, f), dot(b, e))).map(r => r.map((v, i) => c.n[i] + (v - c.n[i]) * .9));
      return c;
    });
  })();
  // Shield outline, one side then mirrored
  const half = [[0, -.6]];
  const curve = (a, b, c, d) => {
    for (let i = 1; i <= 9; i++) {
      const t = i / 9, s = 1 - t;
      half.push([0, 1].map(n => s ** 3 * a[n] + 3 * s * s * t * b[n] + 3 * s * t * t * c[n] + t ** 3 * d[n]));
    }
  };
  curve([0, -.6], [.14, -.49], [.3, -.44], [.48, -.43]);
  curve([.48, -.43], [.51, .08], [.36, .42], [0, .64]);
  const outline = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
  let W = 0, H = 0, threats = [], bits = [], pulses = [], nextThreat = 0;
  const cam = { x: 0, y: 0 };
  // Matches the drawing to the size of its box
  const fit = () => {
    const box = canvas.parentElement, dpr = Math.min(devicePixelRatio || 1, 2);
    W = box.clientWidth;
    H = box.clientHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  // Returns a function that turns a 3D point by the given angles
  const turner = (yaw, tip) => {
    const a = Math.sin(yaw), b = Math.cos(yaw), c = Math.sin(tip), d = Math.cos(tip);
    return ([x, y, z]) => {
      const X = x * b + z * a, Z = z * b - x * a;
      return [X, y * d - Z * c, y * c + Z * d];
    };
  };
  // Draws the whole cybersecurity scene, many times a second
  const drawGuard = (t, dt) => {
    if (!W) return;
    const small = innerWidth <= 960, k = 1 - Math.exp(-dt * 4);
    cam.x += (aim.x - cam.x) * k;
    cam.y += (aim.y - cam.y) * k;
    const cx = small ? W * .5 : W * .735,
      cy = small ? H * .47 : H * .5,
      r = small ? Math.min(W * .36, H * .37) : Math.min(W * .19, H * .355);
    // 3D point to a place on the screen
    const put = ([x, y, z]) => {
      const s = r * 3.6 / (3.6 - z * .55);
      return [cx + x * s, cy + y * s];
    };
    const shell = turner(t * .1 + cam.x * .7, -.18 - cam.y * .45),
      body = turner(cam.x * .75 + Math.sin(t * .7) * .28, -cam.y * .4);

    // The spot on the shell under the cursor
    let touch = null;
    if (mouse.over && !calm) {
      const box = canvas.getBoundingClientRect(),
        x = (mouse.x - box.left - cx) / r,
        y = (mouse.y - box.top - cy) / r,
        l = Math.hypot(x, y);
      if (l < 1.5) touch = l < 1 ? [x, y, Math.sqrt(1 - l * l)] : [x / l, y / l, 0];
    }
    ctx.clearRect(0, 0, W, H);
    const halo = ctx.createRadialGradient(cx, cy, r * .2, cx, cy, r * 1.9);
    halo.addColorStop(0, '#cb491a59');
    halo.addColorStop(.55, '#cb491a29');
    halo.addColorStop(1, '#cb491a00');
    ctx.fillStyle = halo;
    ctx.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4);
    // Orbits
    [[1.42, .32, '#fff6ee47', .25], [1.62, -.42, '#ff9a5e66', -.18]].forEach(([size, lean, colour, speed]) => {
      const ring = turner(cam.x * .4, 1.22 + lean * .4 + cam.y * .2);
      ctx.beginPath();
      for (let a = 0; a <= 90; a++) {
        const v = ring([Math.cos(a / 45 * Math.PI) * size, Math.sin(a / 45 * Math.PI) * size, 0]),
          q = put([v[0] * Math.cos(lean) - v[1] * Math.sin(lean), v[0] * Math.sin(lean) + v[1] * Math.cos(lean), v[2]]);
        a ? ctx.lineTo(...q) : ctx.moveTo(...q);
      }
      ctx.strokeStyle = colour;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const v = ring([Math.cos(t * speed * 3) * size, Math.sin(t * speed * 3) * size, 0]),
        q = put([v[0] * Math.cos(lean) - v[1] * Math.sin(lean), v[0] * Math.sin(lean) + v[1] * Math.cos(lean), v[2]]);
      ctx.beginPath();
      ctx.arc(...q, 5, 0, 7);
      ctx.fillStyle = colour.slice(0, 7);
      ctx.fill();
    });

    // Threats fly in; the shell stops them
    if (!calm && t > nextThreat && threats.length < 9) {
      nextThreat = t + .35 + Math.random() * .5;
      const a = Math.random() * Math.PI * 2, z = Math.random() * .9 - .15, w = Math.sqrt(1 - z * z);
      threats.push({ v: [Math.cos(a) * w, Math.sin(a) * w, z], d: 2, s: .4 + Math.random() * .45 });
    }
    pulses = pulses.filter(p => t - p < 1.3);
    threats = threats.filter(h => {
      h.d -= h.s * dt;
      const swept = pulses.some(p => 1 + (t - p) * 2.2 > h.d);
      if (h.d > 1.03 && !swept) return true;
      const at = h.v.map(c => c * h.d);
      for (let i = 0; i < 9; i++) bits.push({ p: at, v: h.v.map(c => c * .5 + (Math.random() - .5) * 1.3), t });
      if (!swept) for (const c of cells) {
        const near = dot(c.now || c.n, h.v);
        if (near > .86) c.heat = Math.max(c.heat, (near - .86) / .14);
      }
      return false;
    });
    // Draws one incoming threat as a streak
    const threat = h => {
      const a = put(h.v.map(c => c * h.d)), b = put(h.v.map(c => c * (h.d + .34)));
      const g = ctx.createLinearGradient(...a, ...b);
      g.addColorStop(0, '#ff9a5e');
      g.addColorStop(1, '#ff9a5e00');
      ctx.strokeStyle = g;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(...a);
      ctx.lineTo(...b);
      ctx.stroke();
      ctx.fillStyle = '#ff9a5e';
      ctx.beginPath();
      ctx.arc(...a, 5, 0, 7);
      ctx.fill();
    };
    // Draws one cell of the shell
    const cell = c => {
      const q = c.ring.map(v => put(shell(v))), front = c.now[2], heat = c.heat, lit = c.lit;
      ctx.beginPath();
      q.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p));
      ctx.closePath();
      const edge = 1 - Math.abs(front);
      ctx.fillStyle = heat > .05 ? `rgba(240,130,76,${.15 + heat * .65})` : `rgba(255,246,238,${(front > 0 ? .035 : .05) + edge * .13 + lit * .42})`;
      ctx.fill();
      ctx.strokeStyle = heat > .05 ? `rgba(240,130,76,${.5 + heat * .5})` : `rgba(255,246,238,${(front > 0 ? .16 : .1) + edge * .38 + lit * .6})`;
      ctx.lineWidth = 1 + lit + heat;
      ctx.stroke();
    };
    for (const c of cells) {
      c.now = shell(c.n);
      c.heat *= Math.exp(-dt * 1.7);
      let want = touch ? Math.max(0, (dot(c.now, touch) - .8) / .2) : 0;
      for (const p of pulses) {
        const y = 1 - (t - p) * 2.4;
        want = Math.max(want, Math.exp(-((c.now[1] + y) ** 2) * 14));
      }
      c.lit = (c.lit || 0) + (want - (c.lit || 0)) * Math.min(1, dt * 9);
    }
    threats.filter(h => h.v[2] < 0).forEach(threat);
    cells.filter(c => c.now[2] <= 0).forEach(cell);

    // The shield, built up in slices so it has real thickness
    const slab = (scale, z) => {
      ctx.beginPath();
      outline.forEach(([x, y], i) => {
        const p = put(body([x * scale, y * scale, z]));
        i ? ctx.lineTo(...p) : ctx.moveTo(...p);
      });
      ctx.closePath();
    };
    for (let i = 0; i <= 12; i++) {
      slab(1, -.13 + i * .0217);
      ctx.fillStyle = `rgb(${[110 + i * 6, 38 + i * 2, 18 + i]})`;
      ctx.fill();
    }
    const face = ctx.createLinearGradient(cx - r * .5, cy - r * .6, cx + r * .4, cy + r * .6);
    face.addColorStop(0, '#ff9a5e');
    face.addColorStop(.45, '#cb491a');
    face.addColorStop(1, '#cb491a');
    slab(1, .13);
    ctx.fillStyle = face;
    ctx.fill();
    ctx.strokeStyle = '#fff6ee';
    ctx.lineWidth = 2;
    ctx.stroke();
    slab(.82, .14);
    ctx.strokeStyle = '#ffffff73';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.save();
    slab(1, .13);
    ctx.clip();       // light sliding across the face
    const gx = cx + (cam.x * .7 + Math.sin(t * .7) * .5) * r,
      shine = ctx.createLinearGradient(gx - r * .35, cy - r * .2, gx + r * .2, cy + r * .1);
    shine.addColorStop(0, '#ffffff00');
    shine.addColorStop(.5, '#ffffff47');
    shine.addColorStop(1, '#ffffff00');
    ctx.fillStyle = shine;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.restore();
    // Padlock
    const line = (pts, z) => {
      ctx.beginPath();
      pts.forEach((p, i) => {
        const q = put(body([...p, z]));
        i ? ctx.lineTo(...q) : ctx.moveTo(...q);
      });
    };
    const hoop = [[-.115, -.02], [-.115, -.13]];
    for (let a = 0; a <= 12; a++) hoop.push([-Math.cos(a / 12 * Math.PI) * .115, -.13 - Math.sin(a / 12 * Math.PI) * .115]);
    hoop.push([.115, -.02]);
    ctx.lineJoin = ctx.lineCap = 'round';
    line(hoop, .19);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = r * .052;
    ctx.stroke();
    for (const [z, colour] of [[.17, '#e2d3d1'], [.19, '#e2d3d1'], [.21, '#fff6ee']]) {
      line([[-.18, 0], [.18, 0], [.18, .25], [-.18, .25]], z);
      ctx.closePath();
      ctx.fillStyle = ctx.strokeStyle = colour;
      ctx.lineWidth = r * .04;
      ctx.fill();
      ctx.stroke();
    }
    const key = put(body([0, .1, .22]));
    ctx.fillStyle = '#5f1d66';
    ctx.beginPath();
    ctx.arc(...key, r * .038, 0, 7);
    ctx.fill();
    line([[0, .1], [0, .185]], .22);
    ctx.strokeStyle = '#5f1d66';
    ctx.lineWidth = r * .032;
    ctx.stroke();

    cells.filter(c => c.now[2] > 0).forEach(cell);
    threats.filter(h => h.v[2] >= 0).forEach(threat);
    bits = bits.filter(b => t - b.t < .8);
    for (const b of bits) {
      const a = t - b.t, q = put(b.p.map((c, i) => c + b.v[i] * a * .7));
      ctx.fillStyle = `rgba(240,130,76,${1 - a / .8})`;
      ctx.beginPath();
      ctx.arc(...q, 3.2 * (1 - a / 1.1), 0, 7);
      ctx.fill();
    }
    for (const p of pulses) {
      const a = (t - p) / 1.3;
      ctx.beginPath();
      ctx.arc(cx, cy, r * (1 + a * 1.9), 0, 7);
      ctx.strokeStyle = `rgba(240,130,76,${(1 - a) * .8})`;
      ctx.lineWidth = 4 * (1 - a) + 1;
      ctx.stroke();
    }
    // Notes around the shell
    chips.forEach((el, i) => {
      const [x, y] = (small ? [[-.75, -1.02], [.8, -.72], [.55, 1.08]] : [[-1.22, -.78], [1.12, -.74], [.98, .98]])[i],
        room = el.offsetWidth / 2 + 8;
      el.classList.toggle('show', calm || ((t + i * 2.6) % 7.8) < 6);
      el.style.transform = `translate(${Math.max(room, Math.min(W - room, cx + (x - cam.x * .08) * r)).toFixed(1)}px,${(cy + (y - cam.y * .08) * r + Math.sin(t + i * 2) * 5).toFixed(1)}px) translate(-50%,-50%)`;
    });
  };

  /* ---- Slide 4: a sketch of a page. The round lens under the cursor shows the finished design,
     a click finishes the whole page, and the colour chips change its colour ---- */
  const board = hero.querySelector('.board'),
    done = board.querySelector('.fini'),
    lens = board.querySelector('.lens'),
    chipsUx = [...board.querySelectorAll('.sw')];
  const HUES = ['#cb491a', '#5f1d66', '#ff9a5e'];
  const look = { x: 0, y: 0, cx: 60, cy: 40, r: 16, full: 0, hue: 0, next: 0 };
  // Changes the accent color of the example page
  const paint = n => {
    look.hue = n;
    board.style.setProperty('--acc', HUES[n]);
    chipsUx.forEach((c, i) => c.classList.toggle('sel', i === n));
  };
  // Moves the round lens over the design
  const drawBoard = (t, dt) => {
    const k = 1 - Math.exp(-dt * 4), box = board.getBoundingClientRect();
    look.x += (aim.x - look.x) * k;
    look.y += (aim.y - look.y) * k;
    board.style.transform = `rotateX(${(9 - look.y * 10).toFixed(2)}deg) rotateY(${(-15 + look.x * 18).toFixed(2)}deg) rotateZ(${(2 - look.x * 1.5).toFixed(2)}deg)`;
    // Without a cursor on the page the lens wanders, and now and then finishes the whole design
    let tx = 50 + Math.cos(t * .7) * 34, ty = 50 + Math.sin(t * 1.1) * 30, all = calm || t < look.full || t % 9 > 6.2;
    if (mouse.over && !calm) {
      tx = (mouse.x - box.left) / box.width * 100;
      ty = (mouse.y - box.top) / box.height * 100;
      all = t < look.full;
      if (tx < -12 || tx > 112 || ty < -15 || ty > 115) {
        tx = 50 + Math.cos(t * .7) * 34;
        ty = 50 + Math.sin(t * 1.1) * 30;
        all = t % 9 > 6.2;
      }
    }
    if (all && t > look.next) {
      if (look.next) paint((look.hue + 1) % 4);
      look.next = t + 5;
    }
    look.cx += (tx - look.cx) * Math.min(1, dt * 8);
    look.cy += (ty - look.cy) * Math.min(1, dt * 8);
    look.r += ((all ? 125 : 21) - look.r) * Math.min(1, dt * (all ? 3 : 5));
    const x = look.cx.toFixed(2) + '%', y = look.cy.toFixed(2) + '%', w = board.offsetWidth / 100;
    done.style.clipPath = `circle(${(look.r * w).toFixed(1)}px at ${x} ${y})`;
    lens.style.cssText = `left:${x};top:${y};width:${(look.r * 2 * w).toFixed(1)}px;height:${(look.r * 2 * w).toFixed(1)}px;opacity:${look.r > 60 ? 0 : 1}`;
  };

  /* ---- Slide 5: a CRM that reshapes itself for each kind of customer. Cards move along the lanes by
     themselves; a click moves a card on, a tab changes the kind of customer, a module switches on or off ---- */
  const VIEWS = [
    { title: 'My clients', lanes: ['New', 'In progress', 'Done'], stats: ['Clients', '24', 'To follow up', '3'], mods: [1, 1, 1, 0], done: 'finished', jobs: ['Logo design', 'Tax return', 'Photo shoot', 'Garden plan', 'Music lesson'] },
    { title: 'Sales pipeline', lanes: ['Lead', 'Quote sent', 'Won'], stats: ['Open quotes', '18', 'Won', '12'], mods: [1, 1, 1, 0], done: 'won', jobs: ['Office remodel', 'Store signs', 'Team lunches', 'New website', 'Repair contract'] },
    { title: 'Key accounts', lanes: ['Qualified', 'In review', 'Signed'], stats: ['Accounts', '340', 'Teams', '16'], mods: [1, 1, 1, 1], done: 'signed', jobs: ['Branch rollout', 'Supplier deal', 'Site license', 'Staff training', 'Fleet upgrade'] },
    { title: 'Orders and stock', lanes: ['Received', 'Packed', 'Shipped'], stats: ['Orders', '86', 'Low stock', '4'], mods: [0, 1, 1, 1], done: 'shipped', jobs: ['Order 1042', 'Order 1043', 'Order 1044', 'Order 1045', 'Order 1046'] }];
  const desk = hero.querySelector('.desk'), part = q => [...desk.querySelectorAll(q)];
  const tabs = part('.dk-tab'),
    laneNames = part('.dk-lanes b'),
    figures = part('.dk-stats small, .dk-stats i > b'),
    columnsUp = part('.dk-chart u'),
    mods = part('.dk-mods span'),
    note = part('.dk-note')[0];
  const lean = { x: 0, y: 0 };
  let view = 0, deals = [], moveAt = 0, viewAt = 0, noteEnd = 0;
  // Puts every CRM card in its lane
  const setOut = () => {
    const count = [0, 0, 0];
    deals.forEach(d => {
      d.el.style.transform = `translate(${d.lane * 100}%, ${count[d.lane]++ * 100}%)`;
      d.el.classList.toggle('won', d.lane === 2);
    });
  };
  const push = d => {                  // to the next lane, or from the last lane back to the first as new work
    if (d.lane === 2) {
      d.lane = 0;
      d.el.animate([{ opacity: 0 }, { opacity: 0, offset: .5 }, { opacity: 1 }], 900);
    }
    else {
      const full = deals.filter(o => o.lane === d.lane + 1);
      d.lane++;
      if (full.length > 2) push(full.find(o => o !== d));
      if (d.lane === 2) {
        note.lastChild.textContent = `${d.name} ${VIEWS[view].done}`;
        note.classList.add('show');
        noteEnd = performance.now() / 1000 + 2.4;
      }
    }
    deals = [...deals.filter(o => o !== d), d];
    setOut();
  };
  // Switches the CRM between its kinds of customer
  const customize = n => {
    view = n;
    const v = VIEWS[n];
    tabs.forEach((el, i) => el.classList.toggle('sel', i === n));
    desk.querySelector('.dk-top b').textContent = v.title;
    laneNames.forEach((el, i) => { el.textContent = v.lanes[i]; });
    figures.forEach((el, i) => { el.textContent = v.stats[i]; });
    columnsUp.forEach((el, i) => {
      el.style.transform = `scaleY(${(.35 + ((i * 7 + n * 5) % 9) / 14 + i * .012).toFixed(2)})`;
    });
    mods.forEach((el, i) => el.classList.toggle('sel', !!v.mods[i]));
    const box = desk.querySelector('.dk-deals');
    box.textContent = '';
    deals = v.jobs.map((name, i) => {
      const el = document.createElement('div'), card = document.createElement('div'), b = document.createElement('b');
      b.textContent = name;
      card.append(b, document.createElement('span'), document.createElement('i'));
      el.append(card);
      el.className = 'deal';
      box.append(el);
      return { el, name, lane: [0, 0, 1, 1, 2][i] };
    });
    note.classList.remove('show');
    setOut();
    if (!calm) deals.forEach((d, i) => d.el.firstChild.animate([{ opacity: 0, transform: 'translateY(30%)' }, { opacity: 1, transform: 'none' }], { duration: 450, delay: i * 60, easing: 'ease-out', fill: 'backwards' }));
  };
  // Leans the CRM toward the cursor and moves its cards along
  const drawDesk = (t, dt) => {
    const k = 1 - Math.exp(-dt * 4);
    lean.x += (aim.x - lean.x) * k;
    lean.y += (aim.y - lean.y) * k;
    desk.style.transform = `translateY(${(Math.sin(t * .8) * 5).toFixed(1)}px) rotateX(${(9 - lean.y * 10).toFixed(2)}deg) rotateY(${(-16 + lean.x * 18).toFixed(2)}deg) rotateZ(${(2 - lean.x * 1.5).toFixed(2)}deg)`;
    if (calm) return;
    if (!moveAt || t - moveAt > 3) {
      moveAt = t + 1.5;
      viewAt = Math.max(viewAt, t + 5);
    }     // just arrived on this slide
    if (t > noteEnd) note.classList.remove('show');
    if (t > viewAt) {
      customize((view + 1) % 4);
      viewAt = t + 5;
      moveAt = t + 1.5;
    }
    else if (t > moveAt) {
      moveAt = t + 1.5;
      push([2, 1, 0].map(l => deals.find(d => d.lane === l && (l < 2 || deals.filter(o => o.lane === 2).length > 1))).find(Boolean));
    }
  };

  /* ---- Click or tap: the app moves to its next screen, the shield sends out a pulse, the design is finished ---- */
  hero.addEventListener('click', e => {
    if (e.target.closest('a, button')) return;
    const t = performance.now() / 1000;
    if (now === 1) {
      show(screen + 1);
      turnAt = t + 4.5;
    }
    if (now === 2 && !calm) pulses.push(t);
    if (now === 3) {
      const c = e.target.closest('.sw');
      if (c) paint(chipsUx.indexOf(c));
      look.full = t + 3;
      look.next = t + 5;
    }
    if (now === 4) {
      const tab = tabs.indexOf(e.target.closest('.dk-tab')),
        mod = e.target.closest('.dk-mods span'),
        deal = deals.find(d => d.el.contains(e.target));
      if (deal) push(deal); else if (mod) mod.classList.toggle('sel'); else customize(tab < 0 ? (view + 1) % 4 : tab);
      moveAt = t + 2.8;
      viewAt = t + 9;
    }
  });

  /* ---- Moving between slides ---- */
  const bars = [...hero.querySelectorAll('.bar')], pause = hero.querySelector('.pause');
  let now = 0, playing = !calm, spent = 0, last = 0, frame = 0, seen = true, moving = [];
  // Updates the small bars that show which slide is on
  const mark = () => bars.forEach((b, i) => {
    b.setAttribute('aria-current', i === now);
    b.style.setProperty('--done', i === now ? (playing ? Math.min(1, spent / STAY) : 1) : 0);
  });
  // Ends any slide change still under way, straight away
  const settle = () => {
    moving.forEach(m => m.cancel());
    moving = [];
    slides.forEach((s, i) => s.classList.toggle('on', i === now));
    pitches.forEach((p, i) => p.classList.toggle('on', i === now));
  };
  // Changes to slide n. dir says which side it comes from
  const go = (n, dir) => {
    n = (n + slides.length) % slides.length;
    spent = 0;
    if (n === now) return mark();
    settle();
    const [a, b, pa, pb] = [slides[now], slides[n], pitches[now], pitches[n]];
    now = n;
    b.classList.add('on');
    pb.classList.add('on');
    pb.inert = false;
    pa.inert = true;
    if (calm) settle();
    else {
      const how = { duration: 1000, easing: 'cubic-bezier(.7, 0, .2, 1)' };
      const out = a.animate([{ transform: 'none' }, { transform: `translateX(${-100 * dir}%)` }], how);
      out.onfinish = settle;              // the longest of the four
      const gone = pa.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-70 * dir}px)` }], { duration: 380, easing: 'ease-in', fill: 'forwards' });
      moving = [out, gone, b.animate([{ transform: `translateX(${100 * dir}%)` }, { transform: 'none' }], how),
        pb.animate([{ opacity: 0, transform: `translateX(${90 * dir}px)` }, { opacity: 1, transform: 'none' }], { duration: 750, delay: 240, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' })];
    }
    dispatchEvent(new Event('scroll'));
    mark();
    wake();
  };
  // Runs many times a second: draws the slide on screen and changes slide when its time is up
  const tick = ms => {
    frame = 0;
    if (!seen || document.hidden) {
      last = 0;
      return;
    }
    const dt = last ? Math.min(.1, (ms - last) / 1000) : .016;
    last = ms;
    if (slides[1].classList.contains('on')) drawPhone(ms / 1000, dt);
    if (slides[2].classList.contains('on')) drawGuard(ms / 1000, dt);
    if (slides[3].classList.contains('on')) drawBoard(ms / 1000, dt);
    if (slides[4].classList.contains('on')) drawDesk(ms / 1000, dt);
    // Wait while someone is playing with the scene or using a link in the text
    if (playing && ms - mouse.at > 1200 && !hero.querySelector('.pitch :focus-visible')) spent += dt;
    if (playing && spent >= STAY) go(now + 1, 1); else mark();
    if (!calm) frame = requestAnimationFrame(tick);
  };
  const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };
  // Play and pause button
  const setPlaying = on => {
    playing = on;
    pause.setAttribute('aria-label', on ? 'Pause the slides' : 'Play the slides');
    pause.classList.toggle('off', !on);
    mark();
  };
  bars.forEach((b, i) => b.addEventListener('click', () => go(i, i > now ? 1 : -1)));
  hero.querySelector('.back').addEventListener('click', () => go(now - 1, -1));
  hero.querySelector('.next').addEventListener('click', () => go(now + 1, 1));
  pause.addEventListener('click', () => {
    spent = 0;
    setPlaying(!playing);
  });
  let from = null;
  hero.addEventListener('touchstart', e => {
    from = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  hero.addEventListener('touchend', e => {
    if (!from) return;
    const dx = e.changedTouches[0].clientX - from.x, dy = e.changedTouches[0].clientY - from.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(now + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  }, { passive: true });

  hero.querySelector('.steer').hidden = false;
  if (calm) pause.hidden = true;
  fit();
  show(0);
  paint(0);
  drawPhone(.1, 1);
  drawGuard(2, .1);
  drawBoard(1, 1);
  customize(0);
  drawDesk(0, 1);
  new ResizeObserver(() => {
    fit();
    drawGuard(performance.now() / 1000, .016);
  }).observe(canvas.parentElement);
  document.addEventListener('visibilitychange', wake);
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    wake();
  }).observe(hero);
  setPlaying(playing);
}
