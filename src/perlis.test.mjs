import {existsSync} from 'node:fs';
import {portfolio} from '../assets/portfolio-projects.mjs';
import {visit} from '../assets/perlis-session.mjs';
import {stories,pickStories} from '../assets/perlis-stories.mjs';
// Run with node --test src/perlis.test.mjs. No browser or packages needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {companions} from '../assets/perlis-companions.mjs';
import {routine} from '../assets/perlis-routine.mjs';
import {cameraOffset} from '../assets/perlis-faiz.mjs';

const noop=()=>{};
const sky={night:true,sunX:70};
const ground=x=>180+Math.round(Math.sin(x/17)*4);
function field(activity,width=224,reduced=false,memory,album) {
    let faiz;
    const log=[];
    const speech={hide:noop,active:()=>false,say:key=>log.push(key),draw(t,f){faiz=f}};
    const ctx={save:noop,restore:noop,translate:noop,scale:noop};
    const pair=companions(ctx,{pixel:noop,line:noop,oval:noop,glow:noop},speech,
        width,ground,Math.round(width*.765),reduced,activity,memory,album);
    const cat=pair.cat;
    function frame(t,dt=1/24,wet=false,pointer) {
        const event=pair.step(t,dt,sky,wet,120,pointer);
        if (!reduced) {
            assert([cat.x,cat.floor,faiz.x,faiz.floor,cat.lift,faiz.sit].every(Number.isFinite));
            const margin=activity==='pick' ? -20 : 12;
            assert(cat.x>=margin && cat.x<=width-margin);
            assert(faiz.x>=16 && faiz.x<=width-16);
            assert.equal(cat.floor,ground(Math.round(cat.x))+5);
        }
        return {event,faiz,cat};
    }
    return {frame,pair,log};
}

test('Kangar routines favour rest, vary with the hour and avoid immediate repeats',()=>{
    const hours=[0,2,6,9,12,15,18,20,23];
    const expected=['yawn','nap','stretch','laptop','nap','rest','watch','moon','yawn'];
    hours.forEach((hour,i)=>{
        const pick=(roll,last)=>{
            const values=[roll,0];
            return routine(hour*60,hour<7||hour>=20,last,()=>values.shift());
        };
        assert.equal(pick(.69),expected[i]);
        assert.notEqual(pick(.69,expected[i]),expected[i]);
        assert.equal(pick(.70),'walk');
        assert.equal(pick(.95),hour<7||hour>=20?'meteor':'butterfly');
    });
});

test('a quiet hair sweep settles, can be triggered on the fringe and leaves face taps intact',()=>{
    const picks=[.5,.99];
    assert.equal(routine(720,false,'watch',()=>picks.shift()),'hair');
    assert.notEqual(routine(720,false,'hair',()=>.5),'hair');
    const {pair,frame}=field('hair');
    const {faiz:f}=frame(0);
    assert.equal(f.gesture,'hair');
    for(let i=1;i<=96;i++) {
        frame(i/24);
        pair.draw(i/24,true,noop);
    }
    assert.equal(f.gesture,'');
    const top=f.floor+cameraOffset(f,4).waist-29;
    assert(pair.hit(f.x,top,4,120));
    frame(4.5);
    assert.equal(f.gesture,'hair');
    pair.hit(f.x,top,4.5,120);
    frame(5);
    assert.equal(f.age,1);
    assert(pair.hit(f.x,f.floor-35,5,120));
    frame(5.1);
    assert.equal(f.pose,'wave');
    assert.equal(f.gesture,'');
});

