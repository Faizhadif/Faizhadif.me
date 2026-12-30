// Hand-drawn sprite, facing right. The origin follows the hips so a seated
// character can still look around, talk, wave and raise the camera.
const hair = [
    '       aaaa  aaa     ',
    '   aaaadddbbaabbaaa  ',
    '  abddccbbbccddccbba ',
    ' abccbbbbacccbbbbbaa ',
    'abccbbbbaabbbaaaabba ',
    'acbbbbaaccbbbaabbcba ',
    'abbbbaaccbbabbbbcbba ',
    'aabbabbcbbaaabbcbba  ',
    ' abbaabbbba  abbaa   ',
    ' abbaaabba     aa    ',
    '  aba  aa            ',
    '  aaa                '
];
const {sin,cos,round,abs,max} = Math;

// Lay out footprints once for the trip. The supporting shoe keeps its world
// position until the other shoe reaches the next patch of grass.
export function planWalk(from,to,speed,floorAt) {
    const direction = Math.sign(to-from) || 1;
    const length = abs(to-from);
    // Finish a full left/right pair so the same shoe leads at rest.
    const stride = speed>48 ? 30 : speed>30 ? 26 : 20;
    const steps = 2*max(1,round(length/stride));
    const step = length/steps || 1;
    const landing = i => {
        if (i<=0) return i<0 ? -3 : 3;
        if (i===steps) return length+3;
        if (i===steps-1) return length-3;
        return (i+.5)*step;
    };
    return x => {
        const travelled = abs(x-from);
        const index = Math.min(steps-1,Math.floor(travelled/step));
        const u = (travelled-index*step)/step;
        const pass = sin(Math.PI*u);
        const amount = Math.min(1,travelled/5,(length-travelled)/5);
        const liftScale = Math.min(1,length/9);
        const ease = u*u*(3-2*u);
        const behind = landing(index-1), ahead = landing(index+1);
        const nearSwings = index%2===0;
        function shoe(at,lift) {
            const world = round(from+direction*at);
            return {x:(world-round(x))*direction, y:floorAt(world)-floorAt(x)-lift};
        }
        const planted = shoe(landing(index),0);
        const lift = round(pass*liftScale*(speed>30 ? 4 : 3));
        const moving = shoe(behind+(ahead-behind)*ease,lift);
        return {
            near:nearSwings ? moving : planted, far:nearSwings ? planted : moving,
            swing:(nearSwings ? 1 : -1)*cos(Math.PI*u)*amount,
            rise:round(pass*pass*liftScale), lean:round(amount*(speed>30 ? 2 : 1))
        };
    };
}

// Both the drawing and the pointer hit area use the same lens centre.
export function cameraOffset(faiz,t) {
    const flash = t-faiz.shot;
    const held = flash > -.52 && flash < .43;
    const sit=faiz.sit ?? Number(faiz.seated);
    const waist=-16+round(10*sit)-(faiz.gait ? faiz.gait.rise : round(.55*sin(t*2)*(1-sit)));
    if (faiz.review) return {held:false,waist,x:11,y:-11};
    return {held,waist,x:held ? 5 : 8+round(faiz.gait?.swing ?? 0), y:held ? -20 : 0};
}

