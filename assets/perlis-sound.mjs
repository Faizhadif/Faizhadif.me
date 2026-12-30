import {pixelEffects, actorCues} from './perlis-effects.mjs';

export const defaults = {music:25, ambience:35, effects:50, oyen:65};
export function preferences(saved) {
    const result = {enabled:saved?.enabled === true, ...defaults};
    for (const key of Object.keys(defaults)) {
        const v = saved?.[key];
        if (Number.isInteger(v) && v >= 0 && v <= 100) result[key] = v;
    }
    return result;
}

export function soundscape(minute, wet) {
    if (wet) return ['rain','shower'];
    if (minute < 390 || minute >= 1200) return ['night','pond'];
    if (minute < 570) return ['dawn','birds'];
    return minute < 1080 ? ['day','grass'] : ['dusk','sunset'];
}

// A quiet lead-in before the sky appears. Leaving the frame always goes to silence.
export function proximity({top,bottom,height}, viewport, approaching) {
    if (!(height > 0 && viewport > 0)) return 0;
    const depth = Math.min(viewport-top, bottom);
    const lead = approaching ? Math.min(220,viewport*.24) : 0;
    const full = Math.min(viewport,height)*.62;
    const ease = x=>x*x*(3-2*x);
    if (depth<0) return lead ? .08*ease(Math.max(0,1+depth/lead)) : 0;
    const visible = ease(Math.min(1,depth/full));
    return lead ? .08+.92*visible : visible;
}

const calls = {
    playful:[0,4,5,7,8], sleepy:[1,7,15,16,17], hungry:[3,12,13,14],
    grumpy:[9,10,11,19], curious:[2,4,6,15,18], happy:[0,1,2,6,8,16,19]
};
export function soundEngine(ctx, prefs, fetchClip = fetch) {
    function gain(output,value) {
        const node = ctx.createGain();
        node.gain.value = value;
        node.connect(output);
        return node;
    }
    const master = gain(ctx.destination,0);
    const bus = {};
    for (const key of Object.keys(defaults)) bus[key] = gain(master,prefs[key]/100);
    const duck = gain(bus.music,1);
    const buffers = new Map(), loops = new Map(), shots = new Set();
    const effects = pixelEffects(ctx,bus.effects);
    let volume = 0, minute, wet, purr = 0, lastCall = -1, nextCall = 0, generation = 0;
    function ramp(node,value,seconds) {
        const now = ctx.currentTime;
        node.gain.cancelScheduledValues(now);
        node.gain.setTargetAtTime(value,now,seconds);
    }
    function load(name) {
        if (!buffers.has(name)) {
            const job = fetchClip(new URL('./perlis-audio/'+name+'.mp3',import.meta.url))
                .then(response => {
                    if (!response.ok) throw Error('Audio HTTP '+response.status);
                    return response.arrayBuffer();
                }).then(bytes => ctx.decodeAudioData(bytes)).catch(error => {
                    buffers.delete(name);
                    console.warn('Perlis audio unavailable:',name,error.message);
                    return null;
                });
            buffers.set(name,job);
        }
        return buffers.get(name);
    }
    // Keep the old loop audible until the new recording is ready, even on a slow connection.
    function loop(key,output,name,level) {
        let slot = loops.get(key);
        if (!slot) {
            slot = {};
            loops.set(key,slot);
        }
        slot.level = level;
        if (slot.wanted === name) {
            if (slot.playing === name && slot.node) ramp(slot.node,level,.22);
            return;
        }
        slot.wanted = name;
        const revision = slot.revision = (slot.revision || 0)+1;
        if (slot.playing === name) return;
        const swap = buffer => {
            if (slot.revision !== revision || slot.wanted !== name || !volume) return;
            if (name && !buffer) { slot.wanted = undefined; return; }
            if (slot.source) {
                ramp(slot.node,0,.38);
                slot.source.stop(ctx.currentTime+2.4);
                slot.source = slot.node = null;
            }
            slot.playing = name;
            if (!buffer) return;
            const source = ctx.createBufferSource();
            source.buffer = buffer;
            source.loop = true;
            slot.source = source;
            slot.node = gain(output,0);
            source.connect(slot.node);
            const node = slot.node;
            source.onended = () => {source.disconnect();node.disconnect();};
            source.start();
            ramp(slot.node,slot.level,.38);
        };
        if (name) load(name).then(swap);
        else swap(null);
    }
    function mix() {
        if (!volume) return;
        const [music,ambience] = soundscape(minute,wet);
        loop('music',duck,prefs.music ? music : null,.82);
        loop('ambience',bus.ambience,prefs.ambience ? ambience : null,.85);
        loop('purr',bus.oyen,prefs.oyen && purr ? 'purr' : null,purr);
        if (prefs.oyen) load('oyen');
    }
    function distance(value) {
        if (volume === value) return;
        const wasOn = !!volume;
        volume = value;
        ramp(master,value,!prefs.enabled ? .016 : value > 0 ? .16 : .115);
        if (!wasOn && value) mix();
        if (!value) {
            generation++;
            for (const slot of loops.values()) slot.wanted = slot.playing;
        }
    }
    function quiet() {
        distance(0);
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setValueAtTime(0,ctx.currentTime);
        for (const shot of shots) shot.stop();
        effects.stop();
    }
    function effect(name) {
        if (volume && prefs.effects && ctx.state === 'running') effects.play(name);
    }
    function meow(mood,double=false) {
        if (!volume || !prefs.oyen || ctx.state !== 'running' || ctx.currentTime < nextCall) return;
        const token = generation;
        const at = ctx.currentTime;
        nextCall = at + 1.45;
        load('oyen').then(buffer => {
            if (!buffer || token !== generation || !prefs.oyen || ctx.currentTime-at > .45) return;
            const choices = (calls[mood] || calls.happy).filter(i=>i!==lastCall);
            lastCall = choices[Math.floor(Math.random()*choices.length)];
            const now = ctx.currentTime;
            function call(index,delay) {
                const source = ctx.createBufferSource();
                source.buffer = buffer;
                source.connect(bus.oyen);
                shots.add(source);
                source.onended = () => {shots.delete(source);source.disconnect();};
                // Each call occupies a separate padded 1.2 second slot in the atlas.
                source.start(now+delay,index*1.2,1.18);
            }
            if (double) {
                call(lastCall===5 ? 7 : 5,0);
                nextCall = now+1.95;
            }
            call(lastCall,double ? .63 : 0);
            ramp(duck,.48,.045);
            duck.gain.setTargetAtTime(1,now+(double ? 1.35 : .72),.23);
        });
    }
    const actors = actorCues(effect,meow,level=>{
        if (purr !== level) {purr = level;mix();}
    });
    return {
        distance, quiet, effect, actors,
        adjust(key) {
            ramp(bus[key],prefs[key]/100,.028);
            mix();
        },
        weather(time,rain) {
            if (minute === time && wet === rain) return;
            minute = time;
            wet = rain;
            mix();
        },
        voice(page,from,to,topic,cat) {
            if (page.voice === 'cat') {
                if (!from && /[a-z]/i.test(page.words)) {
                    const mood = cat.sleeping ? 'sleepy' : cat.beg ? 'hungry' : cat.sulking ? 'grumpy' :
                        cat.happy ? 'happy' : cat.lift ? 'playful' : 'curious';
                    meow(mood,/meow meow/i.test(page.words));
                }
            } else if (volume && prefs.effects && ctx.state === 'running') {
                effects.letter(page.words,from,to,topic);
            }
        }
    };
}
