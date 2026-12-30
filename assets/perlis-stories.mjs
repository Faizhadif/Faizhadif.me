// Extra scenes use the same simulation clock and walking targets as the original pair.
export const quietStories=['collar','watchtime','sigh','hum','laces','phone','loaf','catnap','box','feed','selfie','tail'];
export const livelyStories=['stone','selfiefail','bug','slap','gift','hide','sulk','startle','pockets','cursor'];
export const pickStories=['pick','pickcode','polaroid'];
export const stories=new Set([...quietStories,...livelyStories,...pickStories,'shy']);
const moodChoices={
    happy:['selfie','hum','gift'],playful:['tail','zoom','box','startle'],
    sleepy:['catnap','yawn','nap'],shy:['collar','hair','sigh'],
    focused:['bug','laptop','watchtime'],curious:['hide','cursor','chase'],
    sulking:['feed','rub','phone']
};
export function nextStory(mood,last,random) {
    const choices=moodChoices[mood] && random()<.38 ? moodChoices[mood] :
        random()<.65 ? quietStories : livelyStories;
    const fresh=choices.filter(k=>k!==last);
    return fresh[Math.floor(random()*fresh.length)];
}

export function storyDirector({faiz:f,cat:c,width,treeX,catTo,speak,shoot,visit,album,speech}) {
    const {abs,min,max,sin}=Math;
    let side,beat,started,picked,openingSerial,arrival,stone,tracking;
    function go(x,speed=58) {catTo(x,speed);}
    function start(kind,t) {
        side=f.facing;
        beat=0;
        started=t;
        picked=false;
        openingSerial=album?.serial;
        stone=false;
        tracking=null;
        arrival=null;
        if(kind==='pick') {
            // Leave through the nearest edge, then bring back a print.
            c.target=c.x>width/2 ? width+20 : -20;
            c.speed=max(100,abs(c.target-c.x)/1.65);
        } else if(kind==='gift'||kind==='hide') {
            go(treeX,max(68,abs(treeX-c.x)/2));
        } else if(kind==='startle') {
            go(f.x+side*74,80);
        } else if(kind==='cursor') {
            go(f.x+side*36);
        } else if(!['collar','watchtime','sigh','hum','laces','slap','shy','stone','tail'].includes(kind)) {
            const gap=['bug','pickcode','catnap'].includes(kind) ? 40 : 29;
            go(f.x+side*gap,max(42,abs(c.x-f.x)/1.8));
        }
        if(kind==='polaroid') shoot(t,1.4);
        if(kind==='pickcode') speak('showWork',t);
        if(kind==='selfiefail') speak('outtake',t);
        if(kind==='bug'||kind==='pickcode') visit?.remember('focused');
        if(kind==='catnap') visit?.remember('sleepy');
        if(kind==='sulk') visit?.remember('sulking');
    }
    function tick(kind,t,pointer) {
        const a=t-started;
        if(!beat && abs(c.target-c.x)<=.5) {
            arrival=t;
            beat=1;
            c.facing=c.x<f.x?1:-1;
        }
        const wait=arrival===null ? -1 : t-arrival;
        if(kind==='gift'||kind==='hide'||kind==='pick') {
            if(beat===1 && wait>(kind==='hide'?2.2:.55)) {
                beat=2;
                go(f.x+side*(kind==='hide'?32:24),max(65,abs(f.x-c.x)/2));
            }
            if(beat===2 && abs(c.x-c.target)<=.5) {
                beat=3;
                arrival=t;
                c.facing=-side;
                if(kind==='pick' && openingSerial===album?.serial) speak('found',t);
            }
        }
        if(kind==='selfiefail' && beat===1 && a>4.4) {
            go(f.x+side*108,32);
            beat++;
        }
        if(kind==='phone' && beat===1 && a>2.1) {
            go(f.x+side*15,26);
            beat++;
        }
        if(kind==='phone' && beat===2 && a>3.4) {
            beat++;
            speak('nudge',t);
        }
        if(kind==='startle' && beat===1 && wait>.65) {
            beat++;
            go(f.x+side*18,118);
        }
        if(kind==='cursor' && a>.75 && a<5) {
            const active=pointer?.pull>.05;
            const px=active ? pointer.x : f.x+side*(39+sin(a*3)*17);
            tracking=max(20,min(width-20,px));
            if(abs(c.x-tracking)>5) go(tracking,81);
            if(a>2.1 && a<4.7 && t-c.jump>1.2 && abs(c.x-tracking)<12) c.jump=t;
        }
        if(kind==='bug' && beat===1 && a>9.4) {
            beat++;
            if(!speech.active()) speak('solved',t);
        }
        if(kind==='feed' && beat===1 && wait>.65) {
            beat++;
            if(!speech.active()) speak('cat',t);
        }
        if(kind==='stone' && a>2.65 && !stone) {stone=true;return 'splash';}
        if(!picked && openingSerial===album?.serial && !speech.active() && ((kind==='pick' && beat===3 && wait>1)
            || (kind==='pickcode' && a>3.6) || (kind==='polaroid' && a>2.25))) {
            picked=true;
            album?.show(kind);
        }
    }
    function pose(kind,t) {
        const a=t-started;
        const wait=arrival===null ? -1 : t-arrival;
        const code=['bug','pickcode','catnap'].includes(kind);
        const selfie=kind==='selfie'||kind==='selfiefail';
        f.pose=code?'laptop':'idle';
        f.seated=code || kind==='laces' || (kind==='stone' && a<1.2);
        f.gesture='';
        if(code) {
            if(kind==='bug') {
                if(a>1.2 && a<2.6) f.gesture='think';
                else if(a>=2.6 && a<6.6) {f.gesture='hair';f.age=a-2.6;}
                else if(a>=6.6 && a<7.5) f.gesture='idea';
                else if(a>=7.5 && a<9.8) f.fast=true;
                else if(a>=9.8 && a<12) f.gesture='win';
            } else if(kind==='pickcode' && a>2) f.gesture='present';
            c.sleeping=kind==='catnap' && wait>2.4;
            c.yawn=kind==='catnap' && wait>.7 && wait<2.4;
        } else if(selfie) {
            f.gesture=a<6.6?'selfie':'';
            if(!c.walking) c.facing=kind==='selfiefail' ? side : -side;
        } else if(kind==='phone') {
            f.gesture=a<4.8?'phone':'';
            c.paw=a>3 && a<5;
            if(a>=4.8 && a<8) {f.pose='rub';c.happy=true;}
        } else if(kind==='gift'||kind==='hide'||kind==='pick') {
            c.peek=beat===1 && kind!=='pick';
            c.carry=beat===2 && kind!=='hide' ? kind : '';
            if(beat===3 && wait<3.7 && kind!=='hide') {
                f.gesture=kind==='gift'?'leaf':'print';
                c.happy=wait>.55;
            }
        } else if(kind==='cursor') {
            if(tracking!=null && abs(tracking-f.x)>3) f.facing=tracking<f.x?-1:1;
            f.gesture=a<5?'point':'';
        } else if(kind==='startle') {
            if(beat===2 && wait<1.5) f.gesture='startle';
            else if(beat===2) f.pose='laugh';
        } else if(kind==='sulk') {
            if(!c.walking) c.facing=side;
            f.pose='call';
        } else if(kind==='box'||kind==='loaf'||kind==='feed') {
            if(!c.walking) c.facing=-side;
            c.box=kind==='box' && wait>0;
            c.loaf=kind==='loaf' && wait>0;
            c.beg=kind==='feed' && wait>.5 && wait<4;
            c.paw=c.beg;
        } else if(kind==='tail') {
            c.spin=a<4.6;
            if(c.spin)c.facing=sin(a*7)>0?1:-1;
        } else if(kind==='polaroid') {
            f.pose='photo';
            f.review=a>1.95 && a<5;
        } else if(kind!=='pockets' && a<5.2) {
            f.gesture=kind;
        }
    }
    return {start,tick,pose};
}
