const items = Array.from(document.querySelectorAll('.carousel-item'));
const banner = document.querySelector('.banner');
const contents = Array.from(document.querySelectorAll('.content'));
const trailerModal = document.querySelector('.trailer');
const trailerFrame = document.querySelector('#trailer-frame');
const trailerTitle = document.querySelector('#trailer-title');
const trailerExternal = document.querySelector('#trailer-external');
const searchInput = document.querySelector('.search input');
const listEmptyMessage = document.querySelector('#list-empty');
const myListStorageKey = 'imovies-my-list';
let savedMovieIds = [];
try {
  const storedMovies = JSON.parse(localStorage.getItem(myListStorageKey) || '[]');
  savedMovieIds = Array.isArray(storedMovies) ? storedMovies : [];
} catch {
  savedMovieIds = [];
}
const savedMovies = new Set(savedMovieIds);
let activeIndex = 2;
let currentView = 'all';
let trailerOpener = null;

function isVisible(item) {
  const title = item.querySelector('img')?.alt?.toLowerCase() || '';
  const matchesSearch = title.includes(searchInput?.value.trim().toLowerCase() || '');
  return matchesSearch && (currentView !== 'my-list' || savedMovies.has(item.dataset.target));
}

function updateCoverflow() {
  const visibleIndices = items
    .map((item, index) => isVisible(item) ? index : -1)
    .filter((index) => index !== -1);
  if (!visibleIndices.includes(activeIndex) && visibleIndices.length) {
    activeIndex = visibleIndices[0];
  } else if (!visibleIndices.length) {
    activeIndex = -1;
  }

  items.forEach((item, index) => {
    const position = visibleIndices.indexOf(index);
    item.hidden = position === -1;
    const activePosition = visibleIndices.indexOf(activeIndex);
    const offset = position - activePosition;
    const absOffset = Math.abs(offset);

    if (position !== -1 && offset === 0) {
      item.style.transform = 'translateX(0px) scale(1.06)';
      item.style.zIndex = '10';
      item.style.opacity = '1';
      item.style.filter = 'brightness(1)';
      item.classList.add('active');
      item.setAttribute('aria-current', 'true');
    } else {
      const translateX = offset * 142;
      const scale = Math.max(0.75, 1 - absOffset * 0.11);
      item.style.transform = `translateX(${translateX}px) scale(${scale})`;
      item.style.zIndex = String(10 - absOffset);
      item.style.opacity = absOffset > 2 ? '0' : '0.88';
      item.style.filter = `brightness(${Math.max(0.45, 0.78 - absOffset * 0.14)})`;
      item.classList.remove('active');
      item.removeAttribute('aria-current');
    }
  });

  const activeItem = items[activeIndex];
  if (!visibleIndices.length) {
    listEmptyMessage.textContent = currentView === 'my-list' && savedMovies.size === 0
      ? 'No movies in your list yet. Add one with the MY LIST button.'
      : 'No movies match your search.';
    contents.forEach((content) => content.classList.remove('active'));
    banner.style.backgroundImage =
      'radial-gradient(circle at 72% 42%, #2c8293 0%, #12394b 48%, #06121a 100%)';
    document.querySelector('.play')?.setAttribute('aria-disabled', 'true');
  }
  if (!activeItem) {
    listEmptyMessage.hidden = false;
    return;
  }
  document.querySelector('.play')?.removeAttribute('aria-disabled');
  listEmptyMessage.hidden = visibleIndices.length !== 0;
  const targetClass = activeItem.dataset.target;
  const posterPath = activeItem.dataset.bg;
  banner.style.backgroundImage =
    `linear-gradient(90deg, rgba(3, 12, 19, 0.96) 0%, rgba(3, 12, 19, 0.58) 48%, rgba(3, 12, 19, 0.22) 100%), url("${posterPath}")`;
  banner.style.backgroundPosition = 'center';

  contents.forEach((content) => {
    content.classList.toggle('active', content.classList.contains(targetClass));
  });
}

