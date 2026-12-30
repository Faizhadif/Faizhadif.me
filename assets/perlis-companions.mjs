import {storyDirector,stories,nextStory,pickStories} from './perlis-stories.mjs';
import {routine} from './perlis-routine.mjs?v=hair-1';
import {drawAccents} from './perlis-accents.mjs?v=picks-1';
import {dialogue} from './perlis-dialogue.mjs?v=picks-1';
import {drawFaiz,planWalk,cameraOffset} from './perlis-faiz.mjs?v=picks-1';

// One visible-time clock for the landscape, both characters and the lettering.
export function prepareSpeech(canvas,voice) {
    const stage = document.createElement('div');
    stage.className = 'perlis-stage';
    canvas.before(stage);
    const text = document.createElement('span');
    const rest = document.createElement('span');
    rest.className = 'perlis-rest';
    text.setAttribute('aria-hidden','true');
    rest.setAttribute('aria-hidden','true');
    const link = document.createElement('a');
    link.href = document.getElementById('start-project') ? '#start-project' : 'index.html#start-project';
    link.className = 'perlis-invite';
    link.textContent = 'Start a project ↗';
    const balloon = document.createElement('div');
    balloon.className = 'perlis-speech';
    balloon.setAttribute('role','group');
    balloon.hidden = true;
    balloon.append(text,rest,link);
    stage.append(canvas,balloon);
    let page, count, pages, topic, began, span, area;
    const hide = () => {
        balloon.hidden = true;
        page = null;
    };
    function next(t) {
        page = pages.shift();
        if (!page) return hide();
        began = t;
        count = 0;
        text.textContent = '';
        rest.textContent = page.words;
        balloon.dataset.voice = page.voice;
        balloon.setAttribute('aria-label',(page.voice === 'cat' ? 'Oyen' : 'Faiz') + ' says ' + page.words);
        link.hidden = topic !== 'project' || pages.length>0;
        balloon.hidden = false;
        // Measure once per line. The invisible suffix reserves its final width.
        span = balloon.offsetWidth;
        area = stage.clientWidth;
    }
    function say(key,words,t) {
        topic = key;
        pages = (Array.isArray(words)? words : [words]).map((line,i)=>({
            words:line,voice:key==='cat' || i%2 ? 'cat' : 'faiz'
        }));
        next(t);
    }
    function draw(t,faiz,cat) {
        if (!page) return;
        const age = t-began;
        const typing = page.words.length*.044;
        const hold = topic==='project' ? 6 : page.voice==='cat' ? 1.8 : 3.1;
        if(age > typing+hold && !balloon.matches(':focus-within,:hover')) {
            next(t);
            return;
        }
        const n = Math.min(page.words.length,1+Math.floor(age/.044));
        if(n!==count) {
            voice?.(page,count,n,topic,cat);
            text.textContent=page.words.slice(0,n);
            rest.textContent=page.words.slice(n);
            count=n;
        }
        const kitten = page.voice === 'cat';
        const x = Math.round((kitten ? cat.x : faiz.x)/canvas.width*area);
        const scale = area/canvas.width;
        const limit = n => Math.max(12,Math.min(area-span-12,n));
        let left = limit(x-Math.round(span/2));
        let y = faiz.floor-(faiz.umbrella ? 75 : faiz.seated ? 46 : 56);
        if (kitten) {
            const head = Math.round(faiz.x*scale);
            const gap = Math.round(14*scale);
            const offset = x > head ? Math.max(left,head+gap) : Math.min(left,head-gap-span);
            const side = limit(offset);
            if (x > side+10 && x < side+span-10 && (side>=head+gap || side+span<=head-gap)) {
                left = side;
                y = cat.floor-cat.lift-25-16/scale;
            }
        }
        balloon.style.left = left+'px';
        balloon.style.setProperty('--tail',(x-left)+'px');
        balloon.style.bottom = (100-y/canvas.height*100).toFixed(2)+'%';
        if ((age<typing+.22 && !/[ .,!?]/.test(page.words[n-1])) || (kitten && age<.62)) {
            if (kitten) cat.speaking = true;
            else faiz.speaking = true;
        }
    }
    return {say,draw,hide,active:()=>!!page};
}

const previews=new Set([...stories,'walk','follow','watch','rub','photo','call','chase','zoom','stretch','yawn','hair','rest',
    'nap','groom','moon','laptop','attention','coffee','doze','bomb','meteor','frog','butterfly','cuddle']);

