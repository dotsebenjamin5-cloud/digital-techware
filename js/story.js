/* Our story (about.html): a field of dots that rearranges itself from an idea, to a shop, to a website, to the world.
   It moves on every HOLD seconds until someone picks a step, and rests when it is off screen.
   The second part is the page's opening. */
{
  const HOLD = 4.5, FLY = 1.7;
  // World map, 180 x 70 dots, from Natural Earth public domain data
  const MAP = '00000000000ff001ff800000000000000000000000000.0000000002ffe7fffffc0000000000000800000000000.00000000c3be1fffffe0001f000000000780000000000.0000006004f87ffffff000040000000000c0000000000.0000000715f800ffffe0000000006000fff8003b00000.000001d116f6007fffc0000000018007ffffd80000000.0300013f867f801fff400000600083bffffffdff90030.1fff7fce4bb1e01fff000003fe001dbfffffffffffbe0.1ffffffffff0f83ff000000fffd7ffbfffffffffffffc.3fffffffffa3f01f803c001f3d7ffffffffffffffffe6.1fffffffff00680f0000007cfffffffffffffffffffe0.3fbffffffc03c007000000fcffffffffffffffffe5e00.0f00fffffc03c800000000fc7ffffffffffffff044000.02003fffff01fc0000003058ffffffffffffffc01e000.10000ffffff3ff0000007041ffffffffffffff801c000.00000ffffff3ff800000d9fffffffffffffffff810000.000007ffffffff8000001bffffffffffffffffe800000.000002ffffffe8c000000fffffffffffffffffe800000.000001fffffff82000000fffffffffffffffffc800000.000001ffffffec0000000feff2ffffffffffff8000000.000001ffffffc0000000fe33e07fffffffffff1800000.000001ffffff80000000784deffffffffffffc1000000.000001fffffe00000000f805bfffffffffff081000000.000000fffffe0000000030e81fffffffffffcc6000000.0000007ffffe000000003fc045ffffffffff89e000000.0000003ffff8000000007fe001ffffffffff830000000.0000001ffff000000000fffdefffffffffffc00000000.00000007f80800000000fffffffbffffffffc00000000.0000000bf00800000003fffffdfcffffffff800000000.00000005f00000000003fffffcfe83ffffff800000000.00000000f01800000007fffffeffe0fffffe400000000.00000000f0c20000000fffffff7fc0ff9fe0000000000.00000000798040000007ffffff3fc07e0fd0000000000.000000001f8000000007ffffff3f003c0fe0400000000.0000000001e00000000fffffffbc003803e0400000000.00000000006000000007ffffffd0003803f0400000000.000000000021e0000007ffffffe600180260100000000.000000000015fe000003fffffffc00140240000000000.000000000003ff000001fffffffc00040000100000000.000000000003ffe00000d0fffff800000583000000000.000000000003fff00000003ffff000000287000000000.000000000007fff00000003fffe00000030f400000000.000000000007fffc0000007fffc00000018f030000000.000000000007ffff8000003fff80000000cec57000000.00000000000fffffe000001fff8000000040203c00000.000000000007fffff000001fff8000000038003e10000.000000000003ffffe000001fff8000000001101a04000.000000000003ffffc000000fff8000000000000000000.000000000001ffffc000001fff8400000000038800000.000000000001ffffc000001fff84000000001f8c00800.0000000000007fff8000001fff1c000000003fcc00000.0000000000003fff8000001ffe1c000000003ffc00000.0000000000003fff8000000ffe1800000001ffff01000.0000000000003ffe0000000ffe1800000003ffff00000.0000000000003ff80000000ffc1000000003ffff80000.0000000000003ff800000007f80000000003ffffc0000.0000000000007ff000000007f80000000003ffffc0000.0000000000007ff000000003f00000000001ffffc0000.0000000000007fe000000003e00000000001e0ff80000.0000000000007f0000000000000000000001003f00100.000000000000ff8000000000000000000000001f00080.000000000000fc00000000000000000000000000000c0.000000000000f40000000000000000000000000600180.000000000000780000000000000000000000000200300.000000000000f00000000000000000000000000000600.000000000000f00000000000000000000000000000000.000000000001e00000000000000001000000000000000.000000000001c00000000000000000000000000000000.000000000000e00000000000000000000000000000000.000000000000600000000000000000000000000000000'
    .split('.').map(row => [...row].flatMap(h => [8, 4, 2, 1].map(bit => parseInt(h, 16) & bit)));
  const canvas = document.querySelector('#dots'), ctx = canvas.getContext('2d');
  const steps = [...document.querySelectorAll('.chapters button')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLOURS = ['#fff6ee', '#ff9a5e', '#ff9a5e'];
  let w,
    h,
    gap,
    cols,
    rows,
    shapes,
    dots = [],
    now = 0,
    moved = -9,
    since = 0,
    auto = !calm,
    seen = false,
    raf = 0,
    last = 0;
  const mouse = { x: -999, y: -999, on: false };

  /* Each drawing uses pure blue, green and red, which become COLOURS 0, 1 and 2. Units: 100 = full height */
  const B = '#5f1d66', G = '#ff5500', R = '#ff0000';
  // Draws a filled box in a picture
  const box = (c, col, x, y, bw, bh, r = 0) => {
    c.fillStyle = col;
    c.beginPath();
    c.roundRect(x, y, bw, bh, r);
    c.fill();
  };
  // Cuts a box out of a picture
  const hole = (c, x, y, bw, bh, r = 0) => {
    c.globalCompositeOperation = 'destination-out';
    box(c, B, x, y, bw, bh, r);
    c.globalCompositeOperation = 'source-over';
  };
  const draw = [
    c => { // idea
      c.fillStyle = B;
      c.beginPath();
      c.arc(0, -12, 27, 0, 7);
      c.fill();
      box(c, B, -13, 8, 26, 14);
      hole(c, -14, 20, 28, 2.500);
      box(c, G, -12, 23, 24, 5, 2);
      box(c, G, -10, 31, 20, 5, 2);
      box(c, G, -5, 38.500, 10, 4, 2);
      c.lineCap = c.lineJoin = 'round';
      c.globalCompositeOperation = 'destination-out';
      c.lineWidth = 9;
      const wire = () => {
        c.beginPath();
        c.moveTo(-11, -14);
        c.lineTo(-5, -4);
        c.lineTo(0, -14);
        c.lineTo(5, -4);
        c.lineTo(11, -14);
        c.stroke();
      };
      wire();
      c.globalCompositeOperation = 'source-over';
      c.lineWidth = 3.500;
      c.strokeStyle = R;
      wire();
      c.lineWidth = 3.500;
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * (1 + i / 6);
        c.beginPath();
        c.moveTo(Math.cos(a) * 33, -12 + Math.sin(a) * 33);
        c.lineTo(Math.cos(a) * 39, -12 + Math.sin(a) * 37);
        c.stroke();
      }
    },
    c => { // shop
      box(c, B, -46, -14, 92, 56);
      hole(c, -36, -4, 40, 30);
      hole(c, 14, -4, 22, 46);
      box(c, G, -33, 14, 9, 12);
      box(c, R, -20, 8, 9, 18);
      box(c, G, -7, 17, 8, 9);
      box(c, G, 17, -1, 16, 43);
      hole(c, 20, 2, 10, 18);
      box(c, R, 28, 24, 3, 4);
      for (let i = 0; i < 8; i++) box(c, i % 2 ? B : R, -52 + i * 13, -40, 13, 25, [0, 0, 6, 6]);
      box(c, G, -30, -48, 60, 6);
    },
    c => { // website on a computer and a phone
      box(c, B, -72, -42, 116, 80, 5);
      hole(c, -69.500, -31, 111, 66.500, 2);
      hole(c, -68, -38.500, 3.500, 3.500, 2);
      hole(c, -61, -38.500, 3.500, 3.500, 2);
      hole(c, -54, -38.500, 3.500, 3.500, 2);
      box(c, G, -64, -25, 48, 6);
      box(c, G, -64, -15, 36, 6);
      box(c, B, -64, -4, 40, 2.500);
      box(c, B, -64, 1, 32, 2.500);
      box(c, R, -64, 8, 24, 8, 4);
      box(c, B, -8, -25, 44, 40, 3);
      hole(c, 8, -16, 14, 14, 7);
      for (let i = 0; i < 3; i++) box(c, i === 1 ? G : B, -64 + i * 24, 22, 19, 9, 1);
      hole(c, 32, -20, 44, 66, 7);
      box(c, B, 35, -17, 38, 60, 6);
      hole(c, 38, -12, 32, 50, 2);
      box(c, G, 41, -8, 22, 4);
      box(c, B, 41, 0, 26, 15, 2);
      box(c, R, 41, 20, 26, 7, 3.500);
      box(c, B, 41, 31, 18, 2.500);
    },
    null // world
  ];

  // Turns a picture into a list of dots
  const plot = fn => {
    const out = [];
    if (!fn) {
      const mw = Math.min(cols, Math.round(rows * 180 / 70)), mh = mw * 70 / 180, x0 = (cols - mw) / 2, y0 = (rows - mh) / 2;
      for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
        const mx = Math.floor((x + .5) / mw * 180), my = Math.floor((y + .5) / mh * 70);
        if (MAP[my]?.[mx]) {
          const n = (mx * 73 + my * 151) % 97;
          out.push({ x: x0 + x, y: y0 + y, c: n < 4 ? 2 : n < 9 ? 1 : 0 });
        }
      }
      return out;
    }
    const k = 5, off = new OffscreenCanvas(cols * k, rows * k), c = off.getContext('2d', { willReadFrequently: true });
    const s = Math.min(rows * k / 100, cols * k / 156);
    c.setTransform(s, 0, 0, s, cols * k / 2, rows * k / 2);
    fn(c);
    const px = c.getImageData(0, 0, cols * k, rows * k).data;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = ((y * k + 2) * cols * k + x * k + 2) * 4;
      if (px[i + 3] > 127) out.push({ x, y, c: px[i] > 127 ? 2 : px[i + 1] > 127 ? 1 : 0 });
    }
    return out;
  };

  // Measures the page and prepares every shape as dots
  const build = () => {
    const box = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    w = box.width;
    h = box.height;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.round(Math.max(76, Math.min(176, w / 6.800)));
    gap = w / cols;
    rows = Math.floor(h / gap);
    shapes = draw.map(plot);
    const n = Math.max(...shapes.map(s => s.length));
    // Dots a shape doesn't need drift faintly around it
    shapes = shapes.map(s => {
      const mix = s.map(p => ({ ...p, a: 1, k: p.x + Math.random() * 26 }));
      while (mix.length < n) {
        const x = Math.random() * cols;
        mix.push({ x, y: Math.random() * rows, c: 0, a: Math.random() < .3 ? .2 : 0, k: x + Math.random() * 26 });
      }
      return mix.sort((a, b) => a.k - b.k);
    });
    dots = shapes[now].map(p => ({ x: p.x, y: p.y, a: p.a, c: p.c, px: 0, py: 0, wait: Math.random() * .35, sway: (Math.random() - .5) * 26, tw: Math.random() * 7 }));
    moved = -9;
  };

  // Sends the dots to shape n
  const go = n => {
    if (n !== now) {
      dots.forEach(d => {
        d.fx = d.x;
        d.fy = d.y;
        d.fa = d.a;
        d.fc = d.c;
        d.wait = Math.random() * .35;
      });
      now = n;
      moved = performance.now() / 1000;
    }
    since = performance.now() / 1000;
    steps.forEach((b, i) => b.setAttribute('aria-pressed', i === n));
    if (calm) {
      moved = -9;
      paint(performance.now());
    }
  };

  // Draws all the dots, many times a second
  const paint = ms => {
    const t = ms / 1000, to = shapes[now], run = (t - moved) / FLY, size = gap * .33;
    ctx.clearRect(0, 0, w, h);
    const groups = new Map();
    for (let i = 0; i < dots.length; i++) {
      const d = dots[i], p = to[i];
      if (run < 1) {
        let q = Math.max(0, Math.min(1, (run - d.wait) / .65));
        q = q < .5 ? 4 * q * q * q : 1 - (-2 * q + 2) ** 3 / 2;
        d.x = d.fx + (p.x - d.fx) * q + Math.sin(q * Math.PI) * d.sway * .4;
        d.y = d.fy + (p.y - d.fy) * q + Math.sin(q * Math.PI) * d.sway * .5;
        d.a = d.fa + (p.a - d.fa) * q;
        d.c = q > .5 ? p.c : d.fc;
      } else {
        d.x = p.x;
        d.y = p.y;
        d.a = p.a;
        d.c = p.c;
      }
      if (d.a < .03) continue;
      let x = (d.x + .5) * gap, y = (d.y + .5) * gap, tx = 0, ty = 0;
      if (mouse.on) {
        const dx = x - mouse.x, dy = y - mouse.y, r = Math.hypot(dx, dy) || 1;
        if (r < 80) {
          const f = (1 - r / 80) ** 2 * 26;
          tx = dx / r * f;
          ty = dy / r * f;
        }
      }
      d.px += (tx - d.px) * .14;
      d.py += (ty - d.py) * .14;
      const lit = d.c && !calm ? .78 + .22 * Math.sin(t * 2 + d.tw) : d.c ? 1 : .8;
      const key = d.c * 10 + Math.max(1, Math.round(d.a * lit * 9));
      let path = groups.get(key);
      if (!path) groups.set(key, path = new Path2D());
      const r = size * (d.c ? 1.120 : 1);
      x += d.px;
      y += d.py;
      path.moveTo(x + r, y);
      path.arc(x, y, r, 0, 6.283);
    }
    groups.forEach((path, key) => {
      ctx.fillStyle = COLOURS[Math.floor(key / 10)];
      ctx.globalAlpha = key % 10 / 9;
      ctx.fill(path);
    });
    ctx.globalAlpha = 1;
  };

  const tick = ms => {
    raf = 0;
    if (!seen || document.hidden) return;
    raf = requestAnimationFrame(tick);
    // Full speed while dots fly or the cursor is near, half speed while they only twinkle
    if (!mouse.on && ms / 1000 - moved > FLY + .6 && ms - last < 32) return;
    last = ms;
    if (auto && ms / 1000 - since > HOLD) go((now + 1) % shapes.length);
    paint(ms);
  };
  const wake = () => { if (!raf && seen && !calm) raf = requestAnimationFrame(tick); };

  build();
  go(0);
  paint(performance.now());
  steps.forEach((b, i) => b.addEventListener('click', () => {
    auto = false;
    go(i);
    wake();
  }));
  canvas.addEventListener('pointermove', e => {
    const b = canvas.getBoundingClientRect();
    mouse.x = e.clientX - b.left;
    mouse.y = e.clientY - b.top;
    mouse.on = e.pointerType === 'mouse';
  });
  canvas.addEventListener('pointerleave', () => { mouse.on = false; });
  document.addEventListener('visibilitychange', () => {
    since = performance.now() / 1000;
    wake();
  });
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    since = performance.now() / 1000;
    wake();
  }, { threshold: .15 }).observe(canvas);
  let wide = innerWidth, timer;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (innerWidth !== wide) {
        wide = innerWidth;
        build();
        paint(performance.now());
      }
    }, 150);
  });
}

