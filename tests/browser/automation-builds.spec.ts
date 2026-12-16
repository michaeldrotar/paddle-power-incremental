import { expect, test } from '@playwright/test';
import { createCampaign } from '../../src/rally/model.ts';

test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

test('switching automation builds buys a fresh court and leaves the career save intact', async ({ page }) => {
    const career = createCampaign();
    career.capital = 4321;
    const saved = JSON.stringify(career);
    await page.addInitScript(save => {
        if (!localStorage.getItem('hostile-rally-v4')) localStorage.setItem('hostile-rally-v4', save);
    }, saved);
    await page.clock.install();
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).tap();
    await page.getByRole('button', { name: /First Automation/ }).tap();

    const steady = page.getByRole('button', { name: 'Steady rally' });
    const bank = page.getByRole('button', { name: 'Bank through lights' });
    await steady.tap();
    await expect(steady).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-stat="bank1"] .node-level')).toHaveText('MAX');
    await page.clock.runFor(8500);
    await expect(page.locator('#compare-earned')).toHaveText(/[1-9]\d* e/);

    await bank.tap();
    await expect(bank).toHaveAttribute('aria-pressed', 'true');
    await expect(steady).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#compare-earned')).toHaveText('0 e');
    await expect(page.locator('#compare-misses')).toHaveText('0');
    await expect(page.locator('[data-stat="aimAssist"] .node-level')).toHaveText('1');
    await expect(page.locator('[data-stat="bank1"] .node-level')).toHaveCount(0);
    await page.clock.runFor(8500);
    await expect(page.locator('#compare-earned')).toHaveText(/[1-9]\d* e/);
    await page.getByRole('button', { name: 'Restart scenario' }).tap();
    await expect(bank).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#compare-earned')).toHaveText('0 e');
    await page.getByRole('button', { name: 'Return to career' }).tap();
    await expect(page.locator('#automation-comparison')).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem('hostile-rally-v4'))).toBe(saved);
});
