(() => {
 const root=document.querySelector('.testimonial');
 const slides=[...root.querySelectorAll('.review')];
 const dots=[...root.querySelectorAll('.dots button')];
 const slideRegion=root.querySelector('.slides');
 const rotation=root.querySelector('.rotation');
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 let active=0, userPaused=motion.matches, hovered=false, focused=false, timer=null;
 function show(i){
   active=(i+slides.length)%slides.length;
   slides.forEach((slide,n)=>{slide.classList.toggle('active',n===active);slide.setAttribute('aria-hidden',String(n!==active));});
   dots.forEach((dot,n)=>dot.setAttribute('aria-current',String(n===active)));
 }
 function schedule(){
   clearTimeout(timer);
   const running=!userPaused&&!hovered&&!focused&&!document.hidden;
   slideRegion.setAttribute('aria-live',running?'off':'polite');
   rotation.textContent=userPaused?'Play':'Pause';
   rotation.setAttribute('aria-label',userPaused?'Resume automatic testimonial rotation':'Pause automatic testimonial rotation');
   if(running)timer=setTimeout(()=>{show(active+1);schedule();},12000);
 }
 function manual(i){show(i);schedule();}
 root.querySelector('.prev').addEventListener('click',()=>manual(active-1));
 root.querySelector('.next').addEventListener('click',()=>manual(active+1));
 dots.forEach((dot,n)=>dot.addEventListener('click',()=>manual(n)));
 rotation.addEventListener('click',()=>{userPaused=!userPaused;schedule();});
 root.addEventListener('mouseenter',()=>{hovered=true;schedule();});
 root.addEventListener('mouseleave',()=>{hovered=false;schedule();});
 root.addEventListener('focusin',()=>{focused=true;schedule();});
 root.addEventListener('focusout',e=>{if(!root.contains(e.relatedTarget)){focused=false;schedule();}});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();manual(active+(e.key==='ArrowRight'?1:-1));}});
 document.addEventListener('visibilitychange',schedule);
 motion.addEventListener('change',e=>{if(e.matches)userPaused=true;schedule();});
 schedule();
})();


const form = document.querySelector('#growth-enquiry');
const submit = form.querySelector('button[type="submit"]');
const status = document.querySelector('#enquiry-status');
const summary = document.querySelector('#contact-summary');
const booking = document.querySelector('#booking-stage');
const { website, service } = form.elements;
let widget, token, sending = false;

form.hidden = false;
function updateSummary() {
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
        callback(value) {
          setToken(value);
          if (status.textContent === 'Loading the spam check…') status.textContent = '';
        },
        'expired-callback': () => setToken(''),
        'error-callback': unavailable,
      });
    } catch {
      unavailable();
    }
  };
  document.head.append(script);
}
loadCheck().catch(unavailable);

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
