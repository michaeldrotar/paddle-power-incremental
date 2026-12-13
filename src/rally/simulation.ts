import { createCampaign, tick, startRound, buy, cost, cap, unlocked, takeover, takeoverCost, controlTarget, useFocus, attributes, stats, type Campaign, type Stat, type Style, type Policy, type Rig } from './model.ts';
export const STEP = 1 / 60;
export const SIMULATION_VERSION = 'paddle-power-v7-shared-60hz';
export interface SimOptions {
    hours: number;
    seed: number;
    policy: Policy;
}
export interface Sample {
    time: number;
    capital: number;
    earned: number;
    rival: number;
    wins: number;
    losses: number;
    upgrades: number;
    style: Style;
    generated: number;
    sharedReturns: number;
    story: number;
}
export interface Checkpoint {
    label: string;
    state: Campaign;
}
export interface SimReport {
    version: string;
    options: SimOptions;
    simulatedSeconds: number;
    steps: number;
    wallMs: number;
    wins: number;
    losses: number;
    bestRally: number;
    longestRound: number;
    takeovers: number;
    enemyPurchases: number;
    playerPurchases: number;
    strategyCounts: Campaign['strategyCounts'];
    takeoverAt: number[];
    samples: Sample[];
    checkpoints: Checkpoint[];
    state: Campaign;
}
export function chooseRig(s: Campaign): Rig { return s.enemyStyle === 'trickster' ? 'lens' : s.enemyStyle === 'wall' || s.enemyStyle === 'marathon' ? 'capacitor' : 'flywheel'; }
export function directorDecisions(s: Campaign, policy: Policy) {
    if (s.phase === 'ready')
        startRound(s);
    if (s.storySeen < s.story)
        s.storySeen = s.story;
    if (s.player.heat > attributes(s, false).capacity * .7)
        useFocus(s);
    // Linking courts arrives with the story, as it does for a player.
    const linking = s.story >= 6 && (!unlocked(s, 'sync') || s.levels.sync > 0);
    if (linking && s.control >= controlTarget(s) && s.capital >= takeoverCost(s))
        takeover(s, (['wall', 'trickster', 'marathon', 'press'] as Style[])[s.rival % 4]);
    const weights: Record<Stat, number> = { recovery: 2, endurance: 2, capacity: 1, drive: .8, reach: 1, analysis: 1.4, bank1: .5, bank2: .35, attack: 1, income: .8, automation: 2.5, sync: 3, orbSpeed: .6, mateDrive: 0, mateReach: 0, mateCooling: 0, mateSight: 0, aim: .3, aimAssist: 0, glimmer: 1, frost: .6, gust: .4, drift: .2, eddy: .3, mirror: .5, prism: .8 };
    // A stronger partner only pays once the rally is shared.
    if (s.levels.automation)
        Object.assign(weights, { mateDrive: 1.6, mateReach: 1, mateCooling: 1.6, mateSight: 1.2, aimAssist: 1.2 });
    if (policy === 'adaptive') {
        weights[s.enemyStyle === 'trickster' ? 'analysis' : s.enemyStyle === 'wall' ? 'attack' : 'endurance'] = 3;
    }
    if (policy === 'greedy') {
        weights.attack = 2;
        weights.income = 2;
        weights.capacity = .6;
    }
    if (policy === 'balanced') {
        weights.recovery = 3;
        weights.capacity = 1.6;
    }
    const reserve = linking && s.control >= controlTarget(s) * .7 ? takeoverCost(s) * .8 : 0;
    const candidates = (Object.keys(stats) as Stat[]).filter(k => unlocked(s, k) && s.levels[k] < cap(s, k));
    candidates.sort((a, b) => cost(s, a) / weights[a] - cost(s, b) / weights[b]);
    // Like a player following the story, save for the assistant as soon as it is offered.
    const pick = unlocked(s, 'automation') && !s.levels.automation ? 'automation' : candidates[0];
    if (pick && s.capital - cost(s, pick) >= reserve)
        buy(s, pick);
}
export function simStep(s: Campaign, policy: Policy, step = STEP) {
    // Decisions are part of simulated time, so rapid and watched runs use identical schedules.
    if (Math.floor(s.time * 2) !== Math.floor((s.time - step) * 2) || s.phase === 'ready')
        directorDecisions(s, policy);
    tick(s, step, { director: true });
}
export function makeReport(options: SimOptions): SimReport { return { version: SIMULATION_VERSION, options, simulatedSeconds: 0, steps: 0, wallMs: 0, wins: 0, losses: 0, bestRally: 0, longestRound: 0, takeovers: 0, enemyPurchases: 0, playerPurchases: 0, strategyCounts: { press: 0, wall: 0, trickster: 0, marathon: 0 }, takeoverAt: [], samples: [], checkpoints: [], state: createCampaign(options.seed) }; }
export function recordSample(report: SimReport, label?: string) {
    const s = report.state;
    if (!report.samples.length || Math.abs(report.samples.at(-1)!.time - s.time) > .01)
        report.samples.push({ time: s.time, capital: s.capital, earned: s.earned, rival: s.rival, wins: s.wins, losses: s.losses, upgrades: s.purchases, style: s.enemyStyle, generated: s.syncEnergy, sharedReturns:s.sharedReturns, story: s.story });
    if (label)
        report.checkpoints.push({ label, state: structuredClone(s) });
}
export function finishReport(r: SimReport, wallMs: number) { const s = r.state; r.simulatedSeconds = s.time; r.wallMs = wallMs; r.wins = s.wins; r.losses = s.losses; r.bestRally = s.bestRally; r.longestRound = s.longestRound; r.takeovers = s.takeovers; r.enemyPurchases = s.levels.mateDrive + s.levels.mateReach + s.levels.mateCooling + s.levels.mateSight; r.playerPurchases = s.purchases; r.strategyCounts = { ...s.strategyCounts }; r.takeoverAt = [...s.takeoverAt]; return r; }
export function runSimulation(options: SimOptions, onProgress?: (r: SimReport) => void) {
    const start = performance.now(), r = makeReport(options), count = Math.round(options.hours * 3600 / STEP);
    recordSample(r, 'Opening serve');
    let nextSample = 300, firstWin = false, lastStory = 0, firstAuto = false, firstSync = false, introDone = false;
    for (let i = 0; i < count; i++) {
        const oldRival = r.state.rival;
        simStep(r.state, options.policy);
        r.steps++;
        if (!introDone && r.state.intro.completed) {
            introDone = true;
            recordSample(r, 'Partner revealed');
        }
        if (r.state.story > lastStory) {
            lastStory = r.state.story;
            recordSample(r, `Story ${lastStory}`);
        }
        if (!firstAuto && r.state.levels.automation) {
            firstAuto = true;
            recordSample(r, 'Assistant unlocked');
        }
        if (!firstSync && r.state.synchronized) {
            firstSync = true;
            recordSample(r, 'Closed circuit');
        }
        if (!firstWin && r.state.intro.completed && r.state.returns >= 6) {
            firstWin = true;
            recordSample(r, 'First shared rally');
        }
        if (r.state.rival !== oldRival && r.checkpoints.length < 25)
            recordSample(r, `Court linked ${r.state.rival}`);
        if (r.state.time >= nextSample) {
            const hour = Math.round(nextSample / 3600);
            recordSample(r, nextSample % 3600 === 0 ? `Hour ${hour}` : undefined);
            nextSample += 300;
            onProgress?.(r);
        }
    }
    recordSample(r, 'End of run');
    return finishReport(r, performance.now() - start);
}
