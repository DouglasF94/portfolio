(() => {
  const galleries = document.querySelectorAll('[data-gallery]');
  if (!galleries.length) return;

  const english = document.documentElement.lang === 'en';
  const labels = english
    ? {
        close: 'Close ×',
        closeLabel: 'Close enlarged image',
        previous: 'Previous image',
        next: 'Next image',
        previousArrow: 'Show previous screenshot',
        nextArrow: 'Show next screenshot'
      }
    : {
        close: 'Fechar ×',
        closeLabel: 'Fechar imagem ampliada',
        previous: 'Imagem anterior',
        next: 'Próxima imagem',
        previousArrow: 'Mostrar captura anterior',
        nextArrow: 'Mostrar próxima captura'
      };

  const dialog = document.createElement('dialog');
  dialog.className = 'gallery-lightbox';
  dialog.innerHTML =
    '<div class="lightbox-top"><p aria-live="polite"></p>' +
    '<button type="button" data-close aria-label="' + labels.closeLabel + '">' + labels.close + '</button></div>' +
    '<div class="lightbox-image"><img alt=""></div>' +
    '<div class="lightbox-controls">' +
    '<button type="button" data-prev aria-label="' + labels.previous + '">← ' + labels.previous + '</button>' +
    '<span></span>' +
    '<button type="button" data-next aria-label="' + labels.next + '">' + labels.next + ' →</button>' +
    '</div>';
  document.body.append(dialog);

  let current = null;
  let closeTarget = null;
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.style.overflow = '';
    current = null;
    closeTarget?.focus();
    closeTarget = null;
  });
  dialog.querySelector('[data-prev]').addEventListener('click', () => current?.move(-1));
  dialog.querySelector('[data-next]').addEventListener('click', () => current?.move(1));
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      current?.move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });

  function addSwipe(element, move) {
    let start = null;
    element.addEventListener('touchstart', event => {
      start = { x: event.changedTouches[0].clientX, y: event.changedTouches[0].clientY };
    }, { passive: true });
    element.addEventListener('touchend', event => {
      if (!start) return;
      const dx = event.changedTouches[0].clientX - start.x;
      const dy = event.changedTouches[0].clientY - start.y;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
      start = null;
    }, { passive: true });
  }

  addSwipe(dialog.querySelector('.lightbox-image'), direction => current?.move(direction));

  galleries.forEach(gallery => {
    const slides = [...gallery.querySelectorAll('.gallery-slide')];
    const thumbs = [...gallery.querySelectorAll('[data-slide]')];
    const stage = gallery.querySelector('.gallery-stage');
    const caption = gallery.querySelector('.gallery-caption');
    const count = gallery.querySelector('.gallery-count');
    if (!slides.length || !stage || !caption || !count) return;

    let index = 0;
    const title = () => {
      const slide = slides[index];
      return [slide.dataset.title, slide.dataset.kind].filter(Boolean).join(' · ');
    };

    const previousButton = document.createElement('button');
    previousButton.type = 'button';
    previousButton.className = 'gallery-stage-arrow gallery-stage-arrow--previous';
    previousButton.setAttribute('aria-label', labels.previousArrow);
    previousButton.textContent = '←';

    const nextButton = document.createElement('button');
    nextButton.type = 'button';
    nextButton.className = 'gallery-stage-arrow gallery-stage-arrow--next';
    nextButton.setAttribute('aria-label', labels.nextArrow);
    nextButton.textContent = '→';

    stage.append(previousButton, nextButton);

    function render() {
      slides.forEach((slide, slideIndex) => {
        slide.hidden = slideIndex !== index;
      });
      thumbs.forEach((thumb, thumbIndex) => {
        thumb.setAttribute('aria-pressed', String(thumbIndex === index));
      });
      caption.textContent = title();
      count.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');

      if (current === api && dialog.open) {
        const image = slides[index].querySelector('img');
        const link = slides[index].querySelector('a');
        const large = dialog.querySelector('.lightbox-image img');
        large.src = link?.href || image.src;
        large.alt = image.alt;
        dialog.querySelector('.lightbox-top p').textContent = title();
        dialog.querySelector('.lightbox-controls span').textContent = (index + 1) + ' / ' + slides.length;
      }
    }

    const api = {
      move(direction) {
        index = (index + direction + slides.length) % slides.length;
        render();
      }
    };

    function open(trigger) {
      current = api;
      closeTarget = trigger;
      const image = slides[index].querySelector('img');
      const link = slides[index].querySelector('a');
      const large = dialog.querySelector('.lightbox-image img');
      large.src = link?.href || image.src;
      large.alt = image.alt;
      dialog.querySelector('.lightbox-top p').textContent = title();
      dialog.querySelector('.lightbox-controls span').textContent = (index + 1) + ' / ' + slides.length;
      dialog.showModal();
      document.body.style.overflow = 'hidden';
    }

    gallery.classList.add('gallery-ready', 'gallery-carousel');
    gallery.querySelector('.gallery-toolbar').hidden = false;
    gallery.querySelector('.gallery-thumbnails').hidden = false;

    const oldPrevious = gallery.querySelector('.gallery-actions [data-prev]');
    const oldNext = gallery.querySelector('.gallery-actions [data-next]');
    if (oldPrevious) oldPrevious.hidden = true;
    if (oldNext) oldNext.hidden = true;

    previousButton.addEventListener('click', () => api.move(-1));
    nextButton.addEventListener('click', () => api.move(1));
    gallery.querySelector('[data-expand]')?.addEventListener('click', event => open(event.currentTarget));

    thumbs.forEach((thumb, thumbIndex) => {
      thumb.addEventListener('click', () => {
        index = thumbIndex;
        render();
      });
    });

    slides.forEach((slide, slideIndex) => {
      const link = slide.querySelector('a');
      if (!link) return;
      link.addEventListener('click', event => {
        event.preventDefault();
        index = slideIndex;
        render();
        open(link);
      });
    });

    stage.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        api.move(event.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    addSwipe(stage, direction => api.move(direction));
    render();
  });
})();
