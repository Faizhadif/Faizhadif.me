// Run with node --test src/perlis.test.mjs. No browser or packages needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {companions} from '../assets/perlis-companions.mjs';
import {routine} from '../assets/perlis-routine.mjs';
import {cameraOffset} from '../assets/perlis-faiz.mjs';

const noop=()=>{};
const sky={night:true,sunX:70};
const ground=x=>180+Math.round(Math.sin(x/17)*4);
function field(activity,width=224,reduced=false) {
    let faiz;
    const log=[];
    const speech={hide:noop,active:()=>false,say:key=>log.push(key),draw(t,f){faiz=f}};
    const ctx={save:noop,restore:noop,translate:noop,scale:noop};
    const pair=companions(ctx,{pixel:noop,line:noop,oval:noop,glow:noop},speech,
        width,ground,Math.round(width*.765),reduced,activity);
    const cat=pair.cat;
    function frame(t,dt=1/24,wet=false,pointer) {
        const event=pair.step(t,dt,sky,wet,120,pointer);
        if (!reduced) {
            assert([cat.x,cat.floor,faiz.x,faiz.floor,cat.lift,faiz.sit].every(Number.isFinite));
            assert(cat.x>=12 && cat.x<=width-12);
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
        const {pair,frame}=field(kind);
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
                    assert.equal(c.facing,Math.sign(f.x-c.x));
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
