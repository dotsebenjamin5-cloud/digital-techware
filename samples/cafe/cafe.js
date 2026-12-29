/* Tansy Row (sample): the day's oven list, the menu, the kept loaf, the hours. The page reads without this file. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const HOURS = { 0: [8, 14], 2: [7, 15], 3: [7, 15], 4: [7, 15], 5: [7, 15], 6: [7, 16] };
  const S = ['7:00', 'Row sourdough', 'Wheat, rye, sea salt'], R = ['7:30', 'Floury rolls', 'Soft white, by the half dozen'];
  const RYE = ['8:15', 'Seeded rye', 'Sunflower, flax, treacle'], K = ['9:00', 'Cardamom knots', 'Butter, sugar, a lot of cardamom'];
  const BAKE = {
    2: [S, R, ['8:15', 'Oat and honey', 'Soft, for toast'], K],
    3: [S, R, RYE, ['9:30', 'Lemon loaf', 'Sharp, with a sugar crust']],
    4: [S, R, ['8:15', 'Walnut sourdough', 'Good with cheese'], K],
    5: [S, R, RYE, ['10:00', 'Apple cake', 'Until it’s gone']],
    6: [S, R, ['8:30', 'Rosemary flatbread', 'Olive oil, flaky salt'], K, ['10:00', 'Apple cake', 'Until it’s gone']],
    0: [['8:00', 'Row sourdough', 'Wheat, rye, sea salt'], ['8:30', 'Almond croissants', 'Twice baked, Sundays only'], K]
  };
  const now = new Date(), today = now.getDay(), hour = now.getHours() + now.getMinutes() / 60;
  const clock = (h) => (h > 12 ? h - 12 : h);

  const open = $('[data-open]'), span = HOURS[today];
  let next = (today + 1) % 7; if (!HOURS[next]) next = (next + 1) % 7;
  open.textContent = span && hour < span[0] ? `Open today from ${span[0]} to ${clock(span[1])}`
    : span && hour < span[1] ? `Open now, until ${clock(span[1])}`
    : `Closed now. Open ${NAMES[next]} from ${HOURS[next][0]}`;
  $$('[data-hours]').forEach((r) => r.classList.toggle('now', r.dataset.hours.split(',').includes(String(today))));

  const days = $$('.days button'), body = $('[data-ledger]');
  const show = (d) => {
    days.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.day === d)));
    $('[data-dayname]').textContent = d === today ? 'today' : 'on ' + NAMES[d];
    body.replaceChildren(...BAKE[d].map(([t, name, what]) => {
      const tr = document.createElement('tr'), a = document.createElement('td'), b = document.createElement('th'), c = document.createElement('td');
      a.className = 'time'; a.textContent = t; b.scope = 'row'; b.textContent = name; c.textContent = what; tr.append(a, b, c); return tr;
    }));
  };
  days.forEach((b) => b.addEventListener('click', () => show(+b.dataset.day)));
  show(HOURS[today] ? today : 2);

  const tabs = $$('[role="tab"]');
  const pick = (t, focus) => {
    tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
    const key = t.id.slice(2); $$('[data-pic]').forEach((i) => { i.hidden = i.dataset.pic !== key; });
    if (focus) t.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (e) => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); pick(tabs[(i + k + tabs.length) % tabs.length], true); } });
  });

  const form = $('form.keep__in'), help = $('#keep-help'), name = $('#name');
  const sum = () => {
    const l = $('input[name="loaf"]:checked'), n = +$('input[name="n"]:checked').value, w = $('input[name="when"]:checked').value;
    $('[data-sum]').textContent = `${['One', 'Two', 'Three'][n - 1]} ${n > 1 ? l.dataset.many : l.value},`;
    $('[data-when]').textContent = 'kept until ' + w;
    help.textContent = '';
  };
  form.addEventListener('change', (e) => { if (e.target !== name) sum(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const who = name.value.trim(); name.toggleAttribute('aria-invalid', !who);
    if (!who) { help.textContent = 'Add a name so we know whose bag it is.'; name.focus(); return; }
    help.textContent = `Thanks, ${who}. Nothing was sent, because this is a sample. On a real site, the bakers would have your order now.`;
  });
})();
