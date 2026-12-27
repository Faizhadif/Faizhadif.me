// Keep the current-page marker usable with CSS alone. Enhance it on wider screens.
(() => {
    const header = document.querySelector('.glass-header');
    const list = header?.querySelector('.header-nav-list');
    const current = list?.querySelector('[aria-current="page"]');
    if (!current) return;

    // A tiny, reusable displacement map. Neutral in the middle, the outer
    // six pixels sample inward along the normal of a rounded capsule.
    const installLens = () => {
        if (!window.CSS?.supports('backdrop-filter', 'url(#nav-lens)')) return;
        const map = document.createElement('canvas');
        map.width = 88;
        map.height = 38;
        const { width: w, height: h } = map;
        const ctx = map.getContext('2d');
        if (!ctx) return;
        const image = ctx.createImageData(w, h);
        const r = h / 2;
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const dx = x + .5 - Math.max(r, Math.min(w - r, x + .5));
                const dy = y + .5 - r;
                const distance = Math.hypot(dx, dy);
                const bend = clamp(1 - (r - distance) / 6, 0, 1) ** 2;
                const i = (y * w + x) * 4;
                image.data[i] = 128 - 125 * bend * dx / distance;
                image.data[i + 1] = 128 - 125 * bend * dy / distance;
                image.data[i + 3] = 255;
            }
        }
        ctx.putImageData(image, 0, 0);
        const element = (name, attributes) => {
            const node = document.createElementNS('http://www.w3.org/2000/svg', name);
            for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
            return node;
        };
        const svg = element('svg', { width: 0, height: 0, 'aria-hidden': 'true' });
        svg.style.position = 'absolute';
        const bounds = { x: 0, y: 0, width: '100%', height: '100%' };
        const filter = element('filter', { ...bounds, id: 'nav-lens', 'color-interpolation-filters': 'sRGB' });
        filter.append(
            element('feImage', { ...bounds, href: map.toDataURL(), preserveAspectRatio: 'none', result: 'normal' }),
            element('feDisplacementMap', {
                in: 'SourceGraphic', in2: 'normal', scale: 8, xChannelSelector: 'R', yChannelSelector: 'G'
            })
        );
        svg.append(filter);
        document.body.append(svg);
        list.style.setProperty('--lens-filter', 'url(#nav-lens) saturate(130%)');
    };

    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const target = { center: 0, width: 0, light: 32, height: 6 };
    let center = 0, width = 0, velocity = 0, light = 32, height = 6;
    let frame = 0, lastTime = 0;
    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

    const paint = () => {
        // The leading edge advances faster than the tail. Bound the stretch
        // even if the pointer jumps directly from Home to Contact.
        const lead = clamp(velocity * .013, -18, 18);
        const stretch = Math.abs(lead);
        const left = center - width / 2 + Math.min(0, lead);
        const glint = clamp(light + lead * 1.45, 8, 92);
        list.style.setProperty('--pill-x', left.toFixed(2) + 'px');
        list.style.setProperty('--pill-width', (width + stretch).toFixed(2) + 'px');
        list.style.setProperty('--pill-height', (1 - stretch * .007).toFixed(3));
        list.style.setProperty('--lens-hotspot', glint.toFixed(1) + '%');
        list.style.setProperty('--lens-y', height.toFixed(1) + '%');
        list.style.setProperty('--lens-angle', (glint - 65).toFixed(1) + 'deg');
        if (!list.classList.contains('pill-ready')) list.classList.add('pill-ready');
    };
    const settle = () => {
        cancelAnimationFrame(frame);
        frame = velocity = 0;
        ({ center, width, light, height } = target);
        paint();
    };
    const move = (now) => {
        const dt = clamp((now - lastTime) / 1000, 0, .04);
        lastTime = now;
        // Substeps keep the damped spring stable across refresh rates.
        const steps = Math.ceil(dt * 120);
        for (let i = 0; i < steps; i++) {
            velocity += ((target.center - center) * 530 - velocity * 34) * dt / steps;
            center += velocity * dt / steps;
        }
        const mix = 1 - Math.exp(-22 * dt);
        width += (target.width - width) * mix;
        light += (target.light - light) * mix;
        height += (target.height - height) * mix;
        if (Math.abs(velocity) < .6 && Math.abs(center - target.center) < .05 &&
            Math.abs(width - target.width) + Math.abs(light - target.light) + Math.abs(height - target.height) < .1) {
            settle();
            return;
        }
        paint();
        frame = requestAnimationFrame(move);
    };
    const animate = () => {
        if (reduce.matches) return settle();
        if (frame) return;
        lastTime = performance.now();
        frame = requestAnimationFrame(move);
    };
    const highlight = (link, snap = false) => {
        if (!link.offsetWidth) return;
        target.center = link.offsetLeft + link.offsetWidth / 2;
        target.width = link.offsetWidth + 20;
        target.light = 32;
        target.height = 6;
        if (snap || !width) settle();
        else animate();
    };
    const reset = () => highlight(list.querySelector(':focus-visible') || current);
    const sync = () => {
        if (!list.offsetWidth) {
            cancelAnimationFrame(frame);
            frame = 0;
            return;
        }
        highlight(list.querySelector(':focus-visible') || list.querySelector('a:hover') || current, true);
    };
    list.querySelectorAll('a').forEach((link) => {
        link.addEventListener('pointerenter', () => highlight(link));
        link.addEventListener('pointermove', (event) => {
            if (reduce.matches || event.pointerType === 'touch') return;
            const rect = link.getBoundingClientRect();
            target.light = 12 + 76 * (event.clientX - rect.left) / rect.width;
            target.height = 3 + 10 * (event.clientY - rect.top) / rect.height;
            animate();
        });
        link.addEventListener('focus', () => highlight(link));
    });
    list.addEventListener('pointerleave', reset);
    list.addEventListener('focusout', (event) => {
        if (!list.contains(event.relatedTarget)) highlight(current);
    });
    sync();
    if ('ResizeObserver' in window) new ResizeObserver(sync).observe(list);
    else window.addEventListener('resize', sync);
    document.fonts.ready.then(sync);
    reduce.addEventListener('change', sync);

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

    // Skip canvas work on phones. If an embedded browser restricts canvas
    // export, the spring and CSS highlights remain independent of the filter.
    const enableRefraction = () => {
        try {
            installLens();
        } catch (error) {
            if (error.name !== 'SecurityError') throw error;
        }
    };
    const desktop = matchMedia('(min-width: 1024px)');
    if (desktop.matches) enableRefraction();
    else desktop.addEventListener('change', enableRefraction, { once: true });
})();
