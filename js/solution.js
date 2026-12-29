/* The eight solution pages: the opening picture follows the cursor, the design slider, and the CRM tabs */
{
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* Opening picture leans gently toward the cursor (computers only, not with reduced motion) */
  const hero = $('.sv-hero');
  if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
    hero.addEventListener('pointermove', e => {
      const box = hero.getBoundingClientRect();
      hero.style.setProperty('--x', ((e.clientX - box.left) / box.width * 2 - 1).toFixed(3));
      hero.style.setProperty('--y', ((e.clientY - box.top) / box.height * 2 - 1).toFixed(3));
    });
    hero.addEventListener('pointerleave', () => { hero.style.setProperty('--x', 0); hero.style.setProperty('--y', 0); });
  }

  /* UI/UX design: sketch to finished screen */
  const range = $('#sv-range');
  if (range) {
    const set = () => range.parentElement.style.setProperty('--cut', range.value + '%');
    range.addEventListener('input', set); set();
  }

  /* Custom CRMs: tabs, with arrow keys */
  const tabs = $$('.sv-tabs [role=tab]');
  const pick = (tab, focus) => {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => pick(tab));
    tab.addEventListener('keydown', e => {
      const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault(); pick(tabs[(to + tabs.length) % tabs.length], true);
    });
  });

  /* Online shops: a small example shop. Ordering on the customer's side updates the owner's side. Nothing is sent anywhere */
  const demo = $('.sh-demo');
  if (demo) {
    const items = $$('.sh-shelf li').map(el => ({ el, name: el.dataset.name, price: +el.dataset.price, left: +el.dataset.stock, start: +el.dataset.stock, inBasket: 0 }));
    const line = $('.sh-basket p'), place = $('.sh-basket button'), orders = $('.sh-orders');
    let number = 101;
    const make = (tag, text) => { const el = document.createElement(tag); el.textContent = text; return el; };
    const list = () => items.filter(i => i.inBasket).map(i => i.inBasket + ' × ' + i.name).join(', ');
    const draw = () => {
      const count = items.reduce((n, i) => n + i.inBasket, 0), total = items.reduce((n, i) => n + i.inBasket * i.price, 0);
      $('.sh-top u').textContent = count;
      place.disabled = !count;
      if (count) line.replaceChildren(make('b', list()), 'Total $' + total);
      items.forEach(i => {
        const b = $('button', i.el), row = $$('.sh-stock li').find(r => r.dataset.for === i.name), out = i.inBasket >= i.left;
        b.disabled = out; b.textContent = out ? (i.left ? 'That’s all' : 'Sold out') : 'Add';
        $('b', row).textContent = i.left; $('s', row).style.width = i.left / 6 * 100 + '%';
      });
    };
    items.forEach(i => $('button', i.el).addEventListener('click', () => { i.inBasket++; draw(); }));
    place.addEventListener('click', () => {
      const row = make('li', ''), sent = make('button', 'Mark as sent');
      row.className = 'new'; sent.type = 'button';
      row.append(make('b', 'Order ' + ++number), make('span', list() + ', paid'), sent);
      sent.addEventListener('click', () => { row.className = ''; sent.replaceWith(make('em', 'Sent')); });
      orders.prepend(row); while (orders.children.length > 3) orders.lastChild.remove();
      items.forEach(i => { i.left -= i.inBasket; i.inBasket = 0; });
      draw(); line.replaceChildren(make('b', 'Thank you!'), 'Your order is on its way to the shop.');
    });
  }

  /* Mobile apps: a small example booking app. Booking on the phone fills the salon's diary. Nothing is sent anywhere */
  const app = $('.ap-phone');
  if (app) {
    const pages = $$('.ap-page', app), steps = $$('.ap-steps li'), back = $('.ap-back', app), push = $('.ap-push', app), remind = $('input', app);
    const diary = $$('.ap-diary li').map(el => ({ el, at: el.dataset.at, was: $('span', el).textContent }));
    let page = 0, service = '', time = '', timer;
    const show = (n, focus = true) => {
      page = n;
      pages.forEach((p, i) => { p.hidden = i !== n; });
      steps.forEach((s, i) => { s.className = i < n ? 'ok' : i === n ? 'on' : ''; });
      back.hidden = n < 1 || n > 2;
      $$('.ap-sum', app).forEach(s => { $('b', s).textContent = service; $('span', s).textContent = 'Thursday at ' + time; });
      if (focus) $('h3', pages[n]).focus({ preventScroll: true });
    };
    $$('[data-service]', app).forEach(b => b.addEventListener('click', () => { service = b.dataset.service; show(1); }));
    $$('[data-time]', app).forEach(b => b.addEventListener('click', () => { time = b.dataset.time; show(2); }));
    back.addEventListener('click', () => show(page - 1));
    $('.ap-go', app).addEventListener('click', () => {
      const row = diary.find(d => d.at === time);
      row.el.className = 'new'; $('span', row.el).textContent = 'Maya, ' + service.toLowerCase();
      show(3);
      if (remind.checked) timer = setTimeout(() => {
        const note = document.createElement('div'), words = document.createElement('span'), title = document.createElement('b');
        note.className = 'ap-note'; title.textContent = 'Wednesday: see you tomorrow'; words.append(title, service + ' at ' + time);
        note.append($('.ap-note svg').cloneNode(true), words); push.replaceChildren(note);
      }, 1400);
    });
    $('.ap-again', app).addEventListener('click', () => {
      clearTimeout(timer); push.replaceChildren();
      diary.forEach(d => { if (d.el.className === 'new') { d.el.className = 'free'; $('span', d.el).textContent = d.was; } });
      show(0);
    });
  }

  /* Custom CRMs: tap a card and it moves to the next stage. The strip below says what the CRM did by itself. Nothing is saved */
  $$('.cr-tabs [role=tabpanel]').forEach(board => {
    const lanes = $$('.cr-lane', board), log = $('.cr-log p', board), first = [...log.childNodes].map(n => n.cloneNode(true));
    const cards = $$('.cr-lane li', board).map(el => ({ el, start: el.closest('.cr-lane') }));
    const tell = (title, text) => { const b = document.createElement('b'); b.textContent = title; log.replaceChildren(b, text); };
    cards.forEach(({ el }) => {
      const button = $('button', el);
      button.addEventListener('click', () => {
        const next = lanes[lanes.indexOf(el.closest('.cr-lane')) + 1];
        if (!next) return tell('All done', button.dataset.name + ' has reached the last stage.');
        $('ul', next).prepend(el); el.className = '';
        void el.offsetWidth; el.className = 'moved';
        button.focus({ preventScroll: true });
        tell('Done for you', next.dataset.say.replace('{n}', button.dataset.name));
      });
    });
    $('.cr-again', board).addEventListener('click', () => {
      cards.forEach(({ el, start }) => { el.className = ''; $('ul', start).append(el); });
      log.replaceChildren(...first.map(n => n.cloneNode(true)));
    });
  });
}