export function companions(ctx,tools,speech,width,ground,treeX,reduced,previewActivity=null,visit,album,sound) {
    const {min,max,abs,round,sin} = Math;
    const rand = Math.random;
    const talk = dialogue(rand);
    const clamp = x => max(20,min(width-20,x));
    const home = treeX-min(48,width*.13);
    const start = clamp(home-min(54,width*.2));
    const cat = {x:home,target:home,facing:-1,lift:0,jump:-2,speed:25,stride:0,walking:false};
    const faiz = {sit:0,x:start,target:start,facing:1,speed:18,gait:null,shot:-2,pose:'idle'};
    const floorAt = x => ground(round(x))+3;
    const working = ['laptop','attention','coffee','doze'];
    const sleeping = ['nap','cuddle'];
    let action, began, until, nextSpeech, rain, lastAction, approach, phase, first=true;
    let pets=0, lastFlash=-3, nextVisitor=46+rand()*18, afterWalk, leaf, meteor;
    const director=storyDirector({faiz,cat,width,treeX,catTo,speak,shoot,visit,album,speech});
    let suggestAt=Infinity,lastGreeting=-5,greetings=0,curiousSince,followingPointer=false,pockets=false;
    speech.hide();

    function catTo(x,speed=38) {
        cat.target=clamp(x);
        cat.speed=speed;
        cat.sleeping=false;
    }
    function speak(topic,t) {
        speech.say(topic,talk.draw(topic),t);
        nextSpeech=t+16+rand()*18;
        first=false;
    }
    function shoot(t,delay) {
        if (t-lastFlash < 1.6) { faiz.shot=lastFlash+delay; return; }
        lastFlash=t;
        faiz.shot=t+delay;
    }
    function begin(kind,t,duration) {
        action=kind;
        began=t;
        until=t+duration;
        phase=0;
        pockets=false;
        approach=false;
        afterWalk=null;
        leaf=null;
        // A greeting may interrupt Oyen while he is fetching a print offscreen.
        cat.target=clamp(cat.x);
        cat.jump=-2;
        cat.lift=0;
        cat.sleeping=false;
        faiz.target=faiz.x;
        faiz.gait=null;
        faiz.shot=-2;
        faiz.speed=18;
        faiz.pose=kind;
        faiz.facing=cat.x>=faiz.x ? 1 : -1;
    }
    function sideOfFaiz(space) {
        const side = cat.x < faiz.x ? -1 : 1;
        if (faiz.x+space*side < 18 || faiz.x+space*side > width-18) return -side;
        return side;
    }
    function walkTo(x,t,{speed=17+rand()*6,shelter=false,then=null}={}) {
        const target=clamp(x);
        const side=target>faiz.x ? 1 : -1;
        begin(shelter?'shelter':'walk',t,abs(target-faiz.x)/speed+1.6);
        afterWalk=then;
        faiz.speed=speed;
        faiz.target=target;
        faiz.footsteps=planWalk(faiz.x,target,speed,floorAt);
        faiz.facing=side;
        if (shelter) catTo(treeX-13,82);
    }
    function seatAtLaptop(side) {
        // Keep Oyen opposite the screen, or just beyond it at the bank's edge.
        const roomBehind=side>0 ? faiz.x : width-faiz.x;
        const separateSides=roomBehind>=26;
        faiz.facing=separateSides ? -side : side;
        catTo(faiz.x+side*(separateSides ? 27 : 39));
        approach=true;
    }
    function encounter(kind,t) {
        if(kind==='pockets') {
            const dir=faiz.x>width*.5?-1:1;
            walkTo(faiz.x+dir*min(width*.3,110),t,{speed:16});
            pockets=true;
            return;
        }
        if(stories.has(kind)) {
            begin(kind,t,kind==='bug'?14:pickStories.includes(kind)?19:9);
            faiz.facing=sideOfFaiz(42);
            director.start(kind,t);
            return;
        }
        if (kind==='walk' || kind==='follow') {
            const dir=faiz.x>width*.48 ? -1 : 1;
            const distance=kind==='follow' ? min(width*.26,82) : min(width*.38,154);
            walkTo(faiz.x+dir*distance,t,{then:kind==='follow'?'recall':null});
            return;
        }
        if(working.includes(kind)) visit?.remember('focused');
        if(sleeping.includes(kind)) visit?.remember('sleepy');
        const desk=working.includes(kind);
        const nap=sleeping.includes(kind);
        const duration=nap ? 15 : desk ? 12 : kind==='moon'||kind==='rest' ? 10 : 7;
        begin(kind,t,duration);
        const side=sideOfFaiz(desk ? 27 : 41);
        faiz.facing=side;
        if (desk) {
            seatAtLaptop(side);
        } else if (kind==='call' || kind==='recall') {
            if (kind==='call' && rand()<.34) {
                cat.facing=side;
                phase=2;
                if (!speech.active()) speak('stubborn',t);
            } else if (!speech.active()) speak('call',t);
        } else if (kind==='chase' || kind==='zoom') {
            catTo(faiz.x+side*min(kind==='zoom'?105:63,width*.29),kind==='zoom'?89:40);
        } else if (kind==='meteor' || kind==='moon') {
            if (kind==='meteor') meteor=t+1.2;
            catTo(faiz.x+side*29);
        } else if (kind==='butterfly' || kind==='frog') {
            catTo(faiz.x+side*32);
            approach=true;
        } else if (kind==='stretch' || kind==='yawn' || kind==='groom' || kind==='watch' || kind==='hair') {
            // These quiet activities don't require either character to move.
            cat.facing=cat.x<faiz.x ? 1 : -1;
        } else {
            const gap={rub:13,nap:27,cuddle:18,rest:28,photo:38,bomb:38}[kind];
            catTo(faiz.x+side*gap,kind==='photo'||kind==='bomb'?52:34);
            approach=true;
        }
    }
    function wander(t,scene,minute) {
        const kind=sleeping.includes(action) ? 'stretch' :
            followingPointer ? 'cursor' :
            rand()<.39 ? nextStory(visit?.mood,lastAction,rand) : routine(minute,scene.night,lastAction,rand);
        followingPointer=false;
        lastAction=kind;
        if (sleeping.includes(kind) && abs(faiz.x-(treeX-14))>20) {
            walkTo(treeX-14,t,{speed:28,then:kind});
        } else encounter(kind,t);
    }
    function greet(t,minute) {
        greetings=t-lastGreeting<2.5 ? greetings+1 : 1;
        lastGreeting=t;
        if(!first && greetings>=3) {
            encounter('shy',t);
            visit?.remember('shy');
            greetings=0;
            speak('bashful',t);
            return;
        }
        begin('wave',t,5.3);
        const returning=first && visit?.returning;
        speak(returning ? (visit.mood==='playful'?'rememberCat':'again') : talk.topic(minute,'wave',first),t);
        if(!returning || !visit.mood) visit?.remember('happy');
    }
    function snap(t) {
        begin('photo',t,5.6);
        faiz.facing=sideOfFaiz(30);
        catTo(faiz.x+faiz.facing*27,100);
        shoot(t,.82);
        speak('photo',t);
    }
    function pet(t) {
        const response=pets++%3;
        visit?.remember(pets>1?'playful':'happy');
        if (working.includes(action) || faiz.pose==='laptop' || sleeping.includes(action) || response===1) {
            // A gentle tap keeps a resting cat beside Faiz, away from the keys.
            cat.purr=t;
        } else {
            begin('rub',t,4.1);
            if(!response) cat.jump=t;
            else {
                faiz.facing=sideOfFaiz(16);
                catTo(faiz.x+faiz.facing*14,62);
                approach=true;
            }
            cat.facing=-faiz.facing;
        }
        speak('cat',t);
    }
    function grass(x,t) {
        speech.hide();
        first=false;
        walkTo(x,t,{speed:43});
        nextSpeech=t+15+rand()*20;
    }
    function steer(direction,t) {
        begin('watch',t,4);
        catTo(cat.x+direction*40,89);
        speech.hide();
        if(first) {first=false;nextSpeech=t+15;}
    }
    function lookUp(t) {
        begin('moon',t,6);
        if(!speech.active()) speak('night',t);
    }
    function catchLeaf(target,t) {
        if(first) {first=false;nextSpeech=t+16;}
        begin('leaf',t,5);
        leaf=target;
        catTo(leaf.x,88);
    }
    function hit(x,y,t,minute) {
        const lens = cameraOffset(faiz,t);
        const lensX = faiz.x + faiz.facing*((faiz.gait?.lean ?? 0)+lens.x+1);
        const lensY = faiz.floor+lens.waist+lens.y;
        // Oyen can stand beside the lens. Resolve overlapping taps by proximity.
        const catX = x-cat.x, catY = y-(cat.floor-cat.lift-10);
        const onCat = abs(catX)<=13 && abs(catY)<=13;
        const onCamera = faiz.pose!=='laptop' && abs(x-lensX)<=7 && abs(y-lensY)<=6;
        if (onCamera && (!onCat || Math.hypot(x-lensX,y-lensY)<Math.hypot(catX,catY))) snap(t);
        else if (onCat) pet(t);
        else if (!faiz.seated && !faiz.gait && !faiz.umbrella && !lens.held &&
            abs(x-faiz.x)<=10 && y>=lensY-34 && y<=lensY-23 && !faiz.review) {
            // Keep face taps for greetings. Let the current sweep finish on repeated taps.
            if (faiz.gesture==='hair') return true;
            const direction=faiz.facing;
            begin('hair',t,4.5);
            faiz.facing=direction;
            lastAction='hair';
            first=false;
            nextSpeech=max(nextSpeech,t+5);
        } else if (abs(x-faiz.x)<=13 && y>=faiz.floor-(faiz.seated?40:52) && y<=faiz.floor+3) greet(t,minute);
        else return false;
        return true;
    }
    function act(t,scene,shower,minute,pointer) {
        if(!action) {
            begin('idle',t,6);
            nextSpeech=t+.85;
            nextVisitor+=t;
            if (album && !previewActivity) suggestAt=t+12+rand()*7;
            // A named scene preview runs once and then rejoins the normal routine.
            if (!reduced && previews.has(previewActivity)) {
                first=false;
                nextSpeech=t+17;
                lastAction=previewActivity;
                encounter(previewActivity,t);
            }
        }
        if (reduced || album?.open) return;
        album?.position?.(faiz.x<width*.5);
        if(shower && !rain) {
            walkTo(treeX-42,t,{speed:58,shelter:true});
            if(!speech.active()) speak('rain',t);
        }
        rain=shower;
        if(first && t>=nextSpeech) {
            greet(t,minute);
            action='welcome';
        }
        if(action==='welcome' && t-began>2.1) walkTo(faiz.x-min(width*.17,74),t);
        if (afterWalk && !faiz.gait && abs(faiz.x-faiz.target)<=.01 && !rain) {
            encounter(afterWalk,t);
        }
        if(t>=until && !faiz.gait && !approach && !rain && !speech.active()) {
            // Allow time for the exchange to finish before the next passing shower.
            if(t>=suggestAt && visit?.canSuggest && t%108<40) {
                suggestAt=Infinity;
                encounter(pickStories[Math.floor(rand()*pickStories.length)],t);
            } else wander(t,scene,minute);
        }
        const age=t-began;
        if((action==='call'||action==='recall') && !phase && age>1.45) {
            catTo(faiz.x+faiz.facing*23,84);
            phase=1;
        }
        // Start the shared gesture only when both characters have arrived.
        if(approach && abs(cat.target-cat.x)<=.5) {
            approach=false;
            began=t;
            cat.facing=cat.x<faiz.x ? 1 : -1;
            until=max(until,t+(working.includes(action)?10:6));
            if(action==='photo'||action==='bomb') {
                shoot(t,1.65);
                if(!speech.active() && nextSpeech<t+6) speak('photo',t);
            } else if(action==='attention' && !speech.active()) speak('company',t);
        }
        if(action==='bomb' && !phase && !approach && t>=faiz.shot-.62) {
            catTo(faiz.x+faiz.facing*19,82);
            phase=1;
        }
        if(action==='zoom' && abs(cat.x-cat.target)<.6 && phase<2) {
            const dir=cat.x<faiz.x ? -1 : 1;
            catTo(faiz.x+dir*(phase===0?24:min(86,width*.27)),96);
            phase++;
        }
        if(action==='leaf' && leaf) {
            catTo(leaf.x,88);
            if(t>=leaf.at && !phase) {
                cat.jump=t;
                phase=1;
            }
        }
        if(action==='laptop' && age>8 && !phase && !approach) {
            phase=!(cat.purr>=began) && rand()<.5 ? 1 : 2;
            if(phase===1) visit?.remember('sulking');
        }
        if(stories.has(action)) {
            const event=director.tick(action,t,pointer);
            if(event) return event;
            if(pickStories.includes(action) || album?.open) return;
        }
        if(!speech.active() && !sleeping.includes(action) && action!=='doze' && action!=='yawn') {
            if(t>=nextVisitor && !rain) {
                speak('visitor',t);
                nextVisitor=t+100+rand()*65;
            } else if(t>=nextSpeech) {
                const topic=rain ? 'rain' : talk.topic(minute,action,first);
                speak(topic,t);
                if (action==='walk' && !afterWalk) faiz.speed=14;
            }
        }
    }
    function step(t,dt,scene,wet,minute,pointer) {
        const event=act(t,scene,wet,minute,pointer);
        const age=t-began;
        const dx=faiz.target-faiz.x;
        if(abs(dx)>.01) {
            const speed=faiz.speed*Math.min(1,Math.sqrt(abs(dx)/5));
            faiz.x+=Math.sign(dx)*min(abs(dx),dt*speed);
            faiz.gait=faiz.footsteps(faiz.x);
        } else {
            faiz.gait=null;
        }
        // Follow this frame's heels, including the last short step.
        const following=action==='walk' && afterWalk!=='recall' && age>.38;
        if(following) {
            const target=clamp(faiz.x-faiz.facing*27);
            catTo(target,max(faiz.speed*1.22,min(82,abs(cat.x-target)*2.8)));
        }
        const gap=cat.target-cat.x;
        const travel=min(abs(gap),dt*cat.speed);
        // Subpixel steps during braking should not switch the sprite to sitting.
        const moving=abs(gap)>.5;
        cat.walking=moving || (following && !!faiz.gait && cat.walking);
        if(moving || (following && travel>0)) {
            if(moving) cat.facing=Math.sign(gap);
            cat.x+=Math.sign(gap)*travel;
            cat.stride+=travel*.45;
        }
        const ready=!approach && !cat.walking;
        const desk=working.includes(action);
        const photo=action==='photo'||action==='bomb';
        if(ready && (desk || photo)) cat.facing=cat.x<faiz.x ? 1 : -1;
        if(ready && ((!phase && action==='chase') ||
           (action==='photo' && !phase && t>=faiz.shot+.12) ||
           (action==='bomb' && phase===1 && t>=faiz.shot-.28))) {
            cat.jump=t;
            phase++;
        }
        const jump=(t-cat.jump)/.63;
        cat.lift=jump>=0 && jump<1 ? 17*4*jump*(1-jump) : 0;
        cat.chase=action==='chase' && (!phase || jump<1);
        const nap=sleeping.includes(action);
        const sky=action==='moon'||action==='meteor';
        const calling=action==='call'||action==='recall';
        faiz.pose=desk?'laptop':sky?'moon':nap?'nap':photo?'photo':
            action==='welcome'?'wave':calling?'call':action;
        if ((action==='wave' && age>2.2) || (calling && age>2.6)) faiz.pose='idle';
        if (action==='chase' || action==='zoom' || action==='leaf') {
            if(abs(faiz.x-cat.x)>7) faiz.facing=cat.x<faiz.x?-1:1;
            faiz.pose=jump>=0 && jump<2?'laugh':'watch';
        }
        if(photo && t>faiz.shot+.5 && t<faiz.shot+1.6 && !approach) faiz.pose='laugh';
        if (action==='rub' && ready && age>.7 && abs(cat.x-faiz.x)<20) {
            cat.x=faiz.x+faiz.facing*(12+2*sin(age*3));
            cat.target=cat.x;
            cat.facing=-faiz.facing;
        }
        if (sky) {
            faiz.facing=scene.sunX<faiz.x?-1:1;
            if (ready) cat.facing=scene.sunX<cat.x?-1:1;
        }
        if (action==='rub' && abs(cat.x-faiz.x)>21) faiz.pose='watch';
        if(action==='shelter' && !faiz.gait) {
            faiz.facing=1;
            if(ready) cat.facing=-1;
        }
        const attention=ready && action==='attention' && age>3.8 && age<7.6;
        const nod=ready && action==='doze' && age>2.5 && age<7.3;
        const nearby=pointer && pointer.pull>.1 && !reduced;
        const headY=floorAt(faiz.x)-(desk || sky || nap ? 26 : 36);
        if(nearby && abs(pointer.x-faiz.x)<80 && action!=='cursor' && !stories.has(action)) {
            curiousSince??=t;
            if(t-curiousSince>1.25 && !followingPointer) {
                followingPointer=true;
                visit?.remember('curious');
            }
        } else curiousSince=null;
        const tracking=nearby && !faiz.gait && abs(pointer.x-faiz.x)<62 && abs(pointer.y-headY)<45;
        cat.alert=nearby && abs(pointer.x-cat.x)<24 && abs(pointer.y-floorAt(cat.x)+9)<23;
        const purring=t-cat.purr<2;
        cat.sleeping=ready && !purring && !cat.alert && ((nap && age>1.3 && age<13.4) || (calling && phase===2 && age>2));
        cat.happy=ready && !cat.sleeping && (attention || purring ||
            (action==='rub' && age<3.2) || (calling && phase===1));
        cat.groom=ready && ((action==='groom' && age<5) || (afterWalk==='recall'));
        cat.stretch=ready && action==='stretch' && age>.4 && age<3.6;
        cat.twitch=cat.alert || (calling && age<2.4) || (photo && t>=faiz.shot && t<faiz.shot+.8);
        cat.paw=ready && (attention || (nod && age>5.3));
        cat.crouch=cat.chase && !phase && abs(cat.target-cat.x)<19;
        cat.sulking=action==='laptop' && phase===1 && !(cat.purr>=began);
        if(cat.sulking) cat.facing=cat.x<faiz.x?-1:1;
        cat.age=age;
        faiz.seated=desk || sky || nap || action==='rest';
        faiz.sleeping=(nap && ready && age>2.4 && age<12.8) || nod;
        faiz.umbrella=action==='shelter' && rain;
        faiz.point=sky && age<3.4;
        faiz.review=photo && !approach && t>faiz.shot+1.6 && t<faiz.shot+4.1;
        faiz.gesture=action==='hair' && age<4 ? 'hair' :
            attention && (cat.x-faiz.x)*faiz.facing<0 ? 'pet' : action==='coffee' && ready && age>2 && age<6 ? 'sip' :
            action==='yawn' && age<2.6 ? 'yawn' : action==='yawn' && age<4.5 ? 'eyes' :
            action==='stretch' && age<4 ? 'stretch' : desk && !nod && age>7.7 && age<9.5 ? 'think' : '';
        faiz.lookX=attention || (nod && age>5) ? -1 : tracking ? Math.sign(pointer.x-faiz.x)*faiz.facing :
            action==='watch' ? round(sin(age*1.8)) : 0;
        faiz.lookY=tracking ? Math.sign(pointer.y-headY) : desk || faiz.review ? 1 : 0;
        faiz.floor=floorAt(faiz.x);
        cat.floor=floorAt(cat.x)+2;
        faiz.age=age;
        faiz.fast=false;
        faiz.pockets=pockets && !!faiz.gait;
        cat.box=cat.peek=cat.loaf=cat.spin=cat.beg=cat.yawn=false;
        cat.carry='';
        if(stories.has(action)) director.pose(action,t);
        if(action==='frog' && ready && age>1.45 && !phase) {
            cat.jump=t;
            catTo(cat.x-faiz.facing*12,45);
            phase=1;
        }
        // Bend at the knees without shifting a planted walking shoe.
        const change=dt/.36;
        faiz.sit=faiz.gait ? 0 : min(1,max(0,faiz.sit+(faiz.seated?change:-change)));
        cat.speaking=faiz.speaking=false;
        if(!reduced) {
            speech.draw(t,faiz,cat);
            sound?.actors(action,faiz,cat,t);
        }
        if (event==='splash') return {type:'splash',x:faiz.x+faiz.facing*36};
        if (meteor && t>=meteor) {
            meteor=null;
            return 'meteor';
        }
    }
    function draw(t,night,drawTabby) {
        const behind=faiz.pose==='laptop' && cat.walking;
        if (behind) drawTabby(cat,cat.floor,t,night);
        drawFaiz(ctx,tools,faiz,t,night);
        if (!behind && !cat.peek) drawTabby(cat,cat.floor,t,night);
        drawAccents(ctx,tools,faiz,cat,t,action,night,approach,ground);
    }
    return {cat,step,draw,hit,grass,steer,pet,snap,greet,lookUp,catchLeaf};
}
