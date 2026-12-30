// The complete list remains available when JavaScript is disabled.
const toc = document.querySelector('.report-layout .toc');
const links = [...toc.querySelectorAll('a')];
const sections = links.map(link => document.getElementById(link.hash.slice(1)));
const mobile = matchMedia('(max-width: 960px)');
const toggle = document.createElement('button');
toggle.type = 'button';
toggle.className = 'toc-toggle';
toggle.setAttribute('aria-label', 'Report contents');
toggle.setAttribute('aria-expanded', 'false');
toc.prepend(toggle);
toc.classList.add('enhanced');

function setOpen(open) {
  toggle.setAttribute('aria-expanded', String(open));
}

toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) setOpen(false);
});
toc.addEventListener('keydown', event => {
  if (mobile.matches && event.key === 'Escape') {
    setOpen(false);
    toggle.focus();
  }
});
toc.addEventListener('focusout', event => {
  if (event.relatedTarget && !toc.contains(event.relatedTarget)) setOpen(false);
});
mobile.addEventListener('change', () => setOpen(false));

let current;
let pending = false;
function update() {
  pending = false;
  const line = Math.max(parseFloat(getComputedStyle(sections[0]).scrollMarginTop) + 4, innerHeight * .24);
  let index = 0;
  while (index + 1 < sections.length && sections[index + 1].getBoundingClientRect().top <= line) index++;
  if (current === links[index]) return;
  current?.removeAttribute('aria-current');
  current = links[index];
  current.setAttribute('aria-current', 'location');
  toggle.textContent = current.textContent;
  toggle.setAttribute('aria-label', 'Report contents, ' + current.textContent);

  // Move only the sidebar, without shifting the article or keyboard focus.
  if (mobile.matches || toc.matches(':focus-within')) return;
  const item = current.getBoundingClientRect();
  const bounds = toc.getBoundingClientRect();
  if (item.top < bounds.top) toc.scrollTop += item.top - bounds.top;
  if (item.bottom > bounds.bottom) toc.scrollTop += item.bottom - bounds.bottom;
}
function scheduleUpdate() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(update);
}
window.addEventListener('scroll', scheduleUpdate, { passive: true });
window.addEventListener('resize', scheduleUpdate);
new ResizeObserver(scheduleUpdate).observe(document.querySelector('.report-body'));
update();
