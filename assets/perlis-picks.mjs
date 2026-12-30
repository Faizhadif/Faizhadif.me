// Keep links and controls in the DOM so the pixel scene also works by keyboard.
export function projectPicks(canvas,visit,speech,effect) {
    const stage=canvas.parentElement;
    const paw='<svg viewBox="0 0 16 14" width="18" height="16" aria-hidden="true"><path fill="currentColor" d="M4 0h3v4H4zm5 0h3v4H9zM0 4h3v4H0zm13 0h3v4h-3zM6 6h4v2h2v2h2v3h-4v-1H6v1H2v-3h2V8h2z"/></svg>';
    const trigger=document.createElement('button');
    trigger.type='button';
    trigger.className='picks-trigger';
    trigger.innerHTML=paw+"Oyen&rsquo;s picks";
    trigger.setAttribute('aria-expanded','false');
    trigger.setAttribute('aria-controls','oyen-pick');
    const card=document.createElement('section');
    card.id='oyen-pick';
    card.className='picks-card';
    card.hidden=true;
    card.setAttribute('aria-label',"Oyen's project pick");
    card.innerHTML=`<div class="picks-top">${paw} OYEN&rsquo;S PICK
            <button type="button" aria-label="Close project preview" class="picks-close">&times;</button></div>
        <div class="picks-content" aria-live="polite" aria-atomic="true">
            <img alt="" decoding="async"><div><strong></strong><span></span></div>
        </div>
        <div class="picks-actions">
            <a target="_blank" rel="noopener noreferrer">View project <span aria-hidden="true">&#8599;</span></a>
            <button type="button" class="picks-next">Another <span aria-hidden="true">&#8635;</span></button>
        </div>
        <a class="picks-contact" hidden>Discuss your project &#8599;</a>`;
    stage.append(trigger,card);
    const find=s=>card.querySelector(s);
    const contact=find('.picks-contact');
    contact.href=document.getElementById('start-project')?'#start-project':'index.html#start-project';
    const closeButton=find('.picks-close');
    const cover=find('img');
    let clock=0,until=0,invited=false,serial=0,right=false;
    function show(mode='manual') {
        if (mode!=='manual' && stage.querySelector('.sound-panel:not([hidden])')) return;
        const item=visit.next();
        speech.hide();
        serial++;
        until=clock+14;
        card.dataset.mode=mode;
        cover.src=item.image;
        find('strong').textContent=item.name;
        find('.picks-content span').textContent=item.kind;
        const view=find('.picks-actions a');
        view.href=item.url;
        view.setAttribute('aria-label','View '+item.name+' (opens in a new tab)');
        contact.hidden=!visit.explored;
        trigger.setAttribute('aria-expanded','true');
        const opening=card.hidden;
        effect?.(opening?'print':'flip');
        if(opening) card.classList.toggle('picks-right',right);
        card.hidden=false;
        trigger.hidden=true;
        if(opening && mode==='manual') closeButton.focus({preventScroll:true});
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches) {
            cover.animate([{opacity:.25,filter:'brightness(2.4)'},{opacity:1,filter:'brightness(1)'}],
                {duration:mode==='polaroid'?1150:340,easing:'ease-out'});
        }
    }
    function close(offer=false) {
        const focused=card.contains(document.activeElement);
        card.hidden=true;
        trigger.hidden=false;
        trigger.setAttribute('aria-expanded','false');
        if(focused) trigger.focus({preventScroll:true});
        if(offer && visit.explored && !invited && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
            invited=true;
            speech.say('project',["You've seen a few of my projects.",'Meow!',"Shall we build something together?"],clock);
        }
    }
    trigger.addEventListener('click',()=>show());
    closeButton.addEventListener('click',()=>close(true));
    find('.picks-next').addEventListener('click',()=>show());
    contact.addEventListener('click',()=>close());
    stage.addEventListener('keydown',e=>{
        if(e.key==='Escape' && !card.hidden){e.preventDefault();close();}
    });
    return {
        show, close,
        position(leftHalf){right=leftHalf;},
        get open(){return !card.hidden;},
        get serial(){return serial;},
        tick(t){
            clock=t;
            if(card.hidden) return;
            if(card.matches(':hover,:focus-within')) until=t+14;
            if(t>=until) close(true);
        }
    };
}