test('each preview reaches its intended action, including delayed callbacks',()=>{
    const seen=new Set();
    const kinds=['walk','follow','watch','rub','photo','call','chase','zoom','stretch','yawn',
        'rest','nap','groom','moon','laptop','attention','coffee','doze','bomb','meteor','frog','butterfly','cuddle'];
    for(const kind of kinds) {
        let sulking=false;
        const {pair,frame}=field(kind,224,false,{remember(mood){sulking=mood==='sulking';}});
        for(let i=0;i<24*9;i++) {
            const t=i/24;
            const {faiz:f,cat:c,event}=frame(t);
            if(i%6===0) pair.draw(t,true,noop);
            if(event) seen.add(event);
            if(f.gesture) seen.add(f.gesture);
            if(kind==='follow' && f.pose==='call') seen.add('recall');
            if(kind==='cuddle' && f.sleeping && c.sleeping) seen.add('cuddle');
            if(f.review) seen.add('review');
            if(f.point) seen.add('point');
            if(c.groom) seen.add('wash');
            if(c.stretch) seen.add('cat stretch');
            if(c.chase && c.lift>5) seen.add('pounce');
            if(kind==='bomb' && Math.abs(t-f.shot)<.08 && c.lift>12) seen.add('photobomb');
            if(f.pose==='laptop') {
                assert.equal(c.lift,0);
                if(!c.walking) {
                    // After eight seconds an ignored Oyen may deliberately turn away.
                    if(sulking) assert(kind==='laptop' && t>8);
                    assert.equal(c.sulking,sulking);
                    assert.equal(c.facing,Math.sign(f.x-c.x)*(sulking ? -1 : 1));
                    const gap=(c.x-f.x)*f.facing;
                    assert(gap<=-24 || gap>=37);
                }
                if(f.sleeping && c.paw) seen.add('wake');
            }
        }
    }
    for(const key of ['meteor','pet','think','review','yawn','eyes','sip','photobomb','wash',
        'cuddle','cat stretch','pounce','point','recall','wake']) assert(seen.has(key),key);
});

test('Oyen walks and sits once when Faiz brakes on uneven ground',()=>{
    for(const width of [180,260,592,860]) for(const fps of [12,20,24]) {
        const {frame,pair}=field(null,width);
        frame(0);
        pair.grass(34,0);
        let previous=false,changes=0,stopped;
        for(let n=1;n<fps*14;n++) {
            const {faiz,cat}=frame(n/fps,1/fps);
            if(faiz.pose!=='walk') break;
            if(cat.walking!==previous) changes++;
            previous=cat.walking;
            if (!faiz.gait && !cat.walking) stopped??=n/fps;
            if (n/fps-stopped>.75) break;
        }
        assert.equal(changes,2);
        assert.equal(previous,false);
    }
});

test('hover, rain, moon, camera, leaves and gentle petting',()=>{
    const {frame,pair}=field('watch');
    const {faiz:f,cat:c}=frame(0);
    frame(.1,.1,false,{x:f.x-20,y:f.floor-39,pull:1});
    assert.notEqual(f.lookX,0);
    frame(.2,.1,false,{x:c.x,y:c.floor-9,pull:1});
    assert(c.alert);
    const lens=cameraOffset(f,.2);
    assert(pair.hit(f.x+f.facing*(lens.x+1),f.floor+lens.waist+lens.y,.2,120));
    frame(.3);
    assert.equal(f.pose,'photo');
    pair.lookUp(.4);
    frame(.5);
    assert(f.point);
    pair.catchLeaf({x:c.x,at:1},.6);
    frame(1);
    frame(1.3);
    assert(c.lift>14);
    for(let i=0;i<100;i++)frame(2+i/24,1/24,true);
    assert(f.umbrella && !f.gait && !c.walking && Math.abs(c.x-f.x)<32);
    const desk=field('laptop');
    for(let i=0;i<24;i++) desk.frame(i/24);
    desk.pair.pet(1);
    const resting=desk.frame(1.4).cat;
    assert.equal(resting.lift,0);
    assert(resting.happy);
});

test('reduced motion keeps the scene still and silent',()=>{
    const {frame,pair,log}=field('zoom',260,true);
    const x=pair.cat.x;
    for(let i=0;i<120;i++) frame(i,0,i>50);
    assert.equal(pair.cat.x,x);
    assert.equal(pair.cat.lift,0);
    assert.deepEqual(log,[]);
});

