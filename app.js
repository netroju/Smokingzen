(() => {
  'use strict';

  const data = window.SITE_DATA || { menu: [], gallery: [] };
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const escapeHTML = (value = '') => String(value).replace(/[&<>'"]/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  })[char]);
  const normalize = (value) => value.toLocaleLowerCase('ru').replace(/ё/g, 'е').trim();
  const plural = (number, forms) => {
    const n = Math.abs(number) % 100;
    const n1 = n % 10;
    if (n > 10 && n < 20) return forms[2];
    if (n1 > 1 && n1 < 5) return forms[1];
    if (n1 === 1) return forms[0];
    return forms[2];
  };

  const header = $('#site-header');
  const heroMedia = $('#hero-media');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scrollTicking = false;

  function updateOnScroll() {
    const scrollY = window.scrollY;
    header.classList.toggle('is-scrolled', scrollY > 36);
    if (!reducedMotion && heroMedia && scrollY < window.innerHeight * 1.2) {
      heroMedia.style.transform = `translate3d(0, ${scrollY * 0.1}px, 0) scale(1.02)`;
    }
    scrollTicking = false;
  }

  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      requestAnimationFrame(updateOnScroll);
      scrollTicking = true;
    }
  }, { passive: true });
  updateOnScroll();

  const revealObserver = 'IntersectionObserver' in window ? new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -45px' }) : null;

  $$('[data-reveal]').forEach((element) => {
    if (revealObserver && !reducedMotion) revealObserver.observe(element);
    else element.classList.add('is-visible');
  });

  const menuToggle = $('#menu-toggle');
  const mobileNav = $('#mobile-nav');

  function closeMobileNav() {
    mobileNav.hidden = true;
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Открыть меню');
    $('use', menuToggle).setAttribute('href', '#icon-menu');
  }

  menuToggle.addEventListener('click', () => {
    const willOpen = mobileNav.hidden;
    mobileNav.hidden = !willOpen;
    menuToggle.setAttribute('aria-expanded', String(willOpen));
    menuToggle.setAttribute('aria-label', willOpen ? 'Закрыть меню' : 'Открыть меню');
    $('use', menuToggle).setAttribute('href', willOpen ? '#icon-close' : '#icon-menu');
  });
  $$('a', mobileNav).forEach((link) => link.addEventListener('click', closeMobileNav));

  const menuTabs = $('#menu-tabs');
  const menuGrid = $('#menu-grid');
  const menuStatus = $('#menu-status');
  const menuEmpty = $('#menu-empty');
  const searchInput = $('#menu-search-input');
  const searchClear = $('#menu-search-clear');
  const allItems = data.menu.flatMap((category) => category.items.map((item) => ({ ...item, category: category.name })));
  const popularTitles = [
    'Карбонара, 410 г',
    'Облепиха-Имбирь',
    'Вода Байкал б/г',
    'Мохито',
    'Манго-маракуйя',
    'Пеперони, 390 г',
    'Баварская мясная, 465 г'
  ];
  const popularItems = popularTitles.map((title) => allItems.find((item) => item.title === title)).filter(Boolean);
  const categories = [{ name: 'Популярное', items: popularItems }, ...data.menu];
  let activeCategory = 'Популярное';

  function renderTabs() {
    menuTabs.innerHTML = categories.map((category, index) => `
      <button class="menu-tab" id="menu-tab-${index}" type="button" role="tab"
        aria-selected="${category.name === activeCategory}" aria-controls="menu-grid"
        data-category="${escapeHTML(category.name)}" tabindex="${category.name === activeCategory ? '0' : '-1'}">
        ${escapeHTML(category.name)}
      </button>
    `).join('');
  }

  function renderMenu() {
    const query = normalize(searchInput.value);
    const source = query
      ? allItems
      : (categories.find((category) => category.name === activeCategory)?.items || []);
    const items = source.filter((item) => !query || normalize(`${item.title} ${item.description} ${item.category}`).includes(query));

    menuStatus.textContent = query
      ? `По запросу «${searchInput.value.trim()}»: ${items.length} ${plural(items.length, ['позиция', 'позиции', 'позиций'])}`
      : `${activeCategory} · ${items.length} ${plural(items.length, ['позиция', 'позиции', 'позиций'])}`;
    searchClear.hidden = !query;
    menuGrid.hidden = items.length === 0;
    menuEmpty.hidden = items.length !== 0;

    menuGrid.innerHTML = items.map((item, index) => `
      <article class="menu-card" style="animation-delay:${Math.min(index * 45, 270)}ms">
        <div class="menu-card__image">
          <img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.title)}" loading="lazy">
          ${query ? `<span class="menu-card__category">${escapeHTML(item.category)}</span>` : ''}
        </div>
        <div class="menu-card__body">
          <div class="menu-card__title-row">
            <h3>${escapeHTML(item.title)}</h3>
            <span class="menu-card__price">${escapeHTML(item.price)}&nbsp;₽</span>
          </div>
          ${item.description ? `<p class="menu-card__description">${escapeHTML(item.description)}</p>` : ''}
          ${item.volume && item.volume !== '1 шт.' ? `<span class="menu-card__volume">${escapeHTML(item.volume)}</span>` : ''}
        </div>
      </article>
    `).join('');
  }

  renderTabs();
  renderMenu();

  menuTabs.addEventListener('click', (event) => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    activeCategory = button.dataset.category;
    searchInput.value = '';
    renderTabs();
    renderMenu();
    const selected = $('[aria-selected="true"]', menuTabs);
    if (selected) selected.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
  });

  menuTabs.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const tabs = $$('.menu-tab', menuTabs);
    const current = tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    const next = tabs[(current + direction + tabs.length) % tabs.length];
    next.click();
    const selected = $('[aria-selected="true"]', menuTabs);
    if (selected) selected.focus();
  });

  let searchTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(renderMenu, 100);
  });
  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    renderMenu();
    searchInput.focus();
  });
  $('#menu-reset').addEventListener('click', () => {
    searchInput.value = '';
    activeCategory = 'Популярное';
    renderTabs();
    renderMenu();
    searchInput.focus();
  });

  const galleryGrid = $('#gallery-grid');
  const featuredIndexes = [0, 3, 11, 5, 13];
  galleryGrid.innerHTML = featuredIndexes.map((index) => {
    const photo = data.gallery[index];
    if (!photo) return '';
    return `
      <button class="gallery-item" type="button" data-gallery-index="${index}" aria-label="Открыть фото ${index + 1}">
        <img src="${escapeHTML(photo.src)}" alt="Smoking Zen — ${escapeHTML(photo.tag.toLocaleLowerCase('ru'))}" loading="lazy" width="${photo.width}" height="${photo.height}">
        <span class="gallery-item__label">${escapeHTML(photo.tag)} <svg><use href="#icon-arrow-up"/></svg></span>
      </button>
    `;
  }).join('');

  const lightbox = $('#lightbox');
  const lightboxImage = $('#lightbox-image');
  const lightboxTag = $('#lightbox-tag');
  const lightboxCounter = $('#lightbox-counter');
  const lightboxThumbs = $('#lightbox-thumbs');
  let galleryIndex = 0;
  let lastFocused = null;

  lightboxThumbs.innerHTML = data.gallery.map((photo, index) => `
    <button class="lightbox__thumb" type="button" data-thumb-index="${index}" aria-label="Фото ${index + 1}">
      <img src="${escapeHTML(photo.src)}" alt="" loading="lazy">
    </button>
  `).join('');

  function syncBodyLock() {
    document.body.classList.toggle('is-locked', !lightbox.hidden || !$('#booking-modal').hidden);
  }

  function updateLightbox(index) {
    galleryIndex = (index + data.gallery.length) % data.gallery.length;
    const photo = data.gallery[galleryIndex];
    lightboxImage.src = photo.src;
    lightboxImage.alt = `Smoking Zen — ${photo.tag.toLocaleLowerCase('ru')}, фото ${galleryIndex + 1}`;
    lightboxTag.textContent = photo.author ? `${photo.tag} · Фото: ${photo.author}` : photo.tag;
    lightboxCounter.textContent = `${galleryIndex + 1} / ${data.gallery.length}`;
    $$('.lightbox__thumb', lightboxThumbs).forEach((thumb, thumbIndex) => {
      thumb.classList.toggle('is-active', thumbIndex === galleryIndex);
      thumb.setAttribute('aria-current', thumbIndex === galleryIndex ? 'true' : 'false');
    });
    const activeThumb = $(`.lightbox__thumb[data-thumb-index="${galleryIndex}"]`, lightboxThumbs);
    if (activeThumb) {
      lightboxThumbs.scrollTo({
        left: activeThumb.offsetLeft - lightboxThumbs.clientWidth / 2 + activeThumb.clientWidth / 2,
        behavior: reducedMotion ? 'auto' : 'smooth'
      });
    }
  }

  function openLightbox(index) {
    lastFocused = document.activeElement;
    closeMobileNav();
    updateLightbox(index);
    lightbox.hidden = false;
    syncBodyLock();
    $('[data-lightbox-close]', $('.lightbox__header')).focus();
  }

  function closeLightbox() {
    if (lightbox.hidden) return;
    lightbox.hidden = true;
    syncBodyLock();
    if (lastFocused) lastFocused.focus();
  }

  galleryGrid.addEventListener('click', (event) => {
    const item = event.target.closest('[data-gallery-index]');
    if (item) openLightbox(Number(item.dataset.galleryIndex));
  });
  $('#show-gallery').addEventListener('click', () => openLightbox(0));
  $$('[data-lightbox-close]').forEach((button) => button.addEventListener('click', closeLightbox));
  $('#lightbox-prev').addEventListener('click', () => updateLightbox(galleryIndex - 1));
  $('#lightbox-next').addEventListener('click', () => updateLightbox(galleryIndex + 1));
  lightboxThumbs.addEventListener('click', (event) => {
    const thumb = event.target.closest('[data-thumb-index]');
    if (thumb) updateLightbox(Number(thumb.dataset.thumbIndex));
  });

  const bookingModal = $('#booking-modal');
  const bookingForm = $('#booking-form');
  const bookingDate = $('#booking-date');
  const today = new Date();
  const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().split('T')[0];
  bookingDate.min = localToday;
  bookingDate.value = localToday;

  function openBooking() {
    lastFocused = document.activeElement;
    closeMobileNav();
    if (!lightbox.hidden) lightbox.hidden = true;
    bookingModal.hidden = false;
    syncBodyLock();
    setTimeout(() => $('input[name="name"]', bookingForm).focus(), 50);
  }

  function closeBooking() {
    if (bookingModal.hidden) return;
    bookingModal.hidden = true;
    syncBodyLock();
    if (lastFocused) lastFocused.focus();
  }

  $$('[data-booking]').forEach((button) => button.addEventListener('click', openBooking));
  $$('[data-booking-close]').forEach((button) => button.addEventListener('click', closeBooking));

  let toastTimer;
  function showToast(message) {
    const toast = $('#toast');
    $('span', toast).textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 6500);
  }

  bookingForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(bookingForm));
    const date = new Date(`${values.date}T12:00:00`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
    const guests = values.guests === '6+' ? '6 и более' : values.guests;
    const message = [
      'Здравствуйте! Хочу забронировать стол в Smoking Zen.',
      '',
      `Имя: ${values.name}`,
      `Телефон: ${values.phone}`,
      `Дата: ${date}`,
      `Время: ${values.time}`,
      `Гостей: ${guests}`
    ].join('\n');

    const chatUrl = new URL('https://t.me/smoking_khimki_manager');
    chatUrl.searchParams.set('text', message);
    const chatWindow = window.open(chatUrl.toString(), '_blank');
    if (chatWindow) chatWindow.opener = null;
    closeBooking();
    showToast('Текст брони подготовлен в чате. Проверьте детали и нажмите «Отправить».');
    if (!chatWindow) window.location.href = chatUrl.toString();
  });

  function trapFocus(container, event) {
    const focusable = $$('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex="0"]', container)
      .filter((element) => element.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!lightbox.hidden) closeLightbox();
      else if (!bookingModal.hidden) closeBooking();
      else closeMobileNav();
    }
    if (!lightbox.hidden) {
      if (event.key === 'ArrowLeft') updateLightbox(galleryIndex - 1);
      if (event.key === 'ArrowRight') updateLightbox(galleryIndex + 1);
      if (event.key === 'Tab') trapFocus(lightbox, event);
    } else if (!bookingModal.hidden && event.key === 'Tab') {
      trapFocus(bookingModal, event);
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 900) closeMobileNav();
  });
})();
