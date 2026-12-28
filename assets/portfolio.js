document.addEventListener('DOMContentLoaded', () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const heroIntroNodes = document.querySelectorAll('header [data-hero-seq], #home [data-hero-seq]');

    if (!prefersReducedMotion && heroIntroNodes.length) {
        const root = document.documentElement;
        root.classList.add('hero-intro-ready');
        requestAnimationFrame(() => {
            requestAnimationFrame(() => root.classList.add('hero-intro-play'));
        });
    }

    const themeChoices = Array.from(document.querySelectorAll('[data-theme-choice]'));
    const applyTheme = (theme) => {
        const selectedTheme = theme === 'light' ? 'light' : 'dark';
        document.documentElement.dataset.theme = selectedTheme;
        themeChoices.forEach((button) => {
            button.setAttribute('aria-pressed', String(button.getAttribute('data-theme-choice') === selectedTheme));
        });
        try {
            window.localStorage.setItem('faizhadif-theme', selectedTheme);
        } catch {
            // The current page still changes theme when storage is unavailable.
        }
    };

    themeChoices.forEach((button) => {
        button.addEventListener('click', () => applyTheme(button.getAttribute('data-theme-choice')));
    });
    applyTheme(document.documentElement.dataset.theme);

    const menuButton = document.getElementById('mobileMenuBtn');
    const menu = document.getElementById('mobileMenu');
    const menuBackdrop = document.getElementById('mobileMenuBackdrop');

    const closeMenu = () => {
        if (!menu || !menuButton || !menuBackdrop) return;
        menu.classList.remove('is-open');
        menuBackdrop.classList.remove('is-open');
        menu.setAttribute('aria-hidden', 'true');
        menuBackdrop.setAttribute('aria-hidden', 'true');
        menuButton.setAttribute('aria-expanded', 'false');
        menuButton.setAttribute('aria-label', 'Open menu');
        document.body.classList.remove('overflow-hidden');
        window.setTimeout(() => {
            menu.classList.add('hidden');
            menuBackdrop.classList.add('hidden');
        }, 220);
    };

    const openMenu = () => {
        if (!menu || !menuButton || !menuBackdrop) return;
        menu.classList.remove('hidden');
        menuBackdrop.classList.remove('hidden');
        requestAnimationFrame(() => {
            menu.classList.add('is-open');
            menuBackdrop.classList.add('is-open');
        });
        menu.setAttribute('aria-hidden', 'false');
        menuBackdrop.setAttribute('aria-hidden', 'false');
        menuButton.setAttribute('aria-expanded', 'true');
        menuButton.setAttribute('aria-label', 'Close menu');
        document.body.classList.add('overflow-hidden');
    };

    menuButton?.addEventListener('click', () => {
        if (menuButton.getAttribute('aria-expanded') === 'true') closeMenu();
        else openMenu();
    });
    menuBackdrop?.addEventListener('click', closeMenu);
    menu?.querySelectorAll('[data-mobile-link]').forEach((link) => link.addEventListener('click', closeMenu));

    const backdrop = document.getElementById('backdrop');
    const pageContent = document.querySelectorAll('body > header, body > main');
    let activeModal = null;
    let lastModalTrigger = null;

    const closeModal = () => {
        if (!activeModal) return;
        const closingModal = activeModal;
        pageContent.forEach(element => { element.inert = false; });
        lastModalTrigger?.focus({preventScroll: true});
        closingModal.classList.remove('is-open');
        closingModal.setAttribute('aria-hidden', 'true');
        backdrop?.classList.add('hidden');
        backdrop?.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('overflow-hidden');
        document.dispatchEvent(new Event('modal:close'));
        activeModal = null;
        window.setTimeout(() => {
            if (activeModal !== closingModal) closingModal.classList.add('hidden');
        }, 180);
        lastModalTrigger = null;
    };

    document.querySelectorAll('[data-modal-open]').forEach((trigger) => {
        trigger.addEventListener('click', () => {
            const modal = document.getElementById(trigger.getAttribute('data-modal-open'));
            if (!modal) return;
            if (trigger.dataset.clientImage) {
                const image = modal.querySelector('[data-client-lightbox-image]');
                const caption = trigger.dataset.clientCaption || trigger.querySelector('img')?.alt || 'Client image';
                if (image) {
                    image.src = trigger.dataset.clientImage;
                    image.alt = trigger.querySelector('img')?.alt || caption;
                }
                modal.querySelectorAll('[data-client-lightbox-caption]').forEach((node) => { node.textContent = caption; });
            }
            if (activeModal) closeModal();
            activeModal = modal;
            lastModalTrigger = trigger;
            modal.classList.remove('hidden');
            backdrop?.classList.remove('hidden');
            modal.setAttribute('aria-hidden', 'false');
            backdrop?.setAttribute('aria-hidden', 'false');
            document.body.classList.add('overflow-hidden');
            requestAnimationFrame(() => modal.classList.add('is-open'));
            document.dispatchEvent(new Event('modal:open'));
            modal.querySelector('[data-modal-close]')?.focus();
            pageContent.forEach(element => { element.inert = true; });
        });
    });
    document.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
    backdrop?.addEventListener('click', closeModal);

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            closeMenu();
            closeModal();
            return;
        }
        if (event.key !== 'Tab' || !activeModal) return;
        const focusable = Array.from(activeModal.querySelectorAll(
            'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )).filter((element) => element.getClientRects().length && element.getAttribute('aria-hidden') !== 'true');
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
    });

    const filterButtons = Array.from(document.querySelectorAll('[data-portfolio-filter]'));
    const projectCards = Array.from(document.querySelectorAll('#projects [data-category]'));
    const projectPagination = document.querySelector('[data-project-pagination]');
    const projectPages = projectPagination?.querySelector('[data-project-pages]');
    const projectPrev = projectPagination?.querySelector('[data-project-prev]');
    const projectNext = projectPagination?.querySelector('[data-project-next]');
    let activeProjectFilter = 'all';
    let activeProjectPage = 1;
    const projectsPerPage = 4;
    const scrollToProjectsSection = () => {
        const projectsSection = document.querySelector('#projects');
        if (!projectsSection) return;

        if (window.lenis) {
            window.lenis.reset();
            window.lenis.scrollTo(projectsSection, {
                duration: 0.8,
                lock: true
            });
            return;
        }

        projectsSection.scrollIntoView({
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
            block: 'start'
        });
    };

    const renderProjectPage = () => {
        const matchingCards = projectCards.filter((card) => activeProjectFilter === 'all' || card.dataset.category === activeProjectFilter);
        const pageCount = Math.max(1, Math.ceil(matchingCards.length / projectsPerPage));
        activeProjectPage = Math.min(activeProjectPage, pageCount);
        const visibleCards = new Set(matchingCards.slice((activeProjectPage - 1) * projectsPerPage, activeProjectPage * projectsPerPage));
        projectCards.forEach((card) => {
            const shouldShow = visibleCards.has(card);
            card.hidden = !shouldShow;
            card.setAttribute('aria-hidden', String(!shouldShow));
        });
        if (!projectPagination || !projectPages) return;
        projectPagination.hidden = pageCount < 2;
        projectPages.replaceChildren();
        for (let page = 1; page <= pageCount; page += 1) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'projects-pagination__page';
            button.textContent = String(page);
            button.setAttribute('aria-label', `Show project page ${page}`);
            button.setAttribute('aria-current', String(page === activeProjectPage));
            button.addEventListener('click', () => {
                activeProjectPage = page;
                renderProjectPage();
                scrollToProjectsSection();
            });
            projectPages.append(button);
        }
        if (projectPrev) projectPrev.disabled = activeProjectPage === 1;
        if (projectNext) projectNext.disabled = activeProjectPage === pageCount;
    };

    projectPrev?.addEventListener('click', () => {
        activeProjectPage -= 1;
        renderProjectPage();
        scrollToProjectsSection();
    });
    projectNext?.addEventListener('click', () => {
        activeProjectPage += 1;
        renderProjectPage();
        scrollToProjectsSection();
    });
    filterButtons.forEach((button) => {
        button.setAttribute('aria-pressed', String(button.getAttribute('data-portfolio-filter') === 'all'));
        button.addEventListener('click', () => {
            activeProjectFilter = button.getAttribute('data-portfolio-filter');
            activeProjectPage = 1;
            filterButtons.forEach((candidate) => {
                const isActive = candidate === button;
                candidate.setAttribute('aria-pressed', String(isActive));
                candidate.classList.toggle('bg-[#00ff73]', isActive);
                candidate.classList.toggle('text-black', isActive);
                candidate.classList.toggle('font-semibold', isActive);
                candidate.classList.toggle('text-zinc-400', !isActive);
                candidate.classList.toggle('font-medium', !isActive);
            });
            renderProjectPage();
            window.lenis?.resize();
        });
    });
    if (projectPagination) {
        renderProjectPage();
        const results = projectPagination.closest('.project-results');
        if (results) setupPaginationDock(results, projectPagination);
    }

    function setupPaginationDock(results, pill) {
        const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
        const range = 48;
        let boundary, docked, spring;
        let lastLift = 0;

        function update(animate) {
            if (pill.hidden || !motion.matches) return;
            // Measure the grid, never the moving glass. CSS sticky handles all positioning.
            const distance = results.getBoundingClientRect().bottom - boundary;
            // Round the corner between a fixed viewport position and normal page movement.
            const lift = Math.max(0, range - Math.abs(distance)) ** 2 / (4 * range);
            if (lift !== lastLift) {
                pill.style.setProperty('--dock-lift', -lift + 'px');
                lastLift = lift;
            }
            // A small dead band prevents a second bounce from subpixel scroll jitter.
            const next = distance < (docked ? 2 : -2);
            if (next === docked) return;
            pill.classList.toggle('is-docked', next);
            spring?.cancel();
            if (animate && docked !== undefined && Math.abs(distance) < 120 && pill.animate) {
                const direction = next ? 1 : -1;
                spring = pill.animate([
                    { transform: 'none' },
                    { transform: `translateY(${direction * 4}px) scale(1.044, .91)`, offset: .22 },
                    { transform: `translateY(${direction * -2}px) scale(.983, 1.055)`, offset: .5 },
                    { transform: 'scale(1.008, .985)', offset: .76 },
                    { transform: 'none' }
                ], { duration: 470, easing: 'ease-in-out' });
            }
            docked = next;
        }

        function measure() {
            spring?.cancel();
            boundary = document.documentElement.clientHeight - parseFloat(getComputedStyle(pill).bottom);
            update(false);
        }
        window.addEventListener('scroll', () => update(true), { passive: true });
        window.addEventListener('resize', measure);
        motion.addEventListener('change', measure);
        if ('ResizeObserver' in window) {
            const observer = new ResizeObserver(measure);
            observer.observe(results);
            observer.observe(pill);
        }
        measure();
    }

    const contactForm = document.querySelector('[data-contact-form]');
    contactForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!contactForm.reportValidity()) return;
        const formData = new FormData(contactForm);
        const name = String(formData.get('name') || '').trim();
        const email = String(formData.get('email') || '').trim();
        const message = String(formData.get('message') || '').trim();
        const text = [
            `Hi Faiz, this is ${name} (${email}).`,
            '',
            message,
        ].join('\n');
        const url = `https://wa.me/60138280843?text=${encodeURIComponent(text)}`;
        window.open(url, '_blank', 'noopener,noreferrer');
        const status = document.querySelector('[data-contact-status]');
        if (status) status.textContent = 'WhatsApp should open in a new tab. Review the message there before sending.';
    });

    const homeClockNodes = Array.from(document.querySelectorAll('[data-home-clock]'));
    if (homeClockNodes.length) {
        const homeTimeFormatter = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Asia/Kuala_Lumpur',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hourCycle: 'h23',
        });

        let clockTimer;
        const updateHomeClock = () => {
            window.clearTimeout(clockTimer);
            if (document.hidden) return;
            const now = new Date();
            const displayTime = `${homeTimeFormatter.format(now)} GMT+8`;
            homeClockNodes.forEach((node) => {
                node.textContent = displayTime;
                node.dateTime = now.toISOString();
            });
            clockTimer = window.setTimeout(updateHomeClock, 1000 - now.getMilliseconds());
        };

        updateHomeClock();
        document.addEventListener('visibilitychange', updateHomeClock);
        window.addEventListener('pageshow', updateHomeClock);
    }
});
