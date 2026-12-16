import {moveHeatedPaddle} from './thermal.ts';
export {updateHeat} from './thermal.ts';
import { createIntro, beginIntro, tickIntro, advanceIntroPresentation, introDriveFactor, hitLines, INTRO_RETURNS, APPROACH_AT, APPROACH_LINE, type Introduction } from './intro.ts';
/** Lights that gather on the court. The orb sets one off by passing through it. */
export const bonuses = ['glimmer', 'frost', 'gust', 'drift', 'eddy', 'mirror', 'prism'] as const;
export type Bonus = typeof bonuses[number];
export type Stat = 'drive' | 'reach' | 'endurance' | 'recovery' | 'capacity' | 'attack' | 'analysis' | 'bank1' | 'bank2' | 'income' | 'automation' | 'sync' | 'mateDrive' | 'mateReach' | 'mateCooling' | 'mateSight' | 'orbSpeed' | 'aim' | 'aimAssist' | Bonus;
/** Who an upgrade grows: you, the partner across the court, the orb between you, or the lights on the court. */
export type Track = 'you' | 'partner' | 'orb' | 'court';
export type Stance = 'patient' | 'pressure' | 'precision';
export type Rig = 'flywheel' | 'capacitor' | 'lens';
export type Style = 'press' | 'wall' | 'trickster' | 'marathon';
export type Contract = 'standard' | 'longform' | 'momentum' | 'ricochet';
export type Policy = 'adaptive' | 'balanced' | 'greedy';
export interface Paddle {
    y: number;
    heat: number;
    speed: number;
    locked: boolean;
    lockTime: number;
    rest: number;
    trips: number;
    coasting: boolean;
    /** Velocity over the last step; motion at contact tilts and curves a return by hand. */
    vy: number;
}
export interface Ball {
    x: number;
    y: number;
    vx: number;
    vy: number;
    spin: number;
    noise: number;
}
/** How long an orb that got past a paddle keeps flying before it fades out. */
export const SLIP = .8;
export interface Target {
    kind: Bonus;
    x: number;
    y: number;
    /** Seconds until it lights again somewhere new. */
    wait: number;
    /** Campaign time it was last set off. */
    hit: number;
}
export interface RallyEvent {
    time: number;
    kind: string;
    text: string;
}
export interface RoundResult {
    won: boolean;
    returns: number;
    seconds: number;
    paid: number;
    reason: string;
}
export interface Campaign {
    version: 4;
    intro: Introduction;
    seed: number;
    time: number;
    capital: number;
    earned: number;
    spent: number;
    levels: Record<Stat, number>;
    stance: Stance;
    rig: Rig;
    charter: Rig;
    contract: Contract;
    rival: number;
    control: number;
    playerScore: number;
    enemyScore: number;
    returns: number;
    roundTime: number;
    roundIncome: number;
    player: Paddle;
    enemy: Paddle;
    ball: Ball;
    echoes: Ball[];
    /** Orbs that got past a paddle, flying on as they fade. */
    slips: (Ball & { age: number })[];
    targets: Target[];
    phase: 'ready' | 'rally' | 'break';
    breakTime: number;
    round: number;
    enemyStyle: Style;
    wins: number;
    losses: number;
    bestRally: number;
    longestRound: number;
    pointsThisRival: number;
    takeovers: number;
    purchases: number;
    focus: number;
    focusCooldown: number;
    focusCount: number;
    takeoverAt: number[];
    strategyCounts: Record<Style, number>;
    history: RallyEvent[];
    lastResult: RoundResult | null;
    winWindow: number[];
    unlocks: string[];
    story: number;
    storySeen: number;
    lastEnemyLanding: number;
    lastPlayerLanding: number;
    synchronized: boolean;
    syncEnergy: number;
    sharedReturns: number;
}
/** Every upgrade is a part of the machine schematic: it hangs from a parent part (none: your paddle's core) and opens at a story stage. */
export const stats: Record<Stat, {
    name: string;
    base: number;
    description: string;
    opens: number;
    parent?: Stat;
    track: Track;
}> = {
    recovery: { name: 'Cooling fins', base: 12, description: 'Shed heat faster. Standing still cools four times as fast as moving.', opens: 1, track: 'you' },
    endurance: { name: 'Low-friction bearings', base: 24, description: 'Generate less heat for every pixel you actually travel.', opens: 2, parent: 'recovery', track: 'you' },
    capacity: { name: 'Heat reservoir', base: 42, description: 'Hold more heat before shutdown. A wider safe operating window.', opens: 3, parent: 'recovery', track: 'you' },
    analysis: { name: 'Landing guide', base: 35, description: 'See a broad landing band. Each level narrows it; level 6 is exact.', opens: 3, track: 'you' },
    reach: { name: 'Longer paddle', base: 38, description: 'Add 7 px of coverage. Intercept balls with less travel.', opens: 3, track: 'you' },
    drive: { name: 'Efficient drive', base: 48, description: 'Travel 8% faster and generate 3% less heat per pixel.', opens: 4, parent: 'endurance', track: 'you' },
    attack: { name: 'Resonant returns', base: 64, description: 'Add energy and curve to each return. By hand, the curve follows your paddle’s motion.', opens: 4, parent: 'reach', track: 'you' },
    aim: { name: 'Aim sight', base: 40, description: 'See where your return can fly. Each level narrows the paths it can take.', opens: 2, track: 'you' },
    bank1: { name: 'One-bounce forecast', base: 650, description: 'Keep the landing guide after one wall bounce. Requires a landing guide.', opens: 4, parent: 'analysis', track: 'you' },
    bank2: { name: 'Two-bounce forecast', base: 4800, description: 'Forecast through two wall bounces. A major leap in foresight.', opens: 5, parent: 'bank1', track: 'you' },
    automation: { name: 'Paddle assistant', base: 650, description: 'Let go. An assistant follows your guide, obeying the same heat and speed limits.', opens: 5, parent: 'analysis', track: 'you' },
    aimAssist: { name: 'Assistant’s aim', base: 900, description: 'Aim through lights directly or off a wall. Longer routes can earn more energy and make your partner work harder.', opens: 6, parent: 'automation', track: 'you' },
    mateDrive: { name: 'Partner’s drive', base: 40, description: 'Your partner travels 8% faster and makes 3% less heat per pixel.', opens: 5, parent: 'mateCooling', track: 'partner' },
    mateReach: { name: 'Partner’s paddle', base: 35, description: 'Add 7 px to your partner’s paddle. It reaches more of your returns.', opens: 5, track: 'partner' },
    mateCooling: { name: 'Partner’s cooling', base: 30, description: 'Your partner sheds heat faster, makes less of it and holds more before shutdown.', opens: 5, track: 'partner' },
    mateSight: { name: 'Partner’s foresight', base: 55, description: 'Your partner reads the orb more exactly. Level 6 never misjudges it.', opens: 5, parent: 'mateReach', track: 'partner' },
    orbSpeed: { name: 'Quicker orb', base: 20, description: 'Every new orb flies 8% faster. Harder for both of you to reach, and every exchange comes sooner.', opens: 1, track: 'orb' },
    income: { name: 'Brighter orb', base: 110, description: 'Every return and point carries 12% more energy.', opens: 5, parent: 'orbSpeed', track: 'orb' },
    sync: { name: 'Close the circuit', base: 9000, description: 'Link both paddles. Three orbs become a shared power source. Requires a linked court and sustainable cooling.', opens: 6, parent: 'income', track: 'orb' },
    glimmer: { name: 'Glimmer', base: 18, description: 'Send the orb through it for a burst of energy, bigger in long volleys.', opens: 2, track: 'court' },
    frost: { name: 'Frost', base: 26, description: 'Whoever sends the orb through it sheds heat at once.', opens: 3, parent: 'glimmer', track: 'court' },
    gust: { name: 'Gust', base: 30, description: 'The orb leaps ahead. Harder to reach, and the exchange comes sooner.', opens: 3, parent: 'glimmer', track: 'court' },
    drift: { name: 'Drift', base: 30, description: 'The orb slows down, buying time to reach it.', opens: 3, parent: 'glimmer', track: 'court' },
    eddy: { name: 'Eddy', base: 45, description: 'The orb bends away from whoever must catch it, still heading the same way.', opens: 4, parent: 'gust', track: 'court' },
    mirror: { name: 'Mirror', base: 60, description: 'The orb turns back toward whoever sent it, at the same angle.', opens: 4, parent: 'drift', track: 'court' },
    prism: { name: 'Prism', base: 120, description: 'The orb splits as it passes. Every orb plays the same: it sets off lights, can split again and scores its own point. The volley lasts until the last one gets past.', opens: 4, parent: 'gust', track: 'court' }
};
export const styles: Record<Style, {
    name: string;
    counter: string;
    description: string;
}> = { press: { name: 'THE SPARK', counter: 'Cooling and efficient movement', description: 'Lively returns invite small steps.' }, wall: { name: 'THE KEEPER', counter: 'Resonant returns', description: 'A wide, steady rhythm that stores energy.' }, trickster: { name: 'THE WEAVER', counter: 'Landing and bounce forecasts', description: 'Learn to follow the light around the walls.' }, marathon: { name: 'THE ENGINE', counter: 'Low-friction bearings', description: 'Long, warm exchanges reward sustainable movement.' } };

