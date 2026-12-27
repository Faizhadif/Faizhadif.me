(() => {
    const card = document.querySelector('.showcase');
    const find = selector => card.querySelector(selector);
    const face = find('.sw-glass');
    const view = find('.sw-view');
    const toggle = find('.sw-toggle');
    const progress = find('.sw-progress span');
    const image = find('.sw-image');
    const caption = find('.sw-caption');
    const sphere = document.querySelector('.hero-orbit-scene');
    const tiles = Array.from(card.querySelectorAll('.sw-tiles button'));
    const layouts = Array.from(document.querySelectorAll('.sw-chooser button'));
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const desktop = matchMedia('(min-width:1024px)');
    const url = new URL(location.href);
    let index = 0;
    let paused = motion.matches;
    let modal = false;
    let inView = true;
    let hovered = false;
    let focused = false;
    let timer;

    // The progress animation is the clock. Its current time survives hover,
    // document visibility changes and switching between designs.
    function sync() {
        const hold = paused || modal || hovered || focused || document.hidden || !desktop.matches || !inView;
        if (hold && timer.playState === 'running') timer.pause();
        if (!hold && timer.playState === 'paused') timer.play();
        toggle.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
        toggle.title = toggle.getAttribute('aria-label');
        toggle.firstElementChild.className = paused ? 'bi bi-play-fill' : 'bi bi-pause-fill';
    }
    function show(next, manual = false) {
        const initial = !timer;
        index = (next + tiles.length) % tiles.length;
        const tile = tiles[index];
        const {name, kind, stack, id, color} = tile.dataset;
        card.style.setProperty('--brand', color);
        find('.sw-count').textContent = '0' + (index + 1) + ' / 0' + tiles.length;
        find('h2').textContent = name;
        find('.sw-kind').textContent = kind;
        find('.sw-stack').textContent = stack;
        image.src = tile.querySelector('img').src;
        view.dataset.modalOpen = id;
        view.setAttribute('aria-label', 'View project: ' + name);
        tiles.forEach((button, i) => button.setAttribute('aria-pressed', String(index === i)));
        if (manual) find('.sw-status').textContent = name + ', ' + (index + 1) + ' of ' + tiles.length;
        if (!initial && !motion.matches) {
            for (const part of [caption, image]) {
                part.animate([{ opacity: .15, translate: '0 6px' }, { opacity: 1, translate: '0 0' }],
                    { duration: 360, easing: 'ease-out' });
            }
            sphere.animate([{scale: 1}, {scale: 1.035}, {scale: 1}], { duration: 720, easing: 'ease-in-out' });
        }
        timer?.cancel();
        timer = progress.animate([{transform:'scaleX(0)'}, {transform:'scaleX(1)'}], {duration:6000, fill:'both'});
        timer.onfinish = () => show(index + 1);
        sync();
    }
    function layout(key) {
        card.dataset.variant = key;
        layouts.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.layout === key)));
    }
    layouts.forEach(button => button.addEventListener('click', () => {
        layout(button.dataset.layout);
        url.searchParams.set('v', button.dataset.layout);
        history.replaceState(null, '', url);
    }));
    layout(layouts.find(button => button.dataset.layout === url.searchParams.get('v'))?.dataset.layout || 'a');
    show(0);
    find('.sw-prev').onclick = () => show(index - 1, true);
    find('.sw-next').onclick = () => show(index + 1, true);
    tiles.forEach((tile, i) => tile.onclick = () => show(i, true));
    toggle.onclick = () => {
        paused = !paused;
        if (!paused) hovered = focused = false;
        sync();
    };
    card.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            show(index + (event.key === 'ArrowLeft' ? -1 : 1), true);
        }
    });
    card.addEventListener('focusin', event => {
        focused = event.target.matches(':focus-visible');
        sync();
    });
    card.addEventListener('focusout', event => {
        if (!card.contains(event.relatedTarget)) { focused = false; sync(); }
    });
    card.addEventListener('pointerenter', event => {
        hovered = event.pointerType !== 'touch';
        sync();
    });
    card.addEventListener('pointermove', event => {
        if (motion.matches || event.pointerType === 'touch') return;
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        face.style.setProperty('--rx', (0.5 - y) * 7 + 'deg');
        face.style.setProperty('--ry', (x - 0.5) * 8 + 'deg');
        face.style.setProperty('--mx', (0.5 - x) * 3 + '%');
        face.style.setProperty('--my', (0.5 - y) * 3 + '%');
        face.style.setProperty('--px', x * 100 + '%');
        face.style.setProperty('--py', y * 100 + '%');
    });
    card.addEventListener('pointerleave', () => {
        face.removeAttribute('style');
        hovered = false;
        sync();
    });
    document.addEventListener('modal:open', () => { modal = true; sync(); });
    document.addEventListener('modal:close', () => { modal = false; sync(); });
    document.addEventListener('visibilitychange', sync);
    desktop.addEventListener('change', sync);
    motion.addEventListener('change', () => {
        if (motion.matches) { paused = true; face.removeAttribute('style'); }
        sync();
    });
    new IntersectionObserver(([entry]) => {
        inView = entry.intersectionRatio >= .65;
        sync();
    }, { threshold: .65 }).observe(card);
})();
