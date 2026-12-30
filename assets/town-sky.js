import * as T from './vendor/three/three.module.min.js';
import {view} from './town-model.mjs?v=sky-1';

// Same art-directed Malaysian dawn and dusk as the footer, including the midnight wrap.
export function skyAt(hhmm) {
    const [h,m] = hhmm.split(':').map(Number);
    const t = h*60+m, rise = 410, set = 1165;
    const night = t < rise || t >= set;
    const progress = night ? ((t-set+1440)%1440)/(1440-set+rise) : (t-rise)/(set-rise);
    const altitude = Math.sin(progress*Math.PI);
    const day = T.MathUtils.smoothstep(t,325,445)*(1-T.MathUtils.smoothstep(t,1110,1245));
    const warmth = Math.max(0,1-Math.min(Math.abs(t-450),Math.abs(t-1125))/98);
    return {night,progress,altitude,day,warmth};
}

// Camera-relative scenery stays behind the island and does not pan into the service pins.
export function createSky(scene,camera,batch,texture,button) {
    const distance = new T.Group();
    camera.add(distance);
    scene.add(camera);
    distance.position.z = -86;
    const ceiling = camera.top;
    const height = ceiling-camera.bottom;
    const materials = [];
    function paint(options={}) {
        const material = new T.MeshBasicMaterial(options);
        materials.push(material);
        return material;
    }
    const body = new T.Group();
    distance.add(body);
    const sphere = paint();
    const voxel = .186, radius = 7;
    const cells = [];
    const scars = [[-3,2,1.65],[1,-3,1.5],[3,2,.95],[-4,-1,.86]];
    // Each column ends on a spherical surface. The visible front is terraced, with crater floors.
    for(let i=-radius;i<=radius;i++) for(let j=-radius;j<=radius;j++) {
        const r2=i*i+j*j;
        if(r2 > 51) continue;
        const recess = scars.some(([x,y,r]) => (i-x)**2+(j-y)**2 <= r*r);
        const depth = Math.max(1,Math.round(Math.sqrt(52-r2))-(recess ? 1 : 0));
        const shade = (i-j)/10;
        const moon = recess ? 0x94baca : shade>.7 ? 0xabcddb : shade>.31 ? 0xc2e7ec : 0xecfffb;
        const sun = r2>39 ? 0xffb326 : j<-2 ? 0xffd34d : j<2 ? 0xffec80 : 0xfff9ce;
        cells.push({x:i*voxel,y:(j-.5)*voxel,z:0,w:voxel,h:voxel,d:depth*voxel*2,
            color:moon,moon,sun});
    }
    const orb = batch(cells,sphere,body);
    orb.rotation.y = -.17;
    orb.rotation.x = .12;
    const rayBoxes = [];
    for(let i=0;i<8;i++) {
        const a = i*Math.PI/4;
        for(let j=0;j<(i%2 ? 2 : 3);j++) {
            const r = 1.71+j*.16;
            rayBoxes.push({x:r*Math.cos(a),y:r*Math.sin(a)-.1,z:0,w:.17,h:.19,d:.2,color:0xffdb63});
        }
    }
    const rays = batch(rayBoxes,sphere,body);
    const glow = paint({map:texture,transparent:true,depthWrite:false});
    const halo = new T.Mesh(new T.PlaneGeometry(8.3,8.3),glow);
    halo.position.z = -1.6;
    body.add(halo);

    const cloudPaint = paint({transparent:true,depthWrite:false});
    const clouds = [];
    // Layered, stepped edges rather than flat rectangular clouds.
    for(const [x,y,size] of [[-12.4,5.4,.93],[-3.5,6.5,.61],[6.7,5.15,.88],[13.1,6.8,.6]]) {
        const parts = [
            [0,0,5.6,.23],[-.7,.2,3.6,.28],[-1.1,.47,2.2,.34],[-1.3,.8,1.2,.25],
            [.74,.22,1.34,.38],[.9,.56,.74,.2],[2.55,-.4,1.7,.12],[-2.7,-.23,1.15,.12]
        ].map(([u,v,w,h])=>({x:u,y:v,z:v*.5,w,h,d:.6,color:v<.2?0x9bbfcc:0xffffff}));
        const cloud = batch(parts,cloudPaint,distance);
        cloud.scale.setScalar(size);
        cloud.position.set(x,ceiling-y,-4);
        clouds.push({cloud,x});
    }
    const starlight = paint({transparent:true,depthWrite:false});
    const stars = [];
    for(let i=1;i<=64;i++) {
        const x = ((i*.61803399)%1-.5)*31;
        const y = ceiling-1.15-(.5+.5*Math.sin(i*51.6))*(Math.abs(x)>.36*view.width?9:5.4);
        const r = i%6===0 ? .16 : .074;
        stars.push({x,y,z:-6,w:r,h:r,d:r,color:0xcffbff});
        if(i%9===0) {
            stars.push({x,y:y-.17,z:-6,w:.072,h:.41,d:.08,color:0xebfffb},
                {x,y,z:-6,w:.35,h:.074,d:.08,color:0xebfffb});
        }
    }
    const field = batch(stars,starlight,distance);
    const dust = paint({map:texture,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    const flies = new T.InstancedMesh(new T.PlaneGeometry(),dust,11);
    flies.frustumCulled = false;
    scene.add(flies);
    const matrix = new T.Matrix4(), color = new T.Color();
    const pos = new T.Vector3(), scale = new T.Vector3();
    function move(t) {
        clouds.forEach(({cloud,x},i) => { cloud.position.x = x+1.65*Math.sin(t*.092+i*2); });
        if(!field.visible) return;
        for(let i=0;i<stars.length;i++) {
            const b = stars[i];
            field.setColorAt(i,color.setHex(b.color).multiplyScalar(.58+.42*Math.sin(i*7+t*1.55)));
        }
        field.instanceColor.needsUpdate = true;
        for(let i=0;i<flies.count;i++) {
            pos.set(-10.8+i*2.13+.55*Math.sin(t*.67+i),.97+.46*Math.sin(t+i*6.8),6.8+1.2*Math.cos(i*4+t*.61));
            scale.setScalar(.32+.38*(.5+.5*Math.cos(t*1.7+i*4)));
            flies.setMatrixAt(i,matrix.compose(pos,camera.quaternion,scale));
        }
        flies.instanceMatrix.needsUpdate = true;
    }
    function update({night,progress,altitude,day,warmth},preview) {
        const x = .125+.75*progress;
        const y = 4.15-1.04*altitude;
        body.position.set((x-.5)*view.width,ceiling-y,0);
        button.style.left = x*100+'%';
        button.style.top = y/height*100+'%';
        button.title = preview ? 'Return to the current sky' : night ? 'Preview daytime' : 'Preview nighttime';
        button.setAttribute('aria-label',button.title);
        button.setAttribute('aria-pressed',String(preview));
        cells.forEach((cell,i)=>orb.setColorAt(i,color.setHex(night?cell.moon:cell.sun)));
        orb.instanceColor.needsUpdate = true;
        rays.visible = !night;
        sphere.color.set(0xffffff).lerp(color.set(0xff842c),night?0:warmth*.87);
        glow.color.set(night?0x64bfec:0xffbf49).lerp(color.set(0xff772f),night?0:warmth);
        glow.opacity = night ? .53 : .63;
        cloudPaint.color.set(0x5297bc).lerp(color.set(0xf7ffff),day).lerp(color.set(0xff9868),warmth*.87);
        cloudPaint.opacity = .29+.48*day;
        field.visible = flies.visible = night;
        starlight.opacity = 1-day*.55;
        dust.color.set(0xc3ff71);
    }
    return {
        move,update,
        zoom(value) {
            distance.scale.setScalar(1/value);
            distance.position.y = view.sky*.5*(1-1/value);
        },
        dispose() {
            halo.geometry.dispose();
            flies.geometry.dispose();
            materials.forEach(m=>m.dispose());
        }
    };
}
