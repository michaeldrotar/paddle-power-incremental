import { expect, test } from '@playwright/test';

test('a phone can run and retune a standalone trial without touching career storage', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.install();
    await page.addInitScript(() => localStorage.setItem('hostile-rally-v4', 'career sentinel'));
    await page.goto('/ring.html');

    const angle = page.getByRole('slider', { name: 'Return angle' });
    const run = page.getByRole('button', { name: 'Run trial', exact: true });
    await expect(page.getByRole('heading', { name: 'Circular Generator' })).toBeVisible();
    await expect(page.getByRole('img', { name: /Circular court/ })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    await expect(run).toBeVisible();
    await run.click();
    await page.clock.runFor(12_100);
    await expect(page.getByRole('status')).toHaveText('30 degrees. 60 energy, 18 returns, 7 misses.');

    await angle.focus();
    await angle.press('End');
    await expect(angle).toHaveAttribute('aria-valuetext', '60 degrees');
    await expect(page.getByRole('progressbar')).toHaveJSProperty('value', 0);
    await run.click();
    await page.clock.runFor(12_100);
    await expect(page.getByRole('status')).toHaveText('60 degrees. 49 energy, 27 returns, 13 misses.');
    expect(await page.evaluate(() => Object.entries(localStorage))).toEqual([['hostile-rally-v4', 'career sentinel']]);
});
