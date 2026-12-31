/* Checks and sends the enquiry forms: the one on the home page (main.js) and the one on contact.html (contact.js).
   Where enquiries go is set in config.js. With no email and no form service there yet, the forms
   open WhatsApp with the message written out, the way the chat does. */
window.ENQUIRY = (() => {
  const site = window.SITE || {};
  // Rules for each box in the forms, with the words shown when something is missing
  const need = text => v => v ? '' : text;
  const rules = {
    name: need('Please add your name.'),
    first: need('Please add your first name.'),
    last: need('Please add your last name.'),
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Please add an email we can reply to, like name@example.com.',
    phone: v => /^[\d\s+().-]+$/.test(v) && /^\d{7,15}$/.test(v.replace(/\D/g, '')) ? '' : 'Please add your mobile number, with its area or country code.',
    type: need('Please choose what you need.'),
    message: need('Tell us a little about what you need.'),
    agree: need('Please check this box so we can reply to you.')
  };
  // Shows or clears the message under a box
  const showError = (input, text) => {
    const out = document.getElementById(input.id + '-e');
    out.textContent = text;
    input.setAttribute('aria-invalid', !!text);
    if (text) input.setAttribute('aria-describedby', out.id); else input.removeAttribute('aria-describedby');
  };
  // The visitor's copy: by email link they are copied in; a form service sends it when copyToVisitor is on
  const copies = site.formEndpoint ? !!site.copyToVisitor : !!site.email;
  const saved = site.whatsapp || '';
  const number = /[a-z]/i.test(saved) ? [...atob(saved)].reverse().join('') : saved.replace(/\D/g, '');
  const viaWhatsApp = !site.formEndpoint && !site.email && !!number;

  // Connects one form: checks it, sends it, and says how it went
  const wire = (form, sent = () => { }) => {
    const $ = s => form.querySelector(s);
    const status = $('.status'), send = $('[type=submit]'), note = $('.copy-note');
    if (viaWhatsApp) {
      send.textContent = 'Continue on WhatsApp';
      note.textContent = 'WhatsApp opens with your message written out. Press send there to finish.';
    }
    const label = send.textContent;
    const ids = Object.keys(rules).filter(id => $('#' + id));
    // The line under the send button
    const say = (text, bad = false) => {
      status.textContent = text;
      status.classList.toggle('bad', bad);
    };
    // Checks one box
    const check = id => {
      const el = $('#' + id), msg = rules[id](el.type === 'checkbox' ? el.checked : el.value.trim());
      showError(el, msg);
      return !msg;
    };
    note.hidden = !copies && !viaWhatsApp;
    ids.forEach(id => $('#' + id).addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') check(id); }));

    form.addEventListener('submit', async e => {
      e.preventDefault();
      say('');
      const wrong = ids.filter(id => !check(id)).sort((a, b) => $('#' + a).compareDocumentPosition($('#' + b)) & 4 ? -1 : 1);
      if (wrong.length) {
        $('#' + wrong[0]).focus();
        return;
      }
      const data = new FormData(form);
      if (data.get('_gotcha')) return;
      if (data.has('first')) {
        data.set('name', data.get('first').trim() + ' ' + data.get('last').trim());
        data.delete('first');
        data.delete('last');
      }
      const visitor = data.get('email').trim(), subject = 'Website inquiry: ' + data.get('type');

      if (site.formEndpoint) {
        data.set('_subject', subject);
        send.disabled = true;
        send.textContent = 'Sending…';
        try {
          const res = await fetch(site.formEndpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
          if (!res.ok) throw new Error(res.status);
          form.reset();
          sent();
          say('Thanks, your inquiry has been sent.' + (copies ? ` We’re emailing a copy to ${visitor}.` : ' We’ll be in touch soon.'));
        } catch {
          say('That didn’t send. Your message is still here, so please try again' + (site.email ? ' or email ' + site.email : '') + '.', true);
        }
        send.disabled = false;
        send.textContent = label;
      } else if (site.email || viaWhatsApp) {
        const line = (title, key) => data.get(key) ? `${title}: ${data.get(key)}\n` : '';
        const need = viaWhatsApp ? line('I need', 'type') : '';
        const body = need + line('Name', 'name') + line('Email', 'email') + line('Mobile number', 'phone') + line('Business', 'business') + line('Website', 'website') + line('Heard about us from', 'source') + '\n' + data.get('message');
        if (viaWhatsApp) {
          window.open(`https://wa.me/${number}?text=${encodeURIComponent('Hello Digital Techware.\n' + body)}`, '_blank', 'noopener');
          say('WhatsApp should now be open with your message ready. Press send there to finish. If nothing opened, press the button again.');
          return;
        }
        location.href = `mailto:${site.email}?cc=${encodeURIComponent(visitor)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        say('Your email app should now be open with the message ready and a copy addressed to you. Press send there to finish. If nothing opened, write to ' + site.email + '.');
      } else {
        say('This form isn’t connected yet, so nothing was sent. Site owner: add an email address in js/config.js.', true);
      }
    });
  };
  return { rules, showError, wire };
})();
