// Native details handles opening and keyboard activation without this enhancement.
const navigation = document.querySelector('.global-nav');

function dismissOutside(event) {
  for (const group of navigation.querySelectorAll('details[open]')) {
    if (!group.contains(event.target) || (event.type === 'click' && event.target.closest('a'))) group.open = false;
  }
}

document.addEventListener('click', dismissOutside);
document.addEventListener('focusin', dismissOutside);
navigation.addEventListener('keydown', event => {
  const group = event.target.closest('details[open]');
  if (event.key === 'Escape' && group) {
    group.open = false;
    group.querySelector('summary').focus();
  }
});

// Keep native summary activation for touch and keyboard users.
for (const group of navigation.querySelectorAll('details')) {
  let timer;
  let openedByHover = false;
  const summary = group.querySelector('summary');

  group.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(timer);
    if (group.open) return;
    timer = setTimeout(() => {
      if (navigation.querySelector('details a:focus-visible')) return;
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
    if (event.pointerType !== 'mouse') return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!group.querySelector(':focus-visible')) group.open = false;
      openedByHover = false;
    }, 180);
  });
}
