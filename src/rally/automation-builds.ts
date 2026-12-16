import { buy, stats, type Campaign, type Stat } from './model.ts';

export type AutomationBuild = 'steady' | 'bank';

const builds: Record<AutomationBuild, { name: string; upgrades: [Stat, number][] }> = {
    steady: {
        name: 'Steady rally',
        upgrades: [['bank1', 1], ['analysis', 3], ['mateReach', 1], ['mateCooling', 1], ['capacity', 3]],
    },
    bank: {
        name: 'Bank through lights',
        upgrades: [['aimAssist', 1], ['glimmer', 4], ['orbSpeed', 3], ['gust', 1]],
    },
};

export const automationBuilds = Object.entries(builds) as [AutomationBuild, typeof builds[AutomationBuild]][];

/** Spend the build's budget on a fresh First Automation court before it serves. */
export function applyAutomationBuild(s: Campaign, build: AutomationBuild) {
    for (const [part, levels] of builds[build].upgrades) {
        for (let i = 0; i < levels; i++) {
            if (!buy(s, part)) throw new Error(`Cannot buy ${stats[part].name} for ${builds[build].name}`);
        }
    }
}
