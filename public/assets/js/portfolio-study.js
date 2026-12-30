const header = document.querySelector(".global-header");
const contents = document.querySelector(".formation-toc details");
const desktopLayout = matchMedia("(min-width: 851px)");
const sectionLinks = [...contents.querySelectorAll("a")];
const headings = sectionLinks.map(link => document.getElementById(link.hash.slice(1)));

function setContentsLayout() {
  contents.open = desktopLayout.matches;
}

let activeLink = sectionLinks[0];
let updateQueued = false;

function updateActiveLink() {
  updateQueued = false;
  const anchorOffset = parseFloat(getComputedStyle(headings[0]).scrollMarginTop) + 4;
  const readingLine = Math.max(anchorOffset, window.innerHeight * .24);
  let currentIndex = 0;

  for (const [index, heading] of headings.entries()) {
    if (heading.getBoundingClientRect().top > readingLine) break;
    currentIndex = index;
  }

  const visibleLink = sectionLinks[currentIndex];
  if (visibleLink === activeLink) return;

  activeLink.removeAttribute("aria-current");
  visibleLink.setAttribute("aria-current", "location");
  activeLink = visibleLink;
  contents.querySelector('.current-title').textContent = visibleLink.textContent;
  if (desktopLayout.matches) {
    const nav = contents.parentElement;
    const rect = nav.getBoundingClientRect();
    const linkRect = visibleLink.getBoundingClientRect();
    if (linkRect.top < rect.top) nav.scrollTop += linkRect.top - rect.top;
    if (linkRect.bottom > rect.bottom) nav.scrollTop += linkRect.bottom - rect.bottom;
  }
}

function queueActiveUpdate() {
  if (updateQueued) return;
  updateQueued = true;
  requestAnimationFrame(updateActiveLink);
}

function updateHeaderHeight() {
  document.body.style.setProperty("--header", `${header.offsetHeight}px`);
  queueActiveUpdate();
}

setContentsLayout();
desktopLayout.addEventListener("change", setContentsLayout);
window.addEventListener("scroll", queueActiveUpdate, { passive: true });
window.addEventListener("resize", queueActiveUpdate);
new ResizeObserver(updateHeaderHeight).observe(header);
new ResizeObserver(queueActiveUpdate).observe(document.querySelector(".formation-story"));
updateHeaderHeight();

contents.addEventListener('click', event => {
  if (!desktopLayout.matches && event.target.closest('a')) contents.open = false;
});
document.addEventListener('click', event => {
  if (!desktopLayout.matches && contents.open && !contents.contains(event.target)) contents.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !desktopLayout.matches && contents.open) {
    contents.open = false;
    contents.querySelector('summary').focus({preventScroll:true});
  }
});
const dialog = document.querySelector(".formation-image-dialog");
const imageScroll = dialog.querySelector(".formation-image-scroll");
let previewLink;

for (const link of document.querySelectorAll("[data-image-preview]")) {
  link.addEventListener("click", event => {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (typeof dialog.showModal !== "function") return;

    event.preventDefault();
    previewLink = link;
    const image = link.querySelector("img").cloneNode();
    image.loading = "eager";
    imageScroll.replaceChildren(image);
    dialog.showModal();
    imageScroll.scrollTo(0, 0);
  });
}

dialog.addEventListener("close", () => {
  imageScroll.replaceChildren();
  previewLink.focus({ preventScroll: true });
});



(() => {
  const strip = document.querySelector('.headline-results');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!strip || motion.matches || !('IntersectionObserver' in window)) return;
  const metrics = Array.from(strip.querySelectorAll('dt'));
  const watcher = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting && e.intersectionRatio >= .28)) return;
    watcher.disconnect();
    if (motion.matches) return;
    const start = performance.now();
    const counters = metrics.map((el,index) => {
      const label = el.textContent.trim();
      const base = document.createElement('span');
      base.className = 'static-number';
      base.textContent = label;
      const overlay = document.createElement('span');
      overlay.className = 'count-overlay';
      overlay.setAttribute('aria-hidden','true');
      el.replaceChildren(base, overlay);
      el.classList.add('count-running');
      return {el,overlay,label,index};
    });
    function frame(now) {
      let complete = true;
      for (const {el,overlay,label,index} of counters) {
        if (!overlay.isConnected) continue;
        const elapsed = Math.max(0, now - start - index*80);
        const t = Math.min(1,elapsed/(index ? 1330 : 560));
        if (t === 1 || motion.matches || document.hidden) {
          el.classList.remove('count-running');
          el.textContent = label;
          continue;
        }
        complete = false;
        const progress = 1 - Math.pow(1-t,3);
        const rise = 1 - Math.pow(1-Math.min(1,elapsed/490),3);
        overlay.style.opacity = String(rise);
        overlay.style.transform = 'translateY('+((1-rise)*13)+'px)';
        overlay.textContent = label.startsWith('#') ? label : label.replace(/[0-9.,]+/, number => {
          const decimals = number.split('.')[1]?.length || 0;
          const scale = 10 ** decimals;
          const value = Number(number.replaceAll(',', ''));
          return (Math.floor(progress * value * scale) / scale).toLocaleString('en-GB', {
            minimumFractionDigits: decimals
          });
        });
      }
      if (!complete) requestAnimationFrame(frame);
    }
    frame(start);
  }, {threshold:[0,.28]});
  watcher.observe(strip);
})();

document.querySelectorAll('.table-wrap,.formation-table-scroll,.bb-champion-table').forEach((el)=>{const hint=document.createElement('div');hint.className='table-scroll-hint';hint.textContent='Scroll horizontally to view the full table →';el.before(hint);el.tabIndex=0;el.setAttribute('role','region');el.setAttribute('aria-label','Scrollable comparison table');const update=()=>hint.classList.toggle('is-overflowing',el.scrollWidth>el.clientWidth+1);new ResizeObserver(update).observe(el);update();});
