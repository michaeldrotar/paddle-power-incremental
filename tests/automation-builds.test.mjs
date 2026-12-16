import assert from 'node:assert/strict';
import test from 'node:test';
import { applyAutomationBuild } from '../src/rally/automation-builds.ts';
import { attributes, startRound, tick } from '../src/rally/model.ts';
import { createScenario } from '../src/rally/scenarios.ts';
import { STEP } from '../src/rally/simulation.ts';

test('the same first automation budget buys a cooler rally or a hotter, higher-paying run', () => {
    const startingCourt = createScenario('first-automation');
    const trial = build => {
        const s = createScenario('first-automation');
        assert.deepEqual(s, startingCourt);
        applyAutomationBuild(s, build);
        assert.equal(s.capital, 0);
        assert.equal(s.spent - startingCourt.spent, startingCourt.capital);
        assert.equal(s.seed, startingCourt.seed);
        startRound(s);
        let peakHeat = 0;
        for (let i = 0; i < 90 / STEP; i++) {
            tick(s, STEP, { automation: true });
            peakHeat = Math.max(peakHeat, s.player.heat / attributes(s, false).capacity);
        }
        return {
            energy: s.earned - startingCourt.earned,
            misses: s.wins + s.losses - startingCourt.wins - startingCourt.losses,
            peakHeat,
        };
    };

    const steady = trial('steady'), bank = trial('bank');
    assert.ok(steady.energy > 0);
    assert.ok(bank.energy > steady.energy);
    assert.ok(bank.peakHeat > steady.peakHeat);
    assert.ok(bank.misses > steady.misses);
});
