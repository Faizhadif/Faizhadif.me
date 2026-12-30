import {perlisMixer} from './perlis-mixer.mjs';
import {companions,prepareSpeech} from './perlis-companions.mjs?v=sound-1';
import {visit} from './perlis-session.mjs';
import {projectPicks} from './perlis-picks.mjs?v=sound-1';
// Perlis footer. A stable seed keeps each composition consistent across themes.
(() => {
    const canvas = document.getElementById('perlis');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const speech = prepareSpeech(canvas,(...args)=>sound?.voice(...args));
    const memory=visit();
    const album=projectPicks(canvas,memory,speech,name=>sound?.effect(name));
    const tools = {pixel,oval,line,glow};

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

    const clock = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kuala_Lumpur', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    });
    const minutes = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
    // A preview sets the time for the landscape and its routines. The footer clock always shows Malaysian time.
    const params = new URLSearchParams(location.search);
    const requestedTime = params.get('time');
    const presets = {dawn: '07:40', day: '13:00', sunset: '18:40', night: '01:30'};
    const preset = params.get('scene');
    const preview = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(requestedTime) ? minutes(requestedTime)
        : Object.hasOwn(presets, preset) ? minutes(presets[preset]) : null;
    const sound = perlisMixer(canvas,album,()=>preview ?? minutes(clock.format(new Date())));

    // Local art direction, not astronomical calculations. Interpolate through midnight.
    const blueHour = {
        sky: ['#101535','#323e74','#a17191','#ffb781'], cloud: '#c6a2cf',
        sun: '#ffefcd', halo: '#f99885', hills: ['#865777','#5f4464','#363653','#1e2942'],
        water: ['#d88c92','#526784','#263e54'], field: ['#936a56','#556546','#253f3a'],
        leaves: ['#0a192a','#142c37','#265150','#69826c','#efb578']
    };
    const noon = {
        sky: ['#07508a','#37a8d1','#91dfe2','#fff8d6'], cloud: '#ffffff',
        sun: '#ffffff', halo: '#ffffec', hills: ['#92c7cd','#67aaaa','#368684','#225b55'],
        water: ['#c8f7f6','#68bdd1','#317e9d'], field: ['#ebee80','#a6c851','#578848'],
        leaves: ['#0a3034','#12554b','#238c5b','#92c74a','#fff591']
    };
    const deepNight = {
        ...skies.night,
        sky: ['#040918','#0d1b3b','#104261','#397882'],
        water: ['#25797a','#194859','#10283e'], field: ['#548361','#28604d','#133d42']
    };
    const stops = [
        ['00:00', deepNight], ['05:00', skies.night], ['06:25', blueHour],
        ['07:35', skies.dawn], ['09:40', skies.day], ['13:05', noon],
        ['16:00', skies.day], ['18:40', skies.sunset], ['19:55', blueHour],
        ['21:30', skies.night], ['24:00', deepNight]
    ].map(([time, colors]) => [minutes(time), colors]);
    function smooth(x) {
        x = max(0, min(1, x));
        return x * x * (3 - 2 * x);
    }
    function palette(minute) {
        const i = stops.findIndex(([at]) => at > minute);
        const [start, a] = stops[i - 1], [end, b] = stops[i];
        const weight = smooth((minute - start) / (end - start));
        const mix = (from, to) => '#' + [1, 3, 5].map(offset => {
            const channel = hex => parseInt(hex.slice(offset, offset + 2), 16);
            return round(channel(from) * (1 - weight) + channel(to) * weight).toString(16).padStart(2, '0');
        }).join('');
        const colors = {};
        for (const key of Object.keys(a)) {
            colors[key] = Array.isArray(a[key]) ? a[key].map((color, j) => mix(color, b[key][j]))
                : mix(a[key], b[key]);
        }
        return colors;
    }
    function lighting(width, minute) {
        const sunrise = minutes('06:50'), sunset = minutes('19:25');
        const night = minute < sunrise || minute >= sunset;
        const progress = night ? ((minute - sunset + 1440) % 1440) / (1440 - sunset + sunrise)
            : (minute - sunrise) / (sunset - sunrise);
        const altitude = Math.sin(progress * Math.PI) ** .62;
        const darkness = 1 - smooth((minute - 325) / 120) * (1 - smooth((minute - 1110) / 135));
        const daylight = smooth((minute - 435) / 150) * (1 - smooth((minute - 975) / 160));
        const fog = smooth((minute - 300) / 95) * (1 - smooth((minute - 430) / 110));
        // Keep the arc in the open valley, clear of the tree on small screens.
        const sunX = round(width * (.33 + progress * (width < 420 ? .10 : .14)));
        const sunY = round(horizon + 5 - (night ? 78 : 92) * altitude);
        const intensity = smooth(altitude * 3);
        const morning = minute >= 420 && minute < 570;
        return {night, darkness, daylight, fog, morning, sunX, sunY, intensity, p: palette(minute)};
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

    // Draw about the paws, facing right. Mirror integer pixels for the return walk.
    function drawTabby(cat, floorY, t, night) {
        const {x, facing, stride, sleeping, walking, lift} = cat;
        const edge = '#291e29', coat = night ? '#e58b46' : '#f39a44';
        const shade = night ? '#a44c30' : '#bb5b28', light = '#ffc675', bib = '#fff0cc';
        ctx.save();
        ctx.translate(round(x), floorY);
        ctx.scale(facing, 1);
        if(cat.spin) ctx.translate(round(sin(t*7)*5),-round(abs(cos(t*7))*3));
        if(cat.peek) {
            ctx.translate(6+round(sin(t*4)*3),0);
            ctx.beginPath();
            ctx.rect(-2,-25,17,29);
            ctx.clip();
        }
        oval(ctx, '#07131a88', -1, 0, 10 - round(lift * .18), 2);
        ctx.translate(0, -round(lift));
        if (sleeping) {
            oval(ctx, edge, -1, -4, 10, 5);
            oval(ctx, coat, -1, -4, 9, 4);
            for (let i = -6; i < 1; i += 3) pixel(ctx, shade, i, -8, 1, 3);
            pixel(ctx, light, -5, -8, 5);
            oval(ctx, shade, -3, -2, 7, 2);
            pixel(ctx, light, -7, -3, 8);
            pixel(ctx, bib, 1, -3, 3, 2);
            ctx.translate(0,round(.55*sin(t*2)));
        } else {
            // The tail curls behind the body and sways from its base.
            const tail = -14 + round(sin(t * 2) * 2);
            const end = cat.alert ? -14 : cat.stretch ? -13 : walking ? -11 : -5+round(sin(t*2.1));
            line(ctx, edge, -5, -4, -12, -3, 4);
            line(ctx, edge, -12, -3, tail, end, 4);
            line(ctx, shade, -5, -4, -12, -3, 2);
            line(ctx, coat, -12, -3, tail, end, 2);
            pixel(ctx, bib, tail - 1, end, 2, 2);
            if(cat.loaf) {
                oval(ctx, edge, -1, -5, 10, 6);
                oval(ctx, coat, -1, -5, 9, 5);
                for(let n=-7;n<=0;n+=3) pixel(ctx,shade,n,-9,2,4);
                pixel(ctx,bib,2,-4,6,3);
            } else if (cat.stretch) {
                line(ctx,edge,-7,-10,6,-6,7);
                line(ctx,coat,-7,-9,6,-5,5);
                line(ctx,shade,-7,-7,-8,-2,3);
                line(ctx,light,4,-4,12,-2,3);
                pixel(ctx,bib,11,-1,4,2);
                pixel(ctx,bib,-10,-1,4,2);
                pixel(ctx,shade,-5,-9,2,3);
                pixel(ctx,shade,-1,-8,2,3);
            } else if (walking || lift) {
                for (const base of [-6, 4]) {
                    for (const side of [-1, 1]) {
                        const phase = stride + (base < 0 ? 2.4 : 0);
                        const dx = lift ? (base < 0 ? -2 : 2) : round(side * 2 * sin(phase));
                        const dy = lift ? -1 : -round(max(0, side * 2 * cos(phase)));
                        line(ctx, side < 0 ? shade : coat, base, -5, base + dx, dy - 1, 2);
                        pixel(ctx, side < 0 ? light : bib, base + dx - 1, dy, 3);
                    }
                }
                ctx.translate(0, cat.crouch ? 2 : round(.6 * sin(2 * stride)));
                oval(ctx, edge, -1, -7, 9, 5);
                oval(ctx, coat, -1, -7, 8, 4);
                for (let i = -6; i <= 0; i += 3) pixel(ctx, shade, i, -10, 1, 3);
                pixel(ctx, light, -4, -11, 5);
                pixel(ctx, bib, 1, -5, 5, 2);
            } else {
                oval(ctx, edge, -2, -6, 7, 7);
                oval(ctx, coat, -2, -6, 6, 6);
                oval(ctx, shade, -5, -4, 4, 4);
                pixel(ctx, coat, -7, -6, 5, 3);
                pixel(ctx, shade, -6, -9, 3);
                pixel(ctx, shade, -7, -7, 3);
                pixel(ctx, bib, 0, -9, 5, 8);
                pixel(ctx, shade, 2, -4, 1, 5);
                pixel(ctx, bib, -1, -1, 3, 2);
                pixel(ctx, bib, 3, -1, 3, 2);
            }
        }
        if(cat.box) {
            pixel(ctx,edge,-12,-10,25,12);
            pixel(ctx,'#ba7040',-11,-9,23,10);
            pixel(ctx,'#e6aa63',-12,-10,25,3);
            pixel(ctx,'#935a39',5,-7,2,8);
            pixel(ctx,'#ffefbc',-8,-6,6,4);
            pixel(ctx,edge,-7,-5,4);
        }
        if(cat.paw) {
            const reach=round(2*sin(7*t));
            line(ctx,shade,3,-7,10,-10+reach,3);
            pixel(ctx,bib,9,-11+reach,4,3);
        }
        const wash=cat.groom ? round(sin(cat.age*7)) : 0;
        const hx=sleeping ? 5 : cat.stretch ? 8 : walking || lift ? 6 : 2;
        const hy=sleeping ? -5 : cat.loaf ? -10 : cat.box ? -13+round(sin(t*3)) : cat.stretch ? -8 : walking || lift ? -11 : cat.alert ? -15 : -14;
        ctx.translate(hx,hy+wash);
        // Triangular ears, tabby markings and a cream muzzle.
        for (const side of [-1, 1]) {
            for (let i = 0; i < 5; i++) {
                const flick=cat.twitch && sin(13*t+side*2)>.05;
                const left = (side < 0 ? -5 : 5 - i)+(flick ? side*round((4-i)/2) : 0);
                pixel(ctx, edge, left, i - 7, i + 1);
                if (i > 1) pixel(ctx, i > 2 ? '#ffb397' : light, left + 1, i - 7, i - 1);
            }
        }
        pixel(ctx, edge, -6, -3, 13, 7);
        pixel(ctx, edge, -4, 4, 9);
        pixel(ctx, coat, -5, -3, 11, 6);
        pixel(ctx, light, -4, -4, 9);
        pixel(ctx, bib, -4, 2, 9, 2);
        pixel(ctx, bib, -2, 1, 5);
        pixel(ctx, shade, 0, -4, 1, 3);
        for (const side of [-1, 1]) {
            pixel(ctx, shade, side * 2, -4, 1, 2);
            pixel(ctx, shade, side < 0 ? -5 : 4, 1, 2);
            if (sleeping || cat.yawn || cat.groom || cat.stretch || cat.happy || t % 4.6 > 4.4) pixel(ctx, edge, side * 3 - 1, 0, 3);
            else pixel(ctx, edge, side * 3, -1, 1, 2);
        }
        pixel(ctx, '#813934', 0, 1);
        if(cat.groom) {
            line(ctx,coat,2,10,5,4-wash,3);
            pixel(ctx,bib,3,3-wash,4,3);
            if(wash>0) pixel(ctx,'#ff9183',1,3,3);
        }
        if(cat.carry==='gift') {
            line(ctx,'#91d953',2,3,8,7,3);
            pixel(ctx,'#d3fd86',5,5,4);
        } else if(cat.carry==='pick') {
            pixel(ctx,bib,0,3,10,8);
            pixel(ctx,'#307786',1,4,8,5);
            pixel(ctx,'#ffd486',2,5,2,2);
        } else if(cat.yawn) {
            oval(ctx,edge,0,3,2,2);
            pixel(ctx,'#f18f85',-1,4,3);
        } else if (cat.speaking && sin(t*24)>-.2) {
            pixel(ctx, edge, -1, 2, 3, 2);
            pixel(ctx, '#f69c83', 0, 3);
        }
        if (sleeping) {
            const y = -11 - floor(t % 2 * 2);
            pixel(ctx, bib, 4, y, 3);
            pixel(ctx, bib, 5, y + 1);
            pixel(ctx, bib, 4, y + 2, 3);
        }
        ctx.restore();
    }

    function scenery(width, minute) {
        const rand = randomSequence();
        const lightingNow = lighting(width, minute);
        const {p, night, darkness, daylight, fog, sunX, sunY, intensity} = lightingNow;
        const ink = p.leaves[0], small = width < 420;
        const vanishingX = round(width * (small ? .36 : .41));
        const treeX = round(width * (small ? .79 : .765));
        const treeScale = min(1.12, width / 315);
        const house = round(width * .205);
        const radius = round(min(width * .038, 13 - 2 * daylight));
        const sky = layer(width, H, c => {
            const wash = c.createLinearGradient(0, 0, 0, horizon);
            [0, .54, .82, 1].forEach((stop, i) => wash.addColorStop(stop, p.sky[i]));
            pixel(c, wash, 0, 0, width, horizon);
            glow(c, p.halo, sunX, sunY, night ? 48 : 95, intensity * (night ? .38 : .65));
            glow(c, p.sun, sunX, sunY, 25, .48 * intensity);
            c.globalAlpha = intensity;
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
            mist.addColorStop(1, p.sky[3] + (131 + round(fog * 90)).toString(16));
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
            c.globalAlpha = intensity;
            for (let y = 100; y < 145; y += 2) {
                const spread = 6 + (y - 100) * .8;
                const x = sunX - spread * .5 + (rand() - .5) * spread;
                pixel(c, p.sun + '9c', x, y, spread * rand() + 1);
                pixel(c, p.halo + '6e', x - spread / 2, y + 1, spread * .62);
            }
            c.globalAlpha = 1;
            for (const [y, depth] of [[100,1],[104,2],[111,3],[122,4],[139,6]]) {
                pixel(c, p.field[2], 0, y, width, depth);
                pixel(c, p.field[0], 0, y, width);
                for (let x = 0; x < width; x += 1 + floor(rand() * 4)) {
                    pixel(c, p.field[1], x, y - rand() * depth * .5, 1 + rand() * 5, 1 + rand() * depth);
                }
            }
            for (let n = -5; n <= 5; n++) {
                const start = vanishingX + (n + .5) * width / 10;
                const end = vanishingX + (n + .5) * width / 3;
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
            for (let x = 0; x < width; x += 2) {
                if (abs(x - vanishingX) < width * .085 || abs(x - house) < 14) continue;
                const r = 1 + floor(rand() * 4);
                oval(c, p.hills[3], x, 98 - r, r + 1, r);
                if (rand() > .92) {
                    c.globalAlpha = darkness;
                    pixel(c, p.sun, x, 97, 2);
                    c.globalAlpha = 1;
                }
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
        return {...lightingNow, ink, radius, sky, stars, clouds, valley, bank, trunk, crowns,
            backCrowns, frontCrowns, grasses, treeX, tx, ty, rootY, ground, house};
    }

    // Repaint the cached layers once per minute. All interactive state lives here
    // so the clock cannot restart a jump, move the tree or erase a ripple.
    function landscape(width, minute) {
        let scene = scenery(width, minute);
        const {treeX, tx, ty, rootY, ground, house} = scene;
        const rand = randomSequence();
        let moonPhase = 0, manualLight = null;
        function setMinute(next) {
            if (minute === next) return;
            const updated = scenery(width, next);
            if ((updated.darkness >= .25) !== (scene.darkness >= .25)) manualLight = null;
            if (!updated.night) moonPhase = 0;
            minute = next;
            scene = updated;
        }
        const flies = Array.from({length: floor(width / 16)}, () => ({
            x: rand() * width, y: 90 + skyPad + rand() * 52, phase: rand() * tau, speed: .25 + rand() * .5
        }));
        const spark = layer(13, 13, c => {
            glow(c, '#76ff9d', 6, 6, 6, .46);
            pixel(c, '#deff98', 6, 6, 1, 1);
        });
        const ripples = Array.from({length: 26}, () => ({
            offset: (rand() - .5) * 49, y: 100 + skyPad + rand() * 30, phase: rand() * tau
        }));

        const waves = [], leaves = [];
        const activity = preview===null ? null : params.get('activity');
        const pair = companions(ctx,tools,speech,width,ground,treeX,reduced.matches,activity,memory,album,sound);
        const drops = Array.from({length: floor(width / 4)}, () => ({
            x: rand() * width, y: rand() * H, speed: 75 + rand() * 45
        }));
        const {cat} = pair;
        let previous, skyTrail, shake = -2, wind = 0;
        const onTree = (x, y) => scene.crowns.some(c => {
            const dx = (x - c.x) / c.image.width - .5;
            const dy = (y - c.y) / c.image.height - .5;
            return dx * dx + dy * dy < .19;
        }) || (abs(x - treeX) < 9 && y > ty(-68) && y <= rootY);

        function scatter(x, y, t) {
            sound?.effect('tree');
            shake = t;
            for (let n = 0; n < 10; n++) {
                const u = max(tx(-90), min(tx(78), x + (rand() - .5) * 38));
                const v = min(y, ty(-47)) + rand() * 8;
                leaves.push({x: u, y: v, start: t + n * .045, speed: 18 + rand() * 18,
                    drift: rand() * 22 - 6, phase: rand() * tau});
            }
            if (leaves.length > 40) leaves.splice(0, leaves.length - 40);
            // Aim a jump at a real falling leaf near Oyen's landing spot.
            const leaf=leaves.at(-1);
            const fall=max(.55,(ground(leaf.x)-32-leaf.y)/leaf.speed);
            pair.catchLeaf({x:leaf.x+leaf.drift*fall+sin(fall*4+leaf.phase)*5,
                at:leaf.start+fall-.28},t);
        }
        function splash(x, y, t) {
            sound?.effect('water');
            waves.push({x, y, start: t});
            if (waves.length > 5) waves.shift();
        }
        function interact(x, y, t) {
            const {night, sunX, sunY, radius, darkness} = scene;
            if(album.open) album.close();
            if (pair.hit(x,y,t,minute)) return;
            if (y >= ground(x)-2) {
                pair.grass(x,t);
            } else if (onTree(x, y)) {
                scatter(x, y, t);
            } else if (abs(x - house) < 19 && y > horizon - 20 && y < horizon + 3) {
                sound?.effect('lamp');
                manualLight = !(manualLight ?? (darkness >= .25));
            } else if (night && Math.hypot(x - sunX, y - sunY) < radius + 5) {
                sound?.effect('moon');
                moonPhase = (moonPhase + 1) % 4;
                pair.lookUp(t);
            } else if (y < horizon - 4) {
                skyTrail = {x, y: max(44, min(horizon - 26, y)), start: t, dir: x < width / 2 ? 1 : -1, meteor: darkness > .4};
            } else {
                if (y < ground(x) - 1) splash(x, max(horizon + 3, y), t);
                pair.grass(x,t);
            }
        }
        function drawWater(t) {
            while (waves.length && t - waves[0].start > 1.9) waves.shift();
            for (const wave of waves) {
                for (let n = 0; n < 3; n++) {
                    const age = (t - wave.start - n * .22) / 1.45;
                    if (age < 0 || age >= 1) continue;
                    const r = (1 - (1 - age) ** 2) * 28;
                    ctx.globalAlpha = .95 * (1 - age);
                    for (let i = 0; i < 84; i++) {
                        const a = tau * i / 84;
                        const y = wave.y + r * .2 * sin(a);
                        if (y > horizon && i % 17 < 15) pixel(ctx, scene.p.sun, wave.x + r * cos(a), y, 2);
                    }
                }
            }
            ctx.globalAlpha = 1;
        }
        function drawLeaves(t) {
            const {p} = scene;
            for (let i = leaves.length - 1; i >= 0; i--) {
                const leaf = leaves[i], age = t - leaf.start;
                if (age < 0) continue;
                const sway = sin(age * 4 + leaf.phase);
                const x = leaf.x + age * leaf.drift + sway * 5;
                const y = leaf.y + age * leaf.speed + 2 * sin(age * 6);
                if (y >= ground(x) || age > 6) {
                    sound?.effect('leaf');
                    leaves.splice(i, 1);
                    continue;
                }
                pixel(ctx, p.leaves[3], x, y, 3);
                pixel(ctx, p.leaves[4], x + 1, y + Math.sign(sway), 2);
            }
        }
        function draw(t, pointer, light) {
            const {p, ink, sky, stars, clouds, valley, bank, trunk, backCrowns, frontCrowns, grasses,
                radius, sunX, sunY, night, darkness, intensity, daylight, fog} = scene;
            const dt = min(.1, t - (previous ?? t));
            previous = t;
            // Brief passing shower, measured in visible scene time.
            const rain = !reduced.matches && activity==='rain' && t<12
                ? smooth((12-t)/2) : max(0, min(1, (6 - abs(t % 108 - 65)) / 2));
            sound?.weather(minute,rain>0);
            album.tick(t);
            const event=pair.step(t,dt,scene,rain>0,minute,pointer);
            if(event?.type==='splash') splash(event.x,horizon+16,t);
            if(event==='meteor') {
                skyTrail={x:width*.18,y:57,start:t,dir:1,meteor:true};
            }
            ctx.drawImage(sky, 0, 0);
            if (moonPhase && night) {
                ctx.globalAlpha = intensity;
                for (let i = -radius; i <= radius; i++) {
                    const span = round(Math.sqrt(radius * radius - i * i));
                    const shade = round(span * [0, .55, 1, 1.65][moonPhase]);
                    pixel(ctx, '#174358', sunX - span, sunY + i, shade);
                }
            }
            if (darkness > 0) {
                for (const {x,y,phase} of stars) {
                    ctx.globalAlpha = (.6 + .38 * sin(t * .85 + phase)) * darkness;
                    pixel(ctx, '#ebffff', x, y);
                    if (phase < .25) {
                        pixel(ctx, '#ebffff', x - 1, y, 3);
                        pixel(ctx, '#ebffff', x, y - 1, 1, 3);
                    }
                }
            }
            wind += ((pointer.x / width - .5) * 12 * pointer.pull - wind) * dt * 1.5;
            ctx.globalAlpha = .42 + .27 * daylight - .30 * darkness;
            for (const cloud of clouds) {
                const x = (cloud.x + t * cloud.speed) % (width + 100) - 100 + wind;
                ctx.drawImage(cloud.image, round(x), round(cloud.y - 13));
            }
            ctx.globalAlpha = 1;
            // One small flock crosses the valley occasionally after sunrise.
            if (scene.morning && !skyTrail && t >= 2 && (t - 2) % 43 < dt) {
                skyTrail = {x: 0, y: 99, start: t, dir: 1, meteor: false};
            }
            if (skyTrail) {
                const age = t - skyTrail.start;
                const {x, y, dir, meteor} = skyTrail;
                if (meteor && !skyTrail.heard) {
                    sound?.effect('star');
                    skyTrail.heard=true;
                }
                if (meteor) {
                    for (let i = 0; i < 32; i++) {
                        const u = age - i * .009;
                        if (u < 0 || u > 1) continue;
                        ctx.globalAlpha = (1 - i / 32) * (1 - u * u);
                        pixel(ctx, p.sun, x + dir * u * 115, y + u * 39, 2, i < 3 ? 2 : 1);
                    }
                } else {
                    for (let i = 0; i < 5; i++) {
                        const u = x + dir * (age * 40 - i * 9), v = y - age * 8 + sin(i * 3.8) * 10;
                        const flap = round(2 * sin(age * 12 + i));
                        line(ctx, ink, u - 3, v + flap, u, v);
                        line(ctx, ink, u + 3, v + flap, u, v);
                    }
                }
                if (age > (meteor ? 1.3 : width / 40 + 2)) skyTrail = null;
            }
            ctx.globalAlpha = 1;
            ctx.drawImage(valley, 0, skyPad);
            const lamp = manualLight === null ? smooth(darkness * 2) : Number(manualLight);
            for (const i of [-10,-6,0,7]) {
                pixel(ctx, ink, house + i, skyPad + 92, 2, 3);
                if (lamp) {
                    ctx.globalAlpha = lamp;
                    pixel(ctx, '#ffdb87', house + i, skyPad + 92, 2, 3);
                    glow(ctx, '#ffbc5a', house + i, skyPad + 93, 5, .33 * lamp);
                }
            }
            if (fog) {
                ctx.globalAlpha = fog * .16;
                for (let i = 0; i < 8; i++) {
                    const x = (width * (i / 7 + .12) + t * 2) % (width * 1.4) - width * .2;
                    oval(ctx, '#ffe9db', x, horizon - 4 + 4 * sin(i), round(width * .13), 2);
                }
            }
            for (const ripple of ripples) {
                ctx.globalAlpha = .52 * intensity * max(0, sin(ripple.phase + t * 1.6));
                pixel(ctx, p.sun, sunX + ripple.offset + sin(t + ripple.phase) * 2, ripple.y, 3);
            }
            ctx.globalAlpha = 1;
            drawWater(t);
            if (rain) {
                ctx.globalAlpha = rain * .36;
                for (const drop of drops) {
                    const y = (drop.y + t * drop.speed) % H;
                    const x = (drop.x + y * .18) % width;
                    line(ctx, p.cloud, x, y, x + 1, y + 4);
                }
                ctx.globalAlpha = 1;
            }
            ctx.drawImage(bank, 0, 0);
            const gust = .75 + .25 * sin(t * .66) + 1.8 * max(0, 1 - (t - shake) * 1.5);
            const drawCrown = ({image, x, y, phase}) => {
                const push = gust * (1.65 * sin(t * 1.2 - phase) + .65 * sin(t * 2.4 - phase));
                ctx.drawImage(image, x + round(push), y + round(.62 * sin(t * 1.2 - phase)));
            };
            backCrowns.forEach(drawCrown);
            if(cat.peek) drawTabby(cat,cat.floor,t,night);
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
            drawLeaves(t);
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
            pair.draw(t,night,drawTabby);
            if (darkness > 0) {
                if (cat.chase) {
                    const x = cat.x + cat.facing * (cat.walking ? 16 : 5);
                    ctx.drawImage(spark, round(x) - 6, cat.floor - 32 + round(4 * sin(t * 5)));
                }
                for (const fly of flies) {
                    const {x, y, phase, speed} = fly;
                    const targetX = pointer.x + sin(t * 2 + phase) * (5 + speed * 12);
                    const targetY = pointer.y + cos(t * 1.7 + phase) * 8;
                    const pull = pointer.pull * max(0, min(1, 2 - abs(pointer.x - x) / 50));
                    // Follow with a lag, then drift back to the original patch of grass.
                    const u = x + sin(t * speed + phase) * 8, v = y + cos(t * speed) * 4;
                    const follow = min(1, dt * (pull ? 5 : 1.5));
                    fly.u = (fly.u ?? u) + (u + (targetX - u) * pull - (fly.u ?? u)) * follow;
                    fly.v = (fly.v ?? v) + (v + (targetY - v) * pull - (fly.v ?? v)) * follow;
                    ctx.globalAlpha = max(.65 * pull, sin(t * 1.2 + phase)) * darkness;
                    ctx.drawImage(spark, round(fly.u) - 6, round(fly.v) - 6);
                }
                ctx.globalAlpha = 1;
            }
            if (darkness < 1 && pointer.pull > 0) {
                for (let i = 0; i < 3; i++) {
                    const x = pointer.x + 17 * sin(t * 2 + i * 2);
                    const y = pointer.y + 10 * cos(t * 3 + i * 4) - 5;
                    const wing = 1 + round(abs(sin(t * 10 + i)) * 2);
                    ctx.globalAlpha = pointer.pull * (1 - darkness);
                    pixel(ctx, i === 1 ? '#ffb451' : '#fffed1', x - wing, y, 2 * wing + 1, 2);
                    pixel(ctx, ink, x, y, 1, 3);
                }
                ctx.globalAlpha = 1;
            }
            if (light) {
                ctx.globalAlpha = darkness;
                pixel(ctx, '#94d8f122', 0, 0, width, H);
                ctx.globalAlpha = 1 - darkness;
                pixel(ctx, '#fff6cb15', 0, 0, width, H);
                ctx.globalAlpha = 1;
            } else if (daylight) {
                ctx.globalAlpha = daylight;
                pixel(ctx, '#04313930', 0, 0, width, H);
                ctx.globalAlpha = 1;
            }
        }
        function keyAction(key, t) {
            if(album.open && ['Enter',' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','c','f'].includes(key)) album.close();
            if (key.toLowerCase()==='p') {album.show();return true;}
            if (key === 'ArrowLeft' || key === 'ArrowRight') {
                pair.steer(key === 'ArrowLeft' ? -1 : 1,t);
            } else if (key === 'Enter' || key === ' ') pair.pet(t);
            else if (key.toLowerCase()==='f') pair.greet(t,minute);
            else if (key.toLowerCase()==='c') pair.snap(t);
            else if (key === 'ArrowUp') scatter(treeX, ty(-68), t);
            else if (key === 'ArrowDown') splash(scene.sunX, horizon + 14, t);
            else return false;
            return true;
        }
        return {draw, interact, keyAction, setMinute};
    }

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const pointer = { x: 0, y: 0, force: 0, pull: 0, until: 0 };
    let visible = false;
    let renderer, signature, frame, clockTimer, lastFrame, light, elapsed = 0;

    function paint() {
        const width = round(H * canvas.clientWidth / canvas.clientHeight);
        if (!width || !Number.isFinite(width)) return;
        const minute = preview ?? minutes(clock.format(new Date()));
        light = document.documentElement.dataset.theme === 'light';
        const key = [width, reduced.matches].join('-');
        if (signature !== key) {
            canvas.width = width;
            canvas.height = H;
            renderer = landscape(width, minute);
            signature = key;
        } else {
            renderer.setMinute(minute);
        }
        renderer.draw(elapsed, pointer, light);
    }

    function updateTime() {
        // Align to the actual minute, including after tab suspension or a late timer.
        if (preview === null) clockTimer = setTimeout(updateTime, 60000 - Date.now() % 60000);
        paint();
    }

    function tick(now) {
        if (now - lastFrame >= 1000 / 24) {
            const delta = min(.1, (now - lastFrame) / 1000);
            elapsed += delta;
            lastFrame = now;
            pointer.force *= Math.exp(-delta * 3.6);
            pointer.pull = max(0, min(1, pointer.until - elapsed));
            renderer.draw(elapsed, pointer, light);
        }
        frame = requestAnimationFrame(tick);
    }
    function sync() {
        cancelAnimationFrame(frame);
        clearTimeout(clockTimer);
        if (!visible || document.hidden) return;
        updateTime();
        if (reduced.matches || !renderer) return;
        lastFrame = performance.now();
        frame = requestAnimationFrame(tick);
    }
    function point(event) {
        pointer.x = event.offsetX * canvas.width / canvas.clientWidth;
        pointer.y = event.offsetY * H / canvas.clientHeight;
        pointer.force = 1;
        pointer.until = elapsed + 2.4;
    }
    canvas.addEventListener('pointermove', event => {
        if (!reduced.matches && event.pointerType !== 'touch') point(event);
    }, {passive: true});
    canvas.addEventListener('pointerleave',()=>{pointer.until=0;});
    // Native clicks also cover taps, without intercepting a swipe to scroll.
    canvas.addEventListener('click', event => {
        if (reduced.matches || !renderer) return;
        if (!event.detail) return renderer.keyAction('Enter', elapsed);
        point(event);
        renderer.interact(pointer.x, pointer.y, elapsed);
    });
    canvas.addEventListener('keydown', event => {
        if (reduced.matches || !renderer || event.altKey || event.ctrlKey || event.metaKey) return;
        if (renderer.keyAction(event.key, elapsed)) event.preventDefault();
    });
    function setInteraction() {
        if (reduced.matches) {
            pointer.force = pointer.until = pointer.pull = 0;
            canvas.setAttribute('aria-hidden', 'true');
            canvas.removeAttribute('role');
            canvas.removeAttribute('tabindex');
            canvas.removeAttribute('aria-label');
        } else {
            canvas.removeAttribute('aria-hidden');
            canvas.tabIndex = 0;
            canvas.setAttribute('role', 'button');
            canvas.setAttribute('aria-label', 'Play with Faiz and Oyen. F to chat, P for projects, C for a photo, Enter to pet Oyen, left or right to move him, up for leaves, down for ripples.');
        }
    }

    // A direct #perlis link can focus the canvas before any keyboard input.
    if (location.hash === '#perlis') {
        canvas.classList.add('scene-arrival');
        const revealFocus = () => canvas.classList.remove('scene-arrival');
        canvas.addEventListener('blur', revealFocus, {once: true});
        document.addEventListener('keydown', revealFocus, {once: true});
    }
    setInteraction();
    reduced.addEventListener('change', setInteraction);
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
    window.addEventListener('pageshow',event=>{
        if(event.persisted) memory.restore();
        sync();
    });
    reduced.addEventListener('change', sync);
})();