items.forEach((item, index) => {
  item.setAttribute('role', 'button');
  item.setAttribute('tabindex', '0');
  const poster = item.querySelector('img');
  poster?.addEventListener('error', () => {
    poster.hidden = true;
    item.classList.add('poster-placeholder');
  });

  const activate = () => {
    activeIndex = index;
    updateCoverflow();
  };

  item.addEventListener('click', activate);
  item.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      activate();
    }
  });
});

function openTrailer() {
  const activeItem = items[activeIndex];
  if (!activeItem || activeItem.hidden) return;
  const trailerId = activeItem.dataset.trailer;
  if (!trailerId) return;

  trailerOpener = document.activeElement;
  trailerTitle.textContent = `${activeItem.querySelector('img')?.alt || 'Movie'} trailer`;
  const originParam = /^https?:$/.test(window.location.protocol)
    ? `&origin=${encodeURIComponent(window.location.origin)}`
    : '';
  trailerFrame.src = `https://www.youtube.com/embed/${trailerId}?autoplay=1&playsinline=1&rel=0${originParam}`;
  trailerExternal.href = `https://www.youtube.com/watch?v=${trailerId}`;
  trailerModal.classList.add('active');
  trailerModal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('trailer-open');
  document.querySelector('.trailer-close')?.focus();
}

function closeTrailer() {
  trailerOpener?.focus();
  trailerModal.classList.remove('active');
  trailerModal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('trailer-open');
  trailerFrame.src = '';
}

document.querySelectorAll('.play, .content .button a:first-child').forEach((button) => {
  button.addEventListener('click', (event) => {
    event.preventDefault();
    openTrailer();
  });
});

// Toggle a movie in My List
document.querySelectorAll('.content .button a:nth-child(2)').forEach((button) => {
  button.addEventListener('click', (event) => {
    event.preventDefault();
    const movieId = items[activeIndex].dataset.target;
    if (savedMovies.has(movieId)) {
      savedMovies.delete(movieId);
    } else {
      savedMovies.add(movieId);
    }
    try {
      localStorage.setItem(myListStorageKey, JSON.stringify(Array.from(savedMovies)));
    } catch {
      // The list will remain available for this page session if storage is unavailable.
    }
    updateListButtons();
    updateCoverflow();
  });
});

function updateListButtons() {
  contents.forEach((content) => {
    const movieId = items.find((item) => content.classList.contains(item.dataset.target))?.dataset.target;
    const button = content.querySelector('.button a:nth-child(2)');
    if (!button || !movieId) return;
    const selected = savedMovies.has(movieId);
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
    button.innerHTML = selected
      ? '<i class="fa fa-check" aria-hidden="true"></i> ADDED'
      : '<i class="fa fa-plus" aria-hidden="true"></i> MY LIST';
  });
}

document.querySelectorAll('[data-view]').forEach((link) => {
  link.addEventListener('click', (event) => {
    event.preventDefault();
    currentView = link.dataset.view;
    updateCoverflow();
  });
});

document.querySelector('.trailer-close')?.addEventListener('click', closeTrailer);
trailerModal?.addEventListener('click', (event) => {
  if (event.target === trailerModal) closeTrailer();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && trailerModal?.classList.contains('active')) closeTrailer();
  if (event.target === searchInput) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    const visibleIndices = items
      .map((item, index) => item.hidden ? -1 : index)
      .filter((index) => index !== -1);
    if (!visibleIndices.length) return;
    const currentPosition = visibleIndices.indexOf(activeIndex);
    const direction = event.key === 'ArrowLeft' ? -1 : 1;
    const nextPosition = (currentPosition + direction + visibleIndices.length) % visibleIndices.length;
    activeIndex = visibleIndices[nextPosition];
    updateCoverflow();
  }
});

searchInput?.addEventListener('input', () => {
  updateCoverflow();
});

document.querySelectorAll('.nav a, .sci a').forEach((link) => {
  link.addEventListener('click', (event) => event.preventDefault());
});

updateCoverflow();
updateListButtons();