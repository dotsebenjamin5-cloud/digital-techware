/* LIQUID GLASS SIDE MENU: on phones and tablets the page bends around the rim of the slide-in menu, like light through thick glass.
   Chrome, Edge and other Chromium browsers draw the bend. iPhones, Safari and Firefox cannot, so they keep the menu glass they had before. */
{
  const menu = document.querySelector('.top nav'), small = matchMedia('(max-width: 960px)'), ua = navigator.userAgent;
  if (menu && /Chrome\//.test(ua) && !/Firefox|iPhone|iPad|CriOS/.test(ua)) {
    const NS = 'http://www.w3.org/2000/svg';
    const make = (tag, set) => {
      const el = document.createElementNS(NS, tag);
      for (const k in set) el.setAttribute(k, set[k]);
      return el;
    };
    const svg = make('svg', { width: 0, height: 0, 'aria-hidden': 'true' });
    svg.style.position = 'absolute';
    document.body.append(svg);
    const RADIUS = 26, RIM = 20, BEND = 44;      // corner, width of the bending rim, strength
    let size = '';

    /* A picture whose colours say how far, and which way, each point of the page is pushed */
    const map = (w, h) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const px = i + .5 - w / 2, py = j + .5 - h / 2;
        const qx = Math.abs(px) - w / 2 + RADIUS, qy = Math.abs(py) - h / 2 + RADIUS;
        const ax = Math.max(qx, 0), ay = Math.max(qy, 0), len = Math.hypot(ax, ay);
        const inside = RADIUS - len - Math.min(Math.max(qx, qy), 0);      // distance in from the edge
        let nx, ny;
        if (len > 0) {
          nx = ax / len;
          ny = ay / len;
        } else if (qx > qy) {
          nx = 1;
          ny = 0;
        } else {
          nx = 0;
          ny = 1;
        }
        const t = Math.min(Math.max(1 - inside / RIM, 0), 1), push = 1 - Math.sqrt(1 - t * t), k = (j * w + i) * 4;
        d[k] = 128 - Math.sign(px) * nx * push * 127;
        d[k + 1] = 128 - Math.sign(py) * ny * push * 127;
        d[k + 2] = 128;
        d[k + 3] = 255;
      }
      x.putImageData(img, 0, 0);
      return c.toDataURL();
    };

    // Draws the bend to fit the menu's size
    const build = () => {
      const w = menu.offsetWidth, h = menu.offsetHeight;
      if (!small.matches || !(w > 0 && h > 0) || size === w + 'x' + h) return;
      size = w + 'x' + h;
      const f = make('filter', { id: 'liquid', filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', x: 0, y: 0, width: w, height: h, 'color-interpolation-filters': 'sRGB' });
      f.append(make('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: 2.5, result: 'soft' }),
        make('feImage', { href: map(w, h), x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'map' }));
      // Red, green and blue bend by slightly different amounts, which gives the rim its faint colour fringe
      [[1.12, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0'], [1, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0'], [.88, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0']].forEach(([by, keep], n) => {
        f.append(make('feDisplacementMap', { in: 'soft', in2: 'map', scale: BEND * by, xChannelSelector: 'R', yChannelSelector: 'G', result: 'd' + n }),
          make('feColorMatrix', { in: 'd' + n, type: 'matrix', values: keep + '  0 0 0 1 0', result: 'c' + n }));
      });
      f.append(make('feBlend', { in: 'c0', in2: 'c1', mode: 'screen', result: 'rg' }), make('feBlend', { in: 'rg', in2: 'c2', mode: 'screen' }));
      svg.replaceChildren(f);
      menu.classList.add('liquid');
    };
    // Drawn again whenever the menu changes size, such as when "Style" opens
    build();
    new ResizeObserver(build).observe(menu);
    small.addEventListener('change', build);
  }
}
