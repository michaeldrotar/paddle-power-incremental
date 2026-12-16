import './rally/game.css';
import './ring.css';
import {
    advanceTrial, createTrial, OPEN_SLOT, paddleAt, PADDLE_HALF_WIDTH,
    PADDLES, RADIUS, RELOAD_SECONDS, TRIAL_SECONDS, type Orb,
} from './ring-model.ts';

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = get<HTMLCanvasElement>('ring');
const ctx = canvas.getContext('2d')!;
const dial = get<HTMLInputElement>('angle');
const angleValue = get('angle-value');
const run = get<HTMLButtonElement>('run');
const progress = get<HTMLProgressElement>('trial-progress');
const elapsed = get('elapsed');
const energy = get('energy');
const returns = get('returns');
const misses = get('misses');
const result = get('trial-result');
const orbColors = ['#d9f8be', '#86d6ff', '#f5c676'];
const tau = 2 * Math.PI;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let trial = createTrial(dial.valueAsNumber);
let playing = !reducedMotion.matches;
let lastFrame: number | undefined;
let frame = 0;

function arc(radius: number, angle = 0, width = 180) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, (angle - width) * tau / 360, (angle + width) * tau / 360);
    ctx.stroke();
}

function drawOrb(orb: Orb, color: string) {
    const fade = orb.wait ? Math.max(0, 1 - (RELOAD_SECONDS - orb.wait) / .18) : 1;
    if (fade === 0) return;
    const fraction = orb.elapsed / orb.duration;
    const dx = orb.to.x - orb.from.x;
    const dy = orb.to.y - orb.from.y;
    const x = orb.from.x + dx * (fraction + (1 - fade) * .18 / orb.duration);
    const y = orb.from.y + dy * (fraction + (1 - fade) * .18 / orb.duration);
    const tail = Math.max(0, fraction - 65 / Math.hypot(dx, dy));
    const tailX = orb.from.x + dx * tail;
    const tailY = orb.from.y + dy * tail;

    ctx.globalAlpha = fade;
    if (orb.wait === 0) {
        ctx.strokeStyle = color + '50';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 8]);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(orb.to.x, orb.to.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(orb.to.x, orb.to.y, 3.5, 0, tau);
        if (paddleAt(orb.landing) >= 0) ctx.fill();
        else ctx.stroke();
    }

    const trail = ctx.createLinearGradient(tailX, tailY, x, y);
    trail.addColorStop(0, color + '00');
    trail.addColorStop(1, color + 'ca');
    ctx.strokeStyle = trail;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(x, y);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, tau);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
}

function draw() {
    const size = canvas.width;
    const scale = size / 414;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, size, size);
    ctx.setTransform(scale, 0, 0, scale, size / 2, size / 2);

    const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, RADIUS);
    glow.addColorStop(0, '#182b21');
    glow.addColorStop(1, '#101c18');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, RADIUS, 0, tau);
    ctx.fill();

    ctx.fillStyle = '#47634d';
    for (let x = -150; x <= 150; x += 25) {
        for (let y = -150; y <= 150; y += 25) {
            if (Math.hypot(x, y) < RADIUS - 12) ctx.fillRect(x, y, 1.2, 1.2);
        }
    }

    ctx.lineWidth = 1;
    ctx.strokeStyle = '#283d33';
    arc(90);
    ctx.strokeStyle = '#496255';
    arc(RADIUS);
    arc(RADIUS + 10);

    ctx.lineWidth = 4;
    ctx.setLineDash([3, 5]);
    ctx.strokeStyle = '#80978b';
    arc(RADIUS, OPEN_SLOT, PADDLE_HALF_WIDTH);
    ctx.setLineDash([]);

    ctx.lineCap = 'round';
    PADDLES.forEach((angle, index) => {
        const flash = Math.max(0, 1 - (trial.elapsed - trial.impacts[index]) * 4);
        ctx.lineWidth = 9;
        ctx.strokeStyle = flash ? '#c4f795' : '#b9cbb5';
        ctx.shadowColor = '#c4f795';
        ctx.shadowBlur = 22 * flash;
        arc(RADIUS, angle, PADDLE_HALF_WIDTH);
        ctx.shadowBlur = 0;
    });

    trial.orbs.forEach((orb, index) => drawOrb(orb, orbColors[index]));
}

function render() {
    draw();
    elapsed.textContent = `${trial.elapsed.toFixed(1)} / ${TRIAL_SECONDS} s`;
    progress.value = trial.elapsed;
    energy.textContent = String(trial.energy);
    returns.textContent = String(trial.returns);
    misses.textContent = String(trial.misses);
    run.textContent = playing ? 'Pause trial' : trial.elapsed === TRIAL_SECONDS ? 'Run again' : trial.elapsed ? 'Resume trial' : 'Run trial';
}

function tick(now: number) {
    if (lastFrame !== undefined) advanceTrial(trial, Math.min(.05, (now - lastFrame) / 1000));
    lastFrame = now;
    if (trial.elapsed === TRIAL_SECONDS) {
        playing = false;
        result.textContent = `${trial.angle} degrees. ${trial.energy} energy, ${trial.returns} returns, ${trial.misses} misses.`;
    }
    render();
    if (playing) frame = requestAnimationFrame(tick);
}

function sync() {
    cancelAnimationFrame(frame);
    lastFrame = undefined;
    render();
    if (playing) frame = requestAnimationFrame(tick);
}

function showAngle() {
    angleValue.textContent = `${trial.angle}°`;
    dial.setAttribute('aria-valuetext', `${trial.angle} degrees`);
}

dial.addEventListener('input', () => {
    if (trial.elapsed === TRIAL_SECONDS) playing = !reducedMotion.matches;
    trial = createTrial(dial.valueAsNumber);
    showAngle();
    result.textContent = '';
    sync();
});
showAngle();

run.addEventListener('click', () => {
    playing = !playing;
    if (trial.elapsed === TRIAL_SECONDS) trial = createTrial(trial.angle);
    result.textContent = '';
    sync();
});

new ResizeObserver(() => {
    const size = Math.max(1, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2)));
    canvas.width = canvas.height = size;
    draw();
}).observe(canvas);

sync();
