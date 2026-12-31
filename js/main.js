/* Home page only: checkup, card effects and the enquiry form. The header is in menu.js */
{
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const site = window.SITE || {}, { rules, showError, wire } = window.ENQUIRY;

  /* Site checkup */
  const signs = [
    'I have to pinch and zoom to read it on a phone',
    'It takes more than a few seconds to load',
    'It’s hard to find how to contact or book us',
    'Some of the information is out of date',
    'I can’t update it myself, or it’s a pain to',
    'It looks older than our competitors’ sites',
    'We hardly ever get inquiries through it',
    'I’d rather not send people to it'
  ];
  $('#checks').insertAdjacentHTML('beforeend',
    signs.map((s, i) => `<label><input type="checkbox" id="sign${i}" value="${s}"><span>${s}</span></label>`).join(''));
  const ticked = () => $$('#checks :checked').map(c => c.value);
  $('#checks').addEventListener('change', () => {
    const n = ticked().length;
    const [title, text] =
      n === 0 ? ['Nothing checked yet', 'Your result appears here as you go.'] :
        n <= 2 ? ['A few fixes may be enough', 'You probably don’t need to start over. Targeted updates could sort this out.'] :
          n <= 4 ? ['Worth a closer look', 'Several things are getting in your customers’ way. A review would show whether to repair or redesign.'] :
            ['Time for a redesign', 'With this many problems, rebuilding is usually simpler than patching them one at a time.'];
    $('#meter').style.transform = `scaleX(${n / signs.length})`;
    $('#verdict').textContent = title;
    $('#advice').textContent = text;
    $('#sendcheck').hidden = !n;
  });

  /* Sunset scroll: the Go Digital section goes from day to night as the visitor scrolls through it */
  const dusk = $('.digital');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const stops = [[0, [255, 246, 238]], [.16, [255, 246, 238]], [.44, [255, 154, 94]], [.52, [203, 73, 26]], [.84, [95, 29, 102]], [1, [95, 29, 102]]];
    // The sky color at one moment of the sunset, p from 0 (day) to 1 (night)
    const shade = p => {
      p = Math.min(Math.max(p, 0), 1);
      const i = Math.max(1, stops.findIndex(s => s[0] >= p)), [a, from] = stops[i - 1], [b, to] = stops[i];
      return `rgb(${from.map((v, n) => Math.round(v + (to[n] - v) * (p - a) / (b - a))).join(' ')})`;
    };
    // Works out how far the visitor has scrolled through the section
    const sunset = () => {
      const box = dusk.getBoundingClientRect(), high = innerHeight, room = box.height - high;
      if (box.top > high || box.bottom < 0) return;
      // Held still on computers while the sun goes down; on phones and tablets it follows the section past the screen
      const held = getComputedStyle(dusk.firstElementChild).position === 'sticky';
      const p = Math.min(Math.max(held ? -box.top / room : (high * .12 - box.top) / (box.height - high * .33), 0), 1);
      dusk.style.setProperty('--p', p.toFixed(4));
      dusk.style.setProperty('--high', shade(p + .05));
      dusk.style.setProperty('--low', shade(p - .03));
      dusk.classList.toggle('night', p > .44);
    };
    dusk.classList.add('sets');
    addEventListener('scroll', sunset, { passive: true, capture: true });   // capture: before the header checks for night
    addEventListener('resize', sunset);
    sunset();
  }

  /* Sections that keep moving rest while they are off screen */
  if ('IntersectionObserver' in window) {
    const rest = new IntersectionObserver(list => list.forEach(e => e.target.classList.toggle('away', !e.isIntersecting)));
    $$('.offer, .digital').forEach(el => rest.observe(el));
  }

  /* Our Style: arrows, a side picture or a swipe bring another style to the front. It scrolls while hovered, or in view on touch screens */
  const trio = $('.trio'), shots = $$('.shot', trio), captions = $$('.captions div');
  let front = 0, startX = 0;
  // Brings design n to the front
  const turn = n => {
    const all = shots.length,
      places = ['mid', 'right', 'back', 'left'],
      place = i => i === 0 ? 'mid' : i === 1 ? 'right' : i === all - 1 ? 'left' : 'back';
    front = (n + all) % all;
    shots.forEach((el, i) => {
      const at = place((i - front + all) % all), img = $('img', el);
      el.classList.remove(...places);
      el.classList.add(at);
      if (at !== 'back' && img.dataset.src) {
        img.src = img.dataset.src;
        delete img.dataset.src;
      }
    });
    captions.forEach((el, i) => el.classList.toggle('on', i === front));
  };
  shots.forEach((el, i) => {
    el.addEventListener('click', () => turn(i));
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') trio.classList.toggle('play', i === front); });
    el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') trio.classList.remove('play'); });
  });
  $$('.turn button').forEach((b, i) => b.addEventListener('click', () => turn(front + (i ? 1 : -1))));
  trio.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
  trio.addEventListener('touchend', e => {
    const d = e.changedTouches[0].clientX - startX;
    if (Math.abs(d) > 40) turn(front + (d < 0 ? 1 : -1));
  });
  if (matchMedia('(hover: none)').matches && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => trio.classList.toggle('play', e.isIntersecting), { threshold: .6 }).observe(trio);
  }

  /* Buttons that fill in part of the form */
  const form = $('#form'), message = $('#message');
  // The project brief beside the form copies what is typed, and is stamped once the needed fields are filled in
  const brief = () => {
    const data = new FormData(form), get = key => (data.get(key) || '').trim();
    $$('#brief [data-b]').forEach(el => {
      const v = get(el.dataset.b);
      el.textContent = v;
      el.classList.toggle('blank', !v);
    });
    $('.brief-icon').innerHTML = $('.types :checked + span svg').outerHTML;
    $('#brief').classList.toggle('ready', ['name', 'email', 'phone', 'message'].every(id => !rules[id](get(id))));
  };
  form.addEventListener('input', () => brief());
  form.addEventListener('reset', () => setTimeout(brief));
  // Selects a choice in the form
  const choose = type => {
    const r = $$('[name=type]', form).find(x => x.value === type);
    if (r) r.checked = true;
    brief();
  };
  $$('[data-type]').forEach(a => a.addEventListener('click', () => choose(a.dataset.type)));
  // Adds text to the message, replacing what the same kind of button added before and keeping anything typed
  let added = {};
  const prefill = (kind, text) => {
    const old = added[kind];
    message.value = old && message.value.includes(old)
      ? message.value.replace(old, () => text)
      : text + (message.value ? '\n' + message.value : '');
    added[kind] = text;
    showError(message, '');
    brief();
  };
  $$('[data-pack]').forEach(a => a.addEventListener('click', () => prefill('pack', `I’m interested in the ${a.dataset.pack} package.\n`)));
  $('#sendcheck').addEventListener('click', () => {
    const list = ticked();
    choose(list.length <= 2 ? 'Updates and care' : 'Redesign');
    prefill('check', 'From the site checkup:\n' + list.map(s => '- ' + s).join('\n') + '\n');
  });

  /* Direct contact links, shown only when set in config.js */
  const link = (href, text) => {
    const a = document.createElement('a');
    a.href = href;
    a.textContent = text;
    $('#direct').append(a);
  };
  if (site.email) link('mailto:' + site.email, site.email);
  if (site.phone) link('tel:' + site.phone.replace(/[^\d+]/g, ''), site.phone);
  if (site.whatsapp) {                    // opens the chat window, so the number is not shown
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'Chat with us';
    b.addEventListener('click', () => { if ($('#chat')?.hidden) $('.chat-open').click(); });
    $('#direct').append(b);
  }

  /* Enquiry form: checked and sent by enquiry.js */
  brief();
  // Solution pages link here with ?need=..., which selects that choice in the form
  const need = new URLSearchParams(location.search).get('need');
  if (need) choose(need);
  wire(form, () => { added = {}; });
}
