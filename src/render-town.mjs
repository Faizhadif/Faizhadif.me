// Run node src/render-town.mjs after changing the voxel model. Orthographic software
// rasterisation keeps the no-WebGL poster aligned with the live building markers.
import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { view, village } from '../assets/town-model.mjs';

const width = 1278, height = 900, scale = width / view.width;
const depth = new Float32Array(width * height).fill(-Infinity);
const pixels = Buffer.alloc((width * 4 + 1) * height);
const sin = Math.sin(view.yaw), cos = Math.cos(view.yaw);
const up = Math.sin(view.pitch), forward = Math.cos(view.pitch);
function project(x,y,z) {
    const d = x*sin + z*cos;
    return [width/2 + scale*(x*cos-z*sin), height/2 + scale*(d*up-(y-view.aim)*forward),
        d*forward + y*up];
}
function face(origin, a, b, rgb, light) {
    const [x,y,z] = origin;
    const u = a.map((v,i)=>v-origin[i]), v = b.map((v,i)=>v-origin[i]);
    const det = u[0]*v[1] - u[1]*v[0];
    const points = [origin,a,b,a.map((c,i)=>c+v[i])];
    const bounds = axis => points.map(p=>p[axis]);
    const x0=Math.max(0,Math.floor(Math.min(...bounds(0)))), x1=Math.min(width,Math.ceil(Math.max(...bounds(0))));
    const y0=Math.max(0,Math.floor(Math.min(...bounds(1)))), y1=Math.min(height,Math.ceil(Math.max(...bounds(1))));
    const color = rgb.map(c=>Math.min(255,Math.round(c*light)));
    for(let j=y0;j<y1;j++) for(let i=x0;i<x1;i++){
        const s=((i-x)*v[1]-(j-y)*v[0])/det, t=((j-y)*u[0]-(i-x)*u[1])/det;
        if(s<0||s>1||t<0||t>1) continue;
        const d=z+s*u[2]+t*v[2], index=j*width+i;
        if(d<depth[index]) continue;
        depth[index]=d;
        const p=index*4+j+1;
        pixels[p]=color[0]; pixels[p+1]=color[1]; pixels[p+2]=color[2]; pixels[p+3]=255;
    }
}
for (const group of village()) for(const box of group.boxes) {
    const {w,h,d,color,lit} = box;
    const x=group.x+box.x+w/2, y=group.y+box.y+h, z=group.z+box.z+d/2;
    const tip=project(x,y,z), left=project(x-w,y,z), back=project(x,y,z-d), bottom=project(x,y-h,z);
    const rgb=color.slice(1).match(/../g).map(c=>parseInt(c,16));
    face(tip,left,back,rgb,1.08);
    face(tip,left,bottom,rgb,lit?1:.89);
    face(tip,back,bottom,rgb,lit?.96:.62);
}
function int(n) {
    const buf=Buffer.alloc(4);
    buf.writeUInt32BE(n);
    return buf;
}
function chunk(name, data) {
    const contents=Buffer.concat([Buffer.from(name),data]);
    return Buffer.concat([int(data.length), contents, int(crc32(contents))]);
}
writeFileSync(new URL('../assets/little-perlis.png',import.meta.url),Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([int(width),int(height),Buffer.from([8,6,0,0,0])])),
    chunk('IDAT',deflateSync(pixels,{level:9})),chunk('IEND',Buffer.alloc(0))
]));