/* The opening: pointing at, tapping or tabbing to a person lights their window and puts their trade in the headline.
   It introduces each person once, then rests. Leaving, or tapping the same person again, brings everybody back. */
{
  const row = document.querySelector('.windows'),
    who = document.querySelector('.who'),
    people = [...row.children],
    start = who.textContent;
  let on = null, timer = 0;
  // Lights up one person and changes the word in the headline. Without a person, everybody shows
  const show = b => {
    if (b === on) return;
    on = b;
    row.classList.toggle('one', !!b);
    people.forEach(p => p.setAttribute('aria-pressed', p === b));
    who.textContent = b ? b.dataset.word : start;
    who.classList.remove('swap');
    void who.offsetWidth;
    who.classList.add('swap');
  };
  // The visitor has chosen, so the introduction stops
  const take = b => {
    clearTimeout(timer);
    timer = -1;
    show(b);
  };
  people.forEach(b => {
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') take(b); });
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) take(b); });
    b.addEventListener('click', e => {
      if (e.detail && matchMedia('(hover: hover)').matches) take(b); else take(on === b && timer === -1 ? null : b);
    });
  });
  row.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') take(null); });
  row.addEventListener('focusout', e => { if (!row.contains(e.relatedTarget)) take(null); });
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let i = 0;
    // Introduces the next person
    const next = () => {
      if (timer === -1) return;
      show(people[i++] || null);
      if (on) timer = setTimeout(next, 1500);
    };
    timer = setTimeout(next, 1300);
  }
}
