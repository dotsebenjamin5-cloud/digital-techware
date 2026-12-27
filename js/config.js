/* Digital Techware contact settings. This is the only file you need to edit
   to connect the enquiry form. Anything left as "" stays hidden on the site. */
window.SITE = {
  // Where enquiries go. Shown publicly on the page.
  // With only this set, the form opens the visitor's email app with the message filled in.
  email: "",

  // Email addresses in the footer. Shown publicly. Leave one as "" to hide it on the live site.
  emails: { info: "", support: "", tech: "" },

  // Optional: a form service address (for example from Formspree), so enquiries
  // are sent straight from the page without opening an email app.
  // Formspree works as it is. For another service, add its address to connect-src in the
  // Content-Security-Policy line near the top of index.html.
  formEndpoint: "",

  // Set to true only after the form service is switched on to email visitors a copy of their enquiry
  // (Formspree calls this Auto Response). The page then tells visitors that a copy is on its way.
  copyToVisitor: false,

  // Optional: shown as a tap-to-call link. Include the country code.
  phone: "",

  // WhatsApp number for the chat assistant and the contact section: digits only with country code, no + or spaces.
  // It is scrambled so the number cannot be read here. To change it, type the new number in digits with the country code.
  whatsapp: "MjIwNjAxODA2MzE="
};
