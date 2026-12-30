// Foreground details share the characters' clock and the canvas pixel grid.
export function drawAccents(ctx,tools,faiz,cat,t,action,night,approach,ground) {
    const {round,sin,abs,min,max}=Math;
    const p=(color,...rect)=>tools.pixel(ctx,color,...rect);
    const age=faiz.age;
    const dark='#102337', cream='#fff6d0';
    if(cat.happy && !cat.lift && !cat.speaking) {
        const y=cat.floor-27-round(2*sin(t*3));
        const x=cat.x+cat.facing*3;
        p('#ff8c93',x-3,y,2);
        p('#ff8c93',x+1,y,2);
        for (const [dy,w] of [[1,7],[2,7],[3,5],[4,3],[5,1]]) {
            p('#ff7c80',x-(w-1)/2,y+dy,w);
        }
        p('#ffdeaf',x-2,y+1,2);
    }
    if(faiz.sleeping && !faiz.speaking) {
        for(let i=0;i<2;i++) {
            const u=(age*.48+i*.5)%1;
            const x=round(faiz.x-faiz.facing*(12+u*7)+sin(u*6)*2);
            const y=round(faiz.floor-37-u*13);
            const s=u<.58?1:2;
            for (const [dx,dy,w] of [[0,0,4],[2,1,1],[1,2,1],[0,3,4]]) {
                p(dark,x+dx*s,y+dy*s+1,w*s,s);
                p(cream,x+dx*s,y+dy*s,w*s,s);
            }
        }
    }
    if(approach) return;
    if(action==='butterfly' || (action==='chase' && !night && cat.chase)) {
        const land=action==='butterfly';
        const flight=land ? min(1,max(0,1-age/2.1,(age-4.7)/1.5)) : 1;
        const x=round(cat.x+cat.facing*(2+flight*(land?14:9)+flight*sin(5*t)*4));
        const y=round(cat.floor-23-flight*((land?22:9)+sin(t*4)*4));
        const wing=1+round(abs(sin(t*(flight?12:4)))*2);
        for(const side of [-1,1]) {
            p('#733649',x+(side<0?-wing-1:1),y-2,wing+1,3);
            p('#ffad56',x+(side<0?-wing:1),y-2,wing,2);
            p(cream,x+side,y-2);
            p('#f47e50',x+side,y+1);
        }
        p(dark,x,y-1,1,4);
    }
    if(action==='frog' && age<5.3) {
        const dir=cat.x>faiz.x ? 1 : -1;
        const u=min(1,age/4.8);
        const x=round(cat.x+dir*(11+13*u));
        const hop=abs(sin(u*Math.PI*3));
        const y=round(ground(x)-10*hop);
        p('#163832',x-4,y-3,9,4);
        p('#8ab94d',x-3,y-4,7,4);
        p('#d9ec87',x-2,y-1,5);
        for(const side of [-1,1]){
            p('#99ca57',x+side*2-1,y-5,3,2);
            p(dark,x+side*2,y-5);
            p('#598d44',x+side*4,y+round(hop*2),2);
        }
    }
}
