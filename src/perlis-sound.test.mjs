import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate as flush} from 'node:timers/promises';
import {preferences,proximity,soundscape,soundEngine} from '../assets/perlis-sound.mjs';
import {actorCues} from '../assets/perlis-effects.mjs';

test('fade starts just before arrival and reaches zero at exit on phone and desktop',()=>{
    for (const [height,vh] of [[324,760],[690,940],[460,350]]) {
        const volume = (depth,near)=>proximity({top:vh-depth,bottom:vh-depth+height,height},vh,near);
        assert.equal(volume(-250,true),0);
        assert(volume(-50,true)>0);
        assert.equal(volume(0,false),0);
        for (const near of [true,false]) {
            for(let i=-250;i<Math.min(height,vh);i++) assert(volume(i+1,near)>=volume(i,near));
            assert.equal(volume(Math.min(height,vh),near),1);
        }
        assert.equal(volume(height+vh+50,false),0);
    }
});

test('time and passing showers choose matched pairs',()=>{
    for (const [minute,music,ambient] of [[460,'dawn','birds'],[780,'day','grass'],
        [1120,'dusk','sunset'],[90,'night','pond']]) {
        assert.deepEqual(soundscape(minute,false),[music,ambient]);
        assert.deepEqual(soundscape(minute,true),['rain','shower']);
    }
    assert.deepEqual(preferences({enabled:'false',music:-1,ambience:0,effects:105,oyen:35}),
        {enabled:false,music:25,ambience:0,effects:50,oyen:35});
});

function audio() {
    const nodes=[],requests=[],started=[];
    const param = ()=>({setValueAtTime(v){this.value=v;},setTargetAtTime(v,t,s){this.target=[v,t,s];},
        cancelScheduledValues(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}});
    function node() {
        const n={gain:param(),frequency:param(),Q:{},connect(dest){this.output=dest;},disconnect(){},
            start(...when){started.push([this.buffer,...when]);},stop(){this.stopped=true;}};
        nodes.push(n);
        return n;
    }
    const ctx={currentTime:0,state:'running',sampleRate:8000,destination:{},createGain:node,
        createBufferSource:node,createBiquadFilter:node,createOscillator:node,
        createBuffer(){return {getChannelData:()=>new Float32Array(8000)};},
        decodeAudioData:name=>Promise.resolve(name)};
    const prefs=preferences({enabled:true});
    const engine=soundEngine(ctx,prefs,url=>{
        const name=url.pathname.split('/').pop();
        requests.push(name);
        return Promise.resolve({ok:true,arrayBuffer:()=>Promise.resolve(name)});
    });
    return {engine,prefs,ctx,requests,started,nodes};
}

test('scroll changes only the shared master, quick re-entry and rain never double the loops',async()=>{
    const {engine:e,requests,started,nodes,ctx}=audio();
    e.weather(90,false);
    assert.equal(requests.length,0);
    e.distance(.3);
    e.weather(90,true);
    e.weather(90,false);
    e.distance(0);
    e.distance(.7);
    await flush();
    assert.deepEqual(started.map(s=>s[0]),['night.mp3','pond.mp3']);
    assert.equal(nodes[0].gain.target[0],.7);
    e.weather(90,true);
    await flush();
    assert.equal(nodes.filter(n=>n.loop && !n.stopped).length,2);
    e.effect('tree');
    e.voice({voice:'cat',words:'Meow!'},0,1,'cat',{});
    await flush();
    assert.equal(nodes.filter(n=>n.output===ctx.destination).length,1);
    assert(nodes.filter(n=>n.output===ctx.destination).includes(nodes[0]));
    e.distance(0);
    assert.equal(nodes[0].gain.target[0],0);
    assert(nodes[0].gain.target[2]>0);
    const before=started.length;
    e.effect('water');
    e.voice({voice:'faiz',words:'Hi!'},0,1,'hello',{});
    e.quiet();
    assert.equal(started.length,before);
    assert.equal(nodes[0].gain.value,0);
});

test('text skips pauses, cats use a single call per bubble and stale sounds are discarded',async()=>{
    const {engine:e,prefs,started,requests,ctx}=audio();
    prefs.ambience=prefs.music=0;
    e.weather(0,false);
    e.distance(1);
    await flush();
    assert.deepEqual(requests,['oyen.mp3']);
    const line={voice:'faiz',words:'Hi.'};
    e.voice(line,0,1,'hello',{});
    ctx.currentTime=.1;
    e.voice(line,1,3,'hello',{});
    assert.equal(started.length,1);
    const cat={voice:'cat',words:'Meow!'};
    for (let i=0;i<5;i++) e.voice(cat,i,i+1,'cat',{});
    await flush();
    assert.equal(started.length,2);
    assert.equal(started[1][0],'oyen.mp3');
    assert(started[1][2]+started[1][3]<=24);
    ctx.currentTime=2;
    e.voice(cat,0,1,'cat',{});
    e.distance(0);
    await flush();
    assert.equal(started.length,2);
});

test('actor cues follow poses once and pause typing during a hair sweep',()=>{
    const sounds=[];
    const tick=actorCues(k=>sounds.push(k),k=>sounds.push(k),()=>{});
    const f={pose:'laptop',age:0};
    const c={};
    for(let i=0;i<10;i++) tick('laptop',f,c,i/24);
    assert.deepEqual(sounds,['laptop','key']);
    f.gesture='hair';
    c.sulking=true;
    for(let i=0;i<90;i++) {
        f.age=i/24;
        tick('laptop',f,c,1+i/24);
    }
    assert.deepEqual(sounds,['laptop','key','hair','grumpy','hair']);
});
