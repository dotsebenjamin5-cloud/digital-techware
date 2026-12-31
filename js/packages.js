/* PACKAGES SECTION: three small, realistic 3D scenes drawn live. No outside library.
   Point at a scene (or tap it on a phone): the rocket, shop or bulb takes off and the details card appears.
   1. light and materials   2. shapes   3. rocket, shop, bulb   4. the scenes */
(() => {
  const section = document.querySelector('#packages');
  if (!section) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!window.WebGL2RenderingContext) return;   // without 3D the cards simply stay open

  // One entry for each package: rocket, shop, bulb
  const worlds = [...section.querySelectorAll('.isle')].map((el, n) => {
    const canvas = el.querySelector('canvas');
    return { el, n, canvas, ctx: canvas.getContext('2d'), more: el.querySelector('.more'), open: false, go: 0, mx: 0, my: 0, tx: 0, ty: 0, on: false };
  });

  /* Moves only while the section is on screen */
  let last = 0, running = false;
  // Runs many times a second while the section is on screen
  const frame = now => {
    const t = now / 1000, dt = Math.min(.05, t - last);
    last = t;
    let any = false;
    for (const w of worlds) if (w.on) {
      any = true;
      render(w, t, dt);
    }
    running = any && !calm;
    if (running) requestAnimationFrame(frame);
  };
  const wake = () => {
    if (ready && !running) {
      running = true;
      requestAnimationFrame(frame);
    }
  };
  const seen = new IntersectionObserver(es => {
    es.forEach(e => { worlds.find(w => w.canvas === e.target).on = e.isIntersecting; });
    wake();
  }, { rootMargin: '60px' });

  // Opens or closes the details card of one package
  const show = (w, open) => {
    if (w.open === open) return;
    w.open = open;
    w.el.classList.toggle('open', open);
    w.more.setAttribute('aria-expanded', open);
    if (open) worlds.forEach(o => { if (o !== w) show(o, false); });
    wake();
  };
  let press = '';
  addEventListener('pointerdown', e => {
    press = e.pointerType;
    if (press !== 'mouse' && !e.target.closest('.isle')) worlds.forEach(w => show(w, false));
  }, { passive: true });
  worlds.forEach(w => {
    seen.observe(w.canvas);
    w.el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(w, true); });
    w.el.addEventListener('pointerleave', e => {
      if (e.pointerType === 'mouse') {
        show(w, false);
        w.tx = w.ty = 0;
      }
    });
    w.el.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const b = w.el.getBoundingClientRect();
      w.tx = (e.clientX - b.left) / b.width * 2 - 1;
      w.ty = (e.clientY - b.top) / b.height * 2 - 1;
    });
    w.el.addEventListener('click', e => {
      if (!e.target.closest('a') && (press !== 'mouse' || e.detail === 0)) show(w, !w.open);
    });
    w.el.addEventListener('keydown', e => { if (e.key === 'Escape') show(w, false); });
  });
  addEventListener('resize', wake);
  section.classList.add('lively');

  /* The models take real work to prepare, so the page opens first. A few seconds later the graphics card gets them
     ready in the background. Browsers that cannot do that wait until the visitor is near this section.
     The cards already open and close before the models are ready. */
  let ready = false, begun = false, render;
  const near = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) {
      near.disconnect();
      start();
    }
  }, { rootMargin: '1400px 0px' });
  near.observe(section);
  const soon = () => setTimeout(() => (window.requestIdleCallback || setTimeout)(() => start(true)), 2500);
  if (document.readyState === 'complete') soon(); else addEventListener('load', soon);

  // Prepares the 3D drawing. Runs once
  async function start(early) {
    if (begun) return;
    const board = document.createElement('canvas');
    const gl = board.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl) {
      section.classList.remove('lively');
      return;
    }
    const later = gl.getExtension('KHR_parallel_shader_compile');
    if (early && !later) return;
    begun = true;

    /* ---------- 1. Light and materials ---------- */
    const NOISE = `
    float hash(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
      return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
    float fbm(vec3 p){ return noise(p) * .5 + noise(p * 2.1) * .27 + noise(p * 4.3) * .15 + noise(p * 8.7) * .08; }`;
    const VS = `#version 300 es
    layout(location=0) in vec3 p; layout(location=1) in vec3 n; uniform mat4 M, VP, LP; out vec3 vn, vw, vl, ln; out vec3 vs;
    void main(){ vec4 w = M * vec4(p, 1.); vw = w.xyz; vl = p; ln = n; vn = mat3(M) * n; vec4 s = LP * w; vs = s.xyz * .5 + .5; gl_Position = VP * w; }`;
    const FS = `#version 300 es
    precision highp float; precision highp sampler2DShadow; in vec3 vn, vw, vl, ln, vs; out vec4 o;
    uniform vec3 C, eye, L, PP, PC; uniform float metal, rough, glow, fade, glass; uniform int pat; uniform vec4 T; uniform sampler2DShadow SM; uniform sampler2D tex;
    ${NOISE}
    // A photo studio around the model: big soft light on the left, a strip light on the right, dark floor
    vec3 room(vec3 d, float r){ float w = .06 + r * .7;
      vec3 c = mix(vec3(.15,.085,.16), vec3(.44,.37,.47), smoothstep(-.35 - r * .5, .55 + r * .3, d.y));
      c += vec3(3.1,2.9,2.7) * smoothstep(.80 - w, .80 + w, dot(d, normalize(vec3(-.72,.42,.55)))) * (1. - r * .55);
      c += vec3(2.1,1.7,1.7) * smoothstep(.86 - w * .6, .86 + w * .6, dot(normalize(d.xz + 1e-4), normalize(vec2(.93,.36)))) * smoothstep(-.35, .1, d.y) * (1. - smoothstep(.6, .95, d.y)) * (1. - r * .7);
      return c; }
    float lines(float x, float w){ float e = min(fwidth(x), .5) + 1e-4, f = .5 - abs(fract(x) - .5); return (1. - smoothstep(w * .5, w * .5 + e, f)) * min(1., w * 1.6 / e + .15); }
    // Surface detail: changes colour and roughness, returns height for the bumps
    float detail(inout vec3 a, inout float r){
      vec3 q = vl; bool side = abs(ln.x) > .5; vec2 uv = side ? q.zy : (abs(ln.y) > .5 ? q.xz : q.xy);
      if (pat == 1) { vec2 b = uv / vec2(.15, .058); b.x += mod(floor(b.y), 2.) * .5; vec2 id = floor(b); float m = max(lines(b.x, .05), lines(b.y, .12)), k = hash(vec3(id, 3.)), g = fbm(q * 40.);
        a *= .72 + .42 * k + .4 * (g - .5); a = mix(a, vec3(.30,.25,.23) * (.8 + g * .4), m * .8); r = .92; return (1. - m) * .012 + g * .004; }
      if (pat == 2) { float g = fbm(vec3(q.x * 3. , q.y * 3., q.z * 26.)), f = noise(vec3(q.x * 9., q.y * 9., q.z * 120.)); a *= .55 + .75 * g + .18 * f; r = .38 + .2 * g; return g * .004; }
      if (pat == 3) { float g = fbm(q * 7.), f = noise(q * 34.); a *= .7 + .46 * g + .14 * f; r = .9; return g * .006 + f * .0012; }
      if (pat == 4) { float an = atan(q.z, q.x) / 6.2832, y = q.y; float s = max(lines(y * 5.2, .012), lines(an * 8., .02) * .7), g = fbm(vec3(q.xz * 7., y * 2.)), st = fbm(vec3(an * 60., y * 1.6, 2.));
        a *= .86 + .2 * g; a *= 1. - .16 * smoothstep(.45, .8, st); a *= 1. - s * .42; r += .14 * g; return -s * .006; }
      if (pat == 5) { float s = step(.5, fract(q.x * 3.9)); a = mix(a, vec3(.86,.78,.70), s); float g = noise(q * vec3(160., 160., 90.)); a *= .9 + .16 * g; r = .95; return g * .0016; }
      if (pat == 6) { vec2 b = q.xz * 4.6; b.x += mod(floor(b.y), 2.) * .5; float m = max(lines(b.x, .025), lines(b.y, .025)) * step(.5, abs(ln.y)), k = hash(vec3(floor(b), 1.)), g = fbm(q * 24.); a *= .7 + .28 * k + .4 * (g - .3); a *= 1. - m * .6; r = .85; return -m * .01 + g * .004; }
      if (pat == 7) { vec4 t = texture(tex, vec2(q.x, -q.y) * T.zw + T.xy); a = pow(t.rgb, vec3(2.2)); return 0.; }
      if (pat == 8) { float g = noise(vec3(atan(q.z, q.x) * 2., q.y * 220., 1.)); r += .16 * (g - .4); return g * .0006; }
      if (pat == 9) { float g = fbm(q * 34.), h = noise(q * 60.); a *= .3 + 1.5 * g * h + .5 * h; r = .8; return (g + h) * .02; }
      return 0.; }
    void main(){
      vec3 V = normalize(eye - vw), N = normalize(vn), a = C; float r = rough; if (dot(N, V) < 0.) N = -N;
      float h = detail(a, r); vec3 sx = dFdx(vw), sy = dFdy(vw), r1 = cross(sy, N), r2 = cross(N, sx); float dt = dot(sx, r1);
      N = normalize(abs(dt) * N - sign(dt) * (dFdx(h) * r1 + dFdy(h) * r2)); r = clamp(r, .05, 1.);
      float nv = max(dot(N, V), .001), fr = pow(1. - nv, 5.); vec3 R = reflect(-V, N), H = normalize(L + V);
      float a2 = pow(r, 4.) + 1e-4, nh = max(dot(N, H), 0.), D = a2 / (3.1416 * pow(nh * nh * (a2 - 1.) + 1., 2.));
      if (glass > 0.) { float f = .05 + .85 * fr; vec3 c = room(R, .03) * f + vec3(1.) * min(D, 40.) * .02 + PC * .02 / (.2 + dot(PP - vw, PP - vw)); c = pow(1. - exp(-c * 1.15), vec3(.4545)); float k = clamp(max(max(c.r, c.g), c.b) * .75 + glass, 0., 1.); c *= smoothstep(0., .45, k) ; o = vec4(min(c, vec3(k)), k) * fade; return; }
      float sh = 0.; if (vs.x > 0. && vs.x < 1. && vs.y > 0. && vs.y < 1.) { for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) sh += texture(SM, vec3(vs.xy + vec2(i, j) * .0016, vs.z - .0035)); sh /= 9.; } else sh = 1.;
      float nl = max(dot(N, L), 0.); vec3 F0 = mix(vec3(.04), a, metal), F = F0 + (max(vec3(1. - r), F0) - F0) * fr, key = vec3(3.0,2.8,2.6) * nl * sh;
      vec3 toP = PP - vw; float dp = dot(toP, toP); vec3 pt = PC * max(dot(N, normalize(toP)) * .8 + .2, 0.) / (.05 + dp);
      vec3 c = a * (1. - metal) * (key * .34 + room(N, 1.) * .62 + pt) + F * (room(R, r) + pt * .4) * mix(.55 + .45 * sh, 1., .3) + F * D * key * .22;
      c = mix(c, a * 1.7, glow); c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); o = vec4(pow(clamp(c, 0., 1.), vec3(.4545)), 1.) * fade; }`;
    const VQ = `#version 300 es
    layout(location=0) in vec2 q; uniform mat4 VP; uniform vec3 P, X, Y; uniform vec2 S; out vec2 u; void main(){ u = q; gl_Position = VP * vec4(P + X * q.x * S.x + Y * q.y * S.y, 1.); }`;
    const FQ = `#version 300 es
    precision highp float; in vec2 u; out vec4 o; uniform float A, seed, warm; uniform int kind; ${NOISE}
    void main(){ float d = length(u);
      if (kind == 0) { vec3 q = vec3(u * 1.7, seed); float n = fbm(q + fbm(q * 1.3) * .8), a = smoothstep(1., .25, d + (n - .5) * 1.1) * A; float l = clamp(.72 + .3 * (u.y - u.x * .6) + (n - .5) * .9, .35, 1.); vec3 c = mix(vec3(.55,.47,.56), vec3(1.,.97,.95), l); c = mix(c, vec3(1.,.62,.32), warm * smoothstep(.9, .0, d)); o = vec4(c * a, a); }
      else if (kind == 1) { float a = pow(max(0., 1. - d), 2.2) * A; o = vec4(vec3(1.,.62,.28) * a, a * .45); }
      else if (kind == 2) { float y = (1. - u.y) * .5, w = mix(.42, .1, y) * (1. + .12 * sin(y * 38. + seed * 9.)), n = noise(vec3(u.x * 5., y * 7. - seed * 7., seed)); float x = abs(u.x) / w; float a = smoothstep(1.25, .1, x + n * .35 * y) * smoothstep(1., .55, y + n * .3); vec3 c = mix(vec3(1.,.36,.08), vec3(1.,.93,.75), smoothstep(.95, .1, x + y * .75)); a *= A; o = vec4(c * a, a * .8); }
      else { float a = A * pow(max(0., 1. - d), 1.5); o = vec4(vec3(.06,.01,.07) * a, a); } }`;
    // Compiles a small program for the graphics card
    const build = (v, f) => {
      const g = gl.createProgram();
      for (const [t, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
        const s = gl.createShader(t);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        gl.attachShader(g, s);
      }
      gl.linkProgram(g);
      return g;
    };
    // Checks that program and collects its settings
    const finish = g => {
      if (!gl.getProgramParameter(g, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(g));
      const u = {};
      for (let i = 0; i < gl.getProgramParameter(g, gl.ACTIVE_UNIFORMS); i++) {
        const n = gl.getActiveUniform(g, i).name;
        u[n] = gl.getUniformLocation(g, n);
      }
      return { g, u };
    };
    const parts = [build(VS, FS), build(VQ, FQ), build(`#version 300 es
    layout(location=0) in vec3 p; uniform mat4 M, VP; void main(){ gl_Position = VP * M * vec4(p, 1.); }`, `#version 300 es
    precision mediump float; void main(){}`)];
    // Where the browser allows it, the graphics card prepares these in the background while the page stays responsive
    if (later) while (!parts.every(g => gl.getProgramParameter(g, later.COMPLETION_STATUS_KHR) || gl.isContextLost())) await new Promise(r => setTimeout(r, 40));
    const [solid, puff, dark] = parts.map(finish);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const SIZE = 1024, depth = gl.createTexture(), shade = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, depth);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SIZE, SIZE);
    for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shade);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
    gl.drawBuffers([gl.NONE]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    /* ---------- 2. Shapes ---------- */
    const mul = (a, b) => {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3];
      return o;
    };
    const I = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    // Moves, turns and resizes a part
    const at = (m, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) => {
      const [a, b, c, d, e, f] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
      return mul(m, new Float32Array([(c * e + d * b * f) * s, a * f * s, (-d * e + c * b * f) * s, 0, (-c * f + d * b * e) * s, a * e * s, (d * f + c * b * e) * s, 0, d * a * s, -b * s, c * a * s, 0, x, y, z, 1]));
    };
    const unit = v => {
      const l = Math.hypot(...v) || 1;
      return v.map(x => x / l);
    };
    // The camera
    const lens = (eye, to, fov, asp) => {
      const z = unit(eye.map((v, i) => v - to[i])),
        x = unit([z[2], 0, -z[0]]),
        y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]],
        dot = a => -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]);
      const f = 1 / Math.tan(fov / 2), n = .5, k = 60;
      return mul(new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (k + n) / (n - k), -1, 0, 0, 2 * k * n / (n - k), 0]), new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, dot(x), dot(y), dot(z), 1]));
    };
    // Sends a shape to the graphics card
    const mesh = (v, i) => {
      const m = { n: i.length, raw: [v, i], v: gl.createBuffer(), i: gl.createBuffer() };
      gl.bindBuffer(gl.ARRAY_BUFFER, m.v);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(i), gl.STATIC_DRAW);
      return m;
    };
    const kept = {}, keep = (k, f) => kept[k] || (kept[k] = f());

    // A shape turned on a lathe: list of [radius, height] from bottom to top
    const lathe = (pts, seg = 44) => {
      const v = [], ix = [], ns = pts.slice(1).map((p, j) => unit([p[1] - pts[j][1], pts[j][0] - p[0]]));
      const join = (a, b) => a && b && a[0] * b[0] + a[1] * b[1] > .7 ? unit([a[0] + b[0], a[1] + b[1]]) : null;
      ns.forEach((n, j) => {
        const n0 = join(n, ns[j - 1]) || n, n1 = join(n, ns[j + 1]) || n, base = v.length / 6;
        for (let s = 0; s <= seg; s++) {
          const t = s / seg * Math.PI * 2, c = Math.cos(t), q = Math.sin(t);
          [[pts[j], n0], [pts[j + 1], n1]].forEach(([p, m]) => v.push(p[0] * c, p[1], p[0] * q, m[0] * c, m[1], m[0] * q));
        }
        for (let s = 0; s < seg; s++) {
          const a = base + s * 2;
          ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      });
      return mesh(v, ix);
    };
    const ball = r => keep('b' + r, () => lathe(Array.from({ length: 17 }, (_, i) => {
      const a = (i / 16 - .5) * Math.PI;
      return [Math.max(0, Math.cos(a) * r), Math.sin(a) * r];
    }), 28));
    const rod = (r, h, e = .03) => keep(`r${r},${h}`, () => lathe([[0, 0], [r - e, 0], [r - e * .3, e * .3], [r, e], [r, h - e], [r - e * .3, h - e * .3], [r - e, h], [0, h]]));
    const box = (w, h, d, r = .05) => keep(`x${w},${h},${d},${r}`, () => {
      r = Math.min(r, w / 2, h / 2, d / 2);
      const v = [],
        ix = [],
        H = [w / 2, h / 2, d / 2],
        line = k => {
          const a = [];
          for (let i = 0; i <= 4; i++) a.push(-H[k] + r * i / 4);
          for (let i = 0; i <= 4; i++) a.push(H[k] - r + r * i / 4);
          return a;
        };
      for (let k = 0; k < 3; k++) for (const sg of [-1, 1]) {
        const A = line((k + 1) % 3), B = line((k + 2) % 3), base = v.length / 6;
        for (const a of A) for (const b of B) {
          const p = [];
          p[k] = sg * H[k];
          p[(k + 1) % 3] = a;
          p[(k + 2) % 3] = b;
          const q = p.map((x, i) => Math.max(-H[i] + r, Math.min(H[i] - r, x))), n = unit(p.map((x, i) => x - q[i]));
          v.push(...q.map((x, i) => x + n[i] * r), ...n);
        }
        for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
          const o = base + i * 10 + j;
          ix.push(o, o + 1, o + 10, o + 1, o + 11, o + 10);
        }
      }
      return mesh(v, ix);
    });
    const ring = (R, r) => keep(`t${R},${r}`, () => {
      const v = [], ix = [];
      for (let i = 0; i <= 40; i++) for (let j = 0; j <= 12; j++) {
        const a = i / 40 * 6.28319, b = j / 12 * 6.28319, c = Math.cos(b);
        v.push((R + r * c) * Math.cos(a), (R + r * c) * Math.sin(a), r * Math.sin(b), c * Math.cos(a), c * Math.sin(a), Math.sin(b));
        if (i < 40 && j < 12) {
          const o = i * 13 + j;
          ix.push(o, o + 1, o + 13, o + 1, o + 14, o + 13);
        }
      }
      return mesh(v, ix);
    });
    const slab = (key, pts, d) => keep('s' + key, () => {
      const v = [], ix = [];
      for (const z of [-d / 2, d / 2]) {
        const o = v.length / 6;
        pts.forEach(p => v.push(p[0], p[1], z, 0, 0, Math.sign(z)));
        for (let i = 1; i < pts.length - 1; i++) ix.push(o, o + i, o + i + 1);
      }
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length], n = unit([q[1] - p[1], p[0] - q[0]]), o = v.length / 6;
        for (const [a, z] of [[p, -1], [q, -1], [p, 1], [q, 1]]) v.push(a[0], a[1], z * d / 2, n[0], n[1], 0);
        ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
      });
      return mesh(v, ix);
    });
    const flat = keep('flat', () => lathe([[1, 0], [0, .0001]], 40));

    // Joins many parts into one, so a whole tower costs one drawing step
    const weld = parts => {
      const V = [], X = [];
      for (const [m, M] of parts) {
        const [v, x] = m.raw, o = V.length / 6;
        for (let i = 0; i < v.length; i += 6) {
          const [a, b, c, d, e, f] = v.slice(i, i + 6);
          V.push(M[0] * a + M[4] * b + M[8] * c + M[12], M[1] * a + M[5] * b + M[9] * c + M[13], M[2] * a + M[6] * b + M[10] * c + M[14], ...unit([M[0] * d + M[4] * e + M[8] * f, M[1] * d + M[5] * e + M[9] * f, M[2] * d + M[6] * e + M[10] * f]));
        }
        for (const i of x) X.push(o + i);
      }
      return mesh(V, X);
    };
    // A straight bar from point a to point b
    const bar = (a, b, r) => {
      const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), u = unit(d);
      return [box(r, l, r, r * .2), at(at(I, ...a.map((v, i) => (v + b[i]) / 2)), 0, 0, 0, Math.atan2(u[0], u[2]), Math.acos(u[1]))];
    };
    // A smooth line through a few points
    const curve = (p, k = 6) => {
      const o = [];
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
        for (let j = 0; j < k; j++) {
          const t = j / k;
          o.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)));
        }
      }
      o.push(p.at(-1));
      return o.map(q => [Math.max(0, q[0]), q[1]]);
    };

    /* Pictures used on the models */
    const picture = src => {
      const t = { t: gl.createTexture(), w: 1, h: 1 };
      const set = i => {
        gl.bindTexture(gl.TEXTURE_2D, t.t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        t.w = i.width;
        t.h = i.height;
      };
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, t.t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([240, 232, 226, 255]));
      if (typeof src === 'string') {
        const i = new Image();
        i.onload = () => {
          gl.activeTexture(gl.TEXTURE1);
          set(i);
          wake();
        };
        i.src = src;
      } else set(src);
      return t;
    };
    // A picture drawn here instead of loaded from a file
    const drawn = (w, h, f) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      f(c.getContext('2d'), w, h);
      return picture(c);
    };
    const SITES = ['minimal', 'bold', 'elegant'].map(n => picture(`images/screen-${n}-laptop.webp?c=4`));
    const SIGN = drawn(1024, 110, (g, w, h) => {
      g.fillStyle = '#3b1140';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#f3d9b4';
      g.font = `600 66px 'Hanken Grotesk', Georgia, serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('T H E   C O R N E R   S H O P', w / 2, h / 2 + 4);
    });
    const INSIDE = drawn(512, 320, (g, w, h) => {
      const l = g.createLinearGradient(0, 0, 0, h);
      l.addColorStop(0, '#ffcf8c');
      l.addColorStop(1, '#a85a24');
      g.fillStyle = l;
      g.fillRect(0, 0, w, h);
      let s = 7;
      const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
      for (let y = 78; y < 300; y += 74) {
        g.fillStyle = '#4a2512';
        g.fillRect(14, y, w - 28, 9);
        for (let x = 24; x < w - 40;) {
          const a = 14 + rnd() * 20, b = 22 + rnd() * 34;
          g.fillStyle = ['#7b2f1a', '#f2e3cf', '#5f1d66', '#c9813a', '#2f4a3a', '#e8b06a', '#8c4a2a'][rnd() * 7 | 0];
          if (rnd() > .5) {
            g.beginPath();
            g.roundRect(x, y - b, a, b, [a * .45, a * .45, 2, 2]);
            g.fill();
          } else g.fillRect(x, y - b, a, b);
          g.fillStyle = '#ffffff40';
          g.fillRect(x + 2, y - b + 6, 3, b - 10);
          x += a + 5 + rnd() * 12;
        }
      }
      for (const x of [110, 256, 402]) {
        const r = g.createRadialGradient(x, 20, 2, x, 20, 90);
        r.addColorStop(0, '#fff6d8');
        r.addColorStop(.12, '#ffe2a0cc');
        r.addColorStop(1, '#ffc87000');
        g.fillStyle = r;
        g.fillRect(0, 0, w, 130);
      }
    });

    // Color code to the numbers the graphics card needs
    const lin = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
    // A material: color, roughness, shine, pattern, glow
    const mat = (h, rough = .5, metal = 0, pat = 0, glow = 0) => ({ c: lin(h), rough, metal, pat, glow });
    const PAINT = mat('#f2efec', .28, 0, 4),
      BLACK = mat('#17141a', .35, 0, 4),
      BAND = mat('#cb491a', .3, 0, 4),
      STEEL = mat('#b9b4b0', .32, 1, 8),
      SOOT = mat('#4a4448', .42, 1, 8),
      RUST = mat('#a8431f', .55, .1, 3),
      CONCRETE = mat('#a9a2a0', .9, 0, 3),
      YELLOW = mat('#d99a2b', .7, 0, 3);
    const BRICK = mat('#a24a31', .9, 0, 1),
      STONE = mat('#d9cfc4', .8, 0, 3),
      WOODWORK = mat('#4a1650', .3, 0, 0),
      DOOR = mat('#b8431b', .32, 0, 0),
      CLOTH = mat('#b93d12', .95, 0, 5),
      PAVE = mat('#a59c98', .85, 0, 6),
      WHITE = mat('#eee8e0', .45),
      PANE = mat('#1b1620', .06),
      BRASS = mat('#d3a04c', .24, 1, 8),
      CLAY = mat('#a3522f', .85, 0, 3),
      LEAF = mat('#5d8a3c', .8, 0, 9),
      SLATE = mat('#3d363f', .8, 0, 3);
    const WALNUT = mat('#7c4526', .4, 0, 2),
      BAKELITE = mat('#16110f', .18),
      HOT = mat('#ffb45e', 1, 0, 0, 1),
      WIRE = mat('#8d8078', .3, 1),
      RIM = mat('#1c1820', .3, .6),
      LIT = mat('#ffd08a', .6, 0, 0, .75);

    /* What is in the picture this moment: solid parts, then glass, then smoke and light */
    let solids = [], panes = [], puffs = [], fading = 1;
    // Adds a solid part to the picture
    const put = (m, M, k) => solids.push({ m, M, k, f: fading });
    // Adds a glass part
    const glaze = (m, M, tint = .04) => panes.push({ m, M, k: PANE, f: fading, glass: tint });
    // Adds a part covered with a picture
    const show2 = (t, s, M, crop) => solids.push({ m: s, M, k: { c: [1, 1, 1], rough: .35, metal: 0, pat: 7, glow: crop.glow ?? .3 }, f: fading, t, T: crop.T });
    // Adds a puff of smoke or a glow
    const cloud = (kind, P, s, A, seed = 0, warm = 0) => {
      if (A > .01) puffs.push({ kind, P, S: Array.isArray(s) ? s : [s, s], A: A * fading, seed, warm });
    };
    const spot = (M, x, y, z) => [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]];

    /* ---------- 3. The rocket, the shop and the bulb ---------- */
    const fairing = lathe(curve([[.17, 1.62], [.2, 1.69], [.208, 1.8], [.208, 1.98], [.192, 2.1], [.158, 2.22], [.1, 2.33], [.045, 2.385], [0, 2.4]])),
      core = lathe([[.17, .34], [.17, 1.62]]),
      belt = lathe([[.17, 1.12], [.174, 1.125], [.174, 1.215], [.17, 1.22]]),
      stripe = lathe([[.17, 1.4], [.1735, 1.402], [.1735, 1.47], [.17, 1.472]]);
    const side = lathe([[.102, .32], [.102, 1.14]]),
      sideNose = lathe(curve([[.102, 1.14], [.098, 1.2], [.078, 1.29], [.045, 1.37], [0, 1.41]])),
      skirt = lathe([[.108, .3], [.108, .42], [.102, .44]]),
      bell = lathe(curve([[.03, .16], [.036, .13], [.052, .07], [.066, .02], [.074, -.03]])),
      plug = lathe([[0, .0], [.17, .001]]),
      clampRing = lathe([[.17, .34], [.182, .345], [.182, .4], [.17, .405]]);
    // The rocket
    const rocket = M => {
      put(core, M, PAINT);
      put(belt, M, BLACK);
      put(stripe, M, BAND);
      put(fairing, M, PAINT);
      put(clampRing, M, SOOT);
      put(plug, at(M, 0, .34), SOOT);
      for (const [x, z] of [[-.075, .075], [.075, .075], [-.075, -.075], [.075, -.075]]) put(bell, at(M, x, .2, z), STEEL);
      for (const s of [-1, 1]) {
        const B = at(M, s * .29, 0);
        put(side, B, PAINT);
        put(sideNose, B, BAND);
        put(skirt, B, BLACK);
        put(bell, at(B, 0, .18, 0, 0, 0, 0, 1.15), STEEL);
        put(box(.1, .035, .05, .01), at(M, s * .185, .48), SOOT);
        put(box(.08, .03, .04, .01), at(M, s * .185, 1.06), SOOT);
        put(box(.012, .5, .02, .004), at(B, s * .02, .72, .1), BLACK);
      }
      put(box(.02, 1.1, .025, .006), at(M, .06, .75, .163), BLACK);
    };
    // The launch tower
    const tower = weld((() => {
      const o = [], w = .13, H = 2.15, n = 9;
      for (const x of [-w, w]) for (const z of [-w, w]) o.push(bar([x, 0, z], [x, H, z], .026));
      for (let i = 0; i <= n; i++) {
        const y = i * H / n;
        for (const s of [-w, w]) {
          o.push(bar([-w, y, s], [w, y, s], .016), bar([s, y, -w], [s, y, w], .016));
          if (i < n) o.push(bar([-w, y, s], [w, y + H / n, s], .011), bar([s, y, w], [s, y + H / n, -w], .011));
        }
      }
      for (const y of [1.02, 1.56]) o.push(bar([w, y, .05], [.42, y, .05], .02), bar([w, y, -.05], [.42, y, -.05], .02), bar([w, y + .1, 0], [.4, y, 0], .012));
      o.push(bar([0, H, 0], [0, H + .32, 0], .014));
      return o;
    })());
    // The launch stand
    const mount = weld([[box(.74, .07, .4, .015), at(I, 0, .12)], ...[-.3, .3].flatMap(x => [-.14, .14].map(z => [box(.07, .12, .07, .01), at(I, x, .06, z)]))]);

    const timber = weld([...[-.76, -.27, .24, .76].map(x => [box(.075, .82, .09, .01), at(I, x, .41, .33)]), [box(.96, .2, .07, .012), at(I, .245, .1, .32)], [box(.96, .035, .12, .01), at(I, .245, .21, .34)], [box(1.6, .05, .1, .01), at(I, 0, .82, .33)], [box(.96, .022, .03, .004), at(I, .245, .64, .335)], ...[.08, .41].map(x => [box(.02, .6, .03, .004), at(I, x, .5, .335)])]);
    const sash = weld([[box(.36, .035, .05, .006), at(I, 0, .24)], [box(.36, .035, .05, .006), at(I, 0, -.24)], [box(.035, .5, .05, .006), at(I, -.165)], [box(.035, .5, .05, .006), at(I, .165)], [box(.33, .025, .04, .005), at(I, 0, 0, .005)], [box(.016, .48, .025, .004), at(I)]]);
    const cornice = weld([[box(1.7, .06, 1.0, .015), at(I, 0, 1.75, -.12)], [box(1.66, .05, .96, .01), at(I, 0, 1.7, -.12)], [box(1.63, .03, .93, .008), at(I, 0, 1.04, -.12)], ...Array.from({ length: 13 }, (_, i) => [box(.045, .05, .05, .006), at(I, -.75 + i * .125, 1.66, .34)])]);
    const leaves = weld(Array.from({ length: 22 }, (_, i) => {
      const a = i * 2.4, y = i / 22;
      return [ball(.055), at(I, Math.cos(a) * .1 * Math.sin(y * 3), y * .2, Math.sin(a) * .1 * Math.sin(y * 3))];
    }));
    const awning = weld([[box(1.02, .014, .44, .005), at(I, .245, .79, .53, 0, .52)], [box(1.02, .075, .012, .004), at(I, .245, .645, .72)]]),
      awning2 = weld([[box(.46, .014, .44, .005), at(I, -.515, .79, .53, 0, .52)], [box(.46, .075, .012, .004), at(I, -.515, .645, .72)]]);
    // The corner shop
    const shop = (M, t, k) => {
      put(box(1.6, .7, .9, .01), at(M, 0, 1.37, -.12), BRICK);
      put(box(1.6, .86, .74, .01), at(M, 0, .43, -.2), BRICK);
      put(box(.02, .86, .9, .006), at(M, -.79, .43, -.12), BRICK);
      put(box(.02, .86, .9, .006), at(M, .79, .43, -.12), BRICK);
      show2(INSIDE, box(.96, .62, .01, .003), at(M, .245, .52, .185), { T: [.5, .5, 1 / .96, 1 / .62], glow: .62 });
      put(box(.96, .02, .16, .005), at(M, .245, .215, .26), WALNUT);
      put(timber, M, WOODWORK);
      glaze(box(.94, .6, .008, .003), at(M, .245, .52, .325), .03);
      [[.0, .075, CLAY], [.16, .055, WHITE], [.33, .07, BRASS], [.52, .06, CLAY], [.64, .05, WHITE]].forEach(([x, r, m]) => { put(ball(r), at(M, x - .06, .225 + r, .265), m); });
      put(box(.42, .76, .04, .01), at(M, -.515, .4, .29), DOOR);
      put(box(.26, .4, .02, .006), at(M, -.515, .53, .308), LIT);
      glaze(box(.26, .4, .006, .002), at(M, -.515, .53, .322), .05);
      put(box(.018, .4, .02, .004), at(M, -.515, .53, .322), DOOR);
      put(box(.3, .16, .012, .006), at(M, -.515, .17, .312), DOOR);
      put(ball(.02), at(M, -.36, .38, .33), BRASS);
      put(box(.5, .05, .16, .01), at(M, -.515, .025, .4), STONE);
      put(box(1.62, .18, .09, .012), at(M, 0, .93, .35), WOODWORK);
      show2(SIGN, box(1.5, .15, .012, .003), at(M, 0, .93, .394), { T: [.5, .5, 1 / 1.5, 1 / .15], glow: .12 });
      put(awning, M, CLOTH);
      put(awning2, M, CLOTH);
      for (const x of [-.42, .42]) {
        const S = at(M, x, 1.35, .335);
        put(box(.34, .48, .02, .004), S, x < 0 ? LIT : PANE);
        glaze(box(.33, .47, .006, .002), at(S, 0, 0, .014), .06);
        put(sash, at(S, 0, 0, .012), WHITE);
        put(box(.44, .035, .09, .008), at(S, 0, -.275, .02), STONE);
        put(box(.42, .06, .04, .008), at(S, 0, .285, .01), STONE);
      }
      put(cornice, M, STONE);
      put(box(1.5, .04, .8, .01), at(M, 0, 1.77, -.12), SLATE);
      put(box(.18, .3, .16, .01), at(M, .52, 1.92, -.3), BRICK);
      for (const x of [-.04, .04]) put(rod(.03, .1, .008), at(M, .52 + x, 2.06, -.3), CLAY);
      for (const x of [-.79, .8]) {
        put(box(.02, .02, .1, .004), at(M, x, .72, .4), BAKELITE);
        put(rod(.035, .09, .01), at(M, x, .61, .45), LIT);
        cloud(1, spot(M, x, .65, .46), .2 * k, .55);
      }
      for (const [x, s] of [[-.9, 1], [-.13, .8]]) {
        put(rod(.075 * s, .15 * s, .012), at(M, x, 0, .55), CLAY);
        put(leaves, at(M, x, .15 * s, .55, 0, 0, 0, s), LEAF);
      }
      cloud(1, spot(M, .245, .3, .75), .75 * k, .16);
    };

    const glassShape = lathe(curve([[.13, .22], [.135, .3], [.165, .42], [.24, .56], [.36, .72], [.47, .9], [.525, 1.1], [.51, 1.3], [.43, 1.47], [.3, 1.59], [.15, 1.655], [0, 1.67]], 7), 60);
    const thread = lathe([[.1, -.08], ...Array.from({ length: 41 }, (_, i) => [.132 + .011 * Math.sin(i * 1.05), -.06 + i * .0072]), [.142, .235], [.13, .26]]),
      stem = lathe(curve([[.085, .22], [.07, .3], [.035, .42], [.028, .7], [.04, .74], [0, .76]]));
    const FP = Array.from({ length: 15 }, (_, i) => {
      const a = i / 14 * 5.4 + .4, r = i % 2 ? .115 : .2;
      return [Math.cos(a) * r, i % 2 ? 1.36 : .78, Math.sin(a) * r];
    });
    const filament = weld(FP.slice(1).map((p, i) => bar(FP[i], p, .0135))),
      wires = weld([...FP.map(p => bar(p[1] > 1 ? [0, 1.3, 0] : [0, .73, 0], p, .006)), bar([0, .7, 0], [0, 1.31, 0], .012), bar([.03, .3, 0], FP[0], .008), bar([-.03, .3, 0], FP[14], .008)]);
    const holder = lathe([[0, 0], [.36, 0], [.37, .012], [.37, .05], [.35, .07], [.2, .085], [.165, .1], [.155, .12]]),
      socket = lathe([[.155, .12], [.17, .13], [.17, .36], [.18, .37], [.18, .41], [.165, .42], [.15, .42], [.145, .3]]);
    // The light bulb. power is how brightly it is lit
    const bulb = (M, power) => {
      put(thread, M, BRASS);
      put(stem, M, mat('#cfc6c0', .1));
      put(wires, M, WIRE);
      put(filament, M, { ...HOT, c: HOT.c.map(v => v * (1 + power)) });
      glaze(glassShape, M, .035);
      cloud(1, spot(M, 0, 1.07, 0), .62, .62 * power);
      cloud(1, spot(M, 0, 1.07, 0), 1.7, .34 * power);
    };

    // A floating website screen
    const screen = (M, n) => {
      const s = SITES[n % 3];
      put(box(.86, .56, .03, .012), M, RIM);
      show2(s, box(.82, .52, .006, .002), at(M, 0, 0, .015), { T: [.5, .26 * s.w / s.h / .82, 1 / .82, s.w / s.h / .82], glow: .42 });
    };
    const SPOTS = [[[-1.58, .62, .2], [-1.36, 1.72, -.3], [1.2, 1.98, -.3], [1.56, 1.25, 0], [1.3, .55, .35]], [[-1.5, 1.25, 0], [1.42, 1.72, -.2], [1.58, .7, .2]], [[1.3, 1.35, 0]]];

    /* ---------- 4. The scenes ---------- */
    const base = lathe([[0, -.24], [1.18, -.24], [1.26, -.225], [1.33, -.17], [1.35, -.1], [1.35, -.02], [1.335, 0], [0, 0.0001]], 72),
      ringPaint = lathe([[.86, .002], [.9, .0021]].reverse(), 60);
    // Eases from 0 to 1 between a and b
    const smooth = (a, b, x) => {
      x = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return x * x * (3 - 2 * x);
    };
    const SUN = unit([-.55, .95, .7]);
    // The view from the light, used for shadows
    const sunView = (() => {
      const e = SUN.map((v, i) => v * 8 + [0, 1, 0][i]), o = lens(e, [0, 1, 0], 1, 1), z = 1 / 2.5, n = 3, f = 13;
      const P = new Float32Array([z, 0, 0, 0, 0, z, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
      const c = 1 / Math.tan(.5),
        k = 60,
        m = .5,
        Q = new Float32Array([1 / c, 0, 0, 0, 0, 1 / c, 0, 0, 0, 0, 0, (m - k) / (2 * k * m), 0, 0, -1, (k + m) / (2 * k * m)]);
      return mul(P, mul(Q, o));
    })();

    // Draws one package: shadows first, then the picture
    const paint = (w, t, x, y) => {
      const { n, go } = w, eye = [0, 2.85, 9.5], VP = lens(eye, [0, 1.28, 0], .565, x / y);
      solids = [];
      panes = [];
      puffs = [];
      fading = 1;
      const yaw = w.mx * .8 + .2 * Math.sin(t * .4 + n * 2) + [.1, -.28, 0][n],
        W = at(I, 0, .04 * Math.sin(t * .9 + n), 0, yaw, w.my * .12),
        up = go * go,
        fade = 1 - smooth(.6, .98, go);
      let P = [0, -9, 0], Pc = [0, 0, 0];
      put(base, W, [CONCRETE, PAVE, WALNUT][n]);
      const near = 1 - smooth(.15, .8, go);   // the web pages fold away into the card
      if (near > .02) SPOTS[n].forEach(([px, py, pz], i) => {
        const k = t * .55 + i * 1.9;
        screen(at(W, px * (.35 + .65 * near), py + .07 * Math.sin(k) + go * .5, pz, -yaw * .8 - px * .16 + .12 * Math.sin(k * .7), .05 * Math.cos(k), 0, .62 * near), i);
      });
      if (n === 0) {
        put(ringPaint, W, YELLOW);
        const burn = go > .015 && w.open ? 1 : go;
        fading = fade;
        put(mount, W, SOOT);
        put(tower, at(W, -.6, 0, -.12), RUST);
        const lift = up * 2.5, R = at(W, .008 * Math.sin(t * 61) * burn, .06 + lift, 0);
        if (fade > .01) rocket(R);
        const f = .85 + .15 * Math.sin(t * 41);
        for (const px of [0, -.29, .29]) {
          const h = (px ? .34 : .46) * f;
          cloud(2, spot(R, px, .2 - h, .02), [px ? .2 : .3, h], burn, t + px, 1);
        }
        cloud(1, spot(R, 0, -.05, .1), 1.1, burn * .8);
        P = spot(R, 0, -.1, .25);
        Pc = [2.2 * burn, 1.0 * burn, .35 * burn];
        fading = 1;
        for (let i = 0; i < 20; i++) {
          const a = i * 2.4, g = (t * .16 + i / 20) % 1, big = burn * (1 - smooth(.8, 1, go));
          cloud(0, spot(W, Math.cos(a) * (.12 + g * (.25 + big * .95)), .1 + g * (.22 + big * .3), Math.sin(a) * (.12 + g * (.25 + big * .8))), .1 + g * (.14 + big * .42), Math.sin(g * 3.14) * (.24 + big * .7), i * 3.7 + t * .12, burn * (1 - g) * .8);
        }
      } else if (n === 1) {
        fading = fade;
        const k = 1 - up * .5;
        if (fade > .01) shop(at(W, 0, up * 2.3, -.1, up * 1.6, 0, 0, .98 * k), t, k);
        P = spot(W, .24, .4 + up * 2.3, .75);
        Pc = [.2 * fade, .11 * fade, .05 * fade];
        fading = 1;
      } else {
        put(holder, W, BAKELITE);
        put(socket, W, BRASS);
        const power = (.92 + .08 * Math.sin(t * 2.2)) * (1 + go * 1.2), B = at(W, 0, .33 + up * 2.3, 0, 0, 0, 0, 1.06 - up * .3);
        fading = fade;
        if (fade > .01) bulb(B, power);
        P = spot(B, 0, 1.0, 0);
        Pc = [.75, .4, .16].map(v => v * power * fade);
        fading = 1;
      }
      /* shadows */
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, shade);
      gl.viewport(0, 0, SIZE, SIZE);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(dark.g);
      gl.uniformMatrix4fv(dark.u.VP, false, sunView);
      gl.enableVertexAttribArray(0);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.5, 2);
      for (const s of solids) if (s.f > .4) {
        gl.bindBuffer(gl.ARRAY_BUFFER, s.m.v);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, s.m.i);
        gl.uniformMatrix4fv(dark.u.M, false, s.M);
        gl.drawElements(gl.TRIANGLES, s.m.n, gl.UNSIGNED_SHORT, 0);
      }
      /* picture */
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.enable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, x, y);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const u = solid.u;
      gl.useProgram(solid.g);
      gl.enableVertexAttribArray(1);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, depth);
      gl.uniform1i(u.SM, 0);
      gl.uniform1i(u.tex, 1);
      gl.activeTexture(gl.TEXTURE1);
      gl.uniformMatrix4fv(u.VP, false, VP);
      gl.uniformMatrix4fv(u.LP, false, sunView);
      gl.uniform3fv(u.eye, eye);
      gl.uniform3fv(u.L, SUN);
      gl.uniform3fv(u.PP, P);
      gl.uniform3fv(u.PC, Pc);
      const draw = s => {
        const k = s.k;
        gl.bindBuffer(gl.ARRAY_BUFFER, s.m.v);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
        gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, s.m.i);
        gl.uniformMatrix4fv(u.M, false, s.M);
        gl.uniform3fv(u.C, k.c);
        gl.uniform1f(u.rough, k.rough);
        gl.uniform1f(u.metal, k.metal);
        gl.uniform1f(u.glow, k.glow);
        gl.uniform1i(u.pat, k.pat);
        gl.uniform1f(u.fade, s.f);
        gl.uniform1f(u.glass, s.glass || 0);
        gl.bindTexture(gl.TEXTURE_2D, (s.t || SITES[0]).t);
        if (s.T) gl.uniform4fv(u.T, s.T);
        gl.drawElements(gl.TRIANGLES, s.m.n, gl.UNSIGNED_SHORT, 0);
      };
      solids.forEach(draw);
      gl.depthMask(false);
      panes.forEach(draw);
      gl.disableVertexAttribArray(1);
      gl.useProgram(puff.g);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const q = puff.u, z = unit(eye.map((v, i) => v - [0, 1.28, 0][i]));
      gl.uniformMatrix4fv(q.VP, false, VP);
      gl.uniform3f(q.X, 1, 0, 0);
      const far = p => p[0] * z[0] + p[1] * z[1] + p[2] * z[2];
      puffs.sort((a, b) => far(a.P) - far(b.P));
      for (const s of puffs) {
        gl.uniform3fv(q.P, s.P);
        if (s.kind === 2) gl.uniform3f(q.Y, 0, 1, 0); else gl.uniform3f(q.Y, 0, z[2], -z[1]);
        gl.uniform2fv(q.S, s.S);
        gl.uniform1f(q.A, s.A);
        gl.uniform1f(q.seed, s.seed);
        gl.uniform1f(q.warm, s.warm);
        gl.uniform1i(q.kind, s.kind);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.depthMask(true);
    };
    render = (w, t, dt) => {
      const dpr = Math.min(devicePixelRatio || 1, 1.75),
        x = Math.round(w.canvas.clientWidth * dpr),
        y = Math.round(w.canvas.clientHeight * dpr);
      if (!x || !y) return;
      if (w.canvas.width !== x || w.canvas.height !== y) {
        w.canvas.width = x;
        w.canvas.height = y;
      }
      if (board.width < x || board.height < y) {
        board.width = Math.max(board.width, x);
        board.height = Math.max(board.height, y);
      }
      w.mx += (w.tx - w.mx) * Math.min(1, dt * 5);
      w.my += (w.ty - w.my) * Math.min(1, dt * 5);
      w.go = calm ? +w.open : Math.max(0, Math.min(1, w.go + (w.open ? dt / .8 : -dt / .65)));
      paint(w, t, x, y);
      w.ctx.clearRect(0, 0, x, y);
      w.ctx.drawImage(board, 0, board.height - y, x, y, 0, 0, x, y);
    };

    board.addEventListener('webglcontextlost', () => section.classList.remove('lively'));
    ready = true;
    wake();
    section.classList.add('drawn');
  }
})();
