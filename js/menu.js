/* Every page: header, menu, drop-down, scroll reveals */
{
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  $('#year').textContent = Math.max(2027, new Date().getFullYear());  // 2027, then moves on by itself each year

  /* Header and mobile menu */
  const top = $('.top'), nav = $('#nav'), burger = $('#burger'), dock = $('#dock');
  // Opens or closes the phone menu
  const menu = open => {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    if (!open) $$('.has-sub', nav).forEach(box => box.classList.remove('open'));
  };
  // Phones and tablets show each link as an icon with a short label. Desktop keeps the full words. [part of the address, label, icon]
  const icons = [
    ['#solutions', 'Solutions', '<rect x="4" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.500"/>'],
    ['#checkup', 'Checkup', '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L20.500 20.500M7.800 10.700l2 2 3.500-3.700"/>'],
    ['#work', 'Style', '<path d="M4 20l1-4.500L16.500 4a2.100 2.100 0 0 1 3 0l.5.500a2.100 2.100 0 0 1 0 3L8.500 19zM14.500 6l3.500 3.500"/>'],
    ['about.html', 'Story', '<path d="M12 6.500C10 5 7 4.500 3.500 5v13.500c3.500-.5 6.500 0 8.500 1.500 2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500zM12 6.500V20"/>'],
    ['statement.html', 'Statement', '<path d="M4 10v4h3.500L15 18.500v-13L7.500 10zM18.500 9a4.500 4.500 0 0 1 0 6"/>'],
    ['#packages', 'Packages', '<path d="M12 3.500l8 4v9l-8 4-8-4v-9zM4 7.500l8 4 8-4M12 11.500v9"/>'],
    ['#faq', 'FAQ', '<circle cx="12" cy="12" r="8.500"/><path d="M9.500 9.700a2.500 2.500 0 1 1 3.700 2.200c-.8.500-1.200 1-1.200 1.800M12 16.500h.01"/>'],
    ['contact.html', 'Contact', '<rect x="3.500" y="5.500" width="17" height="13" rx="2.500"/><path d="M4.500 7.500l7.500 5.500 7.500-5.500"/>'],
    ['#contact', 'Quote', '<path d="M6 3.500h8l4 4v13H6zM14 3.500v4h4M9 12h6M9 16h4"/>']
  ];
  $$('a', nav).forEach(a => {
    const found = icons.find(([part]) => a.getAttribute('href').endsWith(part));
    if (!found) return;
    const words = a.textContent;
    a.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${found[2]}</svg><span class="short" aria-hidden="true">${found[1]}</span><span class="full">${words}</span>`;
  });
  burger.addEventListener('click', () => menu(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      menu(false);
      burger.focus();
    }
  });
  document.addEventListener('click', e => { if (!top.contains(e.target)) menu(false); });

  /* Light on the rim of the glass bar, near the cursor */
  top.addEventListener('pointermove', e => {
    top.style.setProperty('--lx', e.clientX - Math.max(8, innerWidth * .02) + 'px');
    top.style.setProperty('--ly', e.clientY - 7 + 'px');
  });
  top.addEventListener('pointerleave', () => top.style.removeProperty('--lx'));

  /* Menu highlight that glides between links */
  const glider = document.createElement('span');
  glider.className = 'glider';
  nav.prepend(glider);
  // Moves the highlight to link a
  const glide = a => {
    const box = nav.getBoundingClientRect(), at = a.getBoundingClientRect();
    glider.style.setProperty('--x', at.left - box.left - nav.clientLeft + 'px');
    glider.style.setProperty('--y', at.top - box.top - nav.clientTop + 'px');
    glider.style.setProperty('--w', a.offsetWidth + 'px');
    glider.style.setProperty('--h', a.offsetHeight + 'px');
    glider.offsetWidth; // place it before fading in, so it doesn't fly in from the edge
    nav.classList.add('gliding');
  };
  // Takes the highlight away, unless a link is selected with the keyboard
  const unglide = () => {
    const kept = $('a:not(.btn):focus-visible', nav);
    if (kept) glide(kept); else nav.classList.remove('gliding');
  };
  $$('a:not(.btn)', nav).filter(a => !a.closest('.sub')).forEach(a => {
    a.addEventListener('pointerenter', () => glide(a));
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) glide(a); });
    a.addEventListener('blur', () => { if (!nav.matches(':hover')) nav.classList.remove('gliding'); });
  });
  nav.addEventListener('pointerleave', unglide);
  $('.btn', nav).addEventListener('pointerenter', unglide);

  /* Drop-down under "Our style": opens on hover or keyboard focus in the CSS. Here: Escape closes it,
     and on touch screens and in the phone menu the first tap opens it and the second follows the link */
  $$('.has-sub', nav).forEach(box => {
    const link = $('a', box);
    let touch = false;
    box.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        box.classList.add('shut');
        link.focus();
      }
    });
    box.addEventListener('focusout', e => { if (!box.contains(e.relatedTarget)) box.classList.remove('shut'); });
    box.addEventListener('pointerenter', () => {
      box.classList.remove('shut');
      glide(link);
    });
    box.addEventListener('pointerleave', () => box.classList.remove('shut'));
    link.addEventListener('pointerdown', e => { touch = e.pointerType === 'touch'; });
    link.addEventListener('click', e => {
      if ((touch || innerWidth <= 960) && !box.classList.contains('open')) {
        e.preventDefault();
        e.stopPropagation();
        box.classList.add('open');
      }
      else box.classList.remove('open');
    });
    document.addEventListener('pointerdown', e => { if (!box.contains(e.target)) box.classList.remove('open'); });
    $$('.sub a', box).forEach(a => a.addEventListener('click', () => {
      box.classList.remove('open');
      a.blur();
    }));
  });

  /* Sticky header colour, and the phone "Get a quote" bar between hero and form */
  // The glass is dark over the banner, over a whole [data-dark] page and over the dark sections, so the menu stays readable
  const contact = $('#contact, footer'),
    darkEnd = $('.hero, [data-dark]'),
    darkParts = $$('.offer, .digital, .checkup, .work, .packages, .contact, .sv-show, .sv-cta, footer');
  // Runs on every scroll: picks the light or dark header
  const onScroll = () => {
    top.classList.toggle('stuck', scrollY > 20);
    const overDark = darkParts.some(el => {
      if (el.matches('.digital:not(.night)')) return false;
      const box = el.getBoundingClientRect();
      return box.top < 40 && box.bottom > 40;
    });
    top.classList.toggle('light', (darkEnd.getBoundingClientRect().bottom <= 40 || darkEnd.classList.contains('pale')) && !overDark);   // .pale: the white banner slide
    dock.classList.toggle('show', scrollY > innerHeight * .8 && contact.getBoundingClientRect().top > innerHeight * .8);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Reveal on scroll: only hides what is still below the screen */
  if (!calm && 'IntersectionObserver' in window) {
    const seen = new IntersectionObserver(list => list.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.remove('wait');
        seen.unobserve(e.target);
      }
    }), { rootMargin: '0px 0px -8% 0px' });
    $$('.up').forEach(el => {
      if (el.getBoundingClientRect().top > innerHeight) {
        el.classList.add('wait');
        seen.observe(el);
      }
    });
  }
}

/* "Scroll up" button: appears at the bottom left only while the visitor scrolls down */
{
  const up = document.createElement('button');
  up.type = 'button';
  up.className = 'to-top';
  up.setAttribute('aria-label', 'Scroll up to the top');
  up.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5.500 11.500L12 5l6.500 6.500"/></svg><span>Scroll up</span>';
  up.addEventListener('click', () => {
    scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    document.querySelector('.top a')?.focus({ preventScroll: true });   // keyboard users continue from the top too
  });
  document.body.append(up);
  // Shows while scrolling down, goes when scrolling back up or after a short rest. It stays at the very bottom of the page.
  let last = scrollY, rest;
  const hide = () => {
    if (!up.matches(':hover, :focus-visible')) up.classList.remove('show'); else rest = setTimeout(hide, 1500);
  };
  addEventListener('scroll', () => {
    const y = scrollY,
      down = y > last + 2,
      back = y < last - 2,
      end = innerHeight + y > document.documentElement.scrollHeight - 40;
    if (Math.abs(y - last) > 2) last = y;
    if (y < 200 || back) {
      clearTimeout(rest);
      up.classList.remove('show');
    }
    else if (down) {
      clearTimeout(rest);
      up.classList.add('show');
      if (!end) rest = setTimeout(hide, 2500);
    }
  }, { passive: true });

  /* JELLY BUTTONS: each button is a spring that squashes when pressed and wobbles back. Still for visitors who prefer reduced motion. */
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const JELLY = '.btn, .wa-go, .chat-open, .picks button';   // every button that squashes
    const springs = new WeakMap();
    // Squashes button b toward goal, then lets it spring back
    const jelly = (b, goal) => {
      let s = springs.get(b);
      if (!s) springs.set(b, s = { y: 1, v: 0, id: 0 });
      s.goal = goal;
      if (s.id) return;
      const wide = b.offsetWidth || 1;
      const step = () => {
        s.v = (s.v + (s.goal - s.y) * .2) * .84;
        s.y += s.v;
        if (Math.abs(s.v) + Math.abs(s.goal - s.y) < .002) {
          s.id = 0;
          s.y = s.goal;
          s.v = 0;
          if (s.goal === 1) {
            b.style.transform = '';
            return;
          }
        }
        else s.id = requestAnimationFrame(step);
        const flat = 1 - s.y;   // wide buttons spread less, so they never push past the screen
        b.style.transform = `translateY(${(flat * b.offsetHeight * .35).toFixed(2)}px) scale(${(1 + flat * Math.min(.55, 80 / wide)).toFixed(4)}, ${s.y.toFixed(4)})`;
      };
      s.id = requestAnimationFrame(step);
    };
    // Listens for presses on every button
    const on = (type, goal) => document.addEventListener(type, e => {
      const b = e.target.closest?.(JELLY);
      if (!b || b.disabled) return;
      if ((type === 'pointerover' || type === 'pointerout') && (e.pointerType === 'touch' || b.contains(e.relatedTarget))) return;
      // A quick tap on a phone still shows the whole squash before it springs back
      const s = springs.get(b), since = s ? performance.now() - (s.down || 0) : 999;
      if (type === 'pointerdown') {
        jelly(b, goal);
        springs.get(b).down = performance.now();
      }
      else if (goal === 1 && since < 110) setTimeout(() => jelly(b, 1), 110 - since);
      else jelly(b, goal);
    });
    on('pointerover', 1.06);
    on('pointerdown', .72);
    on('pointerup', 1);
    on('pointercancel', 1);
    on('pointerout', 1);
    // A press that slides off the button before letting go still springs back
    addEventListener('pointerup', e => !e.target.closest?.(JELLY) && document.querySelectorAll(`:is(${JELLY})[style*="scale"]`).forEach(b => jelly(b, 1)));
  }
}
