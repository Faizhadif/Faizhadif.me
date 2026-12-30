import * as T from './vendor/three/three.module.min.js';
import {view,village} from './town-model.mjs?v=sky-1';
import {createSky,skyAt} from './town-sky.js';

// Match the Perlis footer's Malaysian clock and optional lighting previews.
const time = new Intl.DateTimeFormat('en-GB',{
    timeZone:'Asia/Kuala_Lumpur',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
});
const previews = {dawn:'07:40',day:'13:00',sunset:'18:40',night:'01:30'};
const params = new URLSearchParams(location.search);
const requested = params.get('time');
const preset = params.get('scene');
const preview = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(requested) ? requested
    : Object.hasOwn(previews,preset) ? previews[preset] : null;

export function createTown(canvas,context,clock,frame,skyButton) {
    const renderer = new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-view.width/2,view.width/2,view.height/2+view.sky,-view.height/2,.1,110);
    const centre = new T.Vector3(0,view.aim,0);
    const offset = new T.Vector3().setFromSphericalCoords(55,Math.PI/2-view.pitch,view.yaw);
    camera.position.copy(centre).add(offset);
    camera.lookAt(centre);
    const right = new T.Vector3(1,0,0).applyQuaternion(camera.quaternion);
    const down = new T.Vector3(0,-1,0).applyQuaternion(camera.quaternion);
    const sun = new T.DirectionalLight();
    const sky = new T.HemisphereLight(0xd8f6ff,0x9ec1c0);
    scene.add(sun,sky);
    const block = new T.BoxGeometry();
    const matrix = new T.Matrix4(), color = new T.Color();
    const solid = new T.MeshLambertMaterial();
    const luminous = new T.MeshBasicMaterial();
    const buildings = [], signs = [], targets = [];
    const ray = new T.Raycaster();
    const pointer = new T.Vector2();
    const motion = [];
    const leaves = [];
    const groups = village();
    // Combine the tree crowns into one instanced draw and keep the three sites selectable.
    function batch(boxes,material,parent) {
        if (!boxes.length) return;
        const mesh = new T.InstancedMesh(block,material,boxes.length);
        boxes.forEach(({x,y,z,w,h,d,color:hex},index) => {
            matrix.makeScale(w,h,d).setPosition(x,y+h/2,z);
            mesh.setMatrixAt(index,matrix);
            mesh.setColorAt(index,color.set(hex));
        });
        mesh.castShadow = mesh.receiveShadow = !material.isMeshBasicMaterial;
        parent.add(mesh);
        return mesh;
    }
    for(const {name,x,y,z,boxes} of groups) {
        if (name === 'leaves') {
            for(const box of boxes) leaves.push({...box,x:x+box.x,y:y+box.y,z:z+box.z});
            continue;
        }
        const root = new T.Group();
        root.position.set(x,y,z);
        scene.add(root);
        const building = name.startsWith('site');
        const material = building ? solid.clone() : solid;
        batch(boxes.filter(box=>!box.lit),material,root);
        const bulbs = boxes.filter(box=>box.lit);
        const sign = batch(bulbs,luminous,root);
        if (building) {
            for(const mesh of root.children) {
                mesh.userData.site = buildings.length;
                targets.push(mesh);
            }
            signs.push({sign,bulbs});
            buildings.push(material);
        }
        if (['van','walker','tabby'].includes(name)) {
            root.children.forEach(mesh=>mesh.castShadow=false);
            motion.push({root,x,y,name});
        }
    }
    const crowns = batch(leaves,solid,scene);
    const stage = canvas.parentElement;
    const shadow = sun.shadow;
    shadow.camera.left = shadow.camera.bottom = -18;
    shadow.camera.right = shadow.camera.top = 18;
    shadow.camera.far = 48;
    shadow.camera.updateProjectionMatrix();
    const resolution = stage.clientWidth < 480 ? 512 : 1024;
    shadow.mapSize.set(resolution,resolution);
    sun.castShadow = renderer.shadowMap.enabled = true;
    shadow.bias = -.00035;
    shadow.normalBias = .045;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;

    // Warm spill from the lamps and windows. One instanced layer, no postprocessing.
    const halo = document.createElement('canvas');
    halo.width = halo.height = 64;
    const brush = halo.getContext('2d');
    const radial = brush.createRadialGradient(32,32,0,32,32,32);
    radial.addColorStop(0,'rgba(255,255,255,.91)');
    radial.addColorStop(.27,'rgba(255,255,255,.32)');
    radial.addColorStop(.58,'rgba(255,255,255,.09)');
    radial.addColorStop(1,'rgba(255,255,255,0)');
    brush.fillStyle = radial;
    brush.fillRect(0,0,64,64);
    const spill = new T.MeshBasicMaterial({map:new T.CanvasTexture(halo),transparent:true,
        blending:T.AdditiveBlending,depthWrite:false,depthTest:false});
    const lights = [];
    for (const group of groups) {
        if(group.name === 'island') {
            for(const b of group.boxes) if (b.lit)
                lights.push([b.x,b.y+.23,b.z+.32,3.5,3.5,0xffbb4b]);
        } else if(group.name.startsWith('site')) {
            const warm = group.name === 'site1';
            lights.push([group.x,1.2,group.z+2.6,8,3.45,warm ? 0xff9b35 : 0x1abca4]);
            lights.push([group.x,4.09,group.z+2.7,5,3.5,warm ? 0xff8030 : 0x17aa89]);
        }
    }
    const haze = new T.InstancedMesh(new T.PlaneGeometry(),spill,lights.length);
    lights.forEach(([x,y,z,w,h,tint],i) => {
        matrix.compose(new T.Vector3(x,y,z),camera.quaternion,new T.Vector3(w,h,1));
        haze.setMatrixAt(i,matrix);
        haze.setColorAt(i,color.setHex(tint));
    });
    scene.add(haze);
    const backdrop = createSky(scene,camera,batch,spill.map,skyButton);
    let skyTime, temporary, restoreTimer;
    function light() {
        const hhmm = temporary || preview || time.format(new Date());
        const label = hhmm + (temporary || preview ? ' preview' : ' MYT');
        if (skyTime === label) return;
        skyTime = label;
        clock.textContent = label;
        const skyState = skyAt(hhmm);
        const {day,warmth,progress,altitude} = skyState;
        stage.dataset.sky = skyState.night ? 'night' : 'day';
        backdrop.update(skyState,Boolean(temporary));
        backdrop.move(seconds);
        sky.color.set(0x689ccf).lerp(color.set(0xf0fbff),day);
        sky.groundColor.set(0x396789).lerp(color.set(0x9eb8b3),day);
        sky.intensity = 1.65 + day*.14;
        spill.opacity = .53*(1-day)+.16*warmth;
        sun.color.set(0x86caff).lerp(color.set(0xfff3d9),day).lerp(color.set(0xff9e52),warmth);
        sun.intensity = 1.55 + day*.84;
        // Direction varies with the visible arc. Refresh the cached shadows only on a clock change.
        sun.position.set(4,10+13*altitude,9).addScaledVector(right,29*(progress-.5));
        renderer.shadowMap.needsUpdate = true;
        luminous.color.set(0xffffff).lerp(color.set(0xffecd2),warmth);
    }
    function restore() {
        clearTimeout(restoreTimer);
        temporary = null;
        light();
        queue();
    }
    function swapSky() {
        if (temporary) return restore();
        const actual = preview || time.format(new Date());
        temporary = skyAt(actual).night ? previews.day : previews.night;
        light();
        queue();
        restoreTimer = setTimeout(restore,10000);
    }
    skyButton.addEventListener('click',swapSky);
    let selected = -1, hover = -1;
    function tint() {
        const active = hover < 0 ? selected : hover;
        buildings.forEach((material,i)=>{
            material.color.setScalar(active < 0 || active === i ? 1 : .68);
            material.emissive.setHex(i === active ? 0x123528 : 0);
        });
    }
    // Replay each sign on selection without moving its windows or redrawing the rest of town.
    function animateSign(index,progress) {
        if(index < 0) return;
        const {sign,bulbs} = signs[index];
        bulbs.forEach(({x,y,z,w,h,d,effect},i)=>{
            if(!effect) return;
            const reveal = T.MathUtils.smoothstep(progress,0,.7);
            if(effect==='code') w *= T.MathUtils.smoothstep(progress,.08+(x+1.4)*.21,.26+(x+1.4)*.21);
            if(effect==='chart') h *= T.MathUtils.smoothstep(progress,.05+(x+1.8)*.11,.59+(x+1.8)*.11);
            if(effect==='bag') y += .19*Math.sin(reveal*Math.PI);
            matrix.makeScale(w,h,d).setPosition(x,y+h/2,z);
            sign.setMatrixAt(i,matrix);
        });
        sign.instanceMatrix.needsUpdate = true;
    }
    function move(t) {
        crowns.position.x = .095*Math.sin(t*1.7);
        motion.forEach(({root,x,y,name})=>{
            if(name==='van') {
                // Travel along two lanes, joining them with semicircles at either end.
                const radius=.67, straight=22.4, bend=Math.PI*radius;
                const delta=(t*2.32+6.2)%(2*(straight+bend));
                const side=delta < straight+bend ? 1 : -1;
                const d=delta%(straight+bend);
                const turn=Math.max(0,(d-straight)/radius);
                root.position.x=side*(Math.min(d,straight)-straight/2+radius*Math.sin(turn));
                root.position.z=3.76+side*radius*Math.cos(turn);
                root.rotation.y=(side>0 ? 0 : Math.PI)+turn;
            } else if(name==='tabby') {
                root.position.x = x + 1.5*Math.sin(t*.65);
                root.rotation.y = Math.PI*T.MathUtils.smoothstep(Math.cos(t*.65),-.22,.22);
                root.position.y = y+.065*Math.abs(Math.sin(t*6));
            } else {
                root.position.x = x + 1.05*Math.sin(t*.62+x);
                root.position.y = y+.045*Math.abs(Math.sin(t*5+x));
            }
        });
    }
    const pose = new T.Vector3(0,0,1);
    const goal = pose.clone(), start = pose.clone();
    let running=false, still=true, raf=0, timer, last=0, seconds=0, transition=1, compact;
    function resize() {
        const w = stage.clientWidth;
        compact = w<480;
        renderer.setPixelRatio(Math.min(devicePixelRatio,compact ? 1.5 : 1.8));
        renderer.setSize(w,stage.clientHeight,false);
        queue();
    }
    function queue() {
        if(running && !raf) raf=requestAnimationFrame(draw);
    }
    function draw(now) {
        raf=0;
        if(!running) return;
        const dt = last ? now-last : 0;
        if(!still && transition===1 && last && dt < (compact ? 39 : 31)) return queue();
        last=now;
        if(!still) {
            seconds += Math.min(.08,dt/1000);
            move(seconds);
            backdrop.move(seconds);
        }
        if(transition < 1) {
            transition = still ? 1 : Math.min(1,transition+Math.min(80,dt)/680);
            pose.lerpVectors(start,goal,T.MathUtils.smootherstep(transition,0,1));
            animateSign(selected,transition);
            camera.zoom=pose.z;
            backdrop.zoom(pose.z);
            camera.position.copy(centre).add(offset)
                .addScaledVector(right,pose.x*view.width)
                // Zoom around the original island centre, excluding the extra sky above it.
                .addScaledVector(down,pose.y*view.height+view.sky*.5*(1-1/pose.z));
            camera.updateProjectionMatrix();
            frame(pose.z,pose.x,pose.y);
        }
        renderer.render(scene,camera);
        if(!still) queue();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    resize();
    return {
        pick(x,y) {
            pointer.set(x*2-1,1-y*2);
            ray.setFromCamera(pointer,camera);
            return ray.intersectObjects(targets,false)[0]?.object.userData.site ?? -1;
        },
        state(on,freeze) {
            running=on;
            still=freeze;
            last=0;
            clearInterval(timer);
            if(on) {
                light();
                queue();
                if(!preview) timer=setInterval(()=>{ light(); queue(); },15000);
            } else {
                cancelAnimationFrame(raf);
                raf=0;
            }
        },
        focus(index,zoom,point) {
            if(transition < 1) animateSign(selected,1);
            selected=index;
            start.copy(pose);
            goal.set(point.x,point.y,zoom);
            transition=0;
            tint();
            queue();
        },
        highlight(index) {
            hover=index;
            tint();
            queue();
        },
        dispose() {
            observer.disconnect();
            clearTimeout(restoreTimer);
            skyButton.removeEventListener('click',swapSky);
            backdrop.dispose();
            delete stage.dataset.sky;
            clearInterval(timer);
            cancelAnimationFrame(raf);
            scene.traverse(obj=>{ if(obj.isInstancedMesh) obj.dispose(); });
            [block,solid,luminous,shadow,haze.geometry,spill.map,spill,...buildings].forEach(item=>item.dispose());
            renderer.dispose();
        }
    };
}
