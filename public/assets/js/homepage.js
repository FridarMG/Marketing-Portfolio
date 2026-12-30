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
