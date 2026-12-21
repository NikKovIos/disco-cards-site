document.documentElement.classList.add('js');

const alternate = document.querySelector('.alternate');
alternate.addEventListener('click', () => {
  try {
    localStorage.setItem('discocards.language', alternate.lang);
  } catch {
    // The language link also works without storage.
  }
});

const menuButton = document.querySelector('.menu');
const nav = document.getElementById('nav');
menuButton.hidden = false;
function toggleMenu(show) {
  nav.classList.toggle('open', show);
  menuButton.setAttribute('aria-expanded', String(show));
}
menuButton.addEventListener('click', () => {
  const open = !nav.classList.contains('open');
  toggleMenu(open);
  if (open) nav.querySelector('a').focus({ preventScroll: true });
});
document.addEventListener('click', event => {
  if (!menuButton.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menuButton.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('header')) toggleMenu(false);
});

const qrButton = document.querySelector('.qr-open');
const qr = document.getElementById('qr');
if (typeof qr.showModal === 'function') {
  qrButton.hidden = false;
  qrButton.addEventListener('click', () => qr.showModal());
  qr.addEventListener('click', event => {
    if (event.target !== qr) return;
    const rect = qr.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) qr.close();
  });
}

const sources = document.querySelectorAll('.chooser a');
if (sources.length) {
  let active = '#cardholder';
  function showInstructions() {
    if (location.hash === '#zip' || location.hash === '#cardholder' || !location.hash) {
      active = location.hash === '#zip' ? '#zip' : '#cardholder';
    }
    for (const source of sources) {
      document.querySelector(source.hash).hidden = source.hash !== active;
      if (source.hash === active) source.setAttribute('aria-current', 'true');
      else source.removeAttribute('aria-current');
    }
    alternate.hash = active;
  }
  for (const source of sources) {
    source.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.hash !== source.hash) location.hash = source.hash;
      showInstructions();
    });
  }
  showInstructions();
  window.addEventListener('hashchange', showInstructions);
}

const viewer = document.getElementById('viewer');
if (typeof viewer?.showModal === 'function') {
  const shots = [...document.querySelectorAll('.shot')];
  const screen = viewer.querySelector('img');
  const [previous, next] = viewer.querySelectorAll('.viewer-nav button');
  let current = 0;
  let touchStart;

  function showScreen(index) {
    current = (index + shots.length) % shots.length;
    const shot = shots[current];
    screen.src = shot.href;
    screen.alt = shot.querySelector('img').alt;
    viewer.querySelector('strong').textContent = shot.querySelector('h3').textContent;
    viewer.querySelector('small').textContent = (current + 1) + ' / ' + shots.length;
  }

  shots.forEach((shot, index) => {
    shot.setAttribute('aria-haspopup', 'dialog');
    shot.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      showScreen(index);
      viewer.showModal();
    });
  });
  previous.addEventListener('click', () => showScreen(current - 1));
  next.addEventListener('click', () => showScreen(current + 1));
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') showScreen(current - 1);
    if (event.key === 'ArrowRight') showScreen(current + 1);
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  screen.addEventListener('touchstart', event => {
    touchStart = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  screen.addEventListener('touchend', event => {
    if (!touchStart) return;
    const dx = event.changedTouches[0].clientX - touchStart.clientX;
    const dy = event.changedTouches[0].clientY - touchStart.clientY;
    touchStart = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) showScreen(current + (dx < 0 ? 1 : -1));
  });
}

const reviews = document.getElementById('review-list');
if (reviews) {
  const controls = document.querySelector('.review-controls');
  const [previous, next] = controls.querySelectorAll('button');
  function updateReviewControls() {
    const end = reviews.scrollWidth - reviews.clientWidth;
    controls.hidden = end <= 1;
    previous.disabled = reviews.scrollLeft <= 1;
    next.disabled = reviews.scrollLeft >= end - 1;
  }

  function moveReview(direction) {
    const [first, second] = reviews.children;
    if (!second) return;
    reviews.scrollBy({ left: direction * (second.offsetLeft - first.offsetLeft) });
    updateReviewControls();
  }

  previous.addEventListener('click', () => moveReview(-1));
  next.addEventListener('click', () => moveReview(1));
  reviews.addEventListener('scroll', updateReviewControls);
  window.addEventListener('resize', updateReviewControls);
  updateReviewControls();
}

const demo = document.querySelector('.art');
if (demo) {
  const button = demo.querySelector('.try-card');
  const grid = demo.querySelector('.glass .tiles');
  const code = demo.querySelector('.demo-code');
  const sample = grid.querySelector('.ikea');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let timers = [];

  function showCard(tile) {
    code.querySelector('b').textContent = tile.querySelector('img').alt;
    demo.classList.add('show-code');
  }

  function stopPreview() {
    timers.forEach(clearTimeout);
    timers = [];
    sample.classList.remove('pressed');
  }

  function toggleCard(tile) {
    stopPreview();
    if (demo.classList.contains('show-code')) {
      demo.classList.remove('show-code');
    } else {
      showCard(tile);
    }
  }

  button.hidden = false;
  button.addEventListener('click', () => toggleCard(sample));
  grid.addEventListener('click', event => {
    const tile = event.target.closest('.tile');
    if (tile) toggleCard(tile);
  });
  code.addEventListener('click', () => toggleCard(sample));
  demo.addEventListener('keydown', event => {
    if (event.key === 'Escape' && demo.classList.contains('show-code')) toggleCard(sample);
  });

  // One short preview. An interaction always takes precedence over the timer.
  if (!reducedMotion.matches) {
    timers = [
      setTimeout(() => sample.classList.add('pressed'), 1450),
      setTimeout(() => {
        sample.classList.remove('pressed');
        showCard(sample);
      }, 1870),
      setTimeout(() => demo.classList.remove('show-code'), 4210)
    ];
    reducedMotion.addEventListener('change', () => {
      if (timers.length) {
        stopPreview();
        demo.classList.remove('show-code');
      }
    });
  }
}
