/* The banner's movement. BANNER_AIM says where the cursor, or the tilt of the phone, points;
   all the slides use it. Slide 1 then moves in layers: the website a little, its owner a little more.
   Without this script, or with reduced motion, the slide simply stays still. */
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), rad = Math.PI / 180;
  /* Where the scene is turning: -1 to 1 each way */
  const aim = window.BANNER_AIM = { x: 0, y: 0 };
  // Keeps a number between -1 and 1
  const limit = v => Math.max(-1, Math.min(1, v));
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    aim.x = limit(e.clientX / innerWidth * 2 - 1);
    aim.y = limit(e.clientY / innerHeight * 2 - 1);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { aim.x = aim.y = 0; });

  let rest = null;                    // how the device is being held; follows slowly, so any grip works
  const onTilt = e => {
    if (e.beta === null || e.gamma === null) return;
    const b = e.beta * rad, g = e.gamma * rad;
    let roll = Math.asin(limit(Math.cos(b) * Math.sin(g))) / rad,
      pitch = Math.atan2(Math.sin(b), Math.cos(b) * Math.cos(g)) / rad;
    const turned = (screen.orientation ? screen.orientation.angle : window.orientation || 0) * rad;
    [roll, pitch] = [roll * Math.cos(turned) + pitch * Math.sin(turned), pitch * Math.cos(turned) - roll * Math.sin(turned)];
    if (!rest || Math.abs(pitch - rest.pitch) > 90) rest = { roll, pitch };
    rest.roll += (roll - rest.roll) * .008;
    rest.pitch += (pitch - rest.pitch) * .008;
    const x = limit((roll - rest.roll) / 16), y = limit((pitch - rest.pitch) / 16);
    if (rest.used || Math.abs(x) + Math.abs(y) > .06) {
      rest.used = true;
      aim.x = x;
      aim.y = y;
    }   // a laptop lying still leaves the cursor in charge
  };
  if (window.DeviceOrientationEvent && !calm.matches) {
    addEventListener('deviceorientation', onTilt);
    if (typeof DeviceOrientationEvent.requestPermission === 'function' && matchMedia('(pointer: coarse)').matches) setTimeout(() => {
      if (rest) return;               // already receiving motion
      // iPhone and iPad only share motion after a tap
      const ask = document.createElement('button');
      ask.type = 'button';
      ask.className = 'tilt-ask';
      ask.textContent = 'Turn on tilt effect';
      ask.addEventListener('click', () => {
        DeviceOrientationEvent.requestPermission().catch(() => { }).then(() => ask.remove());
      });
      document.querySelector('.hero').append(ask);
    }, 1500);
  }

  const set = document.querySelector('.ow-set'), at = { x: 0, y: 0 };
  let frame = 0, before = 0, visible = true;
  // Runs many times a second and moves the layers
  const tick = now => {
    frame = requestAnimationFrame(tick);
    const k = 1 - Math.exp(-Math.min(now - before, 100) / 1000 * 4.5);
    before = now;
    // Ease toward the target, with a slight float so the scene is never quite still
    const mx = (limit(aim.x + Math.sin(now / 2900) * .12) - at.x) * k,
      my = (limit(aim.y + Math.cos(now / 3700) * .12) - at.y) * k;
    if (Math.abs(mx) + Math.abs(my) < .0002) return;
    at.x += mx;
    at.y += my;
    set.style.setProperty('--x', at.x.toFixed(4));
    set.style.setProperty('--y', at.y.toFixed(4));
  };
  // Starts or stops the movement
  const run = () => {
    cancelAnimationFrame(frame);
    set.classList.toggle('moving', visible && !calm.matches);
    if (visible && !calm.matches) {
      before = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    run();
  }).observe(set.parentElement);   // rests while another slide is showing
  calm.addEventListener('change', run);
}
