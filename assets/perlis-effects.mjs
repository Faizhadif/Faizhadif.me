// Short UI sounds share one noise buffer. All sources go through the effects fader.
export function pixelEffects(ctx,output) {
    const noise = ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i=0;i<samples.length;i++) samples[i] = Math.random()*2-1;
    const live = new Set(), until = new Map();
    function ready(key,delay) {
        if (ctx.currentTime < until.get(key)) return false;
        until.set(key,ctx.currentTime+delay);
        return true;
    }
    function sound(type,hz,end,length,level,delay=0) {
        const t = ctx.currentTime+delay;
        const hiss = type==='noise';
        const source = hiss ? ctx.createBufferSource() : ctx.createOscillator();
        let signal = source;
        if (hiss) {
            source.buffer = noise;
            signal = ctx.createBiquadFilter();
            signal.type = 'bandpass';
            signal.Q.value = .78;
            source.connect(signal);
        } else source.type = type;
        signal.frequency.setValueAtTime(hz,t);
        signal.frequency.exponentialRampToValueAtTime(end,t+length);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0,t);
        env.gain.linearRampToValueAtTime(level,t+Math.min(length*.16,hiss ? .055 : .009));
        env.gain.exponentialRampToValueAtTime(.0001,t+length);
        signal.connect(env);
        env.connect(output);
        live.add(source);
        source.onended = () => {
            live.delete(source);
            source.disconnect();
            env.disconnect();
        };
        if (hiss) source.start(t,Math.random()*(1-length));
        else source.start(t);
        source.stop(t+length);
    }
    const tone = (...args)=>sound('sine',...args);
    const brush = (...args)=>sound('noise',...args);
    const cues = {
        tree() {brush(1900,600,.9,.32);brush(2900,950,.7,.19,.17);},
        leaf() {brush(2900,1400,.19,.09);},
        water() {tone(310,830,.21,.19);tone(480,1020,.14,.1,.11);brush(1200,400,.38,.13);},
        moon() {tone(660,659,.95,.105);tone(989,988,.86,.056,.09);},
        lamp() {brush(3500,900,.068,.27);tone(510,280,.065,.1,.038);},
        star() {tone(790,1430,.52,.067);tone(1320,1640,.63,.04,.12);},
        step() {brush(760,260,.16,.17);tone(108,61,.095,.046);},
        shutter() {brush(3500,520,.09,.42);brush(2400,900,.16,.29,.085);tone(210,128,.1,.084,.09);},
        key() {brush(2400+Math.random()*1200,680,.067,.115);tone(425,260,.05,.025);},
        laptop() {brush(700,1650,.24,.13);tone(260,130,.08,.08,.15);},
        hair() {brush(3400,1250,.34,.14);brush(1800,3200,.27,.078,.2);},
        heart() {tone(410,930,.13,.096);},
        print() {brush(1700,380,.68,.21);sound('triangle',185,225,.48,.052);brush(2800,900,.17,.18,.41);},
        flip() {brush(750,3600,.29,.23);brush(2600,580,.23,.16,.1);},
        idea() {tone(1200,1190,.44,.079);},
        win() {tone(576,615,.24,.091);tone(864,900,.34,.078,.115);}
    };
    const gaps = {key:.067,step:.15,leaf:.52,star:1.4,heart:1.3,shutter:.6,hair:.7};
    return {
        play(key) {
            if (cues[key] && ready(key,gaps[key] ?? .23)) cues[key]();
        },
        letter(words,from,to,topic) {
            const sleepy = /sleep|nap|doze|yawn|night/i.test(topic+' '+words);
            const shy = topic==='bashful';
            const excited = words.includes('!');
            const stride = sleepy || shy ? 3 : 2;
            const i = Math.floor((to-1)/stride)*stride;
            if (i<from || !/[a-z0-9]/i.test(words[i]) || !ready('letter',.077)) return;
            const pitch = (sleepy ? 310 : shy ? 380 : excited ? 590 : 480) + words.charCodeAt(i)%9*12;
            sound('triangle',pitch,pitch*.84,sleepy ? .085 : .062,shy ? .044 : .066);
            if (!from && (topic==='startle' || topic==='outtake')) tone(pitch,pitch*1.3,.06,.048,.054);
        },
        stop() {for (const s of live) s.stop();}
    };
}

// Read the rendered pose transitions, never run a second animation clock.
export function actorCues(play,meow,purr) {
    let last = {};
    return (action,f,c,t)=>{
        const desk = f.pose==='laptop';
        const typing = desk && !f.gesture && !f.sleeping;
        const tap = typing ? Math.floor(t*(f.fast?23:11)/Math.PI) : null;
        const foot = f.gait ? Math.sign(f.gait.swing) : 0;
        const photo = f.shot>=0 && t>=f.shot && t-f.shot<.22;
        if (foot && last.foot && foot!==last.foot) play('step');
        if (desk && !last.desk) play('laptop');
        if (typing && last.tap!=null && tap!==last.tap) play('key');
        if (photo && last.shot!==f.shot) play('shutter');
        if (f.gesture!==last.gesture && ['hair','idea','win'].includes(f.gesture)) play(f.gesture);
        if (f.gesture==='hair' && last.age<2 && f.age>=2) play('hair');
        const heart = c.happy && !c.lift && !c.speaking;
        if (heart && !last.heart) play('heart');
        if (c.beg && !last.beg) meow('hungry');
        else if (c.sulking && !last.sulking) meow('grumpy');
        else if (c.yawn && !last.yawn) meow('sleepy');
        else if (action!==last.action && ['sulk','startle','zoom'].includes(action))
            meow(action==='sulk'?'grumpy':'playful');
        purr(c.sleeping ? .29 : t-c.purr<2 || (c.happy && action==='rub') ? .55 : 0);
        last = {foot:foot || (f.gait ? last.foot : 0),desk,tap,shot:photo?f.shot:null,
            gesture:f.gesture,age:f.age,heart,sulking:c.sulking,beg:c.beg,yawn:c.yawn,action};
    };
}
