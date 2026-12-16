import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceTrial, createTrial, TRIAL_SECONDS } from '../src/ring-model.ts';

function runTrial(angle, step = TRIAL_SECONDS) {
    const trial = createTrial(angle);
    for (let time = 0; time < TRIAL_SECONDS; time += step) advanceTrial(trial, step);
    const { energy, returns, misses } = trial;
    return { energy, returns, misses };
}

test('longer chains can generate more energy with fewer returns', () => {
    const triangle = runTrial(30);
    const hexagon = runTrial(60);
    assert.ok(triangle.misses > 0);
    assert.ok(triangle.misses < hexagon.misses);
    assert.ok(triangle.returns < hexagon.returns);
    assert.ok(triangle.energy > hexagon.energy);
    assert.deepEqual(runTrial(45), { energy: 0, returns: 0, misses: 27 });
});

test('trial results agree across frame rates and stop at the time limit', () => {
    assert.deepEqual(runTrial(30, .01), runTrial(30, .05));
    assert.deepEqual(runTrial(30, 24), runTrial(30));
});
