import {preferences, defaults, proximity, soundEngine} from './perlis-sound.mjs';

const storageKey = 'perlis.sound.v1';
const channels = Object.keys(defaults);
export function perlisMixer(canvas,album,readTime) {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return null;
    let saved;
    try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch {}
    const prefs = preferences(saved);
    const stage = canvas.parentElement;
    const control = document.createElement('div');
    control.className = 'perlis-audio';
    control.innerHTML = `
        <div class="sound-bar">
            <button type="button" class="sound-toggle">
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                    <path fill="currentColor" d="M1 6h3V4h2V2h2v14H6v-2H4v-2H1Z"/>
                    <path class="sound-off" stroke="currentColor" stroke-width="2" d="m11 6 6 6m0-6-6 6"/>
                    <path class="sound-on" fill="currentColor" d="M10 6h2v6h-2Zm4-3h2v12h-2Z"/>
                </svg><span>Sound off</span>
            </button>
            <button type="button" class="sound-settings" aria-label="Sound settings" aria-expanded="false" aria-controls="perlis-levels">
                <svg width="17" height="16" viewBox="0 0 17 16" aria-hidden="true" fill="currentColor">
                    <path d="M0 4h17v2H0zm0 6h17v2H0zM4 2h3v6H4zm6 6h3v6h-3z"/>
                </svg>
            </button>
        </div>
        <div id="perlis-levels" class="sound-panel" role="group" aria-label="Sounds of Perlis" hidden>
            <div class="sound-title"><strong>Sounds of Perlis</strong><button type="button" class="sound-mute"></button></div>
            ${channels.map(key=>`<label>${key[0].toUpperCase()+key.slice(1)}
                <input type="range" min="0" max="100" value="${prefs[key]}" name="${key}">
                <span aria-hidden="true">${prefs[key]}%</span></label>`).join('')}
        </div>`;
    stage.append(control);
    const find = selector=>control.querySelector(selector);
    const toggle = find('.sound-toggle'), settings = find('.sound-settings');
    const panel = find('.sound-panel'), mute = find('.sound-mute');
    let ctx, engine, timer, frame, level = 0, near = false, previousDepth = -Infinity;
    let wake = false, unlocked = false;
    let minute = readTime(), wet = false;
    function store() {
        try { localStorage.setItem(storageKey,JSON.stringify(prefs)); } catch {}
    }
    function display() {
        if (ctx?.state==='running') unlocked = true;
        const on = prefs.enabled && ctx?.state==='running';
        toggle.setAttribute('aria-pressed',String(on));
        toggle.querySelector('span').textContent = on ? 'Sound on' : 'Sound off';
        mute.textContent = on ? 'Mute all' : 'Unmute';
    }
    function sleep() {
        clearTimeout(timer);
        engine?.quiet();
        wake = true;
        if (ctx && ctx.state!=='closed' && ctx.state!=='suspended') ctx.suspend().catch(()=>{});
    }
    function sync(gesture=false) {
        clearTimeout(timer);
        if (document.hidden) { sleep(); return; }
        if (!prefs.enabled || !level) {
            engine?.distance(0);
            if (ctx && ctx.state!=='suspended') timer = setTimeout(sleep,prefs.enabled ? 850 : 120);
            display();
            return;
        }
        if (control.hidden) return;
        if (!ctx) {
            try {
                ctx = new Context();
                engine = soundEngine(ctx,prefs);
                // Leave a browser-blocked context alone until a real user gesture.
                if (ctx.state==='running') display();
                ctx.onstatechange = ()=>{
                    display();
                    if (ctx.state==='running' && prefs.enabled && level) sync();
                };
            } catch {
                control.hidden = true;
                return;
            }
        }
        if ((wake && unlocked) || (gesture && ctx.state!=='running')) {
            wake = false;
            ctx.resume().then(display).catch(display);
        }
        if (!unlocked && ctx.state!=='running') return;
        engine.weather(minute,wet);
        engine.distance(level);
        if (gesture) display();
    }
    function measure(gesture=false) {
        frame = 0;
        const rect = canvas.getBoundingClientRect();
        const depth = Math.min(innerHeight-rect.top,rect.bottom);
        if (depth !== previousDepth) {
            // Keep a soft lead-in until the scene fills the mix. No sound past the exit.
            if (depth < previousDepth && depth<=0) near = false;
            else if (depth > previousDepth && depth<=0) near = true;
            else if (depth >= Math.min(innerHeight,rect.height)*.62) near = false;
            previousDepth = depth;
        }
        const next = proximity(rect,innerHeight,near);
        if (next===level && !gesture) return;
        if (!wet && next && level<=0) minute = readTime();
        level = next;
        if (prefs.enabled || gesture) sync(gesture);
    }
    function schedule() {
        if (!frame) frame = requestAnimationFrame(()=>measure());
    }
    function change() {
        prefs.enabled = !(prefs.enabled && ctx?.state==='running');
        store();
        measure(true);
    }
    toggle.addEventListener('click',change);
    mute.addEventListener('click',change);
    function expand(open) {
        if (open && album.open) album.close();
        panel.hidden = !open;
        settings.setAttribute('aria-expanded',String(open));
    }
    settings.addEventListener('click',()=>expand(panel.hidden));
    control.addEventListener('keydown',e=>{
        if (e.key==='Escape' && !panel.hidden) {
            expand(false);
            settings.focus({preventScroll:true});
        }
    });
    for (const event of ['pointerdown','focusin']) {
        document.addEventListener(event,e=>{
            if (!panel.hidden && !control.contains(e.target)) expand(false);
        });
    }
    for (const key of channels) {
        const slider = find('[name="'+key+'"]');
        slider.addEventListener('input',()=>{
            prefs[key] = slider.valueAsNumber;
            slider.nextElementSibling.textContent = slider.value+'%';
            slider.setAttribute('aria-valuetext',slider.value+'%');
            engine?.adjust(key);
            store();
        });
        slider.setAttribute('aria-valuetext',slider.value+'%');
    }
    // A new document may need a trusted gesture to restore an opted-in session.
    for (const event of ['click','keydown']) {
        document.addEventListener(event,e=>{
            if (prefs.enabled && level && ctx?.state!=='running' && !control.contains(e.target)) measure(true);
        },true);
    }
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule);
    if (window.ResizeObserver) new ResizeObserver(schedule).observe(document.body);
    function restore() {
        if (document.hidden) sleep();
        else { level = -1; measure(); }
    }
    document.addEventListener('visibilitychange',restore);
    window.addEventListener('pagehide',sleep);
    window.addEventListener('pageshow',restore);
    display();
    schedule();
    return {
        weather(time,rain) {
            if (minute===time && wet===rain) return;
            minute = time;
            wet = rain;
            engine?.weather(minute,wet);
        },
        effect(name) { engine?.effect(name); },
        voice(...args) { engine?.voice(...args); },
        actors(...args) { engine?.actors(...args); }
    };
}
