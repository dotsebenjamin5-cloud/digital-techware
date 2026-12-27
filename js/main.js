/* Home page only: checkup, card effects and the enquiry form. The header is in menu.js */
{
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const site = window.SITE || {};

  /* Site checkup */
  const signs = [
    'I have to pinch and zoom to read it on a phone',
    'It takes more than a few seconds to load',
    'It’s hard to find how to contact or book us',
    'Some of the information is out of date',
    'I can’t update it myself, or it’s a pain to',
    'It looks older than our competitors’ sites',
    'We hardly ever get enquiries through it',
    'I’d rather not send people to it'
  ];
  $('#checks').insertAdjacentHTML('beforeend',
    signs.map((s, i) => `<label><input type="checkbox" id="sign${i}" value="${s}"><span>${s}</span></label>`).join(''));
  const ticked = () => $$('#checks :checked').map(c => c.value);
  $('#checks').addEventListener('change', () => {
    const n = ticked().length;
    const [title, text] =
      n === 0 ? ['Nothing ticked yet', 'Your result appears here as you go.'] :
      n <= 2 ? ['A few fixes may be enough', 'You probably don’t need to start over. Targeted updates could sort this out.'] :
      n <= 4 ? ['Worth a proper look', 'Several things are getting in your customers’ way. A review would show whether to repair or redesign.'] :
      ['Time for a redesign', 'With this many problems, rebuilding is usually simpler than patching them one at a time.'];
    $('#meter').style.transform = `scaleX(${n / signs.length})`;
    $('#verdict').textContent = title;
    $('#advice').textContent = text;
    $('#sendcheck').hidden = !n;
  });

  /* Soft light that follows the cursor across the solution cards and the glass package cards */
  $$('.card, .pack').forEach(card => card.addEventListener('pointermove', e => {
    const box = card.getBoundingClientRect();
    card.style.setProperty('--mx', e.clientX - box.left + 'px');
    card.style.setProperty('--my', e.clientY - box.top + 'px');
  }));

  /* Gold dots around the cursor in the Our Solutions section */
  const offer = $('.offer');
  offer.addEventListener('pointermove', e => {
    const box = offer.getBoundingClientRect();
    offer.style.setProperty('--ox', e.clientX - box.left + 'px');
    offer.style.setProperty('--oy', e.clientY - box.top + 'px');
  });

  /* Shapes behind the glass package cards drift only while they are on screen */
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => e.target.classList.toggle('on', e.isIntersecting)).observe($('.orbs'));

  /* Sections that keep moving rest while they are off screen */
  if ('IntersectionObserver' in window) {
    const rest = new IntersectionObserver(list => list.forEach(e => e.target.classList.toggle('away', !e.isIntersecting)));
    $$('.offer, .digital').forEach(el => rest.observe(el));
    // The three sample fonts are fetched only when Our Style is near
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      const css = document.createElement('link');
      css.rel = 'stylesheet'; css.href = 'https://fonts.googleapis.com/css2?family=Archivo:wght@800&family=Inter&family=Playfair+Display&text=Aa&display=swap';
      document.head.append(css);
    }, { rootMargin: '800px' });
    near.observe($('#work'));
  }

  /* Our Style: the laptop and phone scroll while a card is hovered, or while it is in view on touch screens */
  const looks = $$('.look');
  looks.forEach(card => {
    card.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') card.classList.add('play'); });
    card.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') card.classList.remove('play'); });
  });
  if (matchMedia('(hover: none)').matches && 'IntersectionObserver' in window) {
    const watch = new IntersectionObserver(list => list.forEach(e => e.target.classList.toggle('play', e.isIntersecting)), { threshold: .6 });
    looks.forEach(card => watch.observe(card));
  }

  /* Buttons that fill in part of the form */
  const form = $('#form'), message = $('#message');
  // The project brief beside the form copies what is typed, and is stamped once the needed fields are filled in
  const brief = () => {
    const data = new FormData(form), get = key => (data.get(key) || '').trim();
    $$('#brief [data-b]').forEach(el => { const v = get(el.dataset.b); el.textContent = v; el.classList.toggle('blank', !v); });
    $('.brief-icon').innerHTML = $('.types :checked + span svg').outerHTML;
    $('#brief').classList.toggle('ready', ['name', 'email', 'phone', 'message'].every(id => !rules[id](get(id))));
  };
  form.addEventListener('input', () => brief());
  form.addEventListener('reset', () => setTimeout(brief));
  const choose = type => { const r = $$('[name=type]', form).find(x => x.value === type); if (r) r.checked = true; brief(); };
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
    a.href = href; a.textContent = text;
    $('#direct').append(a);
  };
  if (site.email) link('mailto:' + site.email, site.email);
  if (site.phone) link('tel:' + site.phone.replace(/[^\d+]/g, ''), site.phone);
  if (site.whatsapp) {                    // opens the chat window, so the number is not shown
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = 'Chat with us';
    b.addEventListener('click', () => { if ($('#chat')?.hidden) $('.chat-open').click(); });
    $('#direct').append(b);
  }

  /* Enquiry form */
  const status = $('#status'), send = $('#send');
  const say = (text, bad = false) => { status.textContent = text; status.classList.toggle('bad', bad); };
  function showError(input, text) {
    const out = $('#' + input.id + '-e');
    out.textContent = text;
    input.setAttribute('aria-invalid', !!text);
    if (text) input.setAttribute('aria-describedby', out.id); else input.removeAttribute('aria-describedby');
  }
  const rules = {
    name: v => v ? '' : 'Please add your name.',
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Please add an email we can reply to, like name@example.com.',
    phone: v => /^[\d\s+().-]+$/.test(v) && /^\d{7,15}$/.test(v.replace(/\D/g, '')) ? '' : 'Please add your mobile number, with its area or country code.',
    message: v => v ? '' : 'Tell us a little about what you need.'
  };
  brief();
  // Solution pages link here with ?need=..., which selects that choice in the form
  const need = new URLSearchParams(location.search).get('need');
  if (need) choose(need);
  // The visitor's copy: by email link they are copied in; a form service sends it when copyToVisitor is on
  const copies = site.formEndpoint ? !!site.copyToVisitor : true;
  $('#copy-note').hidden = !copies;
  const check = id => { const el = $('#' + id), msg = rules[id](el.value.trim()); showError(el, msg); return !msg; };
  Object.keys(rules).forEach(id => $('#' + id).addEventListener('input', e => {
    if (e.target.getAttribute('aria-invalid') === 'true') check(id);
  }));

  form.addEventListener('submit', async e => {
    e.preventDefault();
    say('');
    const wrong = Object.keys(rules).filter(id => !check(id));
    if (wrong.length) { $('#' + wrong[0]).focus(); return; }
    const data = new FormData(form);
    if (data.get('_gotcha')) return;
    const visitor = data.get('email').trim(), subject = 'Website enquiry: ' + data.get('type');

    if (site.formEndpoint) {
      data.set('_subject', subject);
      send.disabled = true; send.textContent = 'Sending…';
      try {
        const res = await fetch(site.formEndpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(res.status);
        form.reset(); added = {};
        say('Thanks, your enquiry has been sent.' + (copies ? ` We’re emailing a copy to ${visitor}.` : ' We’ll be in touch soon.'));
      } catch {
        say('That didn’t send. Your message is still here, so please try again' + (site.email ? ' or email ' + site.email : '') + '.', true);
      }
      send.disabled = false; send.textContent = 'Send my enquiry';
    } else if (site.email) {
      const line = (label, key) => data.get(key) ? `${label}: ${data.get(key)}\n` : '';
      const body = line('Name', 'name') + line('Email', 'email') + line('Mobile number', 'phone') + line('Business', 'business') + '\n' + data.get('message');
      location.href = `mailto:${site.email}?cc=${encodeURIComponent(visitor)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      say('Your email app should now be open with the message ready and a copy addressed to you. Press send there to finish. If nothing opened, write to ' + site.email + '.');
    } else {
      say('This form isn’t connected yet, so nothing was sent. Site owner: add an email address in js/config.js.', true);
    }
  });
}