export const rigs: Record<Rig, {
    name: string;
    description: string;
}> = { flywheel: { name: 'Cooling', description: 'Thermal engineering' }, capacitor: { name: 'Energy', description: 'Rally generation' }, lens: { name: 'Prediction', description: 'Trajectory sensing' } };
export const contracts: Record<Contract, {
    name: string;
    unlock: number;
    description: string;
}> = { standard: { name: 'Open court', unlock: 0, description: 'Standard court.' }, longform: { name: 'Long rallies', unlock: 3, description: 'Long rallies.' }, momentum: { name: 'Fast serve', unlock: 6, description: 'Faster serves.' }, ricochet: { name: 'Bank shots', unlock: 12, description: 'Accelerating walls.' } };
/** Progress stages in order. Only the ones that open a new phase of play tell a story; the rest unlock upgrades silently. */
export const storyBeats: ({ title: string; text: string } | null)[] = [
    { title: 'The light went dark.', text: 'The orb slipped past and its light went out. Another can be born whenever you are ready.\nSend the next one past the other side and its light becomes yours. Grow first: cooling fins steady you, a quicker orb is harder for both of you to reach.' },
    null,
    null,
    null,
    null,
    { title: 'Let the rhythm carry you.', text: 'An assistant has learned your movements and your sense of the light. Let it hold the rhythm.\nPoints stop mattering now; long, quick volleys carry more. Help the one across from you keep up, and when your connection is strong enough, link another court.' },
    { title: 'The room is waking.', text: 'Two presences, moving in unison. What began as a flicker can sustain itself.\nKeep the warmth in balance. There is room for more of you.' }
];
export const blankLevels = (): Record<Stat, number> => ({ drive: 0, reach: 0, endurance: 0, recovery: 0, capacity: 0, attack: 0, analysis: 0, bank1: 0, bank2: 0, income: 0, automation: 0, sync: 0, mateDrive: 0, mateReach: 0, mateCooling: 0, mateSight: 0, orbSpeed: 0, aim: 0, aimAssist: 0, glimmer: 0, frost: 0, gust: 0, drift: 0, eddy: 0, mirror: 0, prism: 0 });
const paddle = (): Paddle => ({ y: 285, heat: 0, speed: 0, locked: false, lockTime: 0, rest: 0, trips: 0, coasting: false, vy: 0 });
export function createCampaign(seed = 21413): Campaign { return { version: 4, intro: createIntro(), seed: seed >>> 0 || 1, time: 0, capital: 0, earned: 0, spent: 0, levels: blankLevels(), stance: 'patient', rig: 'flywheel', charter: 'flywheel', contract: 'standard', rival: 0, control: 0, playerScore: 0, enemyScore: 0, returns: 0, roundTime: 0, roundIncome: 0, player: paddle(), enemy: paddle(), ball: { x: 500, y: 285, vx: -330, vy: 135, spin: 0, noise: 0 }, echoes: [], slips: [], targets: [], phase: 'ready', breakTime: 0, round: 0, enemyStyle: 'press', wins: 0, losses: 0, bestRally: 0, longestRound: 0, pointsThisRival: 0, takeovers: 0, purchases: 0, focus: 0, focusCooldown: 0, focusCount: 0, takeoverAt: [], strategyCounts: { press: 0, wall: 0, trickster: 0, marathon: 0 }, history: [], lastResult: null, winWindow: [], unlocks: [], story: 0, storySeen: 0, lastEnemyLanding: 285, lastPlayerLanding: 285, synchronized: false, syncEnergy: 0, sharedReturns: 0 }; }
export function random(s: Campaign) { s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0; return s.seed / 4294967296; }
export function addEvent(s: Campaign, kind: string, text: string) {
    s.history.push({ time: s.time, kind, text });
    if (s.history.length > 40)
        s.history.shift();
}
/** What reaches each story stage, and how a blueprint waiting on it says so. */
const stages: [(s: Campaign, points: number) => boolean, string][] = [
    [(s, p) => p >= 1, 'after the first point'],
    [(s, p) => s.sharedReturns >= 48 || p >= 3, 'after 3 points'],
    [(s, p) => s.sharedReturns >= 64 || p >= 5, 'after 5 points'],
    [(s, p) => s.purchases >= 5 && (s.sharedReturns >= 80 || p >= 8), 'after 8 points and 5 upgrades'],
    [s => s.levels.analysis >= 2 && s.purchases >= 12, 'with Landing guide level 2 and 12 upgrades'],
    [s => s.levels.automation > 0, 'once the Paddle assistant is built'],
    [s => s.levels.sync > 0, 'once the circuit is closed']
];
export function progressStory(s: Campaign) {
    while (s.story < stages.length && stages[s.story][0](s, s.wins + s.losses)) {
        const beat = storyBeats[s.story];
        if (beat) addEvent(s, 'story', beat.title);
        s.story++;
    }
    skipSilentStages(s);
}
/** Silent stages need no acknowledgement; only a beat that tells a story waits for the player. */
function skipSilentStages(s: Campaign) { while (s.storySeen < s.story && !storyBeats[s.storySeen]) s.storySeen++; }
export function acknowledgeStory(s: Campaign) { s.storySeen = Math.min(s.story, s.storySeen + 1); skipSilentStages(s); }
/** What a part needs beyond its parent and story stage, and how its blueprint says so. */
const needs: Partial<Record<Stat, [(s: Campaign) => boolean, string]>> = {
    prism: [s => s.levels.glimmer >= 2, 'Needs Glimmer level 2.'],
    aimAssist: [s => bonuses.some(b => s.levels[b] > 0), 'Needs a light on the court.'],
    sync: [s => s.takeovers > 0 && s.levels.recovery >= 5 && s.levels.endurance >= 5 && s.levels.capacity >= 3, 'Needs a linked court, Cooling fins 5, Low-friction bearings 5 and Heat reservoir 3.']
};
const parentBuilt = (s: Campaign, k: Stat) => !stats[k].parent || s.levels[stats[k].parent] > 0;
export function unlocked(s: Campaign, k: Stat) {
    return s.levels[k] > 0 || parentBuilt(s, k) && s.story >= stats[k].opens && (needs[k]?.[0](s) ?? true);
}
/** The next step of the machine shows as a blueprint once its parent is built; anything further stays hidden. */
export const revealed = (s: Campaign, k: Stat) => s.levels[k] > 0 || parentBuilt(s, k) && s.story + 1 >= stats[k].opens;
/** Why a revealed part cannot be built yet. */
export const blueprintNote = (s: Campaign, k: Stat) => s.story < stats[k].opens ? `Opens ${stages[stats[k].opens - 1][1]}.` : needs[k]?.[1] ?? '';
export function cap(s: Campaign, k: Stat) { return ['bank1', 'bank2', 'sync'].includes(k) ? 1 : k === 'prism' ? 3 : k === 'mirror' || k === 'aimAssist' ? 4 : k === 'aim' || k === 'automation' ? 5 : k === 'orbSpeed' ? 24 : k === 'analysis' || k === 'mateSight' || stats[k].track === 'court' ? 6 : k === 'reach' ? 18 : k === 'attack' ? 14 : 16 + s.takeovers * 2; }
export const cost = (s: Campaign, k: Stat) => Math.ceil(stats[k].base * 1.4 ** s.levels[k]);
export function buy(s: Campaign, k: Stat) {
    if (!unlocked(s, k) || s.levels[k] >= cap(s, k) || s.capital < cost(s, k))
        return false;
    const price = cost(s, k);
    s.capital -= price;
    s.spent += price;
    s.levels[k]++;
    s.purchases++;
    if (k === 'sync') {
        s.synchronized = true;
        s.echoes = [makeBall(s, 1), makeBall(s, -1)];
    }
    progressStory(s);
    addEvent(s, 'upgrade', `${stats[k].name} ${s.levels[k]}`);
    return true;
}
export const market = (s: Campaign) => ['OPEN COURT', 'CROSSWIND', 'HOT CIRCUIT', 'TIGHT MARGINS'][Math.floor(s.rival / 3) % 4];
export const controlTarget = (s: Campaign) => 30 + s.rival * 8;
export const takeoverCost = (s: Campaign) => Math.ceil(1400 * 1.58 ** s.rival);
export function takeover(s: Campaign, nextStyle: Style, charter: Rig = s.charter, contract: Contract = s.contract) {
    if (s.control < controlTarget(s) || s.capital < takeoverCost(s))
        return false;
    const price = takeoverCost(s);
    s.capital -= price;
    s.spent += price;
    s.takeovers++;
    s.takeoverAt.push(s.time);
    s.rival++;
    s.control = 0;
    s.playerScore = 0;
    s.enemyScore = 0;
    s.pointsThisRival = 0;
    s.winWindow = [];
    s.enemyStyle = nextStyle;
    s.charter = charter;
    s.contract = contract;
    s.phase = 'break';
    s.breakTime = 3;
    progressStory(s);
    addEvent(s, 'takeover', 'Another court joins the rhythm.');
    return true;
}
export function wageScale(s: Campaign) { return 1.36 ** s.rival * (1 + .12 * s.levels.income); }
export function pay(s: Campaign, n: number) { n = Math.round(n * wageScale(s)); s.capital += n; s.earned += n; s.roundIncome += n; return n; }
export const returnGrowth = (s: Campaign) => 1 + .5 * (1 - Math.exp(-s.sharedReturns / 3000));
export function attributes(s: Campaign, enemy: boolean) {
    const lv = s.levels;
    // Your partner grows only through what you give it. On a closed circuit it shares your machinery.
    if (enemy && !s.synchronized) return { speed: Math.min(2500, 110 * 1.08 ** lv.mateDrive), height: Math.min(210, 76 + lv.mateReach * 7), capacity: 100 + lv.mateCooling * 18, cooling: 18 + lv.mateCooling * 4.5, heatPerPixel: .18 / (1 + lv.mateCooling * .2) * .97 ** lv.mateDrive, authority: .45 };
    return { speed: Math.min(2500, 150 * returnGrowth(s) * 1.08 ** lv.drive), height: Math.min(210, 76 + lv.reach * 7), capacity: 100 + lv.capacity * 18, cooling: 18 + lv.recovery * 4.5, heatPerPixel: .18 / (returnGrowth(s) * (1 + lv.endurance * .2)) * .97 ** lv.drive, authority: .45 + lv.attack * .04 };
}
/** How far the partner can misjudge a landing before foresight training. */
export const partnerError = (s: Campaign) => Math.max(0, 24 - s.levels.mateSight * 4);
export const serveSpeed = (s: Campaign) => Math.min(s.synchronized ? 2300 : 2600, (s.synchronized ? 330 : 240 + Math.min(90, s.sharedReturns * .3)) * 1.08 ** s.levels.orbSpeed);
/** By hand the rally is Pong: points pay. Once the paddle plays itself, the rally is shared: long, quick volleys pay. */
export const cooperative = (s: Campaign, input: Input) => s.synchronized || !!(input.automation || input.director) && s.levels.automation > 0;
export const fatigueRate = (s: Campaign, enemy: boolean) => attributes(s, enemy).heatPerPixel;
/** By hand, getting the orb past your partner pays most, more after a long volley. */
const pointPay = (s: Campaign) => (5 + s.returns * 1.5) * (1 + s.levels.attack * .08);
/** By hand every return quickens the orb, so points stay short. */
const RALLY_ACCELERATION = 1.06;
/** How widely a return by hand can stray from its aim, in slope. Aim sight narrows it. */
export const aimSpread = (level: number) => [.22, .17, .12, .08, .04, .015][Math.min(5, level)];
/** By hand, where the orb meets the paddle sets its angle; the paddle's motion tilts it and curves it the same way. */
export function returnAim(s: Campaign, b: Ball, enemy: boolean) {
    const p = enemy ? s.enemy : s.player, a = attributes(s, enemy), attack = enemy && !s.synchronized ? 0 : s.levels.attack;
    const motion = Math.max(-1, Math.min(1, p.vy / 500)), offset = Math.max(-1, Math.min(1, (b.y - p.y) / (a.height / 2)));
    return { slope: offset * 1.1 + motion * .2, spread: aimSpread(enemy ? 0 : s.levels.aim), spin: motion * (70 + attack * 22), speed: Math.min(s.synchronized ? 2300 : 2600, Math.hypot(b.vx, b.vy) * (s.levels.automation || s.synchronized ? 1.025 : RALLY_ACCELERATION) * (1 + attack * .001)) };
}
/** Strength of a light at a level: burst multiplier, share of heat vented, speed factor, curve, or extra orbs. */
export function lightPower(k: Bonus, l: number) {
    return k === 'glimmer' ? .5 + .5 * l : k === 'frost' ? Math.min(.8, .15 + .1 * l) : k === 'gust' ? 1.15 + .05 * l : k === 'drift' ? Math.max(.55, .84 - .04 * l) : k === 'eddy' ? 105 + 35 * l : k === 'prism' ? l : 0;
}
/** Seconds before a light that was set off appears again somewhere new. */
export const lightReturn = (l: number) => Math.max(2.5, 9 - (l - 1) * 1.2);
const isLight = (k: Stat): k is Bonus => (bonuses as readonly string[]).includes(k);
export function upgradeEffect(s: Campaign, k: Stat) {
    const partner = stats[k].track === 'partner', before = attributes(s, partner);
    const next = { ...s, levels: { ...s.levels, [k]: s.levels[k] + 1 } };
    const after = attributes(next, partner);
    if (k === 'mateDrive')
        return `${Math.round(before.speed)} → ${Math.round(after.speed)} px / second`;
    if (k === 'mateReach')
        return `${before.height} → ${after.height} px of coverage`;
    if (k === 'mateCooling')
        return `${before.cooling.toFixed(1)} → ${after.cooling.toFixed(1)} heat lost / second · ${before.capacity} → ${after.capacity} before shutdown`;
    if (k === 'mateSight')
        return `Misjudges by up to ±${partnerError(s)} → ±${partnerError(next)} px`;
    if (k === 'orbSpeed')
        return `${Math.round(serveSpeed(s))} → ${Math.round(serveSpeed(next))} px / second at serve`;
    if (isLight(k)) {
        const l = s.levels[k], step = (f: (l: number) => string) => l ? `${f(l)} → ${f(l + 1)}` : f(1), pct = (n: number) => `${Math.round(n * 100)}%`;
        const power = { glimmer: () => `${step(l => (3 * lightPower(k, l)).toFixed(1))} e burst, more in long volleys`, frost: () => `Vents ${step(l => pct(lightPower(k, l)))} of capacity`, gust: () => `+${step(l => pct(lightPower(k, l) - 1))} speed`, drift: () => `−${step(l => pct(1 - lightPower(k, l)))} speed`, eddy: () => `Curve ${step(l => String(lightPower(k, l)))}`, mirror: () => '', prism: () => `${step(l => String(l))} extra orb${l ? 's' : ''}` }[k]();
        const again = `after ${step(l => lightReturn(l).toFixed(1))} s`;
        return power ? `${power} · back ${again}` : `Back ${again}`;
    }
    if (k === 'aim')
        return `${s.levels.aim ? '' : 'Shows your return paths · '}spread ±${Math.round(Math.atan(aimSpread(s.levels.aim)) * 180 / Math.PI)}° → ±${Math.round(Math.atan(aimSpread(s.levels.aim + 1)) * 180 / Math.PI)}°`;
    if (k === 'aimAssist')
        return `Aim up to ${aimTravel(s.levels.aimAssist + 1)} px beyond your partner’s paddle`;
    if (k === 'recovery')
        return `${before.cooling.toFixed(1)} → ${after.cooling.toFixed(1)} heat lost / second at rest`;
    if (k === 'endurance')
        return `${(before.heatPerPixel * 100).toFixed(1)} → ${(after.heatPerPixel * 100).toFixed(1)} heat / 100 px traveled`;
    if (k === 'capacity')
        return `${before.capacity} → ${after.capacity} heat before shutdown`;
    if (k === 'drive')
        return `${Math.round(before.speed)} → ${Math.round(after.speed)} px / second before heat boost`;
    if (k === 'reach')
        return `${before.height} → ${after.height} px of coverage`;
    if (k === 'analysis')
        return `Landing uncertainty: ±${guideWidth(s.levels.analysis + 1)} px${s.levels.analysis === 5 ? ' · exact current trajectory' : ''}`;
    if (k === 'automation')
        return ['Follow the landing guide, with your heat and speed limits.', 'Take shorter steps: use the paddle’s full coverage.', 'Recenter between shots, only when the drive is cool.', 'Hold a tighter position: fewer unnecessary corrections.', 'Automatic coasting: pause early to keep heat below shutdown.'][Math.min(4, s.levels.automation)];
    if (k === 'attack')
        return `Curve strength ${s.levels.attack * 22} → ${(s.levels.attack + 1) * 22} · +8% return energy per level`;
    return stats[k].description;
}
export function useFocus(s: Campaign) {
    if (s.story < 3 || s.phase !== 'rally' || s.focusCooldown > 0)
        return false;
    s.focus = 2;
    s.focusCooldown = 24;
    s.player.heat = Math.max(0, s.player.heat - attributes(s, false).capacity * .25);
    s.focusCount++;
    return true;
}
function makeBall(s: Campaign, direction: number): Ball {
    const speed=serveSpeed(s);
    const y=110+random(s)*350;
    const recipient=direction<0?s.player:s.enemy;
    const landing=Math.max(60,Math.min(510,recipient.y+(random(s)-.5)*36));
    return {x:500,y,vx:direction*speed,vy:(landing-y)/450*speed,spin:0,noise:0};
}
export function startRound(s: Campaign) { if (!s.intro.completed) {
    beginIntro(s);
    return;
} s.round++; s.phase = 'rally'; s.returns = 0; s.roundTime = 0; s.roundIncome = 0; s.focus = 0; s.player = { ...paddle(), trips: s.player.trips }; s.enemy = { ...paddle(), trips: s.enemy.trips }; s.ball = makeBall(s, s.round % 2 ? -1 : 1); s.echoes = s.synchronized ? [makeBall(s, 1), makeBall(s, -1)] : []; s.strategyCounts[s.enemyStyle]++; }
/** Every few rallies the partner settles into a different rhythm. */
export function partnerRhythm(s: Campaign) {
    if (s.round % 5 === 0) {
        s.enemyStyle = (['press', 'wall', 'trickster', 'marathon'] as Style[])[Math.floor(random(s) * 4)];
    }
}
/** A point to whoever the orb got past. */
function score(s: Campaign, won: boolean) {
    if (won) { s.wins++; s.playerScore++; }
    else { s.losses++; s.enemyScore++; }
    s.winWindow.push(won ? 1 : 0);
    if (s.winWindow.length > 12) s.winWindow.shift();
}
export function finishRound(s: Campaign, won: boolean, paid = 0) {
    s.phase = 'break';
    s.breakTime = 3;
    s.longestRound = Math.max(s.longestRound, s.roundTime);
    s.bestRally = Math.max(s.bestRally, s.returns);
    score(s, won);
    s.lastResult = { won, returns: s.returns, seconds: s.roundTime, paid, reason: won ? 'It slipped past your partner, and its light is yours.' : s.player.locked ? 'Rest while the warmth settles. Your partner will wait.' : 'A missed touch. Everything you gathered stays with you.' };
    partnerRhythm(s);
    progressStory(s);
    addEvent(s, 'rest', `The rhythm rests · ${s.returns} shared returns`);
}

