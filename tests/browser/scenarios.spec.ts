import { expect, test, type Page } from '@playwright/test';
import { APPROACH_LINE, hitLines } from '../../src/rally/intro.ts';
import { createCampaign } from '../../src/rally/model.ts';

const careerKey = 'hostile-rally-v4';
const savedCareer = (page: Page) => page.evaluate(key => localStorage.getItem(key), careerKey);

async function seedCareer(page: Page) {
    const career = createCampaign();
    career.phase = 'rally';
    career.capital = 4321;
    career.intro.completed = true;
    career.story = career.storySeen = 6;
    career.levels.automation = 1;
    const raw = JSON.stringify(career, null, 2);
    await page.addInitScript(({key, raw}) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    }, {key: careerKey, raw});
    return raw;
}

test('First Contact can start and restart with the keyboard before the first hit', async ({page}) => {
    await page.clock.install();
    await page.goto('/');
    await page.keyboard.press('Escape');
    await page.keyboard.press('d');
    await page.keyboard.press('1');
    await expect(page.locator('#menu')).toBeVisible();
    await page.keyboard.press('d');
    await page.keyboard.press('1');
    await expect(page.locator('#sandbox-label')).toHaveText('First Contact');
    await expect(page.locator('#intro-narration')).toHaveText(APPROACH_LINE);

    await page.clock.runFor(2000);
    await expect(page.locator('#intro-narration')).toHaveText(hitLines[0]);
    await expect(page.locator('#move-hint')).toBeVisible();
    await page.keyboard.press('r');
    await expect(page.locator('#intro-narration')).toHaveText(APPROACH_LINE);
    await expect(page.locator('#move-hint')).toBeHidden();
    await page.keyboard.press('b');
    await expect(page.getByRole('button', {name: 'Begin'})).toBeVisible();
    expect(await savedCareer(page)).toBeNull();
});

test('First Automation retries the same build and restores the live career', async ({page}) => {
    await seedCareer(page);
    await page.clock.install();
    await page.goto('/');
    await page.keyboard.press('Enter');
    await page.keyboard.press('a');
    await expect(page.locator('#operator')).toHaveText(/Assistant off/);
    await page.keyboard.press('Escape');
    const before = await savedCareer(page);
    await page.keyboard.press('2');
    await expect(page.locator('#sandbox-label')).toHaveText('First Automation');
    await expect(page.locator('#operator')).toHaveText(/Assistant on/);
    await expect(page.locator('#capital')).toContainText('1,200');

    const glimmerLevel = page.locator('[data-stat="glimmer"] .node-level');
    await page.locator('[data-stat="glimmer"]').click();
    await expect(glimmerLevel).toHaveText('2');
    await page.clock.runFor(4000);
    expect(await savedCareer(page)).toBe(before);
    await page.locator('#restart-scenario').focus();
    await page.keyboard.press('Space');
    await expect(glimmerLevel).toHaveText('1');
    await expect(page.locator('#capital')).toContainText('1,200');

    await page.keyboard.press('Escape');
    await page.keyboard.press('b');
    await expect(page.locator('#sandbox-banner')).toBeHidden();
    await expect(page.locator('#capital')).toContainText('4,321');
    await expect(page.locator('#operator')).toHaveText(/Assistant off/);
    expect(await savedCareer(page)).toBe(before);
});

test.describe('phone playtest', () => {
    test.use({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});

    test('Running Circuit earns energy and leaves the save intact across reload', async ({page}) => {
        const before = await seedCareer(page);
        await page.clock.install();
        await page.goto('/');
        await page.locator('#opening-menu').tap();
        await page.getByRole('button', {name: 'Running Circuit'}).tap();
        await expect(page.locator('#generator')).toHaveText(/Circuit running/);
        await expect(page.locator('#capital')).toContainText('1,200');
        await page.clock.runFor(4000);
        await expect(page.locator('#capital')).not.toContainText('1,200');

        await page.getByRole('button', {name: 'Restart scenario'}).tap();
        await expect(page.locator('#capital')).toContainText('1,200');
        await page.getByRole('button', {name: 'Return to career'}).tap();
        await expect(page.getByRole('button', {name: 'Continue'})).toBeVisible();
        await page.locator('#opening-menu').tap();
        await page.getByRole('button', {name: 'Running Circuit'}).tap();
        await page.reload();
        await expect(page.getByRole('button', {name: 'Continue'})).toBeVisible();
        expect(await savedCareer(page)).toBe(before);
        await page.locator('#play').tap();
        await expect(page.locator('#sandbox-banner')).toBeHidden();
        await expect(page.locator('#capital')).toContainText('4,321');
    });
});
