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


(()=>{const form=document.getElementById('growth-enquiry'), stage=document.getElementById('booking-stage'), step=document.getElementById('contact-step'), bars=document.querySelectorAll('.contact-progress span'), website=document.getElementById('enquiry-website'), service=document.getElementById('enquiry-service'), summary=document.getElementById('contact-summary');
form.hidden=false;
function update(){document.getElementById('summary-website').textContent=website.value?'Website: '+website.value:'';document.getElementById('summary-service').textContent=service.value?'Support: '+service.value:'';summary.hidden=!(website.value||service.value);}
function showBooking(on){form.hidden=on;stage.hidden=!on;step.textContent=on?'Step 2 of 2 · Book your consultation':'Step 1 of 2 · Your business';bars[1].classList.toggle('active',on);}
form.addEventListener('input',update);form.addEventListener('submit',e=>{e.preventDefault();update();showBooking(true);stage.querySelector('a').focus();});document.getElementById('contact-back').addEventListener('click',()=>{showBooking(false);website.focus();});
const services=['Content development','Strategic marketing consulting','Strategy and implementation'];document.querySelectorAll('.pricing-button').forEach((a,i)=>a.addEventListener('click',()=>{showBooking(false);service.value=services[i]||'';update();}));
})();
