import {test,expect} from '@playwright/test';
import {createCampaign} from '../../src/rally/model.ts';

test('Enter starts from the title and keyboard hints return after pointer input',async({page})=>{
 await page.clock.install();await page.goto('/');await expect(page.locator('#play')).toBeFocused();
 expect(await page.locator('#play').evaluate(el=>getComputedStyle(el,'::after').content)).toBe('"Enter"');
 await page.keyboard.press('Enter');await expect(page.locator('#game-screen')).toBeVisible();await page.keyboard.press('Escape');
 await expect(page.locator('#menu')).toBeVisible();await page.locator('#audio').click();
 expect(await page.locator('#audio').evaluate(el=>getComputedStyle(el,'::after').display)).toBe('none');
 await page.keyboard.press('ArrowDown');expect(await page.locator('#audio').evaluate(el=>getComputedStyle(el,'::after').display)).not.toBe('none');
 await page.keyboard.press('Escape');await expect(page.locator('#game-screen')).toBeVisible();
});

test('the complete upgrade and simulator path works without a mouse',async({page})=>{
 const s=createCampaign();s.intro.completed=true;s.story=3;s.storySeen=3;s.capital=500;
 await page.addInitScript(seed=>{if(!localStorage.getItem('hostile-rally-v4'))localStorage.setItem('hostile-rally-v4',JSON.stringify(seed));},s);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.clock.install();await page.goto('/');await expect(page.locator('#play')).toBeFocused();await page.keyboard.press('Enter');await expect(page.locator('#game-screen')).toBeVisible();await page.clock.runFor(20000);await expect(page.locator('#workshop')).toBeVisible();
 await expect(page.locator('[data-stat="recovery"]')).toBeFocused();await page.keyboard.press('Enter');await expect(page.locator('[data-stat="recovery"] .node-level')).toHaveText('1');
 await expect(page.locator('[data-stat="recovery"]')).toBeFocused();await page.keyboard.press('ArrowLeft');await expect(page.locator('[data-stat="endurance"]')).toBeFocused();await expect(page.locator('#part')).toContainText('Low-friction bearings');await page.keyboard.press('Enter');await expect(page.locator('[data-stat="endurance"] .node-level')).toHaveText('1');
 // Escape serves from the rest, then opens the menu.
 await page.keyboard.press('Escape');await expect(page.locator('#workshop')).toBeHidden();await page.keyboard.press('Escape');await page.keyboard.press('j');await expect(page.locator('#journal')).toBeVisible();await page.keyboard.press('Escape');
 await page.keyboard.press('l');await expect(page.locator('#lab')).toBeVisible();await page.keyboard.press('Tab');await expect(page.locator('#lab-hours')).toBeFocused();await page.keyboard.press('ArrowUp');
 await page.keyboard.press('Escape');await expect(page.locator('#menu')).toBeVisible();await page.keyboard.press('d');await expect(page.locator('#dev-tools')).toBeHidden();await page.keyboard.press('d');await expect(page.locator('#dev-tools')).toBeVisible();
 // The instant reset has no global letter key: deliberately select it, then press Enter.
 await page.keyboard.press('Escape');await page.keyboard.press('Escape');await page.keyboard.press('ArrowUp');await expect(page.locator('#reset')).toBeFocused();await page.keyboard.press('Enter');await expect(page.locator('#opening')).toBeVisible();await expect(page.locator('#play')).toHaveText('Begin');
 expect(errors).toEqual([]);
});
