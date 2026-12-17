import { APPROACH_AT, INTRO_RETURNS } from './intro.ts';
import { buy, controlTarget, cost, createCampaign, progressStory, startRound, takeover, takeoverCost, tick, type Campaign } from './model.ts';
import { STEP } from './simulation.ts';

export const scenarios = {
    'first-contact': 'First Contact',
    'first-automation': 'First Automation',
    'running-circuit': 'Running Circuit',
} as const;
export type ScenarioId = keyof typeof scenarios;

export function createScenario(id: ScenarioId): Campaign {
    const s = createCampaign(21413);
    if (id === 'first-contact') {
        startRound(s);
        const steps = Math.round((APPROACH_AT + 7.5) / STEP);
        for (let i = 0; i < steps; i++) tick(s, STEP);
        return s;
    }

    Object.assign(s.intro, { completed: true, hits: INTRO_RETURNS, illumination: 1, handoff: 1, narrationAge: 11, narration: '' });
    Object.assign(s.levels, { analysis: 2, recovery: 3, endurance: 2, drive: 2, reach: 2, glimmer: 1 });
    const circuit = id === 'running-circuit';
    if (circuit) Object.assign(s.levels, { recovery: 5, endurance: 5, capacity: 3, orbSpeed: 1, income: 1 });
    s.purchases = Object.values(s.levels).reduce((total, level) => total + level, 0);
    s.sharedReturns = 100;
    s.losses = 8;
    s.storySeen = 1;
    progressStory(s);

    s.capital = 1200 + cost(s, 'automation');
    if (circuit) s.capital += takeoverCost(s) + cost(s, 'sync');
    s.earned = s.capital;
    buy(s, 'automation');
    if (circuit) {
        s.control = controlTarget(s);
        takeover(s, 'wall');
        buy(s, 'sync');
        startRound(s);
    }
    s.storySeen = s.story;
    return s;
}
