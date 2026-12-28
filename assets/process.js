(() => {
    const map = document.querySelector('.flow-map');
    if (!map) return;
    const steps = Array.from(map.querySelectorAll('li'));
    const nodes = steps.map(step => step.querySelector('.flow-node'));
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const vertical = matchMedia('not all and (min-width: 900px)');
    const last = steps.length - 1;
    const duration = 4700;
    let segments = [], positions = [], length = 0, distance = 0, active = -1;
    let visible = false, frame, previous;

    function svg(tag, name, attrs = {}) {
        const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
        element.setAttribute('class', name);
        for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
        return element;
    }
    const lines = svg('svg', 'flow-lines', {'aria-hidden': 'true', focusable: 'false'});
    const route = svg('path', 'flow-route', {stroke: 'none'});
    const spark = svg('g', 'flow-spark');
    spark.append(svg('circle', 'flow-halo', {r: 9}), svg('circle', 'flow-core', {r: 3.5}));
    map.prepend(lines);

    // Keep the optics inside each node. Never transform the box measured by layout().
    nodes.forEach(node => {
        const lens = document.createElement('span');
        lens.className = 'flow-lens';
        node.append(lens);
        const clear = event => {
            if (event.animationName === 'flow-refraction') node.classList.remove('refracting');
        };
        node.addEventListener('animationend', clear);
        node.addEventListener('animationcancel', clear);
    });

    function refract(i, direction) {
        const node = nodes[i];
        if (!visible || document.hidden || reduced.matches) return;
        if (node.classList.contains('refracting')) {
            // Coalesce hover, focus and click. A real crossing takes precedence
            // and restarts just the optical layer without forcing layout.
            if (!direction) return;
            const lens = node.querySelector('.flow-lens');
            lens.replaceWith(lens.cloneNode(false));
        }
        // The bend enters Development from the right, just like the two links after it.
        const angle = vertical.matches ? (direction === 'up' ? -90 : 90) : (i >= 3 ? 180 : 0);
        node.style.setProperty('--flow-entry', angle + 'deg');
        node.classList.add('refracting');
    }

    function replay(step, index) {
        if (reduced.matches) return;
        refract(index);
        if (!step.classList.contains('playing')) {
            step.classList.add('playing');
            return;
        }
        // Rewind only the illustration, keeping the route and open details intact.
        const icon = step.querySelector('svg');
        icon.getAnimations?.({subtree: true}).forEach(animation => { animation.currentTime = 0; });
    }
    steps.forEach((step, index) => {
        const summary = step.querySelector('summary');
        summary.addEventListener('pointerenter', event => {
            if (event.pointerType !== 'touch') replay(step, index);
        });
        summary.addEventListener('focus', () => {
            if (summary.matches(':focus-visible')) replay(step, index);
        });
        summary.addEventListener('click', () => replay(step, index));
    });

    function paint(from = distance) {
        // In reverse, the spark enters through the opposite end of the connector.
        if (distance !== from) {
            segments.forEach(({start, end}, i) => {
                if (from < end && distance >= end) refract(i + 1, 'forward');
                if (from > start && distance <= start) refract(i, 'up');
            });
        }
        const next = segments.findIndex(segment => distance < segment.end);
        const current = next < 0 ? last : next;
        if (current !== active) {
            steps.forEach((step, i) => {
                step.classList.toggle('reached', i <= current);
                step.classList.toggle('current', i === current && !reduced.matches);
            });
            active = current;
            if (visible && !reduced.matches) steps[current].classList.add('playing');
        }
        for (const segment of segments) {
            const portion = Math.max(0, Math.min(1, (distance - segment.start) / segment.length));
            if (segment.portion !== portion) {
                segment.trace.style.strokeDashoffset = 1 - portion;
                segment.portion = portion;
            }
        }
        const point = route.getPointAtLength(distance);
        spark.setAttribute('transform', `translate(${point.x} ${point.y})`);
        spark.style.opacity = Math.min(1, distance / 16, (length - distance) / 16);
    }

    function layout() {
        // Keep the same place on the current link when expanding a different row.
        const link = Math.max(0, positions.findIndex(pos => pos.offset >= distance) - 1);
        const fraction = length ? (distance - positions[link].offset) /
            (positions[link + 1].offset - positions[link].offset) : 0;
        const box = map.getBoundingClientRect();
        positions = nodes.map(node => {
            const r = node.getBoundingClientRect();
            return {x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2,
                inset: (vertical.matches ? r.height : r.width) / 2 + 8};
        });
        // The spark travels centre to centre behind the glass. Only draw the exposed links.
        const guide = [`M${positions[0].x} ${positions[0].y}`];
        lines.replaceChildren();
        segments = positions.slice(1).map((end, i) => {
            const start = positions[i];
            let x = (start.x + end.x) / 2;
            let y = (start.y + end.y) / 2;
            let path, angle = 90;
            if (vertical.matches) {
                path = `M${start.x} ${start.y + start.inset} V${end.y - end.inset}`;
            } else if (Math.abs(start.y - end.y) > 1) {
                // The outside turn connects Design to Development.
                x = box.width - 8;
                const radius = Math.min(42, (x - start.x - start.inset) / 2);
                path = `M${start.x + start.inset} ${start.y} H${x - radius}
                    q${radius} 0 ${radius} ${radius} V${end.y - radius}
                    q0 ${radius} -${radius} ${radius} H${end.x + end.inset}`;
            } else {
                const dir = Math.sign(end.x - start.x);
                path = `M${start.x + start.inset * dir} ${start.y} H${end.x - end.inset * dir}`;
                angle = dir > 0 ? 0 : 180;
            }
            guide.push(`L${path.slice(1)} L${end.x} ${end.y}`);
            const trace = svg('path', 'flow-trace', {d: path, pathLength: 1});
            const arrow = svg('path', 'flow-arrow', {d: 'M-4 -5 L1 0 L-4 5',
                transform: `translate(${x} ${y}) rotate(${angle})`});
            lines.append(svg('path', 'flow-base', {d: path}), trace, arrow);
            return {trace};
        });
        route.setAttribute('d', guide.join(' '));
        lines.append(route, spark);
        // Batch geometry reads after all paths are mounted, never at a step handoff.
        positions[0].offset = 0;
        segments.forEach((segment, i) => {
            segment.length = segment.trace.getTotalLength();
            segment.start = positions[i].offset + positions[i].inset;
            segment.end = segment.start + segment.length;
            positions[i + 1].offset = segment.end + positions[i + 1].inset;
        });
        length = positions[last].offset;
        distance = positions[link].offset + fraction * (positions[link + 1].offset - positions[link].offset);
        paint();
    }

    function advance(now) {
        frame = null;
        const from = distance;
        const delta = Math.max(0, Math.min(80, now - (previous ?? now)));
        previous = now;
        if (vertical.matches) {
            const cursor = innerHeight * .62 - map.getBoundingClientRect().top - positions[0].y;
            const target = Math.max(0, Math.min(length, cursor));
            const gap = target - distance;
            if (Math.abs(gap) < .35) distance = target;
            else {
                distance += gap * (1 - Math.exp(-delta / 55));
                frame = requestAnimationFrame(advance);
            }
        } else {
            distance = Math.min(length, distance + length * delta / duration);
            if (distance < length) frame = requestAnimationFrame(advance);
        }
        paint(from);
    }
    function followScroll() {
        if (visible && vertical.matches && !reduced.matches && !document.hidden && !frame) {
            previous = performance.now();
            frame = requestAnimationFrame(advance);
        }
    }
    function sync() {
        cancelAnimationFrame(frame);
        previous = frame = null;
        const paused = !visible || document.hidden;
        map.classList.toggle('paused', paused);
        if (reduced.matches) {
            nodes.forEach(node => node.classList.remove('refracting'));
            distance = length;
            active = -1;
            paint();
        } else if (!paused) {
            if (distance === 0) {
                steps[0].classList.add('playing');
                refract(0);
            }
            if (vertical.matches || distance < length) frame = requestAnimationFrame(advance);
        }
    }
    layout();
    if ('ResizeObserver' in window) {
        const observer = new ResizeObserver(() => { layout(); followScroll(); });
        observer.observe(map);
        nodes.forEach(node => observer.observe(node));
    } else window.addEventListener('resize', layout);
    vertical.addEventListener('change', () => { layout(); sync(); });
    reduced.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('scroll', followScroll, {passive: true});
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(entries => {
            // A direct link to the section can queue both states before first paint.
            visible = entries[entries.length - 1].isIntersecting;
            sync();
        }, {rootMargin: '0px 0px -72px'}).observe(map);
    } else {
        visible = true;
        sync();
    }
})();
