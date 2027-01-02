// Native details handles opening and keyboard activation without this enhancement.
const navigation = document.querySelector('.global-nav');

const toggle = document.querySelector('.global-toggle');
const mobile = window.matchMedia('(max-width: 760px)');
toggle.hidden = false;

function closeMenu() {
  toggle.setAttribute('aria-expanded', 'false');
  for (const group of navigation.querySelectorAll('details[open]')) group.open = false;
}

toggle.addEventListener('click', () => {
  if (toggle.getAttribute('aria-expanded') === 'true') closeMenu();
  else toggle.setAttribute('aria-expanded', 'true');
});
mobile.addEventListener('change', closeMenu);

function dismissOutside(event) {
  if (!navigation.contains(event.target) && !toggle.contains(event.target) ||
      event.type === 'click' && event.target.closest('a')) {
    closeMenu();
    return;
  }
  for (const group of navigation.querySelectorAll('details[open]')) {
    if (!group.contains(event.target)) group.open = false;
  }
}

document.addEventListener('click', dismissOutside);
document.addEventListener('focusin', dismissOutside);
navigation.parentElement.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const group = event.target.closest('details[open]');
  if (group) {
    group.open = false;
    group.querySelector('summary').focus();
  } else if (mobile.matches) {
    closeMenu();
    toggle.focus();
  }
});

// Keep native summary activation for touch and keyboard users.
for (const group of navigation.querySelectorAll('details')) {
  let timer;
  let openedByHover = false;
  const summary = group.querySelector('summary');

  group.addEventListener('pointerenter', event => {
    if (mobile.matches || event.pointerType !== 'mouse') return;
    clearTimeout(timer);
    if (group.open) return;
    timer = setTimeout(() => {
      if (mobile.matches || navigation.querySelector('details a:focus-visible')) return;
      for (const other of navigation.querySelectorAll('details[open]')) other.open = false;
      group.open = true;
      openedByHover = true;
    }, 100);
  });

  summary.addEventListener('click', event => {
    clearTimeout(timer);
    // The first mouse click after hovering keeps the menu open.
    if (openedByHover && group.open && event.detail > 0) event.preventDefault();
    openedByHover = false;
  });

  group.addEventListener('pointerleave', event => {
    if (mobile.matches || event.pointerType !== 'mouse') return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!group.querySelector(':focus-visible')) group.open = false;
      openedByHover = false;
    }, 180);
  });
}
