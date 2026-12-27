// Keep the current-page marker usable with CSS alone. Enhance it on wider screens.
(() => {
    const header = document.querySelector('.glass-header');
    const list = header?.querySelector('.header-nav-list');
    const current = list?.querySelector('[aria-current="page"]');
    if (!current) return;

    const highlight = (link) => {
        if (!link.offsetWidth) return;
        list.style.setProperty('--pill-x', (link.offsetLeft - 10) + 'px');
        list.style.setProperty('--pill-width', (link.offsetWidth + 20) + 'px');
        list.classList.add('pill-ready');
    };
    const reset = () => highlight(list.querySelector(':focus-visible') || current);
    list.querySelectorAll('a').forEach((link) => {
        link.addEventListener('pointerenter', () => highlight(link));
        link.addEventListener('focus', () => highlight(link));
    });
    list.addEventListener('pointerleave', reset);
    list.addEventListener('focusout', (event) => {
        if (!list.contains(event.relatedTarget)) highlight(current);
    });
    reset();
    if ('ResizeObserver' in window) new ResizeObserver(reset).observe(list);
    else window.addEventListener('resize', reset);
    document.fonts.ready.then(reset);

    const updateTint = () => header.classList.toggle('is-scrolled', window.scrollY > 32);
    updateTint();
    window.addEventListener('scroll', updateTint, { passive: true });

    const canReflect = matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)');
    const controls = '.hero-actions a, .portfolio-header-cta, [data-contact-form] button, ' +
        '.portfolio-item-card [data-modal-open], .fham-business-cta';
    document.querySelectorAll(controls).forEach((control) => {
        control.addEventListener('pointermove', (event) => {
            if (!canReflect.matches) return;
            const rect = control.getBoundingClientRect();
            const percent = Math.round(100 * (event.clientX - rect.left) / rect.width);
            control.style.setProperty('--reflection', percent + '%');
        });
    });
})();
