const comparison = document.querySelector('[data-hero-comparison]');

if (comparison) {
  const tooltip = comparison.querySelector('.case-hero-tooltip');
  const tooltipCopy = [...tooltip.querySelectorAll('[data-tooltip-copy]')];
  const annotationNotes = comparison.querySelector('.case-annotation-notes');
  let activeHotspot = null;
  let pinned = false;
  let dismissTimer;

  function getNote(hash) {
    const note = document.getElementById(hash.slice(1));
    return note?.matches('.case-annotation-note') && comparison.contains(note) ? note : null;
  }

  function openLinkedNote(hash) {
    const note = getNote(hash);
    if (!note) return;
    if (annotationNotes.contains(note)) annotationNotes.hidden = false;
    note.open = true;
  }

  function hideTooltip() {
    clearTimeout(dismissTimer);
    activeHotspot?.removeAttribute('aria-describedby');
    activeHotspot = null;
    pinned = false;
    tooltip.hidden = true;
  }

  function placeTooltip() {
    if (!activeHotspot) return;
    const rect = activeHotspot.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= window.innerHeight) {
      hideTooltip();
      return;
    }

    const margin = 8;
    const width = tooltip.offsetWidth;
    const height = tooltip.offsetHeight;
    const left = Math.max(margin, Math.min(rect.left, window.innerWidth - width - margin));
    const below = rect.bottom + 5;
    const top = below + height <= window.innerHeight - margin ? below : Math.max(margin, rect.top - height - 5);
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  }

  function showTooltip(hotspot) {
    clearTimeout(dismissTimer);
    if (activeHotspot !== hotspot) {
      hideTooltip();
      const paragraphs = getNote(hotspot.hash)?.querySelectorAll('.case-note-pair p');
      if (!paragraphs || paragraphs.length !== tooltipCopy.length) return;
      tooltipCopy.forEach((item, index) => {
        item.textContent = paragraphs[index].textContent.trim().replace(/^(Before|After)\.\s*/, '');
      });
      activeHotspot = hotspot;
      tooltip.hidden = false;
      hotspot.setAttribute('aria-describedby', tooltip.id);
    }
    placeTooltip();
  }

  function scheduleDismiss() {
    clearTimeout(dismissTimer);
    dismissTimer = setTimeout(() => {
      if (!pinned && activeHotspot !== document.activeElement && !tooltip.matches(':hover')) hideTooltip();
    }, 150);
  }

  const hotspots = [...comparison.querySelectorAll('.case-hotspot')];
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('case-hotspot-pulse');
        observer.unobserve(entry.target);
      }
    });
    for (const hotspot of hotspots) observer.observe(hotspot);
  }

  for (const hotspot of hotspots) {
    hotspot.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'touch') showTooltip(hotspot);
    });
    hotspot.addEventListener('pointerleave', scheduleDismiss);
    hotspot.addEventListener('focus', () => showTooltip(hotspot));
    hotspot.addEventListener('blur', scheduleDismiss);
    hotspot.addEventListener('click', (event) => {
      event.preventDefault();
      if (activeHotspot === hotspot && pinned) hideTooltip();
      else {
        showTooltip(hotspot);
        pinned = true;
      }
    });
  }

  tooltip.addEventListener('pointerenter', () => clearTimeout(dismissTimer));
  tooltip.addEventListener('pointerleave', scheduleDismiss);
  document.addEventListener('pointerdown', (event) => {
    if (activeHotspot && !activeHotspot.contains(event.target) && !tooltip.contains(event.target)) hideTooltip();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hideTooltip();
  });

  comparison.addEventListener('click', (event) => {
    const noteLink = event.target.closest('a[href^="#hero-note-"]:not(.case-hotspot)');
    if (noteLink) openLinkedNote(noteLink.hash);
  });

  window.addEventListener('resize', placeTooltip);
  window.addEventListener('scroll', placeTooltip, { passive: true });
  window.addEventListener('hashchange', () => openLinkedNote(window.location.hash));
  annotationNotes.hidden = true;
  openLinkedNote(window.location.hash);
}

if (comparison && CSS.supports('clip-path', 'inset(0 50% 0 0)')) {
  const excerpts = comparison.querySelector('.case-excerpts');
  const modes = comparison.querySelector('.case-comparison-modes');
  const buttons = [...modes.querySelectorAll('[data-comparison-view]')];
  const control = comparison.querySelector('.case-reveal-control');
  const range = control.querySelector('input');
  const output = control.querySelector('output');
  const sources = comparison.querySelector('.case-reveal-sources');

  function updateReveal() {
    const value = Number(range.value);
    excerpts.style.setProperty('--reveal', `${value}%`);
    excerpts.classList.toggle('case-reveal-at-edge', value === 0 || value === 100);
    range.setAttribute('aria-valuetext', `${value}% of the redesigned hero visible`);
    output.value = `${value}% revealed`;
  }

  for (const button of buttons) {
    button.addEventListener('click', () => {
      excerpts.dataset.view = button.dataset.comparisonView;
      const isReveal = excerpts.dataset.view === 'reveal';
      control.hidden = !isReveal;
      sources.hidden = !isReveal;

      for (const mode of buttons) {
        mode.setAttribute('aria-pressed', String(mode === button));
      }
    });
  }

  range.addEventListener('input', updateReveal);
  updateReveal();
  modes.hidden = false;
}