export const fold = (y: number) => { const n = ((y - 20) % 1060 + 1060) % 1060; return 20 + (n > 530 ? 1060 - n : n); };
// Shared by real flight and forecasts. No randomness or state changes outside this ball.
export function advanceBall(b: Ball, dt: number) {
    b.vy += b.spin * dt;
    b.spin *= Math.exp(-1.2 * dt);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    let bounced = false;
    if (b.y < 20 || b.y > 550) {
        b.y = fold(b.y);
        b.vy = -b.vy;
        b.spin = -b.spin;
        bounced = true;
    }
    return bounced;
}
export interface Forecast {
    points: {
        x: number;
        y: number;
    }[];
    landing: number | null;
    bounces: number;
}
export function forecast(ball: Ball, enemy = false, maxBounces = 99): Forecast {
    const b = { ...ball }, boundary = enemy ? 950 : 50;
    const points = [{ x: b.x, y: b.y }];
    if ((enemy ? b.vx <= 0 : b.vx >= 0) || !Number.isFinite(b.vx) || Math.abs(b.vx) < 1)
        return { points, landing: null, bounces: 0 };
    let bounces = 0;
    for (let i = 0; i < 1200; i++) {
        const dt = Math.min(1 / 60, Math.abs((boundary - b.x) / b.vx));
        if (advanceBall(b, dt)) {
            bounces++;
            points.push({ x: b.x, y: b.y });
            if (bounces > maxBounces)
                return { points, landing: null, bounces };
        }
        if (i % 8 === 0)
            points.push({ x: b.x, y: b.y });
        if (Math.abs(b.x - boundary) < .001) {
            points.push({ x: boundary, y: b.y });
            return { points, landing: b.y, bounces };
        }
    }
    return { points, landing: null, bounces };
}
export const guideWidth = (level: number) => [0, 90, 62, 40, 23, 10, 0][Math.min(6, Math.max(0, level))];
/** The orb that will reach this paddle first. */
export function nextIncoming(s: Campaign, enemy: boolean): Ball | undefined {
    const direction = enemy ? 1 : -1;
    return [s.ball, ...s.echoes].filter(b => Math.sign(b.vx) === direction).sort((a, b) => enemy ? (950 - a.x) / a.vx - (950 - b.x) / b.vx : (a.x - 50) / -a.vx - (b.x - 50) / -b.vx)[0];
}
/** The landing guide follows the next orb coming to you, else the orb heading to your partner. */
export function guide(s: Campaign) {
    if (!s.levels.analysis)
        return null;
    const b = nextIncoming(s, false) ?? s.ball, enemy = b.vx > 0;
    const f = forecast(b, enemy, s.levels.bank2 ? 2 : s.levels.bank1 ? 1 : 0);
    const width = guideWidth(s.levels.analysis);
    const landing = f.landing === null ? null : Math.max(20, Math.min(550, f.landing + b.noise * width * .8));
    return { ...f, landing, width, enemy };
}
export const intercept = (s: Campaign, enemy: boolean) => forecast(s.ball, enemy).landing ?? 285;
export interface Input {
    director?: boolean;
    target?: number;
    automation?: boolean;
}
function movePaddle(s: Campaign, enemy: boolean, dt: number, input: Input, shared: boolean) {
    const p = enemy ? s.enemy : s.player, lv = s.levels, partner = enemy && !s.synchronized, a = attributes(s, enemy);
    let target = p.y;
    const automated = enemy || input.director || input.automation && lv.automation > 0 || s.synchronized;
    const incoming = nextIncoming(s, enemy);
    const controller = input.director && !enemy ? 5 : partner ? 1 : lv.automation;
    if (automated && incoming) {
        const horizon = enemy || input.director || s.synchronized ? 99 : lv.bank2 ? 2 : lv.bank1 ? 1 : 0;
        target = forecast(incoming, enemy, horizon).landing ?? incoming.y;
        if ((enemy || !input.director) && !s.synchronized) {
            const uncertainty = enemy ? partnerError(s) + lv.attack * 12 / (1 + (5 + lv.mateSight) * .1) : guideWidth(lv.analysis);
            target += incoming.noise * uncertainty * .8;
        }
        // By hand the partner plays to score, angling its returns toward the far half of the court.
        if (partner && !shared)
            target -= (target < 285 ? 1 : -1) * a.height * .2;
        if (controller >= 2) {
            const margin = controller >= 4 ? 8 : 18;
            const coverage = Math.max(0, a.height / 2 - margin);
            target = Math.max(target - coverage, Math.min(target + coverage, p.y));
        }
        if (controller >= 5) {
            if (p.heat > a.capacity * .8)
                p.coasting = true;
            if (p.heat < a.capacity * .62)
                p.coasting = false;
            const arrival = Math.abs(((enemy ? 950 : 50) - incoming.x) / incoming.vx);
            if (p.coasting && arrival > .5)
                target = p.y;
        }
    }
    else if (!automated)
        target = input.target ?? p.y;
    else if (controller >= 3 && p.heat < a.capacity * .35)
        target = 285;
    moveHeatedPaddle(p,target,a.speed*(!enemy?introDriveFactor(s):1),dt,a,a.height,s.focus>0&&!enemy?1.1:1);
}
/** The lights the assistant aims for, most valuable first. */
const aimFor: Bonus[] = ['prism', 'glimmer', 'mirror', 'frost', 'gust'];
const aimTravel = (level: number) => 90 + level * 30;
/** Unfold the walls to aim straight at a light or its reflection, then fold the landing back onto the court. */
function aimedShot(s: Campaign, b: Ball, speed: number, otherStats: ReturnType<typeof attributes>) {
    const level = s.levels.aimAssist, other = s.enemy;
    if (!level || other.locked)
        return null;
    for (const k of aimFor) {
        const t = s.targets.find(t => t.kind === k && t.wait === 0);
        if (!t) continue;
        let best: { slope: number; travel: number } | null = null;
        for (const image of [40 - t.y, 1100 - t.y, t.y]) {
            const slope = (image - b.y) / (t.x - b.x);
            if (Math.abs(slope) > 1.35) continue;
            const landing = fold(b.y + slope * (950 - b.x));
            const travel = Math.max(0, Math.abs(landing - other.y) - otherStats.height / 2);
            const flight = (950 - b.x) * Math.hypot(1, slope) / speed;
            if (travel > Math.min(aimTravel(level), otherStats.speed * flight) || best && travel >= best.travel) continue;
            best = { slope, travel };
        }
        if (best) return best.slope;
    }
    return null;
}
export const LIGHT_RADIUS = 24;
/** Owned lights wait, then appear somewhere new on the court. */
function tickLights(s: Campaign, dt: number) {
    for (const k of bonuses)
        if (s.levels[k] && !s.targets.some(t => t.kind === k))
            s.targets.push({ kind: k, x: 500, y: 285, wait: 1, hit: -99 });
    for (const t of s.targets) {
        if (t.wait === 0) continue;
        t.wait = Math.max(0, t.wait - dt);
        if (t.wait > 0) continue;
        for (let i = 0; i < 8; i++) {
            t.x = 240 + random(s) * 520;
            t.y = 70 + random(s) * 430;
            if (s.targets.every(o => o === t || o.wait > 0 || Math.hypot(o.x - t.x, o.y - t.y) > 90) && Math.hypot(s.ball.x - t.x, s.ball.y - t.y) > 80)
                break;
        }
    }
}
/** Sets off every lit target the orb passed through this step, using its closest approach so fast orbs cannot skip one. */
function strikeLights(s: Campaign, b: Ball, x0: number, y0: number, shared: boolean) {
    const dx = b.x - x0, dy = b.y - y0, len = dx * dx + dy * dy;
    for (const t of s.targets) {
        if (t.wait > 0) continue;
        const u = len ? Math.max(0, Math.min(1, ((t.x - x0) * dx + (t.y - y0) * dy) / len)) : 0;
        if (Math.hypot(x0 + dx * u - t.x, y0 + dy * u - t.y) > LIGHT_RADIUS) continue;
        t.wait = lightReturn(s.levels[t.kind]);
        t.hit = s.time;
        const power = lightPower(t.kind, s.levels[t.kind]), fromYou = b.vx > 0, sender = fromYou ? s.player : s.enemy, receiver = fromYou ? s.enemy : s.player;
        // By hand only lights you send the orb through pay.
        if (t.kind === 'glimmer' && (shared || fromYou)) pay(s, (3 + s.returns * .5) * power);
        if (t.kind === 'frost') sender.heat = Math.max(0, sender.heat - attributes(s, !fromYou).capacity * power);
        if (t.kind === 'gust' || t.kind === 'drift') {
            const f = Math.min(power, 2600 / Math.hypot(b.vx, b.vy));
            b.vx *= f;
            b.vy *= f;
        }
        if (t.kind === 'eddy') b.spin += (b.y > receiver.y ? 1 : -1) * power;
        if (t.kind === 'mirror') b.vx = -b.vx;
        if (t.kind === 'prism')
            for (let i = 0; i < power && s.echoes.length < (s.synchronized ? 6 : 4); i++)
                s.echoes.push({ ...b, vy: b.vy + (i % 2 ? -1 : 1) * Math.abs(b.vx) * .3 * (1 + (i >> 1)), spin: 0 });
    }
}
function returnBall(s: Campaign, b: Ball, enemy: boolean, shared: boolean) {
    const attack = enemy && !s.synchronized ? 0 : s.levels.attack;
    s.returns++;
    const aim = returnAim(s, b, enemy);
    let slope: number, spin: number;
    if (shared) {
        // Shared play: each paddle places the orb within the other's reach.
        const other = enemy ? s.player : s.enemy;
        const arrival=s.intro.hits>=INTRO_RETURNS?s.intro.handoff:1;
        const otherStats=attributes(s,!enemy);
        const warmth=other.heat/otherStats.capacity;
        const reach=other.locked?0:(warmth>.7?.35:1)*(60+Math.min(100,s.sharedReturns*.2));
        const direction=other.y>410?-1:other.y<160?1:random(s)<.5?-1:1;
        const target=Math.max(70,Math.min(500,other.y+direction*reach*(.7+random(s)*.3)*(.4+.6*arrival)));
        if(enemy)s.lastEnemyLanding=target;else s.lastPlayerLanding=target;
        let virtualTarget = target;
        const bankChance = enemy ? (s.enemyStyle === 'trickster' ? .55 : .18) : Math.min(.4, attack * .035);
        if (!s.synchronized && random(s) < bankChance*arrival)
            virtualTarget = random(s) < .5 ? 40 - target : 1100 - target;
        slope = Math.max(-1.35, Math.min(1.35, (virtualTarget - b.y) / 900));
        spin = (random(s) - .5) * 2 * attack * 22;
        const shot = enemy ? null : aimedShot(s, b, aim.speed, otherStats);
        if (shot !== null) { slope = shot; spin = 0; }
    }
    else {
        slope = aim.slope + (random(s) * 2 - 1) * aim.spread;
        spin = aim.spin;
    }
    b.vx = (enemy ? -1 : 1) * aim.speed / Math.sqrt(1 + slope * slope);
    b.vy = Math.abs(b.vx) * slope;
    b.spin = spin;
    b.noise = (random(s) - .5) * 2;
    s.sharedReturns++;
    s.intro.flash=enemy?.25:.6;
    // Shared play pays every touch, more as the volley lengthens. By hand only your own touches pay, a little.
    const energy=shared?(2+Math.pow(Math.min(80,s.returns),.9)*.55)*(1+attack*.08):enemy?0:1+attack*.08;
    const amount=energy?pay(s,energy):0;
    s.control=Math.min(controlTarget(s),s.control+(s.synchronized?.03:.1));
    if(s.synchronized)s.syncEnergy+=amount;
    if(s.sharedReturns%12===0)partnerRhythm(s);
    progressStory(s);

}
export function tick(s: Campaign, dt: number, input: Input = {}) {
    if (s.phase === 'ready')
        return;
    advanceIntroPresentation(s,dt);
    if (!s.intro.completed) {
        tickIntro(s, dt, input, attributes(s,false));
        return;
    }
    if (s.storySeen < s.story) {
        if (input.director)
            s.storySeen = s.story;
        else
            return;
    }
    s.time += dt;
    for (const b of s.slips) { advanceBall(b, dt); b.age += dt; }
    s.slips = s.slips.filter(b => b.age < SLIP);
    s.focus = Math.max(0, s.focus - dt);
    s.focusCooldown = Math.max(0, s.focusCooldown - dt);
    if (s.phase === 'break') {
        s.breakTime = Math.max(0, s.breakTime - dt);
        if (s.breakTime === 0)
            startRound(s);
        return;
    }
    s.roundTime += dt;
    const shared = cooperative(s, input);
    movePaddle(s, false, dt, input, shared);
    movePaddle(s, true, dt, input, shared);
    tickLights(s, dt);
    for (const b of [s.ball, ...s.echoes]) {
        const boundary = b.vx > 0 ? 950 : 50;
        const flight = Math.min(dt, Math.max(0, (boundary - b.x) / b.vx));
        const x0 = b.x, y0 = b.y, heading = b.vx > 0;
        advanceBall(b, flight);
        strikeLights(s, b, x0, y0, shared);
        // A mirror may have turned the orb back this step; it then heads for the other paddle instead.
        if (Math.abs(b.x - boundary) > .001 || b.vx > 0 !== heading)
            continue;
        const enemy = b.vx > 0;
        const p = enemy ? s.enemy : s.player;
        const a = attributes(s, enemy);
        if (Math.abs(b.y - p.y) <= a.height / 2 + 5) {
            b.x = boundary;
            returnBall(s, b, enemy, shared);
            const remainder = dt - flight;
            if (remainder > 0)
                advanceBall(b, remainder);
        }
        // The closed circuit keeps its three orbs in play.
        else if (s.synchronized && s.echoes.length <= 2) {
            Object.assign(b, makeBall(s, enemy ? -1 : 1));
        }
        else {
            // Every orb that gets past a paddle slips on and fades. By hand each is a point; the volley ends with the last orb.
            s.slips.push({ ...b, age: 0 });
            const paid = enemy && !shared ? pay(s, pointPay(s)) : 0, left = [s.ball, ...s.echoes].filter(o => o !== b);
            if (!left.length) {
                finishRound(s, enemy, paid);
                return;
            }
            s.ball = left[0];
            s.echoes = left.slice(1);
            if (!s.synchronized) score(s, enemy);
        }
    }
}
export function parseCampaign(raw: string | null): Campaign {
    try {
        const v = JSON.parse(raw || 'null');
        if (!v || ![3, 4].includes(v.version))
            return createCampaign();
        const n = createCampaign();
        for (const key of ['time', 'capital', 'earned', 'spent', 'rival', 'control', 'wins', 'losses', 'bestRally', 'longestRound', 'round', 'purchases', 'takeovers', 'playerScore', 'enemyScore', 'pointsThisRival', 'focusCooldown', 'focusCount', 'syncEnergy', 'sharedReturns'] as const)
            if (Number.isFinite(v[key]))
                n[key] = Math.max(0, v[key]);
        n.rival = Math.min(100, Math.floor(n.rival));
        n.takeovers = Math.min(100, Math.floor(n.takeovers));
        for (const k of Object.keys(stats) as Stat[]) {
            n.levels[k] = Math.min(k === 'analysis' ? 6 : 216, Math.max(0, Math.floor(Number(v.levels?.[k]) || 0)));
        }
        if (Object.keys(styles).includes(v.enemyStyle))
            n.enemyStyle = v.enemyStyle;
        n.story = Math.min(storyBeats.length, Math.max(0, Math.floor(v.story || 0)));
        progressStory(n);
        n.storySeen = v.version === 3 ? n.story : Math.min(n.story, Math.max(0, Math.floor(v.storySeen || 0)));
        skipSilentStages(n);
        n.synchronized = !!v.synchronized && n.levels.sync > 0;
        n.takeoverAt = Array.isArray(v.takeoverAt) ? v.takeoverAt.filter((x: unknown) => typeof x === 'number' && Number.isFinite(x)).slice(0, 100) : [];
        n.history = Array.isArray(v.history) ? v.history.filter((e: RallyEvent) => e && typeof e.text === 'string' && Number.isFinite(e.time)).slice(-40) : [];
        n.seed = Number.isInteger(v.seed) ? v.seed >>> 0 : n.seed;
        const progressed = n.story > 0 || n.wins + n.losses > 0 || n.purchases > 0 || Object.values(n.levels).some(l => l > 0);
        if (v.intro && typeof v.intro === 'object') {
            for (const k of ['hits', 'misses', 'elapsed', 'landing'] as const)
                if (Number.isFinite(v.intro[k]))
                    n.intro[k] = Math.max(0, v.intro[k]);
            n.intro.hits = Math.min(INTRO_RETURNS, Math.floor(n.intro.hits));
            n.intro.landing = Math.max(85, Math.min(485, n.intro.landing));
            n.intro.wait = 1.5;
            n.intro.completed = !!v.intro.completed || n.intro.hits >= INTRO_RETURNS || progressed;
            if (!n.intro.completed && Number.isFinite(v.player?.y))
                n.player.y = Math.max(58, Math.min(512, v.player.y));
        }
        else
            n.intro.completed = progressed || n.time > 0;
        const t=n.intro,stored=v.intro;
        t.illumination=Number.isFinite(stored?.illumination)?Math.max(0,Math.min(1,stored.illumination)):t.completed?1:t.hits/INTRO_RETURNS;
        t.handoff=Number.isFinite(stored?.handoff)?Math.max(0,Math.min(1,stored.handoff)):t.completed?1:0;
        if(t.completed&&t.hits<INTRO_RETURNS){t.illumination=1;t.handoff=1;}
        t.narration=t.completed?'':t.hits>0?hitLines[t.hits-1]:t.elapsed>=APPROACH_AT?APPROACH_LINE:t.narration;
        for(const key of ['narrationAge','missesAtHit','narratedTrip'] as const)if(Number.isFinite(stored?.[key]))t[key]=Math.max(0,stored[key]);
        if(t.completed&&(t.hits<INTRO_RETURNS||typeof stored?.narration!=='string')){t.narration='';t.narrationAge=6;}
        n.phase = v.phase === 'ready' ? 'ready' : 'break';
        n.breakTime = 3;
        return n;
    }
    catch {
        return createCampaign();
    }
}
export const clock = (seconds: number) => { const h = Math.floor(seconds / 3600), m = Math.floor(seconds % 3600 / 60), s = Math.floor(seconds % 60); return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m ${String(s).padStart(2, '0')}s`; };
