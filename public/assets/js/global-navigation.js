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
