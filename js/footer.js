/* Footer: shows the email addresses and phone number from js/config.js, draws the turning globe inside the explorer's visor,
   and lets the scene drift a little with the cursor. The globe can be dragged to spin it.
   Everything rests while off screen and stays still with reduced motion. */
{
  const footer = document.querySelector('footer'),
    list = footer.querySelector('.mails'),
    canvas = footer.querySelector('canvas');

  /* ---- Email addresses. Empty ones stay hidden ---- */
  const mails = (window.SITE || {}).emails || {};
  const MAIL = '<rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="M4 7l8 6 8-6"/>';
  const PHONE = '<path d="M6.500 3.500h3l1.500 4-2 1.500a12 12 0 0 0 6 6l1.500-2 4 1.500v3a2 2 0 0 1-2.200 2A16.500 16.500 0 0 1 4.500 5.700a2 2 0 0 1 2-2.200z"/>';
  // Adds one contact line: icon, label and link
  const addRow = (label, icon, href, text) => {
    const row = document.createElement('div'), a = document.createElement('a');
    row.innerHTML = `<dt><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg><span>${label}</span></dt><dd></dd>`;
    a.href = href;
    a.textContent = text;
    row.querySelector('dd').append(a);
    list.append(row);
  };
  for (const [key, label] of [['info', 'Information'], ['support', 'Email'], ['tech', 'Technical help']])
    if (mails[key]) addRow(label, MAIL, 'mailto:' + mails[key], mails[key]);
  const phone = (window.SITE || {}).phone;
  if (phone) addRow('Phone', PHONE, 'tel:' + phone.replace(/[^\d+]/g, ''), phone);
  list.hidden = !list.children.length;

  /* ---- Globe ---- */
  const TURN = 90, TILT = -16;             // seconds for one full turn, and lean in degrees
  const rad = Math.PI / 180, ctx = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let land, coasts, grid, w = 0, h = 0, angle = -8, push = 0, last = 0, frame = 0, seen = false, held = null;
  // Longitude and latitude to a point on a ball
  const point = (lon, lat) => [Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad), Math.cos(lat * rad) * Math.cos(lon * rad)];
  const pairs = list => {
    const out = [];
    for (let i = 0; i < list.length; i += 2) out.push(point(list[i] / 10, list[i + 1] / 10));
    return out;
  };
  // Matches the globe to its size on the page
  const fit = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  // Draws the globe
  const draw = () => {
    const r = w * .47,
      cx = w / 2,
      cy = h / 2,
      a = angle * rad,
      sa = Math.sin(a),
      ca = Math.cos(a),
      st = Math.sin(TILT * rad),
      ct = Math.cos(TILT * rad);
    // Turns a point with the globe and places it on the screen
    const turn = ([x, y, z]) => {
      const X = x * ca + z * sa, Z = z * ca - x * sa;
      return [cx + X * r, cy - (y * ct - Z * st) * r, y * st + Z * ct];
    };
    // Draws a coastline or grid line, front side only
    const path = (line, colour, width) => {
      ctx.beginPath();
      let on = false;
      for (const p of line) {
        const q = turn(p);
        if (q[2] > 0) {
          on ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]);
          on = true;
        } else on = false;
      }
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.stroke();
    };
    ctx.clearRect(0, 0, w, h);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 7);
    ctx.fillStyle = '#4d1553';
    ctx.fill();
    grid.forEach(line => path(line, '#ff9a5e26', 1));
    const s = Math.max(1.1, r / 95);
    ctx.fillStyle = '#ff9a5e';
    for (const p of land) {
      const q = turn(p);
      if (q[2] > .02 && q[1] < h) {
        ctx.globalAlpha = .35 + q[2] * .65;
        ctx.fillRect(q[0] - s / 2, q[1] - s / 2, s, s);
      }
    }
    ctx.globalAlpha = 1;
    coasts.forEach(line => path(line, '#ff9a5e', 1));
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 7);
    ctx.strokeStyle = '#ffc9a6';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  };
  // Runs while the footer is on screen and keeps the globe turning
  const tick = ms => {
    frame = 0;
    if (last && ms - last < 30) {
      frame = requestAnimationFrame(tick);
      return;
    }   // about 30 frames a second is plenty
    const dt = Math.min(ms - (last || ms), 60) / 1000;
    last = ms;
    if (!held) {
      angle += (calm ? 0 : dt * 360 / TURN) + push * dt;
      push *= Math.exp(-dt * 2);
    }
    draw();
    if (seen && (!calm || held || Math.abs(push) > 1)) frame = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (land && !frame) {
      last = 0;
      frame = requestAnimationFrame(tick);
    }
  };
  // Prepares the map once it has arrived
  const start = () => {
    if (land) return wake();
    land = pairs(window.GLOBE.dots);
    coasts = window.GLOBE.lines.map(pairs);
    grid = [];
    for (let lon = 0; lon < 360; lon += 30) grid.push(Array.from({ length: 37 }, (_, i) => point(lon, i * 5 - 90)));
    for (let lat = -60; lat <= 60; lat += 30) grid.push(Array.from({ length: 73 }, (_, i) => point(i * 5, lat)));
    fit();
    wake();
  };
  const load = () => {                     // the map file is fetched only when the footer is near
    if (window.GLOBE) return start();
    if (load.asked) return;
    load.asked = true;
    const s = document.createElement('script');
    s.src = 'js/globe-data.js?v=1';
    s.onload = start;
    document.body.append(s);
  };
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) load();
  }, { rootMargin: '200px' }).observe(canvas);
  addEventListener('resize', () => {
    if (land) {
      fit();
      wake();
    }
  });

  canvas.addEventListener('pointerdown', e => {
    held = { x: e.clientX, at: e.timeStamp };
    push = 0;
    canvas.setPointerCapture(e.pointerId);
    wake();
  });
  canvas.addEventListener('pointermove', e => {
    if (!held) return;
    const by = (e.clientX - held.x) / w * 110, gap = Math.max(e.timeStamp - held.at, 8) / 1000;
    angle += by;
    push = Math.max(-240, Math.min(240, by / gap));
    held = { x: e.clientX, at: e.timeStamp };
  });
  // The visitor lets go of the globe
  const drop = () => {
    held = null;
    wake();
  };
  canvas.addEventListener('pointerup', drop);
  canvas.addEventListener('pointercancel', drop);

  /* ---- The explorer and clouds drift gently with the cursor ---- */
  if (!calm && matchMedia('(hover: hover)').matches) {
    let to = [0, 0], now = [0, 0], moving = false;
    // Eases the scene toward the cursor
    const drift = () => {
      now = now.map((v, i) => v + (to[i] - v) * .07);
      footer.style.setProperty('--px', now[0].toFixed(3));
      footer.style.setProperty('--py', now[1].toFixed(3));
      moving = Math.abs(to[0] - now[0]) + Math.abs(to[1] - now[1]) > .004;
      if (moving) requestAnimationFrame(drift);
    };
    footer.addEventListener('pointermove', e => {
      const b = footer.getBoundingClientRect();
      to = [(e.clientX / b.width - .5) * 2, ((e.clientY - b.top) / b.height - .5) * 2];
      if (!moving) {
        moving = true;
        requestAnimationFrame(drift);
      }
    });
  }
}
