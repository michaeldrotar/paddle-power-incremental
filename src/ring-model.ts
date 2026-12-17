export const TRIAL_SECONDS = 12;
export const PADDLE_HALF_WIDTH = 11;
export const PADDLES = [-90, -30, 30, 90, 150];
export const OPEN_SLOT = 210;

const SPEED = 235;
export const RADIUS = 180;
export const RELOAD_SECONDS = .65;
const radians = (degrees: number) => degrees * Math.PI / 180;

export function pointOnRing(angle: number) {
    return { x: RADIUS * Math.cos(radians(angle)), y: RADIUS * Math.sin(radians(angle)) };
}

export function paddleAt(angle: number) {
    return PADDLES.findIndex(paddle => Math.abs(((angle - paddle + 540) % 360) - 180) <= PADDLE_HALF_WIDTH);
}

const serves = [
    { origin: -86, direction: 1, lead: .63 },
    { origin: 26, direction: -1, lead: .29 },
    { origin: 90, direction: 1, lead: .14 },
];

function flight(origin: number, direction: number, angle: number) {
    const landing = (origin + direction * (180 - 2 * angle) + 360) % 360;
    const from = pointOnRing(origin);
    const to = pointOnRing(landing);
    return { from, to, landing, duration: Math.hypot(to.x - from.x, to.y - from.y) / SPEED };
}

function serve(index: number, angle: number) {
    const { origin, direction, lead } = serves[index];
    const chord = flight(origin, direction, angle);
    return { ...chord, direction, elapsed: chord.duration * lead, streak: 0, wait: 0 };
}

export function createTrial(angle: number) {
    return {
        angle, elapsed: 0, returns: 0, misses: 0, energy: 0,
        orbs: serves.map((_, index) => serve(index, angle)),
        impacts: PADDLES.map(() => -Infinity),
    };
}

export type Trial = ReturnType<typeof createTrial>;
export type Orb = Trial['orbs'][number];

export function advanceTrial(trial: Trial, seconds: number) {
    const delta = Math.min(seconds, TRIAL_SECONDS - trial.elapsed);
    trial.orbs.forEach((orb, index) => {
        let remaining = delta;
        while (remaining > 0) {
            if (orb.wait > 0) {
                const wait = Math.min(orb.wait, remaining);
                orb.wait -= wait;
                remaining -= wait;
                if (orb.wait === 0) Object.assign(orb, serve(index, trial.angle));
                continue;
            }

            const step = Math.min(remaining, orb.duration - orb.elapsed);
            orb.elapsed += step;
            remaining -= step;
            if (orb.elapsed < orb.duration) break;

            const paddle = paddleAt(orb.landing);
            if (paddle === -1) {
                trial.misses++;
                orb.wait = RELOAD_SECONDS;
                continue;
            }

            trial.returns++;
            orb.streak++;
            trial.energy += Math.min(orb.streak, 4);
            const time = trial.elapsed + delta - remaining;
            trial.impacts[paddle] = Math.max(trial.impacts[paddle], time);
            Object.assign(orb, flight(orb.landing, orb.direction, trial.angle), { elapsed: 0 });
        }
    });
    trial.elapsed += delta;
}
