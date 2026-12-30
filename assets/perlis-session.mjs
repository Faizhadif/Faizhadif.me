import {portfolio} from './portfolio-projects.mjs';

const key='perlis.visit.v1';
const moods=['happy','sleepy','curious','playful','shy','focused','sulking'];

// Only scene choices live in this tab. A blocked storage API leaves an in-memory visit.
export function visit(storage,random=Math.random,now=Date.now) {
    let data={};
    function restore() {
        try {
            storage ??= window.sessionStorage;
            const saved=JSON.parse(storage.getItem(key));
            if(saved && typeof saved==='object' && !Array.isArray(saved)) data=saved;
        } catch {}
    }
    restore();
    const returning=!!data.met;
    function save() {
        try { storage?.setItem(key,JSON.stringify(data)); } catch {}
    }
    const valid=new Set(portfolio.map(p=>p.project));
    function next() {
        const shown=new Set(Array.isArray(data.seen) ? data.seen.filter(id=>valid.has(id)) : []);
        if(shown.size===portfolio.length) shown.clear();
        const choices=portfolio.filter(p=>!shown.has(p.project) && p.project!==data.last);
        const pick=choices[Math.floor(random()*choices.length)] || portfolio.find(p=>!shown.has(p.project));
        shown.add(pick.project);
        data.last=pick.project;
        data.seen=[...shown];
        data.explored=Math.max(Number(data.explored)||0,shown.size);
        data.pickTime=now();
        save();
        return pick;
    }
    return {
        next, returning, restore,
        get canSuggest(){return !data.pickTime || now()-data.pickTime>90000;},
        get explored(){return data.explored>=3;},
        get mood(){return data.until>now() && moods.includes(data.mood) ? data.mood : null;},
        remember(mood){
            if(!moods.includes(mood) || (data.met && this.mood===mood)) return;
            data.met=true;
            data.mood=mood;
            data.until=now()+120000;
            save();
        }
    };
}
