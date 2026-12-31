/* Chat assistant on every page. It asks two quick questions, then opens WhatsApp with the
   visitor's answers written out. Nothing leaves the page until they press the WhatsApp button.
   The number is `whatsapp` in js/config.js; without one, the chat does not appear. */
{
  const saved = (window.SITE || {}).whatsapp || '';
  const number = /[a-z]/i.test(saved) ? [...atob(saved)].reverse().join('') : saved.replace(/\D/g, '');
  const NEEDS = ['A new website', 'A redesign', 'An online store', 'A mobile app', 'A custom CRM', 'UI/UX design', 'Cybersecurity', 'Support and care', 'Something else'];
  const WHEN = ['As soon as possible', 'In the next few months', 'Just exploring'];
  const WA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500a9.500 9.500 0 0 0-8.100 14.450L2.600 21.400l4.600-1.250A9.500 9.500 0 1 0 12 2.500z"/><path d="M8.700 7.700c-.9.500-1.200 1.500-.8 2.700.9 2.600 2.900 4.600 5.600 5.500 1.200.4 2.200 0 2.700-.9l-2-1.500-1 .8c-1.500-.7-2.300-1.500-3-3l.8-1z"/></svg>';
  // The chat button's picture: replace images/chat-icon.png?c=5 to change it
  const ICON = '<img src="images/chat-icon.png?c=5" width="192" height="192" alt="">';
  if (number) {
    const make = (tag, cls, text) => {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (text) el.textContent = text;
      return el;
    };
    const open = make('button', 'chat-open'), box = make('section', 'chat');
    open.type = 'button';
    open.setAttribute('aria-expanded', 'false');
    open.setAttribute('aria-controls', 'chat');
    open.setAttribute('aria-label', 'Chat with us');
    open.innerHTML = ICON;
    box.id = 'chat';
    box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Chat with Digital Techware');
    box.innerHTML = `<div class="chat-top"><img src="images/icon.png?c=3" width="40" height="40" alt=""><p><strong>Digital Techware</strong>Automated assistant</p><button type="button" class="chat-shut" aria-label="Close chat"></button></div>
      <div class="chat-log" role="log" aria-live="polite"></div>
      <form class="chat-form"><label class="chat-label" for="chat-text">Your message</label><input id="chat-text" autocomplete="off" maxlength="600" placeholder="Type a message"><button type="submit" aria-label="Add message"></button></form>`;
    document.body.append(box, open);
    const log = box.querySelector('.chat-log'), form = box.querySelector('form'), input = box.querySelector('input');
    const said = { need: '', when: '', notes: [] };
    let started = false, step = '';

    const down = () => { log.scrollTop = log.scrollHeight; };
    // Adds a line to the chat. me = true for the visitor
    const say = (text, me) => {
      log.append(make('p', me ? 'me' : 'bot', text));
      down();
    };
    const clear = () => log.querySelectorAll('.picks, .wa-go').forEach(el => el.remove());
    // Shows answers to choose from
    const pick = (list, done) => {
      const row = make('div', 'picks');
      list.forEach(text => {
        const b = make('button', '', text);
        b.type = 'button';
        b.addEventListener('click', () => {
          clear();
          say(text, true);
          done(text);
          input.focus({ preventScroll: true });
        });
        row.append(b);
      });
      log.append(row);
      down();
    };
    // Writes the WhatsApp message and shows the button that opens it
    const link = () => {
      const lines = ['Hello Digital Techware.'];
      if (said.need) lines.push('I need: ' + said.need);
      if (said.when) lines.push('When: ' + said.when);
      if (said.notes.length) lines.push('', ...said.notes);
      // A button, not a link, so pointing at it does not show the number
      const a = make('button', 'wa-go');
      a.type = 'button';
      a.addEventListener('click', () => window.open(`https://wa.me/${number}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener'));
      a.innerHTML = WA + '<span>Continue on WhatsApp</span>';
      log.append(a);
      down();
    };
    // Second question
    const askWhen = () => {
      step = 'when';
      say('When would you like to start?');
      pick(WHEN, w => {
        said.when = w;
        finish();
      });
    };
    // Last step: the message is ready
    const finish = () => {
      step = 'done';
      say('Thanks. Your message is ready. Open WhatsApp and press send, and one of our team will reply there. You can add more details below first.');
      link();
    };
    // First question. Change the welcome words here
    const start = () => {
      started = true;
      step = 'need';
      say('Hi, welcome to Digital Techware. What can we help you with?');
      pick(NEEDS, n => {
        said.need = n;
        askWhen();
      });
    };

    form.addEventListener('submit', e => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      clear();
      say(text, true);
      said.notes.push(text);
      if (step === 'need') askWhen();
      else if (step === 'when') finish();
      else {
        say('Added to your message.');
        link();
      }
    });
    // Opens or closes the chat window
    const toggle = on => {
      box.hidden = !on;
      open.setAttribute('aria-expanded', on);
      document.body.classList.toggle('chatting', on);
      if (on) {
        if (!started) start();
        if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true }); else box.querySelector('.chat-shut').focus({ preventScroll: true });
      }
      else open.focus({ preventScroll: true });
    };
    open.addEventListener('click', () => toggle(box.hidden));
    // Any link marked data-chat opens the chat (the footer button on the home and contact pages)
    document.querySelectorAll('[data-chat]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      toggle(true);
    }));
    // The box in the footer: what the visitor types becomes their first chat message
    const ask = document.querySelector('.f-ask');
    if (ask) {
      ask.hidden = false;
      ask.addEventListener('submit', e => {
        e.preventDefault();
        const field = ask.querySelector('input'), text = field.value.trim();
        toggle(true);
        if (text) {
          field.value = '';
          input.value = text;
          form.requestSubmit();
        }
      });
    }
    box.querySelector('.chat-shut').addEventListener('click', () => toggle(false));
    box.addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });
  }
}
