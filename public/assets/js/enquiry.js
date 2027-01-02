const dialog = document.querySelector('#enquiry-dialog');
const inline = dialog.open;
const form = document.querySelector('#growth-enquiry');
const submit = form.querySelector('button[type="submit"]');
const status = document.querySelector('#enquiry-status');
const summary = document.querySelector('#contact-summary');
const booking = document.querySelector('#booking-stage');
const { website, service } = form.elements;
let widget, token, sending = false;

// Use the same connected form and Turnstile iframe in both display modes.
let started = false;
let opener;
function startEnquiry() {
  if (started) return;
  started = true;
  form.hidden = false;
  loadCheck().catch(unavailable);
}

if (inline) startEnquiry();
if (typeof dialog.showModal === 'function') {
  for (const link of document.querySelectorAll('a[href="/#contact"]')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.setAttribute('aria-controls', dialog.id);
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
      event.preventDefault();
      opener = link;
      // An inline, non-modal dialog must close before entering the top layer.
      if (dialog.open) dialog.close();
      dialog.showModal();
      startEnquiry();
      dialog.scrollTop = 0;
      if (!form.hidden && !sending) form.elements.name.focus({ preventScroll: true });
    });
  }
  function dismiss() {
    dialog.close();
    if (inline) dialog.open = true;
    const returnTarget = opener?.getClientRects().length ? opener : document.querySelector('.global-toggle');
    returnTarget?.focus({ preventScroll: true });
  }
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    dismiss();
  });
  dialog.querySelector('.enquiry-close').addEventListener('click', dismiss);
  dialog.addEventListener('click', event => {
    if (event.target !== dialog || !dialog.matches(':modal')) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dismiss();
  });
}

function updateSummary() {
  if (!summary) return;
  document.querySelector('#summary-website').textContent = website.value ? 'Website: ' + website.value : '';
  document.querySelector('#summary-service').textContent = service.value ? 'Support: ' + service.value : '';
  summary.hidden = !(website.value || service.value);
}
form.addEventListener('input', updateSummary);
document.querySelectorAll('.pricing-button').forEach((link, i) => {
  link.addEventListener('click', () => {
    service.selectedIndex = i + 1;
    updateSummary();
  });
});

function setToken(value) {
  token = value;
  submit.disabled = sending || !token;
}
function unavailable() {
  setToken('');
  status.textContent = 'The spam check is unavailable. Reload the page or email me using the link below.';
}

async function loadCheck() {
  const config = await fetch(form.action);
  if (config.status === 503) {
    form.hidden = true;
    document.querySelector('#contact-step').textContent = 'Arrange a consultation';
    document.querySelector('.contact-progress').hidden = true;
    document.querySelector('#enquiry-fallback').hidden = false;
    return;
  }
  if (!config.ok) return unavailable();
  const { sitekey } = await config.json();
  const script = document.createElement('script');
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  script.onerror = unavailable;
  script.onload = () => {
    try {
      widget = window.turnstile.render('#spam-check', {
        sitekey, action: 'enquiry', size: 'compact', theme: 'light',
        appearance: inline ? 'interaction-only' : 'always',
        callback(value) {
          setToken(value);
          if (status.textContent === 'Loading the spam check…') status.textContent = '';
        },
        'expired-callback': () => {
          setToken('');
          if (!sending) window.turnstile.reset(widget);
        },
        'error-callback': unavailable,
      });
    } catch {
      unavailable();
    }
  };
  document.head.append(script);
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (sending || !token) return;
  const data = Object.fromEntries(['name', 'email', 'website', 'service', 'challenge']
    .map(key => [key, form.elements[key].value.trim()]));
  sending = true;
  setToken(token);
  status.textContent = 'Sending your enquiry…';
  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, token }),
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok || !(await response.json()).sent) {
      status.textContent = response.status === 400
        ? 'Check your name, email and website address, then try again.'
        : response.status === 403 ? 'Please repeat the spam check and try again.'
        : 'Unable to send. Try again or email me using the link below.';
    } else {
      form.hidden = true;
      booking.hidden = false;
      document.querySelector('#contact-step').textContent = 'Step 2 of 2 · Book your consultation';
      document.querySelector('.contact-progress span:last-child').classList.add('active');
      const link = booking.querySelector('a');
      link.focus();
      window.location.assign(link.href);
      return;
    }
  } catch {
    status.textContent = 'Delivery could not be confirmed. Check your connection or email me below.';
  }
  sending = false;
  setToken('');
  window.turnstile.reset(widget);
});