export function drawFaiz(c,tools,faiz,t,night) {
    const {pixel,oval,line,glow} = tools;
    const {x,floor,facing,gait,seated,pose,speaking,shot,age} = faiz;
    const edge = '#091820', skin = night ? '#e89f75' : '#f4ad7b', cheek = '#c67456';
    const lit = '#ffdaa0', black = '#111118', graphite = '#36373e';
    const white = night ? '#e8eff1' : '#fffefa', silver = night ? '#abbcca' : '#d5dce3';
    const jeans = '#3b465a', cuff = '#64758a', sole = '#f4f5e7', rim = night ? '#63c9b4' : '#a3e4b5';
    const p = (color,...points) => pixel(c,color,...points);
    const limb = (color,x,y,u,v,size) => line(c,color,x,y,u,v,size);
    const spot = (color,...points) => oval(c,color,...points);
    const swing = gait?.swing ?? 0;
    const sit=faiz.sit ?? Number(seated);
    const {held:holding,waist,x:cx,y:cy} = cameraOffset(faiz,t);
    const {gesture,lookX=0,lookY=0,sleeping,umbrella,point,review}=faiz;
    // Two little sweeps through the fringe. The curls settle a beat after his hand.
    const tousle=gesture==='hair';
    const reach=tousle ? Math.min(1,age/.65,(4-age)/.65) : 0;
    const lift=reach*reach*(3-2*reach);
    const sweep=offset=>.5-.5*cos(Math.PI*4*Math.min(1,max(0,(age-.7-offset)/2.5)));
    const stroke=tousle ? sweep(0) : 0;
    const curl=tousle ? sweep(.13) : 0;
    const stretching=gesture==='stretch';
    const yawning=gesture==='yawn';
    const blink = sleeping || yawning || gesture==='eyes' || (t+1.3)%4.8 < .15 || (t+1.5)%9.6 < .08;
    const smile = gesture==='selfie' || gesture==='shy' || gesture==='win' || (tousle && stroke>.8) || pose === 'laugh' || pose === 'rub' || stretching || (pose==='wave' && age<.7);
    const flash = t-shot;
    const waving = pose === 'wave' || pose === 'call';

    c.save();
    c.translate(round(x),floor);
    c.scale(facing,1);
    spot('#05192291',seated?3:0,0,seated?15:10,2);
    // Draw the far leg first. Only the travelling knee flexes during the pass.
    for (const near of [false,true]) {
        const side=near ? -1 : 1;
        const shoe=gait && (near ? gait.near : gait.far);
        const foot=shoe ? shoe.x : round(side*3*(1-sit)+(near?15:10)*sit);
        const fy=shoe ? shoe.y-4 : -4;
        const hip=side*(gait?1:3);
        const knee=round((foot-5)*sit+(1-sit)*((hip+foot)/2+max(0,-fy-4)*.8+1));
        const ky=round(-7*sit+(1-sit)*(waist+fy)/2);
        const denim=near?jeans:'#252d40';
        for(const [tone,size] of [[edge,6],[denim,4]]) {
            const mid=Math.floor(size/2);
            limb(tone,hip,waist+2-mid,knee,ky-mid,size);
            limb(tone,knee,ky-mid,foot,fy-1-mid,size);
        }
        p(near?cuff:'#485263',foot-2,fy-2,4,2);
        p(edge,foot-3,fy-1,6,5);
        p(edge,foot-3,fy+1,8,4);
        p('#435363',foot-2,fy,4,3);
        p(near?sole:'#abbbbe',foot-2,fy+3,6);
        p(near?sole:'#abbbbe',foot+2,fy+2,2);
    }
    const breath=gesture==='sigh' ? -round(2*sin(age*1.3)) : gesture==='startle' ? -3 : 0;
    c.translate(gait?gait.lean:0,waist+breath+(pose==='laugh'?round(sin(t*12)):0));

    if (umbrella) {
        // A scalloped mint canopy, large enough for the pair under the tree.
        const center=13;
        limb(edge,center,-51,center,-9,3);
        limb('#c4e6d4',center,-51,center,-9,1);
        for(let i=-36;i<=36;i++) {
            const crown=-37-round(16*Math.sqrt(1-i*i/1296));
            const hem=-36+round(2*cos(Math.PI*i/9));
            const shade=abs(i)<9 ? '#7cf8c9' : abs(i)<27 ? '#29c49e' : '#137879';
            p(edge,center+i,crown,1,hem-crown+2);
            if(hem>crown+1) p(shade,center+i,crown+1,1,hem-crown-1);
            if(i<0 && i>-28) p('#bbffe6',center+i,crown+1);
        }
        p(edge,center-1,-56,3,4);
        p('#e5d794',center,-56);
    }
    // Counter-swing the arms. A receding arm passes behind the shirt.
    if (gait && !faiz.pockets) arm(1,6-round(swing*6),-1-round(abs(swing)),7-round(swing*3),-7);

    // The polo has four opposing panels. Keep the white chest on the
    // viewer's left when the canvas mirrors Faiz on the way back.
    c.save();
    c.scale(facing,1);
    p(edge,-8,-13,17,16);
    p(black,-7,-13,15,15);
    p(white,-7,-13,8,7);
    p(white,1,-6,7,8);
    p(silver,-7,-13,2,7);
    p(silver,6,-6,2,8);
    p(silver,1,1,7);
    p(graphite,-7,-6,2,8);
    p(graphite,6,-13,2,7);
    // A few stitches suggest the woven print and contrasting chest badges.
    p(silver,-4,-7,2);
    p(silver,-2,-8);
    p(graphite,-3,-3,2);
    p(graphite,-4,-2);
    p(black,-5,-10,3);
    p(black,-4,-9);
    p(white,4,-10);
    p(white,3,-9);
    p(white,5,-9);
    p(edge,-5,-15,11,3);
    p(cheek,-2,-16,6,4);
    p(skin,-1,-15,4,3);
    p(black,-5,-14,4,3);
    p(black,2,-14,4,3);
    p(graphite,-4,-14,2,2);
    p(graphite,3,-14,2,2);
    p(black,-1,-12,3,6);
    p(white,0,-11);
    p(white,0,-8);
    c.restore();
    if (pose!=='laptop') {
        limb('#626873',-4,-13,cx-3,-3,1);
        limb('#313a46',6,-12,cx+2,-3,1);
    }

    // Wavy fringe, parted highlights and warm rim light from the fields.
    c.save();
    const nod=gesture==='hum' ? round(sin(age*6)) : gesture==='laces' ? 4 :
        ['phone','watchtime','collar'].includes(gesture) ? 2 : tousle ? round(stroke) : sleeping ? 3+round(.6*sin(t*2)) : pose==='rub'?2 : pose==='moon'||stretching?-1:0;
    c.translate((sleeping?3:pose==='rub'?2:0)+lookX,-15+nod+lookY);
    p(edge,-7,-12,17,11);
    p(edge,-4,-5,13,6);
    p(skin,-6,-11,15,10);
    p(skin,-3,-3,11,3);
    p(cheek,-6,-8,3,6);
    p(cheek,-4,-2,3,2);
    p(lit,8,-10,1,6);
    p(edge,-9,-7,4,5);
    p(skin,-8,-6,4,3);
    p(cheek,-7,-5,2,2);
    p(cheek,6,-4,2);
    p(lit,5,-4);
    const colors = {a:'#0c1823',b:'#182635',c:'#304254',d:night?'#619694':'#577777'};
    hair.forEach((row,j)=>{
        for(let i=0;i<row.length;i++) if(row[i] !== ' ') {
            const x=i-10;
            const wave=curl ? round(curl*max(0,3-max(0,abs(x+3)-1)*.5)) : 0;
            p(colors[row[i]],x,j-18-wave);
        }
    });
    p(rim,-5,-17-round(2.5*curl));
    p(rim,-4,-17-round(3*curl),2);
    p(rim,4,-18,2);
    p(rim,8,-16,2);
    p(edge,-5,-8,2,4);
    const ey = pose === 'moon' ? -7 : -6;
    for(const eye of [lookX,6+lookX]) {
        p('#653f35',eye-1,ey-2,3);
        if (blink || smile) {
            p(edge,eye-1,ey+1,3);
            if(smile) p(edge,eye,ey);
        } else {
            p(edge,eye,ey,2,3);
            p('#fff3d8',eye+1,ey);
        }
    }
    p('#e18168',-2,-3,2);
    p('#70382e',2,-2,3);
    if(yawning) {
        spot('#622f2c',3,-2,2,2);
        p('#ff9c82',2,-1,3);
    } else if(!sleeping && ((speaking && sin(t*23) > -.28) || pose==='laugh')) {
        p('#622f2c',2,-2,3,2);
        p('#ff9977',3,-1,2);
    } else p('#70382e',5,-3);
    c.restore();

    function arm(side,handX,handY,elbowX,elbowY) {
        const shoulder=side*8;
        const sleeve=side*facing<0 ? white : black;
        limb(edge,shoulder,-12,elbowX,elbowY,6);
        limb(sleeve,shoulder,-11,elbowX,elbowY,4);
        p(sleeve===white?silver:graphite,elbowX-2,elbowY+2,4);
        if (!gait || side<0) {
            p(sleeve===white?'#475b95':'#d9ab40',shoulder+side-1,-10,2);
            p('#b44343',shoulder+side-1,-9,2);
        }
        limb(edge,elbowX,elbowY,handX,handY,5);
        limb(side>0?skin:cheek,elbowX,elbowY,handX,handY,3);
        if(side<0) {
            const wx = round(handX*.6+elbowX*.4), wy = round(handY*.6+elbowY*.4);
            p(edge,wx-2,wy,5,3);
            p('#92c8b6',wx-1,wy,2,2);
        }
        p(skin,handX-1,handY,3,3);
        p(lit,handX,handY,2);
    }
    // Each gesture is anchored to the shoulders. Positive x is the facing side.
    function habit() {
        const idle=()=>arm(-1,-9,-1,-10,-7);
        const wave=round(sin(age*6));
        const up=Math.min(1,age*2,max(0,(5.2-age)*2));
        switch(gesture) {
        case 'collar': {
            const pull=round(up*(10+wave));
            arm(-1,-10+round(6*up),-2-pull,-13,-6);
            arm(1,10-round(6*up),-2-pull,13,-6);
            break;
        }
        case 'watchtime':
            arm(-1,-9+round(13*up),-1-round(10*up),-10,-5);
            arm(1,8,-4,11,-7);
            if(up>.8) {
                p(edge,-4,-11,6,5);
                p('#c4f5df',-3,-10,4,3);
                p('#224442',-1,-10,1,2);
            }
            break;
        case 'sigh':
            arm(-1,-9,-1,-11,-6);
            arm(1,10,-1,11,-6);
            break;
        case 'shy':
            idle();
            arm(1,9+wave,-23,16,-13);
            p('#f27968',-3,-19,3);
            p('#f27968',6,-19,2);
            break;
        case 'laces':
            arm(-1,11+wave,0,-4,-3);
            arm(1,16-wave,1,11,-4);
            p(sole,12,2,4);
            break;
        case 'phone':
        case 'selfie': {
            const selfie=gesture==='selfie';
            const x=selfie?20:12, y=selfie?-23:-13+wave;
            arm(1,x,y,14,selfie?-15:-6);
            if(selfie) idle();
            else arm(-1,10,-12+wave,-5,-6);
            p(edge,x-2,y-6,6,10);
            p('#83a5b5',x-1,y-5,4,8);
            p('#142e42',x,y-4,2,2);
            p(lit,x-1,y+1,3);
            if(selfie && age>3.2 && age<3.43) {
                glow(c,'#fffde3',x,y-4,13,.72);
                p(sole,x-4,y-4,10);
                p(sole,x,y-8,1,10);
            }
            break;
        }
        case 'startle':
        case 'win':
            for(const side of [-1,1])arm(side,side*15,-24+wave,side*12,-15);
            break;
        case 'idea':
            idle();
            arm(1,13,-18,13,-9);
            break;
        case 'slap': {
            const slap=age>2.1 && age<2.55;
            arm(1,slap?6:15,-17,13,-9);
            arm(-1,slap?4:-12,-17,-13,-9);
            break;
        }
        case 'stone': {
            const throwing=age>1.85 && age<2.7;
            idle();
            if(age<1.2) arm(1,16,3,13,-4);
            else if(throwing) arm(1,18,-17,14,-12);
            else if(age<1.85)arm(1,9,-22,14,-15);
            else arm(1,11,-1,10,-7);
            break;
        }
        case 'present':
        case 'point':
            idle();
            arm(1,19,-14,13,-10);
            p(lit,20,-15,3);
            break;
        case 'leaf':
        case 'print':
            idle();
            arm(1,14,-10,12,-6);
            if(gesture==='leaf'){
                limb('#76cc62',14,-11,18,-17,3);
                p('#b9f077',16,-14,4);
            } else {
                p(sole,10,-19,11,10);
                p('#599889',11,-18,9,6);
                p('#fcdf89',12,-17,2,2);
                p('#215442',15,-15,5,3);
            }
            break;
        default: return false;
        }
        return true;
    }
    if (umbrella) {
        arm(1,13,-11,11,-6);
        arm(-1,-9+round(swing*5),-1,-9,-6);
    } else if (faiz.pockets) {
        arm(1,6,0,10,-6);
        arm(-1,-6,0,-11,-6);
        p(jeans,-8,1,4,2);
    } else if (gait) {
        arm(-1,-7+round(swing*6),-1-round(abs(swing)*2),-8+round(swing*3),-7);
    } else if (holding) {
        arm(1,10,-19,10,-9);
        arm(-1,0,-18,-6,-8);
    } else if(review) {
        arm(1,14,-10,12,-5);
        arm(-1,7,-9,-3,-5);
    } else if (tousle) {
        // Arc around the ear so the watch and fingers stay clear of his eyes.
        const arc=round(6*sin(Math.PI*lift));
        const hx=-9+round(lift*(4-3*stroke+lookX))-arc;
        const hy=-1+round(lift*(-26-3*stroke+lookY+nod));
        arm(1,10,-1,10,-7);
        arm(-1,hx,hy,-10-round(5*lift)-round(arc/2),-7-round(11*lift));
        if(lift>.9) {
            p(skin,hx,hy-1,4,2);
            p(lit,hx+1,hy-2,3);
            p(cheek,hx+2,hy,2);
            p(lit,hx+2,hy+1,3);
        }
    } else if (stretching) {
        const reach=Math.min(1,age*2,(4-age)*2);
        for(const side of [-1,1]) {
            arm(side,side*(10+round(reach*6)),-3-round(24*reach),
                side*(11+round(reach*2)),-6-round(reach*12));
        }
    } else if (yawning || gesture==='eyes') {
        arm(1,yawning?5:6+round(sin(t*12)),yawning?-17:-21,11,-11);
        arm(-1,-9,-2,-11,-8);
    } else if(point) {
        arm(1,19,-23,14,-15);
        p(lit,20,-25,2,3);
        arm(-1,-10,-2,-10,-7);
    } else if(habit()) {
        // The prop and both hands have been drawn.
    } else if(pose==='laptop') {
        const tapping=!gesture && !sleeping;
        const tempo=faiz.fast ? 23 : 11;
        arm(1,13,-3+(tapping?round(sin(t*tempo)):0),9,-6);
        if(gesture==='pet') {
            const reach=Math.min(1,(age-3.8)*3,(7.6-age)*3);
            arm(-1,-10-round(10*reach),-5-round(reach*(10+1.5*sin(t*6))),-13,-9);
        } else if(gesture==='think') {
            arm(-1,-8+round(sin(t*9)),-24,-15,-14);
        } else if(gesture==='sip') {
            const y=-7-round(6*Math.max(0,sin((age-2)*1.24)));
            arm(-1,1,y,-6,-6);
            p(edge,1,y-4,8,7);
            p('#ffeacd',2,y-3,6,5);
            p('#935d38',2,y-3,6);
            p('#ff9f6d',3,y,4);
            for(let i=0;i<3;i++)p('#e0fcfa',6+round(sin(5*t+i)),y-6-i*2,1,2);
        } else arm(-1,9,-3-(tapping?round(sin(t*tempo)):0),-5,-3);
    } else {
        const wave = round(2*sin(age*10));
        if(waving) {
            const reach=Math.min(1,age*4);
            arm(1,10+round(reach*(4+wave)),-1-round(17*reach),12,-9);
        }
        else if(pose==='rub') arm(1,13,-4+round(1.5*sin(t*6)),10,-7);
        else if(speaking) arm(1,14,-9+round(2*sin(t*7)),10,-5);
        else arm(1,10,seated?-3:-1,10,-7);
        arm(-1,-9,seated?-3:-1,-10,-7);
    }
    if (pose==='laptop') {
        p(edge,5,-1,19,2);
        p('#7b9b9c',6,-1,17);
        limb(edge,15,-2,17,-11,10);
        p('#66818a',13,-10,9,9);
        p('#a9d7c2',14,-10,8);
        p('#affcd4',16,-7,3,3);
        p('#4ce9a2',17,-8);
        if(!sleeping && sin(t*2)>.1) p('#ceffd9',20,-3);
    } else {
        // Rest the DSLR near the hip so the polo remains legible.
        const r=holding ? 4 : 3;
        p(edge,cx-r-2,cy-r,2*r+4,2*r+1);
        p(edge,cx-2,cy-r-2,4,2);
        p('#829da6',cx-r-1,cy-r+1,2*r+2);
        p('#283f50',cx-r-1,cy-r+2,2*r+2,2*r-2);
        p('#ff765d',cx-r,cy);
        spot(edge,cx+1,cy,r,r);
        spot('#8dbabb',cx+1,cy,r-1,r-1);
        spot('#10263d',cx+1,cy,r-2,r-2);
        p('#83ffed',cx+1,cy-1,2);
        p('#5a83ac',cx,cy+1);
        if (flash>=0 && flash<.32) {
            const r = round(7*(1-flash/.32));
            glow(c,'#fff8d7',cx+1,cy,18,.85*(1-flash/.32));
            p('#fff6c4',cx+1-r,cy,2*r+1);
            p('#fff6c4',cx+1,cy-r,1,2*r+1);
            p('#fbffed',cx-1,cy-2,5,5);
        }
    }
    c.restore();
}
