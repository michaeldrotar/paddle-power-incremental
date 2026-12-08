import { introLight,introBallVisibility,introPartnerVisibility } from './intro.ts';
import { attributes, guide, storyBeats, clock, type Campaign } from './model.ts';
const heatColor = (fraction: number) => fraction > .85 ? '#ff795f' : fraction > .5 ? '#f5c676' : '#d8e6d4';
export function drawCourt(ctx: CanvasRenderingContext2D, s: Campaign, paused: boolean, trail: {
    x: number;
    y: number;
}[]) {
    ctx.fillStyle = '#0a1013';
    ctx.fillRect(0, 0, 1000, 570);
    const light = introLight(s), learning = !s.intro.completed;
    if (s.intro.hits>0) {
        const glow = ctx.createRadialGradient(50, s.player.y, 10, 50, s.player.y, 100 + light * 850);
        glow.addColorStop(0, `rgba(135,180,120,${.025+light*.07+s.intro.flash*.06})`);
        glow.addColorStop(1, 'rgba(10,16,19,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 1000, 570);
    }
    const court=Math.max(0,Math.min(1,(light-.25)/.35));
    ctx.strokeStyle = `rgba(170,195,160,${court * .2})`;
    ctx.lineWidth = 1;
    ctx.strokeRect(24, 16, 952, 538);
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
                ctx.fillRect(x, y, 1, 1);
    }
    const prediction = guide(s);
    if (prediction && s.phase === 'rally' && s.storySeen >= s.story) {
        if (prediction.width === 0) {
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = '#bdf3a35c';
            ctx.setLineDash([5, 9]);
            ctx.beginPath();
            prediction.points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
            ctx.stroke();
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
    for (const enemy of [false, true]) {
        const visibility=enemy?introPartnerVisibility(s):1;
        if (visibility === 0)
            continue;
        ctx.globalAlpha = visibility;
        const p = enemy ? s.enemy : s.player, a = attributes(s, enemy), x = enemy ? 950 : 38;
        ctx.fillStyle = learning&&s.intro.hits===0?'#9aa895':heatColor(p.heat/a.capacity);
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur=p.locked?24:Math.min(22,p.heat/a.capacity*18)+(!enemy?s.intro.flash*24:0);
        ctx.fillRect(x, p.y - a.height / 2, 12, a.height);
        ctx.shadowBlur = 0;
        if (s.story >= 2||learning&&s.intro.hits>=9) {
            ctx.fillStyle = '#ffffff16';
            ctx.fillRect(enemy ? 970 : 24, p.y - a.height / 2, 3, a.height);
            ctx.fillStyle = learning&&s.intro.hits===0?'#9aa895':heatColor(p.heat/a.capacity);
            ctx.fillRect(enemy ? 970 : 24, p.y - a.height / 2, 3, a.height * Math.min(1, p.heat / a.capacity));
            if (p.locked) {
                ctx.font = '12px monospace';
                ctx.textAlign = enemy ? 'right' : 'left';
                ctx.fillStyle = '#ff795f';
                ctx.fillText('VENTING', enemy ? 940 : 60, p.y);
            }
        }
    }
    ctx.globalAlpha = 1;
    if (s.phase === 'rally' && s.storySeen >= s.story && (!learning || s.intro.wait === 0)) {
        ctx.strokeStyle = '#d9f8be';
        ctx.lineWidth = 2;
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
            const rect=ctx.canvas.getBoundingClientRect();
            ctx.save();ctx.translate(b.x,b.y);ctx.scale(1000/Math.max(1,rect.width),570/Math.max(1,rect.height));
            const radiusLight=16+light*10;
            const glow=ctx.createRadialGradient(0,0,0,0,0,radiusLight);glow.addColorStop(0,'rgba(195,225,165,.13)');glow.addColorStop(1,'rgba(195,225,165,0)');ctx.fillStyle=glow;ctx.fillRect(-radiusLight,-radiusLight,radiusLight*2,radiusLight*2);ctx.restore();
            ctx.fillStyle = '#f0f8e9';
            ctx.shadowColor = '#d8f4c2';
            ctx.shadowBlur = learning ? 10 + light * 14 : 10;
            ctx.beginPath();
            const radius = rect.width < 600 ? 3.5 : 5;
            ctx.ellipse(b.x, b.y, radius * 1000 / Math.max(1, rect.width), radius * 570 / Math.max(1, rect.height), 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        }
    }
    ctx.globalAlpha=1;
    if (paused) {
        ctx.fillStyle = '#0a1013a0';
        ctx.fillRect(0, 0, 1000, 570);
        ctx.fillStyle = '#b3c3af';
        ctx.textAlign = 'center';
        ctx.font = '17px monospace';
        ctx.fillText('PAUSED', 500, 285);
    }
}
export function journal(s: Campaign) { return storyBeats.slice(0, s.storySeen).map((b, i) => `<article><small>0${i + 1}</small><h3>${b.title}</h3><p>${b.text.replaceAll('\n', '<br>')}</p></article>`).join('') || '<p>The court has not spoken yet.</p>'; }
