// Perlis footer. A stable seed keeps each composition consistent across themes.
(() => {
    const canvas = document.getElementById('perlis');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const baseH = 160, skyPad = 56, H = baseH + skyPad, baseHorizon = 99, horizon = baseHorizon + skyPad, tau = Math.PI * 2;
    const { sin, cos, round, floor, abs, min, max } = Math;
    const skies = {
        dawn: {
            sky: ['#212e52','#8b7293','#ffad80','#ffedb2'], cloud: '#ffe2b2',
            sun: '#fffcdd', halo: '#ffc37e', hills: ['#b68786','#816778','#485869','#233d49'],
            water: ['#f1b291','#6e8791','#274d52'], field: ['#b6b65b','#627e45','#304e39'],
            leaves: ['#10282f','#183e3c','#37614a','#8b9951','#faca67']
        },
        day: {
            sky: ['#093c56','#449bb1','#92dcce','#ffedbe'], cloud: '#fffadd',
            sun: '#fffed7', halo: '#fff3bd', hills: ['#84b9ad','#589797','#347479','#205451'],
            water: ['#b5e4ca','#5fa5a3','#287278'], field: ['#dcdf67','#96bd48','#4d873c'],
            leaves: ['#092f32','#115242','#238055','#7dbd47','#e7ea79']
        },
        sunset: {
            sky: ['#211d45','#64517c','#f57962','#ffdc85'], cloud: '#ffc378',
            sun: '#fff7be', halo: '#ffae46', hills: ['#d67a66','#965366','#563951','#282b44'],
            water: ['#fb9665','#ab6273','#523753'], field: ['#d69341','#80703a','#454b34'],
            leaves: ['#0e1e29','#172e32','#305044','#927434','#ffd16a']
        },
        night: {
            sky: ['#070e20','#102748','#135566','#4b9b91'], cloud: '#77b4bd',
            sun: '#e6fff5', halo: '#75f7eb', hills: ['#328582','#206169','#123e52','#102a3c'],
            water: ['#328e8b','#1d586b','#152c45'], field: ['#6caa74','#35765c','#194b48'],
            leaves: ['#06141e','#092733','#10483f','#20765c','#66c686']
        }
    };

    const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kuala_Lumpur', hour: '2-digit', hourCycle: 'h23' });
    // Optional preview links are local to the current URL. Normal visits use Malaysian time.
    const requested = new URLSearchParams(location.search).get('scene');
    const preview = Object.hasOwn(skies, requested) ? requested : null;
    function timeOfDay() {
        if (preview) return preview;
        const hour = Number(clock.format(new Date()));
        if (hour < 6 || hour >= 19) return 'night';
        if (hour < 8) return 'dawn';
        return hour < 17 ? 'day' : 'sunset';
    }

    function randomSequence() {
        let seed = 4217;
        return () => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            return seed / 4294967296;
        };
    }
    function layer(width, height, draw) {
        const surface = document.createElement('canvas');
        surface.width = width;
        surface.height = height;
        draw(surface.getContext('2d'));
        return surface;
    }
    function pixel(c, color, x, y, width = 1, height = 1) {
        c.fillStyle = color;
        c.fillRect(round(x), round(y), round(width), round(height));
    }
    function oval(c, color, x, y, rx, ry) {
        for (let i = -ry; i <= ry; i++) {
            const span = round(rx * Math.sqrt(1 - (i / ry) ** 2));
            pixel(c, color, x - span, y + i, span * 2 + 1);
        }
    }
    function line(c, color, x, y, u, v, width = 1, endWidth = width) {
        c.fillStyle = color;
        const steps = max(1, Math.ceil(max(abs(x - u), abs(y - v))));
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const size = round(width + (endWidth - width) * t);
            c.fillRect(round(x + (u - x) * t) - floor(size / 2), round(y + (v - y) * t), size, size);
        }
    }
    function glow(c, color, x, y, r, opacity) {
        const fade = c.createRadialGradient(x, y, 0, x, y, r);
        fade.addColorStop(0, color);
        fade.addColorStop(1, color + '00');
        c.globalAlpha = opacity;
        pixel(c, fade, x - r, y - r, 2 * r, 2 * r);
        c.globalAlpha = 1;
    }

    function landscape(width, period, light) {
        const rand = randomSequence();
        const p = skies[period], night = period === 'night', day = period === 'day';
        // Leave room between the sun and canopy on narrow and compact canvases.
        const ink = p.leaves[0], small = width < 420;
        const sunX = round(width * (small ? .36 : .41));
        const sunY = (night ? 52 : day ? 50 : 78) + skyPad;
        const treeX = round(width * (small ? .79 : .765));
        const treeScale = min(1.12, width / 315);
        const sky = layer(width, H, c => {
            const wash = c.createLinearGradient(0, 0, 0, horizon);
            [0, .54, .82, 1].forEach((stop, i) => wash.addColorStop(stop, p.sky[i]));
            pixel(c, wash, 0, 0, width, horizon);
            glow(c, p.halo, sunX, sunY, night ? 48 : 95, night ? .38 : .65);
            glow(c, p.sun, sunX, sunY, 25, .48);
            const radius = round(min(width * .038, day ? 11 : 13));
            oval(c, p.sun, sunX, sunY, radius, radius);
            if (night) {
                for (const [dx, dy, r] of [[-4,-2,2],[3,4,2],[1,-5,1],[-3,3,1]]) {
                    oval(c, '#cdeee6', sunX + dx, sunY + dy, r, r);
                }
            }
        });

        const stars = Array.from({length: floor(width / 2.8)}, () => ({
            x: rand() * width, y: 4 + rand() * (62 + skyPad), phase: rand() * tau
        })).filter(s => abs(s.x - sunX) > 17 || abs(s.y - sunY) > 17);
        const clouds = Array.from({length: Math.ceil(width / 42)}, (_, i) => {
            const x = rand() * width, y = 18 + rand() * (54 + skyPad);
            const image = layer(98, 18, c => {
                for (let j = 0; j < 10; j++) {
                    const cx = 21 + rand() * 56;
                    const ry = round(1 + rand() * (1 - abs(49 - cx) / 30) * 6);
                    oval(c, p.cloud, cx, 13 - ry, round(5 + rand() * 12), ry);
                }
                pixel(c, p.cloud, 3, 13, 82);
                pixel(c, p.cloud, 36, 16, 59);
                pixel(c, p.cloud, 10, 15, 17);
            });
            return {image, x, y, speed: .65 + i % 3 * .48};
        });

        // Angular limestone outcrops rise out of several hazy ridges.
        const valley = layer(width, baseH, c => {
            function ridge(profile, color, jaggedness) {
                let index = 1;
                for (let x = 0; x < width; x++) {
                    const pos = x / width;
                    while (pos > profile[index][0]) index++;
                    const [a, start] = profile[index - 1], [b, end] = profile[index];
                    const edge = start + (end - start) * (pos - a) / (b - a);
                    const rough = sin(x * .16) + .62 * sin(x * .45) + (rand() - .5) * 1.7;
                    const y = round(edge + rough * jaggedness);
                    pixel(c, color, x, y, 1, baseHorizon - y);
                    if (abs(end - start) > 6 && y < 87) {
                        const face = .46 + .27 * sin(x * .38) + .2 * cos(x * .76) + rand() * .15;
                        const sunward = (end < start) === (x > sunX);
                        pixel(c, sunward ? '#fff4d322' : '#10133622', x, y + 1, 1, face * (92 - y));
                    }
                }
            }
            ridge([[0,67],[.12,44],[.21,71],[.28,62],[.39,92],[.46,88],[.55,58],[.58,66],[.64,39],[.75,76],[.88,56],[1,42]], p.hills[0], 1.45);
            ridge([[0,71],[.04,57],[.085,56],[.1,42],[.13,40],[.15,48],[.167,70],[.193,67],[.21,54],[.236,57],[.25,78],[.34,87],[.41,95],[.49,90],[.535,72],[.56,71],[.585,50],[.615,53],[.636,77],[.68,84],[.8,68],[.92,62],[1,46]], p.hills[1], 1.2);
            ridge([[0,52],[.044,58],[.08,82],[.15,75],[.195,85],[.275,84],[.35,94],[.43,97],[.51,91],[.59,84],[.62,72],[.68,69],[.76,92],[1,54]], p.hills[2], .85);
            const mist = c.createLinearGradient(0, 76, 0, baseHorizon);
            mist.addColorStop(0, p.sky[3] + '00');
            mist.addColorStop(1, p.sky[3] + '83');
            pixel(c, mist, 0, 76, width, baseHorizon - 76);
            for (let i = 0; i < width / 7; i++) {
                pixel(c, p.sky[3] + '29', rand() * width, 86 + rand() * 12, rand() * 34);
            }
            ridge([[0,81],[.15,91],[.25,94],[.42,98],[.57,94],[.7,92],[.82,77],[1,70]], p.hills[3], .48);

            // Flooded paddy plots, rice shoots and raised paths in perspective.
            const water = c.createLinearGradient(0, baseHorizon, 0, 148);
            p.water.forEach((shade, i) => water.addColorStop(i / 2, shade));
            pixel(c, water, 0, baseHorizon, width, baseH - baseHorizon);
            for (let i = 0; i < width * 1.4; i++) {
                pixel(c, rand() > .6 ? '#ffefb82e' : '#061d3821', rand() * width, baseHorizon + rand() * 46, 1 + rand() * 9);
            }
            for (let y = 100; y < 145; y += 2) {
                const spread = 6 + (y - 100) * .8;
                const x = sunX - spread * .5 + (rand() - .5) * spread;
                pixel(c, p.sun + '9c', x, y, spread * rand() + 1);
                pixel(c, p.halo + '6e', x - spread / 2, y + 1, spread * .62);
            }
            for (const [y, depth] of [[100,1],[104,2],[111,3],[122,4],[139,6]]) {
                pixel(c, p.field[2], 0, y, width, depth);
                pixel(c, p.field[0], 0, y, width);
                for (let x = 0; x < width; x += 1 + floor(rand() * 4)) {
                    pixel(c, p.field[1], x, y - rand() * depth * .5, 1 + rand() * 5, 1 + rand() * depth);
                }
            }
            for (let n = -5; n <= 5; n++) {
                const start = sunX + (n + .5) * width / 10;
                const end = sunX + (n + .5) * width / 3;
                line(c, p.field[2], start, 100, end, 147, 1, 5);
                line(c, p.field[0], start, 100, end, 145, 1, 2);
            }

            // A timber house with a steep roof, verandah, and coconut palms.
            function palm(x, y, h) {
                const top = x + h * .18;
                line(c, ink, x, y, top, y - h, 2, 1);
                for (let b = -4; b <= 4; b++) {
                    const dx = b * h * .12, dy = (abs(b) * .09 - .17) * h;
                    for (let i = 0; i <= 11; i++) {
                        const t = i / 11;
                        pixel(c, ink, top + dx * t, y - h + dy * t - sin(t * 3.14) * h * .2, 1, rand() * 2 + 1);
                    }
                }
            }
            const house = round(width * .205);
            palm(house - 22, 101, 25);
            palm(house - 28, 101, 19);
            palm(house + 19, 100, 15);
            for (let n = 0; n < 5; n++) pixel(c, ink, house - 13 + 6 * n, 96, 1, 6);
            pixel(c, p.leaves[1], house - 13, 89, 25, 9);
            pixel(c, ink, house + 4, 89, 9, 9);
            for (let row = 0; row < 8; row++) {
                pixel(c, ink, house - 10 - row, 82 + row, 19 + row * 2);
                pixel(c, p.hills[2], house - 9 - row, 82 + row, 16);
                pixel(c, p.cloud, house + 8 + row, 82 + row, 2);
            }
            pixel(c, ink, house - 17, 90, 34);
            pixel(c, ink, house - 14, 97, 28, 2);
            for (const i of [-10,-6,0,7]) {
                pixel(c, day ? ink : '#ffdb87', house + i, 92, 2, 3);
                if (!day) glow(c, '#ffbc5a', house + i, 93, 5, .33);
            }
            for (let x = 0; x < width; x += 2) {
                if (abs(x - sunX) < width * .085 || abs(x - house) < 14) continue;
                const r = 1 + floor(rand() * 4);
                oval(c, p.hills[3], x, 98 - r, r + 1, r);
                if (rand() > .92 && !day) pixel(c, p.sun, x, 97, 2);
            }
        });
        const rootY = 134 + skyPad;
        const tx = x => round(treeX + x * treeScale);
        const ty = y => round(rootY + y * treeScale);
        const ground = x => round(141 + skyPad - 13 * Math.exp(-(((x - treeX) / (width * .21)) ** 2))
            - 12 * Math.exp(-((x / (width * .15)) ** 2)) + 1.6 * sin(x * .045));

        const bank = layer(width, H, c => {
            for (let x = 0; x < width; x++) {
                const y = ground(x);
                pixel(c, ink, x, y, 1, H - y);
                pixel(c, p.leaves[1], x, y, 1, 1 + rand() * 6);
                for (let i = 0; i < 3; i++) {
                    const h = round(1 + rand() * 4);
                    line(c, p.leaves[1 + floor(rand() * 2)], x, y, x - h / 2, y - h);
                }
            }
            for (let n = 0; n < width; n++) {
                const x = rand() * width;
                pixel(c, p.leaves[1], x, ground(x) + rand() * 13, rand() * 4);
            }
        });

        // Local coordinates are relative to the roots of the rain tree.
        const branches = [
            [[-21,-1,2],[-2,-10,14],[1,-24,11],[-5,-39,10],[-1,-57,6],[-9,-73,3],[-6,-92,1]],
            [[24,0,1],[3,-11,9],[1,-22,6]],
            [[0,-19,9],[-9,-30,7],[-20,-35,6],[-33,-50,4],[-57,-56,3],[-73,-71,1]],
            [[-30,-47,4],[-52,-48,3],[-65,-45,2],[-87,-50,1]],
            [[-21,-36,4],[-25,-56,3],[-39,-74,2],[-54,-81,1]],
            [[-4,-40,7],[-14,-51,5],[-18,-71,3],[-25,-83,2],[-42,-94,1]],
            [[-3,-35,8],[11,-48,6],[18,-68,4],[35,-82,2],[44,-95,1]],
            [[-1,-26,7],[13,-35,5],[27,-47,4],[52,-54,3],[63,-66,1]],
            [[22,-43,4],[30,-65,2],[27,-75,1]],
            [[8,-46,3],[3,-63,2],[8,-82,1]],
            [[40,-51,3],[62,-48,2],[77,-56,1]],
            [[-61,-54,2],[-79,-56,1],[-85,-67,1]]
        ];
        const trunk = layer(width, H, c => {
            for (const path of branches) {
                for (let i = 1; i < path.length; i++) {
                    const [a,b,r] = path[i-1], [x,y,s] = path[i];
                    line(c, ink, tx(a), ty(b), tx(x), ty(y), max(1, round(r * treeScale)), max(1, round(s * treeScale)));
                    if (r > 3) {
                        line(c, p.leaves[2], tx(a - r * .44), ty(b), tx(x - s * .44), ty(y));
                        line(c, p.leaves[1], tx(a - r * .25), ty(b), tx(x), ty(y));
                    }
                }
            }
            for (let i = 0; i < 16; i++) {
                const x = (rand() - .5) * 125, y = -50 - rand() * 24;
                const length = 8 + rand() * 8;
                for (let j = 0; j < length; j++) {
                    pixel(c, ink, tx(x + sin(j * .36)), ty(y + j));
                    if (rand() > .7) pixel(c, p.leaves[1], tx(x + 1 + sin(j * .36)), ty(y + j), 2);
                }
            }
        });
        // Each crown is a separate sprite. Irregular sprays of leaves catch
        // more rim light towards the open sky on the left.
        const crowns = [
            [-46,-67,32,14],[-21,-74,36,19],[12,-77,34,18],[42,-63,30,15],
            [-79,-56,24,9],[-58,-65,25,14],[-46,-78,27,13],[-15,-91,35,16],
            [18,-88,32,15],[46,-75,24,13],[64,-58,27,11],
            [-55,-49,22,8],[-29,-64,20,11],[6,-76,26,12],[36,-61,20,11],[61,-49,16,6]
        ].map(([dx,dy,rx,ry], index) => {
            const w = round((rx + 12) * treeScale), h = round((ry + 10) * treeScale);
            const image = layer(2 * w, 2 * h, c => {
                const sprays = [];
                for (let i = 0; i < rx * 2; i++) {
                    const a = rand() * tau, radius = Math.sqrt(rand());
                    const x = radius * cos(a), y = radius * sin(a);
                    const size = round((4 + rand() * 6) * treeScale);
                    sprays.push({x: round(w + x * rx * treeScale), y: round(h + y * ry * treeScale),
                        size, light: index < 4 ? 0 : max(0, .48 - .5 * y - .26 * x + rand() * .35)});
                }
                sprays.sort((a,b) => a.light - b.light);
                for (const tuft of sprays) {
                    const {x, y, size, light: strength} = tuft;
                    const shade = min(2, floor(strength * 1.62));
                    oval(c, p.leaves[shade], x, y, size, max(1, round(size * .62)));
                    for (let k = 0; k < 21; k++) {
                        const a = rand() * tau;
                        const px = x + size * cos(a), py = y + size * .64 * sin(a);
                        const lit = sin(a) + .55 * cos(a) < -.45;
                        const tint = lit && strength > .45 ? shade + 1 : shade;
                        pixel(c, p.leaves[tint], px, py, 1 + rand() * 3, 1 + rand());
                        if (lit && strength > 1 && rand() > .6) pixel(c, p.leaves[4], px, py - 1, 2);
                    }
                }
            });
            return { image, x: tx(dx) - w, y: ty(dy) - h, phase: dx * .03 + rand() * .65 };
        });

        const backCrowns = crowns.slice(0, 4);
        const frontCrowns = crowns.slice(4);
        const grasses = Array.from({length: width}, (_, x) => {
            const high = 1 + .8 * cos(x * .043) + .4 * sin(x * .115);
            return { x, y: ground(x) + floor(rand() * 9), h: round(3 + rand() * 7 * high),
                shade: rand() > .72 ? 2 : floor(rand() * 2), stalk: rand() > .85 };
        });
        const flies = Array.from({length: floor(width / 16)}, () => ({
            x: rand() * width, y: 90 + skyPad + rand() * 52, phase: rand() * tau, speed: .25 + rand() * .5
        }));
        const spark = layer(13, 13, c => {
            glow(c, '#76ff9d', 6, 6, 6, .46);
            pixel(c, '#deff98', 6, 6, 1, 1);
        });
        const ripples = Array.from({length: 26}, () => ({
            x: sunX + (rand() - .5) * 49, y: 100 + skyPad + rand() * 30, phase: rand() * tau
        }));

        return function draw(t, pointer) {
            ctx.drawImage(sky, 0, 0);
            if (night || period === 'sunset') {
                for (const {x,y,phase} of stars) {
                    ctx.globalAlpha = (.6 + .38 * sin(t * .85 + phase)) * (night ? 1 : .46);
                    pixel(ctx, '#ebffff', x, y);
                    if (phase < .25 && night) {
                        pixel(ctx, '#ebffff', x - 1, y, 3);
                        pixel(ctx, '#ebffff', x, y - 1, 1, 3);
                    }
                }
            }
            ctx.globalAlpha = night ? .12 : day ? .69 : .42;
            for (const cloud of clouds) {
                const x = (cloud.x + t * cloud.speed) % (width + 100) - 100;
                ctx.drawImage(cloud.image, round(x), round(cloud.y - 13));
            }
            ctx.globalAlpha = 1;
            ctx.drawImage(valley, 0, skyPad);
            for (const ripple of ripples) {
                ctx.globalAlpha = .52 * max(0, sin(ripple.phase + t * 1.6));
                pixel(ctx, p.sun, ripple.x + sin(t + ripple.phase) * 2, ripple.y, 3);
            }
            ctx.globalAlpha = 1;
            ctx.drawImage(bank, 0, 0);
            const gust = .75 + .25 * sin(t * .66);
            const drawCrown = ({image, x, y, phase}) => {
                const push = gust * (1.65 * sin(t * 1.2 - phase) + .65 * sin(t * 2.4 - phase));
                ctx.drawImage(image, x + round(push), y + round(.62 * sin(t * 1.2 - phase)));
            };
            backCrowns.forEach(drawCrown);
            ctx.drawImage(trunk, 0, 0);
            frontCrowns.forEach(drawCrown);

            // Leaves travel along the breeze in staggered, slow arcs.
            for (let n = 0; n < 6; n++) {
                const age = (t / 10 + n / 6) % 1;
                const sway = sin(t * 2 + n);
                const x = tx(-70 + n * 23 + 36 * age + sway * 4);
                const y = ty(-62 + 63 * age + sin(age * 18) * 3);
                pixel(ctx, p.leaves[n % 2 + 2], x, y, 2, 1);
                pixel(ctx, p.leaves[3], x + 1, y + (sway > 0 ? -1 : 1));
            }
            for (const {x, y, h, shade, stalk} of grasses) {
                const wind = gust * (sin(x * .054 - t * 1.7) + .45 * sin(.13 * x - 2.2 * t));
                const dx = x - pointer.x;
                const near = max(0, 1 - abs(dx) / 22) * max(0, 1 - abs(y - pointer.y) / 30);
                const bend = near * pointer.force;
                const tip = x + (.12 + wind * .2 + Math.sign(dx) * bend) * h;
                const top = y - h * (1 - bend * .44);
                line(ctx, p.leaves[shade], x, y, tip, top);
                if (stalk) pixel(ctx, p.leaves[shade + 1], tip, top - 1, 1, 2);
            }
            if (night || period === 'sunset') {
                for (const {x, y, phase, speed} of flies) {
                    ctx.globalAlpha = max(0, sin(t * 1.2 + phase)) * (night ? 1 : .68);
                    ctx.drawImage(spark, round(x + sin(t * speed + phase) * 8) - 6, round(y + cos(t * speed) * 4) - 6);
                }
                ctx.globalAlpha = 1;
            }
            if (light) pixel(ctx, night ? '#94d8f122' : '#fff6cb15', 0, 0, width, H);
            else if (day) pixel(ctx, '#04313930', 0, 0, width, H);
        };
    }

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const pointer = { x: 0, y: 0, force: 0 };
    let visible = false;
    let renderer, signature, frame, clockTimer, lastFrame, elapsed = 0;

    function paint() {
        const width = round(H * canvas.clientWidth / canvas.clientHeight);
        if (!width || !Number.isFinite(width)) return;
        const period = timeOfDay();
        const light = document.documentElement.dataset.theme === 'light';
        const key = [width, period, light].join('-');
        if (signature !== key) {
            canvas.width = width;
            canvas.height = H;
            renderer = landscape(width, period, light);
            signature = key;
        }
        renderer(elapsed, pointer);
    }

    function tick(now) {
        if (now - lastFrame >= 1000 / 24) {
            const delta = min(.1, (now - lastFrame) / 1000);
            elapsed += delta;
            lastFrame = now;
            pointer.force *= Math.exp(-delta * 3.6);
            renderer(elapsed, pointer);
        }
        frame = requestAnimationFrame(tick);
    }
    function sync() {
        cancelAnimationFrame(frame);
        clearInterval(clockTimer);
        if (!visible || document.hidden) return;
        paint();
        if (!preview) clockTimer = setInterval(paint, 60000);
        if (reduced.matches || !renderer) return;
        lastFrame = performance.now();
        frame = requestAnimationFrame(tick);
    }
    canvas.addEventListener('pointermove', event => {
        if (reduced.matches || event.pointerType === 'touch') return;
        pointer.x = event.offsetX * canvas.width / canvas.clientWidth;
        pointer.y = event.offsetY * H / canvas.clientHeight;
        pointer.force = 1;
    }, {passive: true});

    canvas.hidden = false;
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            sync();
        }).observe(canvas);
    } else {
        visible = true;
        sync();
    }
    if ('ResizeObserver' in window) new ResizeObserver(sync).observe(canvas);
    else window.addEventListener('resize', sync);
    new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
})();
