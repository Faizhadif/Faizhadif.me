import {sites, view} from './town-model.mjs?v=sky-1';

const section = document.querySelector('.services');
const stage = section.querySelector('.town-view');
const image = stage.querySelector('img');
const canvas = stage.querySelector('canvas');
const skyButton = stage.querySelector('.town-sky');
const reset = section.querySelector('.town-reset');
const clock = section.querySelector('.town-time');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const rows = [...section.querySelectorAll('.service')];
let selected = -1, hover = -1, live, visible = false;
const controls = rows.map((row,i) => {
    const heading = row.querySelector('h3');
    const name = heading.textContent;
    const number = document.createElement('span');
    number.textContent = '0' + (i+1);
    number.setAttribute('aria-hidden','true');
    const pin = document.createElement('button');
    pin.className = 'town-pin';
    pin.setAttribute('aria-label', name);
    pin.append(number.cloneNode(true));
    stage.querySelector('.town-pins').append(pin);
    const button = document.createElement('button');
    const icon = document.createElement('i');
    icon.className = 'bi bi-zoom-in';
    icon.setAttribute('aria-hidden','true');
    button.append(number, name, icon);
    heading.replaceChildren(button);
    for (const control of [button,pin]) {
        control.type = 'button';
        control.setAttribute('aria-pressed','false');
        control.addEventListener('click', () => {
            select(selected === i ? -1 : i);
            if (control === button && stage.getBoundingClientRect().top < 65) {
                stage.scrollIntoView({block:'start',behavior:reduce.matches ? 'instant' : 'smooth'});
            }
        });
        control.addEventListener('pointerenter', e => { if(e.pointerType !== 'touch') highlight(i); });
        control.addEventListener('pointerleave', () => highlight(-1));
        control.addEventListener('focus', () => { if(control.matches(':focus-visible')) highlight(i); });
        control.addEventListener('blur', () => highlight(-1));
    }
    return {row,pin,button,icon};
});

// Project both the poster and the live camera into the same viewport.
function project(x,y,z) {
    return {
        x:(x*Math.cos(view.yaw)-z*Math.sin(view.yaw))/view.width,
        y:((x*Math.sin(view.yaw)+z*Math.cos(view.yaw))*Math.sin(view.pitch)
            -(y-view.aim)*Math.cos(view.pitch))/view.height
    };
}
// Keep the sky above the original camera framing, even when a building is selected.
const field = view.height / (view.height + view.sky);
stage.style.setProperty('--town-field',field*100+'%');
const zoomLevel = 1.48;
const rooftops = sites.map(s => project(s.x,s.top,s.z));
function frame(zoom,dx,dy) {
    controls.forEach((control,i) => {
        const {pin} = control;
        const x = .5 + (rooftops[i].x-dx)*zoom;
        const roof = .5 + (rooftops[i].y-dy)*zoom;
        const y = 1 - field + roof*field;
        control.x = x;
        control.y = y;
        pin.style.left = x*100 + '%';
        pin.style.top = 'max(calc(100% - var(--town-field) + 44px), ' + y*100 + '%)';
        pin.hidden = x < .07 || x > .93 || roof < .12;
    });
    if (!live) image.style.transform = `translate(${-100*dx*zoom}%, ${-100*dy*zoom}%) scale(${zoom})`;
}
function highlight(index) {
    if (hover === index) return;
    hover = index;
    controls.forEach(({row,pin},i) => {
        row.classList.toggle('watching',i === hover);
        pin.classList.toggle('watching',i === hover);
    });
    live?.highlight(hover);
}
function select(index) {
    selected = index;
    highlight(-1);
    reset.hidden = index < 0;
    controls.forEach(({button,pin,icon},i) => {
        for (const el of [button,pin]) el.setAttribute('aria-pressed',String(i === index));
        icon.className = i === index ? 'bi bi-zoom-out' : 'bi bi-zoom-in';
    });
    const target = sites[index];
    const centre = target ? project(target.x,target.top*.43,target.z) : {x:0,y:0};
    const zoom = target ? zoomLevel : 1;
    if (live) live.focus(index,zoom,centre);
    else frame(zoom,centre.x,centre.y);
}
reset.addEventListener('click', () => {
    const prior = selected;
    select(-1);
    controls[prior]?.pin.focus({preventScroll:true});
});
section.addEventListener('keydown', e => {
    if (e.key === 'Escape' && selected >= 0) reset.click();
});
function buildingAt(e) {
    const box = stage.getBoundingClientRect();
    const x = (e.clientX-box.left)/box.width, y = (e.clientY-box.top)/box.height;
    if (live) return live.pick(x,y);
    // The static image shares the same projected roofs, without loading Three.js.
    const scale = selected >= 0 ? zoomLevel : 1;
    return controls.findIndex((control,i) => {
        const dx = x - control.x;
        const dy = y - control.y;
        return Math.abs(dx) < .104*scale && dy >= 0 && dy < (sites[i].top*.038+.07)*scale*field;
    });
}
stage.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || e.target.closest('button')) return;
    const index = buildingAt(e);
    stage.style.cursor = index >= 0 ? 'pointer' : selected >= 0 ? 'zoom-out' : '';
    highlight(index);
});
stage.addEventListener('pointerleave', () => highlight(-1));
stage.addEventListener('click', e => {
    if (e.target.closest('button')) return;
    const index = buildingAt(e);
    if (index === -1 && selected === -1) return;
    select(index === selected ? -1 : index);
});
function sync() {
    live?.state(visible && !document.hidden, reduce.matches);
}
reduce.addEventListener('change',sync);
document.addEventListener('visibilitychange',sync);

function poster() {
    live?.dispose();
    live = null;
    skyButton.hidden = clock.hidden = canvas.hidden = true;
    image.hidden = false;
    select(selected);
    sync();
}
async function load() {
    const connection = navigator.connection;
    if(new URLSearchParams(location.search).get('town') === 'still' || connection?.saveData || !window.WebGL2RenderingContext) return;
    try {
        const context = canvas.getContext('webgl2',{alpha:true,antialias:true,failIfMajorPerformanceCaveat:true});
        if (!context) return;
        const {createTown} = await import('./town-renderer.js?v=sky-1');
        live = createTown(canvas,context,clock,frame,skyButton);
        select(selected);
        live.highlight(hover);
        image.hidden = true;
        skyButton.hidden = canvas.hidden = clock.hidden = false;
        sync();
        canvas.addEventListener('webglcontextlost',poster,{once:true});
    } catch (error) {
        console.warn('Using the Little Perlis illustration.',error);
        poster();
    }
}
select(-1);
if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry],observer) => {
        if(!entry.isIntersecting) return;
        observer.disconnect();
        load();
    },{rootMargin:'320px 0px'}).observe(stage);
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
    }).observe(stage);
} else {
    visible = true;
    load();
}
