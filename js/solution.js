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
    hero.addEventListener('pointerleave', () => {
      hero.style.setProperty('--x', 0);
      hero.style.setProperty('--y', 0);
    });
  }

  /* UI/UX design: sketch to finished screen */
  const range = $('#sv-range');
  if (range) {
    // Moves the dividing line to where the slider is
    const set = () => range.parentElement.style.setProperty('--cut', range.value + '%');
    range.addEventListener('input', set);
    set();
  }

  /* Custom CRMs: tabs, with arrow keys */
  const tabs = $$('.sv-tabs [role=tab]');
  // Opens one tab and closes the others
  const pick = (tab, focus) => {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => pick(tab));
    tab.addEventListener('keydown', e => {
      const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      pick(tabs[(to + tabs.length) % tabs.length], true);
    });
  });

  /* Online stores: a small example store. Ordering on the customer's side updates the owner's side. Nothing is sent anywhere */
  const demo = $('.sh-demo');
  if (demo) {
    const items = $$('.sh-shelf li').map(el => ({ el, name: el.dataset.name, price: +el.dataset.price, left: +el.dataset.stock, start: +el.dataset.stock, inBasket: 0 }));
    const line = $('.sh-basket p'), place = $('.sh-basket button'), orders = $('.sh-orders');
    let number = 101;
    // Makes a small piece of text for the page
    const make = (tag, text) => {
      const el = document.createElement(tag);
      el.textContent = text;
      return el;
    };
    // The basket in words, such as "2 × Mug"
    const list = () => items.filter(i => i.inBasket).map(i => i.inBasket + ' × ' + i.name).join(', ');
    // Updates the basket, the total and the button
    const draw = () => {
      // Updates how many signs have been found
      const count = items.reduce((n, i) => n + i.inBasket, 0), total = items.reduce((n, i) => n + i.inBasket * i.price, 0);
      $('.sh-top u').textContent = count;
      place.disabled = !count;
      if (count) line.replaceChildren(make('b', list()), 'Total $' + total);
      items.forEach(i => {
        const b = $('button', i.el), row = $$('.sh-stock li').find(r => r.dataset.for === i.name), out = i.inBasket >= i.left;
        b.disabled = out;
        b.textContent = out ? (i.left ? 'That’s all' : 'Sold out') : 'Add';
        $('b', row).textContent = i.left;
        $('s', row).style.width = i.left / 6 * 100 + '%';
      });
    };
    items.forEach(i => $('button', i.el).addEventListener('click', () => {
      i.inBasket++;
      draw();
    }));
    place.addEventListener('click', () => {
      const row = make('li', ''), sent = make('button', 'Mark as sent');
      row.className = 'new';
      sent.type = 'button';
      row.append(make('b', 'Order ' + ++number), make('span', list() + ', paid'), sent);
      sent.addEventListener('click', () => {
        row.className = '';
        sent.replaceWith(make('em', 'Sent'));
      });
      orders.prepend(row);
      while (orders.children.length > 3) orders.lastChild.remove();
      items.forEach(i => {
        i.left -= i.inBasket;
        i.inBasket = 0;
      });
      draw();
      line.replaceChildren(make('b', 'Thank you!'), 'Your order is on its way to the store.');
    });
  }

  /* Mobile apps: a small example booking app. Booking on the phone fills the salon's diary. Nothing is sent anywhere */
  const app = $('.ap-phone');
  if (app) {
    const pages = $$('.ap-page', app),
      steps = $$('.ap-steps li'),
      back = $('.ap-back', app),
      push = $('.ap-push', app),
      remind = $('input', app);
    const diary = $$('.ap-diary li').map(el => ({ el, at: el.dataset.at, was: $('span', el).textContent }));
    let page = 0, service = '', time = '', timer;
    // Shows step n of the booking
    const show = (n, focus = true) => {
      page = n;
      pages.forEach((p, i) => { p.hidden = i !== n; });
      steps.forEach((s, i) => { s.className = i < n ? 'ok' : i === n ? 'on' : ''; });
      back.hidden = n < 1 || n > 2;
      $$('.ap-sum', app).forEach(s => {
        $('b', s).textContent = service;
        $('span', s).textContent = 'Thursday at ' + time;
      });
      if (focus) $('h3', pages[n]).focus({ preventScroll: true });
    };
    $$('[data-service]', app).forEach(b => b.addEventListener('click', () => {
      service = b.dataset.service;
      show(1);
    }));
    $$('[data-time]', app).forEach(b => b.addEventListener('click', () => {
      time = b.dataset.time;
      show(2);
    }));
    back.addEventListener('click', () => show(page - 1));
    $('.ap-go', app).addEventListener('click', () => {
      const row = diary.find(d => d.at === time);
      row.el.className = 'new';
      $('span', row.el).textContent = 'Maya, ' + service.toLowerCase();
      show(3);
      if (remind.checked) timer = setTimeout(() => {
        const note = document.createElement('div'), words = document.createElement('span'), title = document.createElement('b');
        note.className = 'ap-note';
        title.textContent = 'Wednesday: see you tomorrow';
        words.append(title, service + ' at ' + time);
        note.append($('.ap-note svg').cloneNode(true), words);
        push.replaceChildren(note);
      }, 1400);
    });
    $('.ap-again', app).addEventListener('click', () => {
      clearTimeout(timer);
      push.replaceChildren();
      diary.forEach(d => {
        if (d.el.className === 'new') {
          d.el.className = 'free';
          $('span', d.el).textContent = d.was;
        }
      });
      show(0);
    });
  }

  /* Custom CRMs: tap a card and it moves to the next stage. The strip below says what the CRM did by itself. Nothing is saved */
  $$('.cr-tabs [role=tabpanel]').forEach(board => {
    const lanes = $$('.cr-lane', board),
      log = $('.cr-log p', board),
      first = [...log.childNodes].map(n => n.cloneNode(true));
    const cards = $$('.cr-lane li', board).map(el => ({ el, start: el.closest('.cr-lane') }));
    // Writes what the CRM did in the strip below the board
    const tell = (title, text) => {
      const b = document.createElement('b');
      b.textContent = title;
      log.replaceChildren(b, text);
    };
    cards.forEach(({ el }) => {
      const button = $('button', el);
      button.addEventListener('click', () => {
        const next = lanes[lanes.indexOf(el.closest('.cr-lane')) + 1];
        if (!next) return tell('All done', button.dataset.name + ' has reached the last stage.');
        $('ul', next).prepend(el);
        el.className = '';
        void el.offsetWidth;
        el.className = 'moved';
        button.focus({ preventScroll: true });
        tell('Done for you', next.dataset.say.replace('{n}', button.dataset.name));
      });
    });
    $('.cr-again', board).addEventListener('click', () => {
      cards.forEach(({ el, start }) => {
        el.className = '';
        $('ul', start).append(el);
      });
      log.replaceChildren(...first.map(n => n.cloneNode(true)));
    });
  });

  /* UI/UX design: each switch fixes one thing on the example booking screen, and the face cheers up. Nothing is sent */
  const fixes = $$('.ux-switches button');
  if (fixes.length) {
    const screen = $('.ux-screen'), mind = $('.ux-mind'), all = $('.ux-all');
    const says = ['Where do I even start?', 'Hmm. A bit better.', 'I think I see it now.', 'Nearly there.', 'Done. That was easy.'];
    const mouths = ['M27 56q13 -12 26 0', 'M28 54q12 -6 24 0', 'M28 52q12 0 24 0', 'M28 50q12 8 24 0', 'M26 48q14 18 28 0'];
    // Applies the switches that are on, and picks the matching face
    const show = () => {
      const n = fixes.filter(b => b.getAttribute('aria-checked') === 'true').length;
      fixes.forEach(b => screen.classList.toggle(b.dataset.fix, b.getAttribute('aria-checked') === 'true'));
      $('p', mind).textContent = '“' + says[n] + '”';
      $('.mouth', mind).setAttribute('d', mouths[n]);
      $$('.ux-count i', mind).forEach((dot, i) => dot.classList.toggle('on', i < n));
      mind.classList.toggle('happy', n === 4);
      all.textContent = n === 4 ? 'Break it again' : 'Fix it all';
    };
    fixes.forEach(b => b.addEventListener('click', () => {
      b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true');
      show();
    }));
    all.addEventListener('click', () => {
      const on = !mind.classList.contains('happy');
      fixes.forEach(b => b.setAttribute('aria-checked', on));
      show();
    });
  }

  /* Cybersecurity: find the five warning signs in the example email. Nothing in it is real, and nothing is sent */
  const clues = $$('.cy-mail .clue');
  if (clues.length) {
    const why = $('.cy-why'), rest = $('.cy-rest'), intro = [...why.childNodes].map(n => n.cloneNode(true));
    // Shows the explanation beside the email
    const tell = (title, text) => {
      $('b', why).textContent = title;
      $('p', why).textContent = text;
    };
    const found = () => clues.filter(c => c.getAttribute('aria-pressed') === 'true').length;
    const count = () => {
      $('.cy-count strong').textContent = found();
      rest.textContent = found() === clues.length ? 'Start again' : 'Show me the rest';
    };
    clues.forEach(c => c.addEventListener('click', () => {
      c.setAttribute('aria-pressed', 'true');
      count();
      tell(c.dataset.title, c.dataset.why + (found() === clues.length ? ' That’s all five.' : ''));
    }));
    $$('.cy-mail p').forEach(p => p.addEventListener('click', () => {
      if (found() < clues.length) tell('That part’s fine', 'Fakes mix ordinary sentences in with the tricks. Keep looking.');
    }));
    rest.addEventListener('click', () => {
      const again = found() === clues.length;
      clues.forEach(c => c.setAttribute('aria-pressed', !again));
      count();
      if (again) why.replaceChildren(...intro.map(n => n.cloneNode(true)));
      else tell('There they all are', 'If an email makes you hurry, stop. Then go to the company’s own website yourself.');
    });
  }

  /* Web apps: one bike repair seen by the customer, the mechanic and the owner. All invented, nothing is sent */
  const desk = $('.wk-app');
  if (desk) {
    const view = $('.wk-view', desk),
      who = $$('.wk-who button', desk),
      list = $('.wk-log ul', desk),
      next = $('.wk-next', desk);
    let me = 'priya', stage = 0, job = 'Squeaky brakes';
    const did = ['', 'Sent Priya a confirmation and put her bike on Dan’s list.', 'Showed Priya that work has started.', 'Told Priya her bike is ready.', 'Filed the job and finished Lena’s daily report.'];
    const news = [[], ['dan', 'lena'], ['priya', 'lena'], ['priya', 'lena'], ['dan', 'lena']];
    // The line that tells the visitor what to do next
    const hint = () => [
      'You’re Priya. Tell the shop what’s wrong.',
      me === 'dan' ? 'You’re Dan. Start on Priya’s bike.' : 'It’s booked. Now be Dan, the mechanic.',
      me === 'dan' ? 'Tap “Finished” when the bike’s done.' : 'Work has started. Be Dan again to finish it.',
      me === 'priya' ? 'It’s ready. Go and pick it up.' : 'All fixed. Be Priya again.',
      me === 'lena' ? 'The day added itself up, and nobody typed anything twice.' : 'Now be Lena. See how her day looks.'][stage];
    const screens = {
      priya: () => stage === 0
        ? `<h4>What’s wrong with your bike?</h4><div class="wk-pick">${['Squeaky brakes', 'Flat tire', 'Full service'].map(t => `<label><input type="radio" name="wk-job" value="${t}"${t === job ? ' checked' : ''}>${t}</label>`).join('')}</div><button type="button" class="wk-do">Book it</button>`
        : `<h4>${['', 'Thanks, Priya', 'Dan’s on it', 'Your bike’s ready', 'Enjoy the ride'][stage]}</h4><ol class="wk-track">${['Checked in', 'Being fixed', 'Ready for pickup'].map((t, i) => `<li${i < stage ? ' class="past"' : ''}>${t}</li>`).join('')}</ol>${stage === 3 ? '<button type="button" class="wk-do">I’ve picked it up</button>' : `<p>${['', 'We’ll let you know as soon as Dan starts.', 'No need to call. This page updates itself.', '', 'Bike picked up. See you next time.'][stage]}</p>`}`,
      dan: () => `<h4>Today’s jobs</h4><ul class="wk-jobs">${stage ? `<li class="hers"><span><b>Priya, blue bike</b><small>${job}</small></span>${stage < 3 ? `<button type="button" class="wk-do">${stage === 1 ? 'Start' : 'Finished'}</button>` : `<em>${stage === 3 ? 'Ready' : 'Picked up'}</em>`}</li>` : ''}<li><span><b>Mr. Okafor, red bike</b><small>Flat tire</small></span><em>Ready</em></li><li><span><b>Tom, folding bike</b><small>New gears</small></span><em>Waiting for parts</em></li></ul>`,
      lena: () => {
        const n = [1 + (stage === 1), +(stage === 2), 1 + (stage === 3)],
          fixed = 4 + (stage >= 3),
          hot = stage && stage < 4 ? stage - 1 : -1;
        return `<h4>The shop today</h4><div class="wk-sums">${['Waiting', 'Being fixed', 'Ready'].map((t, i) => `<div${i === hot ? ' class="hot"' : ''}><b>${n[i]}</b><span>${t}</span></div>`).join('')}</div><h5>Bikes fixed this week</h5><div class="wk-week">${[['Mon', 6], ['Tue', 4], ['Wed', 7], ['Thu', 5], ['Today', fixed]].map(([d, v]) => `<div>${v}<i style="height:${v * 12}px"></i>${d}</div>`).join('')}</div>`;
      }
    };
    // Shows the app as the chosen person sees it
    const show = () => {
      who.forEach(b => {
        const on = b.dataset.who === me;
        b.setAttribute('aria-pressed', on);
        if (on) b.classList.remove('wk-new');
      });
      view.innerHTML = screens[me]();
      next.textContent = hint();
    };
    // Lists what the app has done by itself so far
    const logged = () => {
      list.replaceChildren(...(stage ? did.slice(1, stage + 1) : ['Nothing yet. Book the repair.']).map(t => Object.assign(document.createElement('li'), { textContent: t, className: stage ? '' : 'none' })));
      $('.again', desk)?.remove();
      if (stage === 4) {
        const b = Object.assign(document.createElement('button'), { type: 'button', className: 'again', textContent: 'Start again' });
        b.onclick = () => {
          stage = 0;
          me = 'priya';
          job = 'Squeaky brakes';
          who.forEach(x => x.classList.remove('wk-new'));
          logged();
          show();
        };
        $('.wk-log', desk).append(b);
      }
    };
    who.forEach(b => b.addEventListener('click', () => {
      me = b.dataset.who;
      show();
    }));
    view.addEventListener('change', e => { job = e.target.value; });
    view.addEventListener('click', e => {
      if (!e.target.closest('.wk-do')) return;
      stage++;
      who.forEach(b => { if (news[stage].includes(b.dataset.who)) b.classList.add('wk-new'); });
      logged();
      show();
      view.focus({ preventScroll: true });
    });
    logged();
    show();
  }

  /* Support and care: twelve months of two identical websites, one left alone and one looked after. All invented */
  const year = $('.ca-year');
  if (year) {
    const drag = $('#ca-range'),
      play = $('.ca-play'),
      ticks = $$('.ca-ticks span'),
      alone = $('.alone', year),
      cared = $('.cared', year);
    const months = [
      ['January', 'Launch day. Everything works.', 'Launch day. Everything works.'],
      ['February', 'Still looks fine. Nobody’s checked.', 'Software updated, and a fresh copy saved.'],
      ['March', 'The shop opens longer now. The website doesn’t say so.', 'You told us the new hours, so we changed them.'],
      ['April', 'An update is waiting. And waiting.', 'Update installed, then every page checked.'],
      ['May', 'The main picture has vanished.', 'A picture broke. We put it back.'],
      ['June', 'Somebody finally adds the summer sale.', 'Summer sale added, ready for the first day.'],
      ['July', 'The inquiry button stops working. Nobody knows.', 'We tested the inquiry button. It works.'],
      ['August', 'The sale is over. The banner isn’t.', 'Sale over, banner down.'],
      ['September', 'Visitors now see a security warning.', 'Security certificate renewed in good time.'],
      ['October', 'Fewer people get in touch. It’s hard to say why.', 'We found a slow page and made it faster.'],
      ['November', 'Somebody got in. Strange ads appear.', 'Logins checked. An old one turned off.'],
      ['December', 'And then, one morning, it’s gone.', 'A year old, and better than the day it launched.']];
    // Shows both websites as they are in the chosen month
    const set = () => {
      const m = +drag.value, on = (el, name, yes) => el.classList.toggle(name, yes);
      $('.ca-month').textContent = months[m][0];
      drag.setAttribute('aria-valuetext', `${months[m][0]}. Left alone: ${months[m][1]} Cared for: ${months[m][2]}`);
      ticks.forEach((t, i) => t.classList.toggle('now', i === m));
      drag.style.setProperty('--at', `${m / 11 * 100}%`);
      $('.ca-say', alone).textContent = months[m][1];
      $('.ca-say', cared).textContent = months[m][2];
      alone.style.setProperty('--w', (m / 11).toFixed(2));
      on(alone, 'oldhours', m >= 2);
      on(alone, 'nopic', m >= 4);
      on(alone, 'sale', m >= 5);
      on(alone, 'stuck', m >= 6);
      on(alone, 'late', m >= 7);
      on(alone, 'unsafe', m >= 8);
      on(alone, 'hacked', m === 10);
      on(alone, 'gone', m === 11);
      $('.ca-ask', alone).textContent = m >= 6 ? 'Message not sent' : 'Ask us about a plant';
      on(cared, 'sale', m === 5 || m === 6);
      $('.ca-hours', cared).textContent = m >= 2 ? 'Open 8 to 6' : 'Open 9 to 5';
    };
    let timer = 0;
    // Stops the year from playing
    const stop = () => {
      clearInterval(timer);
      timer = 0;
      play.textContent = +drag.value === 11 ? 'Play it again' : 'Play the year';
    };
    drag.addEventListener('input', () => {
      stop();
      set();
    });
    play.addEventListener('click', () => {
      if (timer) return stop();
      if (+drag.value === 11) {
        drag.value = 0;
        set();
      }
      play.textContent = 'Pause';
      timer = setInterval(() => {
        drag.value = +drag.value + 1;
        set();
        if (+drag.value === 11) stop();
      }, 2200);
    });
    set();
  }
}
