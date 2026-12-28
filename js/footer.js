/* Footer: shows the email addresses from js/config.js and draws the rotating globe.
   The globe can be dragged to spin it. It rests while off screen and stays still with reduced motion. */
{
  const footer = document.querySelector('footer'), list = footer.querySelector('.mails'), canvas = footer.querySelector('canvas');

  /* ---- Email addresses. Empty ones are hidden on the live site; on this computer they show as reminders ---- */
  const mails = (window.SITE || {}).emails || {}, testing = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  for (const [key, label] of [['info', 'Info'], ['support', 'Support'], ['tech', 'Tech']]) {
    if (!mails[key] && !testing) continue;
    const row = document.createElement('div'), name = document.createElement('dt'), value = document.createElement('dd');
    name.textContent = label;
    if (mails[key]) { const a = document.createElement('a'); a.href = 'mailto:' + mails[key]; a.textContent = mails[key]; value.append(a); }
    else { value.className = 'todo'; value.textContent = 'Email to be added'; }
    row.append(name, value); list.append(row);
  }
  list.hidden = !list.children.length;

  /* ---- Globe ---- */
  const TURN = 45, TILT = 18;              // seconds for one full turn, and lean towards the viewer in degrees
  const rad = Math.PI / 180, ctx = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let land, coasts, grid, size = 0, angle = 20, push = 0, last = 0, frame = 0, seen = false, held = null;
  const point = (lon, lat) => [Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad), Math.cos(lat * rad) * Math.cos(lon * rad)];
  const pairs = list => { const out = []; for (let i = 0; i < list.length; i += 2) out.push(point(list[i] / 10, list[i + 1] / 10)); return out; };
  const fit = () => { const dpr = Math.min(devicePixelRatio || 1, 2); size = canvas.clientWidth; canvas.width = canvas.height = size * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };

  const draw = t => {
    const c = size / 2, r = size * .385, a = angle * rad, sa = Math.sin(a), ca = Math.cos(a), st = Math.sin(TILT * rad), ct = Math.cos(TILT * rad);
    const turn = ([x, y, z]) => { const X = x * ca + z * sa, Z = z * ca - x * sa; return [c + X * r, c - (y * ct - Z * st) * r, y * st + Z * ct]; };
    const path = (line, colour, width) => {
      ctx.beginPath(); let on = false;
      for (const p of line) { const q = turn(p); if (q[2] > 0) { on ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); on = true; } else on = false; }
      ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke();
    };
    // A ring around the globe with a light travelling on it: far half first, near half last
    const ring = near => {
      ctx.save(); ctx.translate(c, c); ctx.rotate(-.38);
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.24, r * .34, 0, near ? 0 : Math.PI, near ? Math.PI : Math.PI * 2);
      ctx.strokeStyle = near ? '#f0824c' : '#f0824c66'; ctx.lineWidth = 1.5; ctx.stroke();
      const s = t * .55 % (Math.PI * 2);
      if ((s < Math.PI) === near) { ctx.beginPath(); ctx.arc(Math.cos(s) * r * 1.24, Math.sin(s) * r * .34, near ? 5 : 3.5, 0, 7); ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#f0824c'; ctx.shadowBlur = 16; ctx.fill(); }
      ctx.restore();
    };
    ctx.clearRect(0, 0, size, size); ctx.lineJoin = 'round';
    const glow = ctx.createRadialGradient(c, c, r * .9, c, c, r * 1.28); glow.addColorStop(0, '#cb491a73'); glow.addColorStop(1, '#cb491a00');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, size, size);
    ring(false);
    const sea = ctx.createRadialGradient(c - r * .4, c - r * .45, r * .1, c, c, r); sea.addColorStop(0, '#2c0d2e'); sea.addColorStop(.6, '#2c0d2e'); sea.addColorStop(1, '#2c0d2e');
    ctx.beginPath(); ctx.arc(c, c, r, 0, 7); ctx.fillStyle = sea; ctx.fill();
    grid.forEach(line => path(line, '#f0824c29', 1));
    for (const p of land) { const q = turn(p); if (q[2] > .02) { ctx.globalAlpha = .3 + q[2] * .7; ctx.fillStyle = '#f0824c'; ctx.fillRect(q[0] - .9, q[1] - .9, 1.8, 1.8); } }
    ctx.globalAlpha = 1;
    coasts.forEach(line => path(line, '#f0824cd9', 1));
    ctx.beginPath(); ctx.arc(c, c, r, 0, 7); ctx.strokeStyle = '#f0824cb3'; ctx.lineWidth = 1.5; ctx.stroke();
    ring(true);
  };
  const tick = ms => {
    frame = 0;
    if (last && ms - last < 30) { frame = requestAnimationFrame(tick); return; }   // about 30 frames a second is plenty
    const dt = Math.min(ms - (last || ms), 60) / 1000; last = ms;
    if (!held) { angle += (calm ? 0 : dt * 360 / TURN) + push * dt; push *= Math.exp(-dt * 2); }
    draw(calm ? 1 : ms / 1000);
    if (seen && (!calm || held || Math.abs(push) > 1)) frame = requestAnimationFrame(tick);
  };
  const wake = () => { if (land && !frame) { last = 0; frame = requestAnimationFrame(tick); } };
  const start = () => {
    if (land) return wake();
    land = pairs(window.GLOBE.dots); coasts = window.GLOBE.lines.map(pairs); grid = [];
    for (let lon = 0; lon < 360; lon += 30) grid.push(Array.from({ length: 37 }, (_, i) => point(lon, i * 5 - 90)));
    for (let lat = -60; lat <= 60; lat += 30) grid.push(Array.from({ length: 73 }, (_, i) => point(i * 5, lat)));
    fit(); wake();
  };
  const load = () => {                     // the map file is fetched only when the footer is near
    if (window.GLOBE) return start();
    if (load.asked) return; load.asked = true;
    const s = document.createElement('script'); s.src = 'js/globe-data.js'; s.onload = start; document.body.append(s);
  };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) load(); }, { rootMargin: '200px' }).observe(canvas);
  addEventListener('resize', () => { if (land) { fit(); wake(); } });

  canvas.addEventListener('pointerdown', e => { held = { x: e.clientX, at: e.timeStamp }; push = 0; canvas.setPointerCapture(e.pointerId); wake(); });
  canvas.addEventListener('pointermove', e => {
    if (!held) return;
    const by = (e.clientX - held.x) / size * 150, gap = Math.max(e.timeStamp - held.at, 8) / 1000;
    angle += by; push = Math.max(-240, Math.min(240, by / gap)); held = { x: e.clientX, at: e.timeStamp };
  });
  const drop = () => { held = null; wake(); };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
}