test('project picks exhaust the shared catalogue across pages and survive blocked storage',()=>{
    const store=new Map();
    const storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
    let time=1000;
    const open=()=>visit(storage,()=>.37,()=>time);
    const first=open();
    assert(!first.returning);
    first.remember('playful');
    assert(open().returning);
    assert.equal(open().mood,'playful');
    const cards=Array.from({length:portfolio.length},()=>open().next());
    assert.equal(new Set(cards.map(p=>p.project)).size,portfolio.length);
    assert.notEqual(open().next().project,cards.at(-1).project);
    assert(open().explored && !open().canSuggest);
    time+=121000;
    assert.equal(open().mood,null);
    assert(open().canSuggest);
    const blocked=visit({getItem(){throw Error()},setItem(){throw Error()}});
    assert.notEqual(blocked.next().project,blocked.next().project);
    for(const p of portfolio) {
        assert(p.name && p.kind && p.alt && p.title && p.paragraphs.length);
        assert.equal(new URL(p.url).protocol,'https:');
        assert(existsSync(new URL('../'+p.image,import.meta.url)));
    }
});

test('each project story opens a single card after its dialogue, even on a wide bank',()=>{
    for(const width of [184,592,940]) for(const kind of pickStories) {
        const events=[];
        let end=0,now=0;
        const speech={hide:noop,active:()=>now<end,say(k,words,t){
            end=t+(Array.isArray(words)?words:[words]).reduce((v,w,i)=>v+w.length*.044+(i%2?1.8:3.1)+.08,0);
        },draw:noop};
        const album={open:false,show(mode){assert(now>=end);events.push(mode);this.open=true;}};
        const pair=companions({}, {},speech,width,ground,Math.round(width*.765),false,kind,visit({}),album);
        for(let n=0;n<24*24;n++) {
            now=n/24;
            pair.step(now,1/24,sky,false,120);
        }
        assert.deepEqual(events,[kind],kind+' on '+width);
    }
});

test('the new story beats reach the renderer and finish without invalid coordinates',()=>{
    const seen=new Set();
    for(const kind of stories) {
        if(pickStories.includes(kind))continue;
        const {frame,pair,log}=field(kind);
        for(let i=0;i<24*(kind==='bug'?13:7);i++) {
            const t=i/24;
            const {faiz:f,cat:c,event}=frame(t,1/24,false,{x:84,y:135,pull:1});
            if(i%5===0) pair.draw(t,true,noop);
            if(f.gesture)seen.add(f.gesture);
            if(f.pockets)seen.add('pockets');
            if(f.fast)seen.add('fast');
            if(c.carry)seen.add(c.carry);
            if(event?.type)seen.add(event.type);
            for(const prop of ['box','peek','loaf','beg','spin','yawn','sleeping'])if(c[prop])seen.add(prop);
        }
        for(const topic of log)seen.add(topic);
    }
    for(const k of ['collar','watchtime','pockets','splash','selfie','phone','sigh','startle','hum','shy',
        'slap','laces','box','peek','loaf','beg','spin','yawn','sleeping','gift','leaf','idea','fast','win',
        'nudge','outtake','solved','point']) assert(seen.has(k),k);
});

test('manual browsing cancels the pending automatic card and keeps Oyen in play',()=>{
    const album={serial:0,open:false,show(){assert.fail('duplicate card');}};
    const {frame,pair}=field('pick',592,false,visit({}),album);
    for(let i=0;i<24*14;i++){
        if(i===22){album.open=true;album.serial++;}
        if(i===72) album.open=false;
        frame(i/24);
    }
    assert(pair.cat.x>0 && pair.cat.x<592);
});

test('the next page recognises petting and repeated greetings make Faiz shy',()=>{
    const store=new Map();
    const storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
    const first=visit(storage);
    const a=field(null,260,false,first);
    a.frame(0);
    a.pair.pet(.2);
    a.pair.pet(.7);
    assert.equal(first.mood,'playful');
    const next=visit(storage);
    const b=field(null,260,false,next);
    b.frame(0);
    b.frame(1);
    assert(b.log.includes('rememberCat'));
    for(const t of [4,4.3,4.6])b.pair.greet(t,120);
    assert.equal(next.mood,'shy');
    assert.equal(b.frame(5).faiz.gesture,'shy');
    first.next();
    next.restore();
    assert.notEqual(next.next().project,JSON.parse(store.values().next().value).seen[0]);
});
