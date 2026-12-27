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
}
