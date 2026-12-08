import {test,expect} from '@playwright/test';
import {createCampaign} from '../../src/rally/model.ts';

async function career(page:any) {
 const s=createCampaign();s.intro.completed=true;s.story=3;s.storySeen=3;s.capital=4321;
 await page.addInitScript(seed=>{if(!localStorage.getItem('hostile-rally-v4'))localStorage.setItem('hostile-rally-v4',JSON.stringify(seed));},s);
}
const save=(page:any)=>page.evaluate(()=>JSON.parse(localStorage.getItem('hostile-rally-v4')!));

test('pause is a full screen with keyboard choices, frozen play and consistent submenu back',async({page})=>{
 await career(page);await page.clock.install();await page.goto('/');await page.locator('#play').click();await page.clock.runFor(500);await page.keyboard.press('Space');
 await expect(page.locator('#menu-title')).toHaveText('Paused');await expect(page.locator('#game-screen')).toBeHidden();await expect(page.locator('#menu-close')).toBeFocused();
 const before=await save(page);await page.clock.runFor(5000);expect((await save(page)).time).toBe(before.time);
 await page.keyboard.press('ArrowDown');await expect(page.locator('#audio')).toBeFocused();await page.keyboard.press('Enter');await expect(page.locator('#audio')).toHaveText(/Sound\s+on/);
 await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');await expect(page.locator('#journal')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('#menu')).toBeVisible();
 await page.keyboard.press('Escape');await expect(page.locator('#game-screen')).toBeVisible();await page.clock.runFor(3300);expect((await save(page)).time).toBeGreaterThan(before.time);
});

test('dev tools are explicit on a phone and the dev setting persists independently',async({browser})=>{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const page=await context.newPage();await page.goto('/');await expect(page.locator('#opening-menu')).toContainText('Dev mode on');await page.locator('#opening-menu').click();
 await expect(page.locator('#dev-toggle')).toHaveText('Dev mode on');await expect(page.locator('#lab-open')).toContainText('Simulator');await expect(page.locator('#reset')).toContainText('No confirmation');
 expect(await page.locator('#menu').evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
 await expect(page.locator('.menu-keyboard-hint')).toBeHidden();await page.screenshot({path:'test-results/paddle-pause-phone.png',fullPage:true});
 await page.locator('#dev-toggle').click();await expect(page.locator('#dev-tools')).toBeHidden();await expect(page.locator('#dev-toggle')).toHaveAttribute('aria-pressed','false');await page.reload();
 await expect(page.locator('#opening-menu [data-dev-label]')).toBeHidden();await page.locator('#opening-menu').click();await expect(page.locator('#dev-toggle')).toHaveText('Dev mode off');
 await page.locator('#dev-toggle').click();await page.locator('#lab-open').click();await expect(page.locator('#lab')).toBeVisible();await page.locator('#lab-close').click();await expect(page.locator('#menu')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('#opening')).toBeVisible();await context.close();
});

test('quick reset from the director erases the career immediately and survives reload',async({page})=>{
 await career(page);await page.addInitScript(()=>localStorage.setItem('pong-takeover-v1','installation sentinel'));
 let dialogs=0;page.on('dialog',async dialog=>{dialogs++;await dialog.dismiss();});
 await page.goto('/');await page.locator('#play').click();await page.locator('#menu-open').click();await page.screenshot({path:'test-results/paddle-pause-desktop.png',fullPage:true});await page.locator('#lab-open').click();await page.locator('#watch-opening').click();await expect(page.locator('#sandbox-banner')).toBeVisible();
 await page.locator('#menu-open').click();await page.locator('#lab-open').click();await page.locator('#lab-hours').selectOption('48');await page.locator('#lab-run').click();await expect(page.locator('#lab-cancel')).toBeEnabled();await page.locator('#lab-close').click();await page.locator('#reset').click();await expect(page.locator('#opening')).toBeVisible();await expect(page.locator('#opening-back')).toBeHidden();expect(dialogs).toBe(0);await expect(page.locator('dialog')).toHaveCount(0);
 const fresh=await save(page);expect(fresh.capital).toBe(0);expect(fresh.purchases).toBe(0);expect(fresh.intro.hits).toBe(0);expect(fresh.phase).toBe('ready');await page.locator('#opening-menu').click();await page.locator('#lab-open').click();await expect(page.locator('#lab-checkpoints')).toBeEmpty();await expect(page.locator('#lab-run')).toBeEnabled();await expect(page.locator('#lab-cancel')).toBeDisabled();await expect(page.locator('#export-report')).toBeDisabled();await expect(page.locator('#lab-result')).toContainText('Choose a duration.');
 expect(await page.evaluate(()=>localStorage.getItem('pong-takeover-v1'))).toBe('installation sentinel');
 await page.reload();await expect(page.locator('#play')).toHaveText('Begin');await expect(page.locator('#opening-menu')).toContainText('Dev mode on');await page.locator('#play').click();await expect(page.locator('#sandbox-banner')).toBeHidden();
});
