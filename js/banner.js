/* The banner's movement: a rotating globe, and graphics that turn toward the cursor or with
   the tilt of the device (second half of this file). The globe is drawn exactly over the globe in the picture, and
   images/globe-mask.webp keeps the laptop, DT logo and light trails in front of it.
   If this script can't run, or the visitor prefers reduced motion, the still picture shows. */
{
  const TURN = 90;                    // seconds for one full turn
  const START = -37, TILT = 10;       // the view in the picture: longitude and tilt
  const BOX = { x: 1074, y: 107, size: 696 }, RADIUS = 342;  // position in the 2048 x 1152 banner

  const banner = document.querySelector('.banner'), img = banner.querySelector('img');
  const canvas = document.querySelector('#globe'), ctx = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const rad = Math.PI / 180;

  const point = (lon, lat) => [Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad), Math.cos(lat * rad) * Math.cos(lon * rad)];
  const pairs = list => { const out = []; for (let i = 0; i < list.length; i += 2) out.push(point(list[i] / 10, list[i + 1] / 10)); return out; };
  const coasts = window.GLOBE.lines.map(pairs), dots = pairs(window.GLOBE.dots), grid = [];
  for (let lon = 0; lon < 360; lon += 15) { const l = []; for (let lat = -90; lat <= 90; lat += 5) l.push(point(lon, lat)); grid.push(l); }
  for (let lat = -75; lat < 90; lat += 15) { const l = []; for (let lon = 0; lon <= 360; lon += 5) l.push(point(lon, lat)); grid.push(l); }

  let px = 0, scale = 1, view = null;

  /* Follow the picture as it is cropped and resized */
  const place = () => {
    const w = img.clientWidth, h = img.clientHeight;
    if (!w || !h) return;
    let s, x, y;
    if (img.currentSrc.includes('phone')) { s = w / 1188; x = -860 * s; y = -60 * s; }
    else {   // hero-wide.webp has 160 px of extra background on the left and 130 px on top
      s = Math.max(w / 2208, h / 1282); x = w - 2048 * s; y = (h - 1282 * s) / 2 + 130 * s;
    }
    view = { x: -x / s, y: -y / s, w: w / s, h: h / s, phone: img.currentSrc.includes('phone') };  // visible part of the banner
    const size = BOX.size * s;
    canvas.style.cssText = `left:${x + BOX.x * s}px;top:${y + BOX.y * s}px;width:${size}px;height:${size}px`;
    px = Math.round(size * Math.min(devicePixelRatio || 1, 2));
    canvas.width = canvas.height = px;
    scale = px / BOX.size;
  };

  const draw = lon0 => {
    const c = px / 2, r = RADIUS * scale;
    const sl = Math.sin(lon0 * rad), cl = Math.cos(lon0 * rad), st = Math.sin(TILT * rad), ct = Math.cos(TILT * rad);
    const turn = p => { const x = p[0] * cl - p[2] * sl, d = p[2] * cl + p[0] * sl; return [c + x * r, c - (p[1] * ct - d * st) * r, p[1] * st + d * ct]; };
    const trace = lines => {
      ctx.beginPath();
      for (const line of lines) {
        let pen = false;
        for (const p of line) {
          const q = turn(p);
          if (q[2] < 0) { pen = false; continue; }
          if (pen) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]);
          pen = true;
        }
      }
    };
    ctx.clearRect(0, 0, px, px);

    // Sphere: covers the still globe underneath
    const sea = ctx.createRadialGradient(c - r * .45, c - r * .2, r * .1, c, c, r * 1.006);
    sea.addColorStop(0, '#280c2b'); sea.addColorStop(.75, '#230b25'); sea.addColorStop(1, '#2c0e2f');
    ctx.fillStyle = sea;
    ctx.beginPath(); ctx.arc(c, c, r * 1.006, 0, 7); ctx.fill();

    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(230,109,64,.26)'; ctx.lineWidth = 1 * scale;
    trace(grid); ctx.stroke();

    // Land, brighter toward the viewer
    const bands = [[], [], []];
    for (const p of dots) { const q = turn(p); if (q[2] > .03) bands[Math.min(2, q[2] * 3 | 0)].push(q); }
    bands.forEach((band, i) => {
      ctx.fillStyle = `rgba(230,109,64,${[.42, .6, .8][i]})`;
      const s = [1.7, 2.2, 2.6][i] * scale;
      ctx.beginPath();
      for (const q of band) ctx.rect(q[0] - s / 2, q[1] - s / 2, s, s);
      ctx.fill();
    });

    trace(coasts);
    ctx.strokeStyle = 'rgba(226,136,84,.2)'; ctx.lineWidth = 5 * scale; ctx.stroke();
    ctx.strokeStyle = 'rgba(241,169,128,.92)'; ctx.lineWidth = 1.5 * scale; ctx.stroke();

    // Quieter behind the DT logo and on the far side, as in the picture
    ctx.save();
    ctx.beginPath(); ctx.arc(c, c, r * 1.006, 0, 7); ctx.clip();
    const lx = (1490 - BOX.x) * scale, ly = (280 - BOX.y) * scale;
    const quiet = ctx.createRadialGradient(lx, ly, 60 * scale, lx, ly, 260 * scale);
    quiet.addColorStop(0, 'rgba(24,7,26,.82)'); quiet.addColorStop(.45, 'rgba(24,7,26,.62)'); quiet.addColorStop(1, 'rgba(24,7,26,0)');
    ctx.fillStyle = quiet; ctx.fillRect(0, 0, px, px);
    ctx.restore();

    // Lit edge
    const rim = ctx.createLinearGradient(0, 0, px, 0);
    rim.addColorStop(0, 'rgba(233,128,89,.95)'); rim.addColorStop(.25, 'rgba(247,181,143,.95)'); rim.addColorStop(.5, 'rgba(233,123,83,.7)'); rim.addColorStop(1, 'rgba(226,136,84,.35)');
    ctx.strokeStyle = rim; ctx.lineWidth = 1.8 * scale;
    ctx.beginPath(); ctx.arc(c, c, r, 0, 7); ctx.stroke();
  };

  /* ---- Depth: images/hero-depth.webp?c=2 says how near each graphic is (white = near). The
     shader moves near things toward the cursor and far things away, so the scene turns. ---- */
  const REACH = 34;                   // how far graphics travel, in banner pixels
  const scene = document.querySelector('#scene');
  const FRAG = `precision highp float;
    varying vec2 at; uniform sampler2D photo, depth, globe, mask;
    uniform vec4 view, frame, box; uniform vec2 shift;
    float near(vec2 p) { return texture2D(depth, p / vec2(2048., 1152.)).r; }
    void main() {
      vec2 mid = view.xy + view.zw * .5, p = mid + (view.xy + at * view.zw - mid) / 1.025, q = p;
      float d = 1., was = 1., gap = 0.;
      for (int i = 0; i < 22; i++) {          // look from the front backwards for the first surface
        q = p - shift * (d - .45);
        float g = near(q) - d;
        if (g >= 0.) { float t = g / max(g - gap, .0001); q = p - shift * (mix(d, was, t) - .45); break; }
        gap = g; was = d; d -= .0476;
      }
      vec3 c = texture2D(photo, (q - frame.xy) / frame.zw).rgb;
      vec2 b = (q - box.xy) / box.zw;
      if (b.x > 0. && b.y > 0. && b.x < 1. && b.y < 1.) {
        vec4 g = texture2D(globe, b) * texture2D(mask, b).a;
        c = g.rgb + c * (1. - g.a);
      }
      gl_FragColor = vec4(c, 1.);
    }`;
  let gl = null, U = {}, photoSrc = '';
  const texture = (unit, source) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  };
  const setup = (depth, mask) => {
    gl = scene.getContext('webgl', { alpha: false, antialias: false });
    if (!gl) return;
    const prog = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, 'attribute vec2 a; varying vec2 at; void main() { at = vec2(a.x, 1. - a.y); gl_Position = vec4(a * 2. - 1., 0., 1.); }'], [gl.FRAGMENT_SHADER, FRAG]]) {
      const sh = gl.createShader(type); gl.shaderSource(sh, code); gl.compileShader(sh); gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('Banner depth effect is off:', gl.getProgramInfoLog(prog)); gl = null; return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
    for (const n of ['view', 'frame', 'box', 'shift']) U[n] = gl.getUniformLocation(prog, n);
    ['photo', 'depth', 'globe', 'mask'].forEach((n, i) => gl.uniform1i(gl.getUniformLocation(prog, n), i));
    gl.uniform4f(U.box, BOX.x, BOX.y, BOX.size, BOX.size);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    texture(1, depth); texture(3, mask); texture(2, null); texture(0, null);
    scene.addEventListener('webglcontextlost', () => { gl = null; run(); });
  };
  const fitScene = () => {
    if (!gl || !view) return;
    const w = Math.min(Math.round(img.clientWidth * Math.min(devicePixelRatio || 1, 2)), 2048);
    scene.width = w; scene.height = Math.round(w * img.clientHeight / img.clientWidth);
    gl.viewport(0, 0, scene.width, scene.height);
    gl.uniform4f(U.view, view.x, view.y, view.w, view.h);
    if (view.phone) gl.uniform4f(U.frame, 860, 60, 1188, 1020); else gl.uniform4f(U.frame, -160, -130, 2208, 1282);
    if (photoSrc !== img.currentSrc) {
      photoSrc = img.currentSrc;
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    }
  };
  const sendGlobe = () => { gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); };

  /* Where the scene is turning: -1 to 1 each way */
  const aim = window.BANNER_AIM = { x: 0, y: 0 }, now3d = { x: 0, y: 0 };
  const limit = v => Math.max(-1, Math.min(1, v));
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    aim.x = limit(e.clientX / innerWidth * 2 - 1); aim.y = limit(e.clientY / innerHeight * 2 - 1);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { aim.x = aim.y = 0; });

  let rest = null;                    // how the device is being held; follows slowly, so any grip works
  const onTilt = e => {
    if (e.beta === null || e.gamma === null) return;
    const b = e.beta * rad, g = e.gamma * rad;
    let roll = Math.asin(limit(Math.cos(b) * Math.sin(g))) / rad, pitch = Math.atan2(Math.sin(b), Math.cos(b) * Math.cos(g)) / rad;
    const turned = (screen.orientation ? screen.orientation.angle : window.orientation || 0) * rad;
    [roll, pitch] = [roll * Math.cos(turned) + pitch * Math.sin(turned), pitch * Math.cos(turned) - roll * Math.sin(turned)];
    if (!rest || Math.abs(pitch - rest.pitch) > 90) rest = { roll, pitch };
    rest.roll += (roll - rest.roll) * .008; rest.pitch += (pitch - rest.pitch) * .008;
    const x = limit((roll - rest.roll) / 16), y = limit((pitch - rest.pitch) / 16);
    if (rest.used || Math.abs(x) + Math.abs(y) > .06) { rest.used = true; aim.x = x; aim.y = y; }   // a laptop lying still leaves the cursor in charge
  };
  if (window.DeviceOrientationEvent && !calm.matches) {
    addEventListener('deviceorientation', onTilt);
    if (typeof DeviceOrientationEvent.requestPermission === 'function' && matchMedia('(pointer: coarse)').matches) setTimeout(() => {
      if (rest) return;               // already receiving motion
      // iPhone and iPad only share motion after a tap
      const ask = document.createElement('button');
      ask.type = 'button'; ask.className = 'tilt-ask'; ask.textContent = 'Turn on tilt effect';
      ask.addEventListener('click', () => {
        DeviceOrientationEvent.requestPermission().catch(() => {}).then(() => ask.remove());
      });
      document.querySelector('.hero').append(ask);
    }, 1500);
  }

  let angle = START, last = 0, before = 0, frame = 0, visible = true;
  const tick = now => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(now - before, 100) / 1000;
    before = now;
    let changed = false;
    if (now - last >= 30) {           // the globe needs only about 30 frames a second
      angle -= Math.min(now - last, 100) / 1000 * 360 / TURN;
      last = now;
      draw(angle);
      if (gl) sendGlobe();
      changed = true;
    }
    if (!gl) return;
    // Ease toward the target, with a slight float so the scene is never quite still
    const tx = limit(aim.x + Math.sin(now / 2900) * .1), ty = limit(aim.y + Math.cos(now / 3700) * .1), k = 1 - Math.exp(-dt * 4.5);
    const mx = (tx - now3d.x) * k, my = (ty - now3d.y) * k;
    now3d.x += mx; now3d.y += my;
    if (changed || Math.abs(mx) + Math.abs(my) > .0008) {
      gl.uniform2f(U.shift, now3d.x * REACH, now3d.y * REACH * .7);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  };
  const run = () => {
    cancelAnimationFrame(frame);
    canvas.classList.toggle('on', !calm.matches && !gl);
    scene.classList.toggle('on', !calm.matches && !!gl);
    if (visible && !calm.matches && px) { last = before = performance.now(); frame = requestAnimationFrame(tick); }
  };

  const load = src => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
  Promise.all([load('images/hero-depth.webp?c=2'), load('images/globe-mask.webp'), img.decode()]).then(([depth, mask]) => {
    setup(depth, mask);
    const refit = () => { place(); if (px) draw(angle); fitScene(); };
    refit();
    new ResizeObserver(refit).observe(img);
    img.addEventListener('load', refit);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(img.closest('.slide'));   // rests while another slide is showing
    calm.addEventListener('change', run);
  }).catch(() => {});                 // keep the still picture
}
