import {portfolio} from './portfolio-projects.mjs';
(() => {
    const card = document.querySelector('.showcase');
    const projects = portfolio.filter(item => !item.gridOnly);
    if (!card || !projects.length) return;

    const desktop = matchMedia('(min-width: 1024px)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const find = selector => card.querySelector(selector);
    const glass = find('.sw-glass');
    const frame = find('.sw-window');
    const caption = find('.sw-caption');
    const progress = find('.sw-progress span');
    const toggle = find('.sw-toggle');
    const view = find('.sw-view');
    const sphere = document.querySelector('.hero-orbit-scene');
    const modal = document.getElementById('featuredProject');
    const pad = value => String(value).padStart(2, '0');
    let index = 0;
    let paused = reduced.matches;
    let hovered = false;
    let focused = false;
    let visible = true;
    let timer;

    // Use the progress bar as the clock so temporary holds resume in place.
    function sync() {
        if (!timer) return;
        const hold = paused || hovered || focused || !visible || document.hidden ||
            !desktop.matches || modal.classList.contains('is-open') || modal.getAttribute('aria-hidden') === 'false';
        if (hold && timer.playState === 'running') timer.pause();
        if (!hold && timer.playState === 'paused') timer.play();
        toggle.title = paused ? 'Play slideshow' : 'Pause slideshow';
        toggle.setAttribute('aria-label', toggle.title);
        toggle.firstElementChild.className = paused ? 'bi bi-play-fill' : 'bi bi-pause-fill';
    }

    function show(next, manual = false) {
        index = (next + projects.length) % projects.length;
        const slide = projects[index];
        const { project, name, kind, color } = slide;
        const image = new Image();
        image.alt = '';
        image.className = 'sw-image';
        image.dataset.project = project;
        image.src = slide.image;

        const previous = frame.firstElementChild;
        frame.replaceChildren(image);
        if (previous && !reduced.matches) {
            frame.append(previous);
            const fade = previous.animate([{opacity: 1}, {opacity: 0}],
                {duration: 520, easing: 'ease-in-out', fill: 'forwards'});
            fade.onfinish = () => previous.remove();
            caption.animate([{opacity: .15, translate: '0 6px'}, {opacity: 1, translate: '0 0'}],
                {duration: 360, easing: 'ease-out'});
            sphere.animate([{scale: 1}, {scale: 1.035}, {scale: 1}], {duration: 720, easing: 'ease-in-out'});
        }
        card.style.setProperty('--brand', color);
        find('.sw-count').textContent = pad(index + 1) + ' / ' + pad(projects.length);
        find('h2').textContent = name;
        find('.sw-kind').textContent = kind;
        view.setAttribute('aria-label', 'View project: ' + name);
        if (manual) find('.sw-status').textContent = name + ', ' + (index + 1) + ' of ' + projects.length;

        timer?.cancel();
        timer = progress.animate([{transform: 'scaleX(0)'}, {transform: 'scaleX(1)'}],
            {duration: 6000, fill: 'both'});
        timer.onfinish = () => show(index + 1);
        sync();
    }

    // Fill the shared dialog before portfolio.js opens it and moves focus.
    function populate(slide) {
        modal.dataset.project = slide.project;
        modal.querySelector('#featured-title').textContent = slide.title;
        modal.querySelector('#featured-website').href = slide.url;
        const image = new Image();
        image.src = slide.image;
        image.alt = slide.alt;
        image.className = 'w-full rounded-2xl border border-white/[0.12] object-cover';
        const copy = slide.paragraphs.map(text => {
            const paragraph = document.createElement('p');
            paragraph.className = 'text-sm text-zinc-400';
            paragraph.textContent = text;
            return paragraph;
        });
        modal.querySelector('#featured-details').replaceChildren(image, ...copy);
        modal.querySelector('.modal-body').scrollTop = 0;
    }
    view.addEventListener('click', () => populate(projects[index]), {capture: true});

    document.querySelectorAll('[data-work]').forEach(link => {
        const project = portfolio.find(item => item.project === link.dataset.work);
        link.addEventListener('click', event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                event.stopImmediatePropagation();
                return;
            }
            event.preventDefault();
            populate(project);
        }, {capture: true});
    });

    find('.sw-prev').addEventListener('click', () => show(index - 1, true));
    find('.sw-next').addEventListener('click', () => show(index + 1, true));
    toggle.addEventListener('click', () => {
        paused = !paused;
        if (!paused) hovered = focused = false;
        sync();
    });
    card.addEventListener('keydown', event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        show(index + (event.key === 'ArrowLeft' ? -1 : 1), true);
    });
    card.addEventListener('focusin', event => {
        focused = event.target.matches(':focus-visible');
        sync();
    });
    card.addEventListener('focusout', event => {
        if (card.contains(event.relatedTarget)) return;
        focused = false;
        sync();
    });
    card.addEventListener('pointerenter', event => {
        hovered = event.pointerType !== 'touch';
        sync();
    });
    card.addEventListener('pointerleave', () => {
        hovered = false;
        glass.removeAttribute('style');
        sync();
    });
    card.addEventListener('pointermove', event => {
        if (reduced.matches || event.pointerType === 'touch') return;
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        glass.style.setProperty('--rx', (.5 - y) * 7 + 'deg');
        glass.style.setProperty('--ry', (x - .5) * 8 + 'deg');
        glass.style.setProperty('--mx', (.5 - x) * 3 + '%');
        glass.style.setProperty('--my', (.5 - y) * 3 + '%');
        glass.style.setProperty('--px', x * 100 + '%');
        glass.style.setProperty('--py', y * 100 + '%');
        const button = event.target.closest('button');
        if (button) {
            const bounds = button.getBoundingClientRect();
            button.style.setProperty('--hot', (event.clientX - bounds.left) / bounds.width * 100 + '%');
        }
    });
    card.querySelectorAll('button').forEach(button =>
        button.addEventListener('pointerleave', () => button.style.removeProperty('--hot')));

    function resize() {
        if (desktop.matches && !timer) {
            card.hidden = false;
            show(0);
        }
        sync();
    }
    desktop.addEventListener('change', resize);
    reduced.addEventListener('change', () => {
        if (reduced.matches) {
            paused = true;
            glass.removeAttribute('style');
        }
        sync();
    });
    document.addEventListener('modal:open', sync);
    document.addEventListener('modal:close', sync);
    document.addEventListener('visibilitychange', sync);
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
            visible = entry.intersectionRatio >= .65;
            sync();
        }, {threshold: .65}).observe(card);
    }
    resize();
})();
