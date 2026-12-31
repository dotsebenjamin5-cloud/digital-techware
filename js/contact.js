/* Contact page: contact rows, the choice carried in the link, and the form */
{
  const site = window.SITE || {}, $ = s => document.querySelector(s);
  const email = site.email || (site.emails || {}).info, row = $('#reach-email');
  if (email) {
    const a = document.createElement('a');
    a.href = 'mailto:' + email;
    a.textContent = email;
    row.querySelector('span').replaceChildren(a);
    row.hidden = false;
  } else if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) row.hidden = false;   // a reminder for the site owner, never shown on the live site
  if (site.phone) {                       // the number shown to visitors; the chat uses a different one
    const a = document.createElement('a');
    a.href = 'tel:' + site.phone.replace(/[^\d+]/g, '');
    a.textContent = site.phone;
    $('#reach-phone span').replaceChildren(a);
    $('#reach-phone').hidden = false;
  }
  if (site.whatsapp) {                    // opens the chat window, so the number is not shown
    $('#reach-chat').hidden = false;
    $('#reach-chat button').addEventListener('click', () => { if ($('#chat')?.hidden) $('.chat-open').click(); });
  }
  const type = $('#type'), need = new URLSearchParams(location.search).get('need');
  if ([...type.options].some(o => o.value === need)) type.value = need;
  ENQUIRY.wire($('#reach-form'));
}
