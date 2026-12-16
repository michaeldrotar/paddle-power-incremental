import { introLight,introBallVisibility,introPartnerVisibility } from './intro.ts';
import { attributes, guide, forecast, nextIncoming, returnAim, storyBeats, clock, LIGHT_RADIUS, SLIP, type Bonus, type Campaign } from './model.ts';
const heatColor = (fraction: number) => fraction > .85 ? '#ff795f' : fraction > .5 ? '#f5c676' : '#d8e6d4';
const W = 1000, H = 570, MONO = 'ui-monospace,SFMono-Regular,Menlo,monospace';
/** k: CSS px per court unit. ox/oy: court offset in CSS px. rot: the court stands upright with your paddle at the bottom. */
export interface View { rot: boolean; k: number; ox: number; oy: number; dpr: number; }
export interface Float { x: number; y: number; text: string; life: number; }
/** Each light has its own colour and glyph (24 px icon paths, shared with the upgrade cards). */
export const lights: Record<Bonus, { color: string; glyph: string; label: string }> = {
    glimmer: { color: '#c4f795', glyph: 'M13 3 6 13h5l-1 8 7-10h-5l1-8z', label: '' },
    frost: { color: '#86d6ff', glyph: 'M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9', label: 'COOLED' },
    gust: { color: '#ffb15c', glyph: 'M3 8h11a3 3 0 1 0-3-3M3 12h16M3 16h11a3 3 0 1 1-3 3', label: 'FASTER' },
    drift: { color: '#5fe0c0', glyph: 'M7 4h10M7 20h10M8 4l8 16M16 4 8 20', label: 'SLOWER' },
    eddy: { color: '#b79cff', glyph: 'M4 19c0-8 5-13 15-13M15 2l4 4-4 4', label: 'CURVE' },
    mirror: { color: '#eef0ff', glyph: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', label: 'BACK' },
    prism: { color: '#ff8fd0', glyph: 'M3 12h8M11 12l9-7M11 12l9 7', label: 'SPLIT' }
};
const glyphs = new Map<Bonus, Path2D>();
/** Seconds a missed orb keeps flying past the paddle, fading, before the point settles. */
let view: View = { rot: false, k: 1, ox: 0, oy: 0, dpr: 1 };
/** Size the bitmap to its box and fit the court between the top and bottom insets without distortion, upright when that makes it meaningfully larger. */
export function fitCourt(canvas: HTMLCanvasElement, w: number, h: number, top = 0, bottom = 0) {
    const room = Math.max(1, h - top - bottom), land = Math.min(w / W, room / H), port = Math.min(w / H, room / W), rot = port > land * 1.15, k = Math.max(.05, rot ? port : land);
    const dpr = Math.min(2, window.devicePixelRatio || 1), bw = Math.max(1, Math.round(w * dpr)), bh = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== bw) canvas.width = bw;
    if (canvas.height !== bh) canvas.height = bh;
    view = { rot, k, ox: (w - (rot ? H : W) * k) / 2, oy: top + (room - (rot ? W : H) * k) / 2, dpr };
    return view;
}
/** CSS px within the canvas for a court point. */
export const toScreen = (x: number, y: number): [number, number] => view.rot ? [view.ox + y * view.k, view.oy + (W - x) * view.k] : [view.ox + x * view.k, view.oy + y * view.k];
export const upright = () => view.rot;
/** Court height under a CSS px point within the canvas. */
export const courtY = (px: number, py: number) => view.rot ? (px - view.ox) / view.k : (py - view.oy) / view.k;
function drawPath(ctx: CanvasRenderingContext2D, points: { x: number; y: number }[]) {
    ctx.beginPath();
    points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.stroke();
}
export function drawCourt(ctx: CanvasRenderingContext2D, s: Campaign, trails: {
    x: number;
    y: number;
}[][], floats: Float[] = [], aiming = false, showRoutes = false) {
    const { rot, k, dpr } = view, px = k * dpr, blur = (n: number) => n * Math.min(1.6, px);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0a1013';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    if (rot) ctx.setTransform(0, -px, px, 0, view.ox * dpr, (view.oy + W * k) * dpr);
    else ctx.setTransform(px, 0, 0, px, view.ox * dpr, view.oy * dpr);
    const light = introLight(s), learning = !s.intro.completed;
    if (s.intro.hits>0) {
        const glow = ctx.createRadialGradient(50, s.player.y, 10, 50, s.player.y, 100 + light * 850);
        glow.addColorStop(0, `rgba(135,180,120,${.025+light*.07+s.intro.flash*.06})`);
        glow.addColorStop(1, 'rgba(10,16,19,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(-W, -W, W * 3, W * 3);
    }
    const court=Math.max(0,Math.min(1,(light-.25)/.35));
    ctx.strokeStyle = `rgba(170,195,160,${court * .2})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(24, 16, 952, 538, 14);
    ctx.stroke();
    ctx.setLineDash([6, 14]);
    ctx.beginPath();
    ctx.moveTo(500, 18);
    ctx.lineTo(500, 552);
    ctx.stroke();
    ctx.setLineDash([]);
    if (light > .3) {
        ctx.fillStyle = `rgba(150,175,135,${(light - .3) * .1})`;
        for (let x = 60; x < 980; x += 65)
            for (let y = 45; y < 550; y += 65)
                ctx.fillRect(x, y, 1.5, 1.5);
    }
    const prediction = guide(s);
    if (prediction && s.phase === 'rally' && s.storySeen >= s.story) {
        if (prediction.width === 0) {
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = '#bdf3a35c';
            ctx.setLineDash([5, 9]);
            drawPath(ctx, prediction.points);
            ctx.setLineDash([]);
        }
        if (prediction.landing !== null) {
            const low = Math.max(20, prediction.landing - prediction.width), high = Math.min(550, prediction.landing + prediction.width);
            ctx.fillStyle = '#bdf3a326';
            const marker = prediction.enemy ? 930 : 70;
            ctx.fillRect(marker - 9, low, 18, Math.max(3, high - low));
            ctx.strokeStyle = '#bdf3a3';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(marker, low);
            ctx.lineTo(marker, Math.max(low + 3, high));
            ctx.stroke();
        }
    }
    if (showRoutes && s.phase === 'rally' && s.ball.vx > 0) {
        const route = forecast(s.ball, true);
        ctx.lineWidth = 2;
        ctx.strokeStyle = route.bounces ? '#ffc787b8' : '#bdf3a380';
        ctx.setLineDash([6, 8]);
        drawPath(ctx, route.points);
        ctx.setLineDash([]);
    }
    if (s.intro.completed) {
        for (const t of s.targets) {
            const { color, glyph } = lights[t.kind], age = s.time - t.hit;
            ctx.save();
            ctx.translate(t.x, t.y);
            ctx.strokeStyle = color;
            if (t.wait === 0) {
                const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, LIGHT_RADIUS * 1.8);
                glow.addColorStop(0, color + '30');
                glow.addColorStop(1, color + '00');
                ctx.fillStyle = glow;
                ctx.fillRect(-LIGHT_RADIUS * 2, -LIGHT_RADIUS * 2, LIGHT_RADIUS * 4, LIGHT_RADIUS * 4);
                ctx.lineWidth = 2;
                ctx.globalAlpha = .75 + Math.sin(s.time * 3 + t.x) * .2;
                ctx.beginPath();
                ctx.arc(0, 0, LIGHT_RADIUS, 0, Math.PI * 2);
                ctx.stroke();
                // Glyphs stay upright on the turned phone court.
                if (rot) ctx.rotate(Math.PI / 2);
                ctx.scale(.85, .85);
                ctx.translate(-12, -12);
                ctx.lineWidth = 2.2;
                ctx.lineCap = ctx.lineJoin = 'round';
                ctx.globalAlpha = 1;
                if (!glyphs.has(t.kind)) glyphs.set(t.kind, new Path2D(glyph));
                ctx.stroke(glyphs.get(t.kind)!);
            }
            else if (age < .6) {
                ctx.globalAlpha = 1 - age / .6;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(0, 0, LIGHT_RADIUS * (1 + age * 2.5), 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.restore();
        }
    }
    // Aim sight: the paths your return can take from where the orb will meet your paddle.
    const coming = nextIncoming(s, false);
    if (aiming && s.levels.aim && s.phase === 'rally' && s.storySeen >= s.story && coming && coming.x < 430) {
        const arrival = forecast(coming, false).landing;
        if (arrival !== null) {
            const aim = returnAim(s, { ...coming, x: 50, y: arrival }, false);
            ctx.globalAlpha = Math.min(1, (430 - coming.x) / 140);
            ctx.lineWidth = 1.5;
            for (const side of [-1, 0, 1]) {
                const slope = aim.slope + side * aim.spread, vx = aim.speed / Math.sqrt(1 + slope * slope);
                ctx.strokeStyle = side ? '#bdf3a338' : '#bdf3a380';
                ctx.setLineDash(side ? [] : [4, 8]);
                drawPath(ctx, forecast({ x: 50, y: arrival, vx, vy: vx * slope, spin: aim.spin, noise: 0 }, true, 3).points);
            }
            ctx.setLineDash([]);
            ctx.globalAlpha = 1;
        }
    }
    const venting: [number, number][] = [];
    for (const enemy of [false, true]) {
        const visibility=enemy?introPartnerVisibility(s):1;
        if (visibility === 0)
            continue;
        ctx.globalAlpha = visibility;
        const p = enemy ? s.enemy : s.player, a = attributes(s, enemy), x = enemy ? 950 : 38;
        ctx.fillStyle = learning&&s.intro.hits===0?'#9aa895':heatColor(p.heat/a.capacity);
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur=blur(p.locked?24:Math.min(22,p.heat/a.capacity*18)+(!enemy?s.intro.flash*24:0));
        ctx.beginPath();
        ctx.roundRect(x, p.y - a.height / 2, 12, a.height, 4);
        ctx.fill();
        ctx.shadowBlur = 0;
        if (p.locked)
            venting.push([enemy ? 900 : 100, p.y]);
    }
    ctx.globalAlpha = 1;
    // The ball keeps a legible size on every screen.
    const radius = Math.max(4, Math.min(7, 6 * k)) / k;
    if (s.phase === 'rally' && s.storySeen >= s.story && (!learning || s.intro.wait === 0)) {
        ctx.strokeStyle = '#d9f8be';
        ctx.lineWidth = radius * .6;
        ctx.lineCap = 'round';
        for (const trail of trails)
            for (let i = 1; i < trail.length; i++) {
                if (Math.abs(trail[i].x - trail[i - 1].x) > 170)
                    continue;
                ctx.globalAlpha=i/trail.length*.25*introBallVisibility(s,trail[i].x);
                ctx.beginPath();
                ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
                ctx.lineTo(trail[i].x, trail[i].y);
                ctx.stroke();
            }
        ctx.globalAlpha = 1;
        for (const b of [s.ball, ...s.echoes]) {
            const visibility=introBallVisibility(s,b.x);
            if(visibility===0)continue;
            ctx.globalAlpha=visibility;
            const halo=(16+light*10)/k;
            const glow=ctx.createRadialGradient(b.x,b.y,0,b.x,b.y,halo);glow.addColorStop(0,'rgba(195,225,165,.13)');glow.addColorStop(1,'rgba(195,225,165,0)');ctx.fillStyle=glow;ctx.fillRect(b.x-halo,b.y-halo,halo*2,halo*2);
            ctx.fillStyle = '#f0f8e9';
            ctx.shadowColor = '#d8f4c2';
            ctx.shadowBlur = blur(learning ? 10 + light * 14 : 10);
            ctx.beginPath();
            ctx.arc(b.x, b.y, radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        }
    }
    // A point: the orb slips past the paddle and fades out.
    ctx.fillStyle = '#f0f8e9';
    for (const b of s.slips) {
        ctx.globalAlpha = 1 - b.age / SLIP;
        ctx.beginPath();
        ctx.arc(b.x, b.y, radius, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha=1;
    // Text is drawn in screen space so it stays upright and legible at any scale.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 11px ${MONO}`;
    ctx.fillStyle = '#ff795f';
    for (const [x, y] of venting) {
        const [sx, sy] = toScreen(x, y);
        ctx.fillText('VENTING', sx, sy);
    }
    for (const t of s.targets) {
        const age = s.time - t.hit, { color, label } = lights[t.kind];
        if (!label || age > .9) continue;
        const [sx, sy] = toScreen(t.x, t.y);
        ctx.globalAlpha = 1 - age / .9;
        ctx.fillStyle = color;
        ctx.fillText(label, sx, sy - 8 - age * 26);
    }
    ctx.globalAlpha = 1;
    ctx.font = `700 ${Math.round(Math.max(12, Math.min(16, 24 * k)))}px ${MONO}`;
    for (const f of floats) {
        const [sx, sy] = toScreen(f.x, f.y);
        ctx.globalAlpha = Math.min(1, f.life * 1.8) * (learning ? .45 + light * .55 : 1);
        ctx.fillStyle = '#c4f795';
        ctx.fillText(f.text, sx, sy - 14 - (1 - f.life) * 30);
    }
    ctx.globalAlpha = 1;
}
export function journal(s: Campaign) { return storyBeats.slice(0, s.storySeen).filter(b => b !== null).map((b, i) => `<article><small>0${i + 1}</small><h3>${b.title}</h3><p>${b.text.replaceAll('\n', '<br>')}</p></article>`).join('') || '<p>The court has not spoken yet.</p>'; }
