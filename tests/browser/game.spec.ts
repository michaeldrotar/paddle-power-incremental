import { test, expect } from '@playwright/test';
test('manual rally, automation, engineering, orbit, prestige and reset',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');await page.getByRole('button',{name:'START THE RALLY'}).click();
 await expect(page.locator('#game')).toBeVisible();await page.keyboard.press('Space');await expect(page.locator('#pause')).toHaveText('▶ Resume');await page.keyboard.press('Space');await expect(page.locator('#pause')).toHaveText('Ⅱ Pause');
 await page.getByRole('button',{name:'Rally +120e'}).click();await page.locator('[data-buy="auto"]').click();await expect(page.locator('#mode-label')).toContainText('AUTONOMOUS');
 await page.getByRole('button',{name:'Power plant',exact:true}).click();await expect(page.locator('#engineer')).toBeVisible();await page.locator('[data-slot="0"]').click();await expect(page.locator('[data-slot="0"]')).toContainText('accelerator');
 await page.locator('#risk').fill('2');await expect(page.locator('#risk-label')).toContainText('Volatile');
 await page.getByRole('button',{name:'Orbit',exact:true}).click();await expect(page.locator('#arena-title')).toHaveText('ORBITAL MONOPOLY');await page.locator('#prestige-button').click();await expect(page.locator('#mode-label')).toContainText('GRAVITY');await expect(page.locator('#arena-title')).toHaveText('PUBLIC COURT');
 await page.reload();await expect(page.locator('#mode-label')).toContainText('GRAVITY');
 await page.getByRole('button',{name:'Reset save',exact:true}).click();await page.getByRole('button',{name:'Reset everything'}).click();await expect(page.locator('#energy')).toHaveText('0');await expect(page.locator('#start')).toBeVisible();
 expect(errors).toEqual([]);
});
test('enclosed rallies generate income and layout fits mobile',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Power plant',exact:true}).click();
 await expect.poll(async()=>Number((await page.locator('#energy').textContent())?.replaceAll(',','')),{timeout:10000}).toBeGreaterThan(4000);
 await page.setViewportSize({width:390,height:844});await expect(page.locator('#game')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.screenshot({path:'test-results/mobile.png',fullPage:true});
 await page.setViewportSize({width:1440,height:1050});await page.screenshot({path:'test-results/installation.png',fullPage:true});
});

test('network expansion, controller, pulse and physics choice survive reload',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');await page.getByRole('button',{name:'Power plant',exact:true}).click();
 await page.locator('[data-buy="servo"]').click();await expect(page.locator('#automation-readout')).toContainText('Controller 1/2');
 await page.locator('#pulse').click();await expect(page.locator('#pulse')).toBeDisabled();await expect(page.locator('#announcement')).toContainText('RALLY PULSE');await page.locator('#restart').click();await expect(page.locator('#pulse')).toBeDisabled();
 await page.locator('#build-annex').click();await expect(page.locator('#annex-0')).toBeVisible();await page.locator('[data-build="0"]').click();await expect(page.locator('#network-summary')).toContainText('battery dividend +20%');
 await page.reload();await expect(page.locator('[data-build="0"]')).toContainText('Surge');await expect(page.locator('#automation-readout')).toContainText('Controller 1/2');
 await page.getByRole('button',{name:'Full grid',exact:true}).click();await expect(page.locator('#annex-1')).toBeVisible();await expect(page.locator('#network-summary')).toContainText('3/3 courts');
 await page.locator('#manual').click();await expect(page.locator('#manual')).toHaveText('Return to automation');await page.keyboard.press('e');
 await page.screenshot({path:'test-results/network.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:'test-results/network-mobile.png',fullPage:true});await page.setViewportSize({width:1440,height:1000});
 await page.getByRole('button',{name:'Orbit',exact:true}).click();await page.locator('#doctrine').selectOption('elastic');await page.locator('#prestige-button').click();await expect(page.locator('#mode-label')).toContainText('ELASTIC');await expect(page.locator('#network')).toBeHidden();
 await page.reload();await expect(page.locator('#mode-label')).toContainText('ELASTIC');expect(errors).toEqual([]);
});
