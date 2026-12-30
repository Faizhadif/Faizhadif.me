// Units are metres. Boxes use the centre of their footprint and the height of their base.
// Keep the same geometry for the live scene and its static, no-WebGL illustration.
export const sites = [
    { x: -8.3, z: -1.25, top: 6.55 },
    { x: -.35, z: -.32, top: 5.75 },
    { x: 7.85, z: -1.6, top: 7.6 }
];
export const view = { yaw: .43, pitch: .52, width: 33.7, height: 33.7 / 1.42, sky: 4.6, aim: 1.85 };

export function village() {
    const groups = [];
    let seed = 2419;
    const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
    const pick = items => items[Math.floor(random() * items.length)];
    function group(name, x = 0, y = 0, z = 0) {
        const boxes = [];
        groups.push({name, x, y, z, boxes});
        return (x, y, z, w, h, d, color, lit = false, effect = '') => boxes.push({x,y,z,w,h,d,color,lit,effect});
    }
    const land = group('island');
    const grass = ['#70ad52','#88be54','#73b658','#91bf59'];
    const jade = ['#145a47','#16865c','#35a45c','#66bb55','#98cd55'];
    const ink = '#193443', cream = '#ffedbf', teal = '#0b7e7a', amber = '#ffb047';
    const glow = '#ffdf82', mint = '#7bffdc';
    // Stepped banks, grass fringe and layers of cut rock.
    for (let i = -9; i <= 9; i++) {
        const w = 28 - Math.max(0, Math.abs(i) - 5) * 2;
        land(0,-1.88,i,w-3,.85,1,'#193c44');
        land(0,-1.25,i,w-1,.83,1,'#315651');
        land(0,-.54,i,w,.45,1,'#5a7952');
        land(0,-.12,i,w,.12,1,pick(grass));
        for (let side of [-1,1]) {
            land((w/2-.45)*side,-.68*random()-.12,i,.9,.4,.98,pick(jade.slice(0,3)));
        }
        for (let j=0; j<7; j++) {
            const x = (random()-.5)*(w-.6);
            land(x,.001,i,.28,.025,.25,pick(grass));
        }
    }
    for (let i=-9; i<=9; i++) {
        land(i,-.5-random()*.48,9.43,.75,.52,.22,pick(jade.slice(0,3)));
        land(i*.9,-1.43-random()*.4,9.04,.67,.64,.34,pick(['#204151','#38605c','#244955']));
    }
    // Karst outcrops behind the shophouses.
    for (const [x,z,height,size] of [[-9,-7,3.1,4],[-5.5,-7.7,5.4,3.8],[-2.7,-7.1,3.6,3],
        [2.6,-7.2,4.7,3.7],[5.3,-7.5,6.45,3.4],[8.1,-7,3.5,3.5]]) {
        for (let j=0; j<5; j++) {
            const width = size*(1-j*.12);
            land(x,j*height/5,z,width,height/5,width*.85,['#224c4c','#2d645b','#438772','#4b9a72','#6eaf69'][j]);
            for(let k=0;k<3;k++) {
                land(x+(random()-.5)*width,j*height/5,z+width*.39,.52,height/5+.08,.48,pick(['#478473','#397561','#5f9878']));
            }
        }
    }
    // Paddy plots, irrigation channel, stepping stones and a footbridge.
    for (let x of [-9,-4.4,.2,4.8,9.4]) {
        land(x,.021,6.9,4.3,.09,2.5,'#469a79');
        for (let r=0;r<5;r++) {
            land(x,.11,5.96+r*.47,4.16,.15+random()*.1,.31,pick(['#c3d957','#eadd65','#95cc44']));
        }
    }
    for (let x of [-6,1]) {
        land(x,.04,8.83,7,.08,1.25,'#25a7ac');
        for (let j=0;j<9;j++) land(x+(random()-.5)*6.9,.125,8.38+random()*.86,.55,.03,.09,'#92e3c8');
    }
    for (let j=0;j<6;j++) land(-4+j*.45,-1.9,9.59,.45,2.06,.22,pick(['#51c8c3','#29788c','#8febe0']));
    for (let j=0;j<13;j++) {
        land(-4.1+random()*2.55,-1.77+random()*1.35,9.71,.08,.39,.02,'#66cfd2');
    }
    for (let j=0;j<8;j++) land(.4,.26,5.65+j*.42,1.2,.13,.38,'#b67945');
    for (let x of [-.18,.98]) {
        land(x,.74,7.1,.1,.11,3.1,cream);
        for (let z of [5.65,7.06,8.55]) land(x,.24,z,.12,.53,.13,'#815041');
    }
    land(0,.032,3.76,28,.06,2.72,'#344655');
    land(0,.037,1.5,27.98,.1,1.82,'#c4bda3');
    land(0,.046,5.32,27.95,.084,.38,'#ddd2ac');
    for (let i=-13;i<=13;i+=2) if (i!==3) land(i,.095,3.76,1,.015,.085,'#fff2b1');
    for (let i=0;i<6;i++) land(3,.101,2.68+i*.43,1.27,.02,.23,'#e4eee3');
    for (let i=-13;i<=13;i++) land(i,.114,2.35,.94,.065,.18,i%2 ? '#f0dab2' : '#8c927e');

    function tree(x,z,s) {
        land(x,.025,z,1.45*s,.04,1.23*s,'#447842');
        land(x,.05,z,.34*s,1.98*s,.34*s,'#754432');
        const crown = group('leaves',x,1.38*s,z);
        const shade = random() > .46 ? jade : ['#175147','#247448','#409d41','#89c43d','#c8dd59'];
        crown(0,0,0,1.78*s,.86*s,1.6*s,shade[1]);
        crown(0,.54*s,0,1.5*s,.9*s,1.48*s,shade[2]);
        crown(-.16*s,1.3*s,0,1.06*s,.48*s,1.04*s,shade[3]);
        for (let i=0;i<8;i++) {
            const a=i*Math.PI/4;
            crown(Math.cos(a)*s*.79,(.12+random()*.62)*s,Math.sin(a)*s*.76,
                .61*s,.53*s,.63*s,shade[1+Math.floor(random()*3)]);
        }
    }
    for (const [x,z,s] of [[-12,-4,1.32],[-12.3,.2,1.03],[-11.7,6,.85],[-9.8,7.5,.66],[-5,-3,1.03],
        [-4.5,.13,.77],[3.55,-2,1.15],[4.35,-4.6,.9],[11.59,-2.5,1.23],[12.66,.5,.71],[12.9,-1.26,.68],[11.57,-4.75,.89],[-12.98,-2.15,.76],
        [11.4,6,1.03],[8.7,8.18,.66],[-1,-5.8,.86],[.8,-6,1.3],[-7,-5.4,.72]]) tree(x,z,s);
    // Banks of flowering shrubs.
    for (const [x,z] of [[-12,1.65],[-5,1.25],[4.6,1.23],[11,1.12],[-7,8.7],[6.4,8.6]]) {
        for(let i=0;i<8;i++) {
            const u=x+random()*2-1, v=z+random()*.56, h=.32+random()*.43;
            land(u,.14,v,.52,h,.48,pick(jade.slice(1,4)));
            land(u,.14+h,v,.17,.15,.16,pick([cream,amber,'#ff8561']));
        }
    }
    function lamp(x,z) {
        land(x,.13,z,.25,.25,.25,ink);
        land(x,.35,z,.102,1.95,.102,ink);
        land(x,2.21,z,.41,.42,.41,glow,true);
        land(x,2.63,z,.54,.09,.54,ink);
        land(x,2.72,z,.31,.11,.31,teal);
    }
    for (const x of [-11.5,-4,4.3,11.78]) lamp(x,2.06);
    // Pixel signs are geometry, so the same light reaches the billboard and its sides.
    function sign(box,rows,y,z,unit,color,effect) {
        rows.forEach((line,r)=>[...line].forEach((letter,c)=>{
            if (letter==='#') box((c-(line.length-1)/2)*unit,y-r*unit,z,unit,unit,.075,color,true,effect);
        }));
    }
    function foundation(i) {
        const {x,z} = sites[i];
        const b = group('site'+i,x,0,z);
        b(0,.05,0,6.46,.23,4.95,'#899789');
        b(0,.28,0,6.19,.2,4.8,cream);
        b(0,.48,0,5.71,2.25,4.1,ink);
        for (let j=-2;j<=2;j++) {
            b(j*1.06,.69,2.06,.92,1.66,.09,j===0?'#215768':'#56b7ae');
            b(j*1.06,1.12,2.13,.84,1.1,.08,i===1?glow:'#94efdf',true);
            b(j*1.06,1.86,2.18,.95,.08,.07,ink);
        }
        for(let x of [-2.7,2.7]) b(x,.48,2.12,.37,2.29,.41,cream);
        for(let j=-1;j<=1;j++) b(2.88,1.04,j*1.22,.08,1.18,.82,'#339699');
        return b;
    }
    const studio = foundation(0);
    studio(0,2.66,0,6.28,.26,4.78,teal);
    studio(0,2.92,0,5.74,2.94,4.18,'#e5e5bc');
    studio(0,3.1,2.1,5.01,2.57,.29,'#123442');
    studio(0,5.34,2.26,4.87,.24,.09,'#37938b');
    for(let j=0;j<3;j++) studio(-2.2+j*.25,5.4,2.33,.12,.12,.05,cream,true);
    sign(studio,['.......#.....','..#....#..#..','.#....#....#.','#.....#.....#','.#....#....#.','..#..#....#..','.....#.......'],4.99,2.28,.221,mint,'code');
    for(let i=0;i<6;i++) studio(2.89,3.21,-1.71+i*.61,.16,2.35,.32,teal);
    studio(0,5.86,0,6.15,.29,4.72,'#1e7b7d');
    studio(0,6.15,0,5.83,.11,4.38,'#69d9b4');
    studio(1.47,6.26,-.76,1.51,.4,1.26,'#52747a');
    for (let i=0;i<5;i++) studio(1.47,6.66,-1.21+i*.22,1.28,.08,.09,ink);

    const shop = foundation(1);
    shop(0,2.6,0,5.9,1.41,4.33,'#dc663c');
    for(let j=0;j<11;j++) {
        const color = j%2 ? cream : '#ff6339';
        shop((j-5)*.56,2.61,2.39,.56,.23,.86,color);
        shop((j-5)*.56,2.29,2.83,.56,.38,.28,color);
    }
    for(let j=0;j<6;j++)
        shop(0,3.96+j*.26,0,6.33,.28,4.97-j*.8,j%2 ? '#cb5131':'#f17a3d');
    shop(0,5.5,0,6.54,.25,.45,'#853636');
    shop(0,2.98,2.4,2.14,1.92,.51,'#8a382a');
    sign(shop,['..###..','.#...#.','.#...#.','#######','#######','#######','#######'],4.49,2.68,.2,cream,'bag');
    for(let j=0;j<3;j++) {
        shop(2.1-j*.57,.42,2.68,.49,.46,.49,'#b47043');
        shop(2.1-j*.57,.88,2.68,.5,.06,.13,cream);
    }

    const hub = foundation(2);
    hub(0,2.59,0,6.13,.31,4.58,'#839ccc');
    hub(0,2.9,0,5.6,3.56,4.04,'#254265');
    hub(-.41,3.3,2.02,4.06,2.69,.27,'#112938');
    for(let j=0;j<5;j++) {
        const h = [.83,1.25,.66,1.58,2.02][j];
        hub(j*.66-1.73,3.61,2.18,.42,h,.12,j===4?glow:'#61f3d1',true,'chart');
        hub(2.22,3.42+j*.5,2.05,.57,.17,.14,'#90c7f0',true);
    }
    for(let j=0;j<4;j++) {
        hub(2.83,3.08+j*.83,0,.14,.32,3.46,'#6197c6');
        hub(2.92,3.13+j*.83,1.21,.07,.17,.31,mint,true);
    }
    hub(0,6.44,0,5.95,.27,4.49,'#94b9cd');
    hub(0,6.71,0,5.39,.17,4.03,'#465877');
    hub(-.67,6.88,-.46,2.51,.56,1.72,'#6e839e');
    hub(1.74,6.88,-.85,.17,1.51,.17,ink);
    hub(1.74,8.39,-.85,.24,.25,.24,'#ff6c51',true);

    const van = group('van',-5,.12,4.32);
    van(0,.18,0,2.68,.35,1.13,ink);
    van(-.38,.52,0,1.88,1.23,1.18,cream);
    van(.94,.48,0,.91,.92,1.1,'#ffa632');
    van(1.14,.9,0,.55,.43,1.13,ink);
    van(-.36,.93,0,1.85,.34,1.2,teal);
    van(.95,1.37,0,.76,.12,1.15,'#ffce5e');
    for(const x of [-.82,.94]) {
        van(x,0,0,.47,.47,1.31,'#102632');
        van(x,.12,0,.23,.23,1.34,'#9fa9ac');
    }
    for (const z of [-.39,.39]) van(1.41,.57,z,.09,.19,.18,glow,true);

    const cat = group('tabby',3,.35,5.94);
    cat(0,.21,0,.9,.44,.43,'#ff8b22');
    cat(-.45,.47,0,.53,.52,.52,'#ffad38');
    cat(-.52,.47,0,.28,.19,.61,cream);
    for (let x of [-.61,-.31]) {
        cat(x,.97,0,.14,.19,.24,'#fc8124');
        cat(x,.74,0,.08,.1,.56,ink);
    }
    for (let x of [-.3,.31]) cat(x,0,0,.19,.25,.43,cream);
    for (let x of [-.05,.21]) cat(x,.42,0,.1,.24,.44,'#ba4a1a');
    cat(.48,.45,0,.2,.58,.17,'#ef7617');
    cat(.48,1.03,0,.2,.18,.17,cream);
    for(let j=0;j<3;j++) {
        const walker = group('walker',[-6.3,1.4,6.8][j],.15,1.97);
        walker(0,0,0,.32,.44,.24,ink);
        walker(0,.42,0,.43,.57,.34,[amber,'#cf4b46',teal][j]);
        walker(0,.96,0,.38,.36,.38,'#edb587');
        walker(0,1.29,0,.43,.18,.43,ink);
    }
    return groups;
}
