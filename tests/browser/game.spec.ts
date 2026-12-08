import { test, expect, type Page } from '@playwright/test';
const shortcut=async(page:Page,name:string)=>{await page.locator(await page.locator('#app[data-started]').count()?'#pause':'#title-menu').click();await page.getByRole('button',{name,exact:true}).click();};
const fitsScreen=(page:Page)=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight);
test('manual rally, automation, engineering, orbit, prestige and reset',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/?mode=installation');await page.getByRole('button',{name:'START THE RALLY'}).click();
 await expect(page.locator('#game')).toBeVisible();await page.keyboard.press('Space');await expect(page.locator('#menu')).toBeVisible();await page.keyboard.press('Space');await expect(page.locator('#menu')).toBeHidden();
 await shortcut(page,'Rally +120e');await page.locator('[data-buy="auto"]').click();await expect(page.locator('#mode-label')).toContainText('AUTONOMOUS');
 await shortcut(page,'Power plant');await page.locator('[data-tab="plant"]').click();await expect(page.locator('#engineer')).toBeVisible();await page.locator('[data-slot="0"]').click();await expect(page.locator('[data-slot="0"]')).toContainText('accelerator');
 await page.locator('[data-risk="2"]').click();await expect(page.locator('#risk-label')).toContainText('Volatile');
 await shortcut(page,'Orbit');await expect(page.locator('#arena-title')).toHaveText('ORBITAL MONOPOLY');await page.locator('[data-tab="shop"]').click();await page.locator('#prestige-button').click();await expect(page.locator('#mode-label')).toContainText('GRAVITY');await expect(page.locator('#arena-title')).toHaveText('PUBLIC COURT');
 await page.reload();await expect(page.locator('#mode-label')).toContainText('GRAVITY');
 await page.locator('#title-menu').click();await page.getByRole('button',{name:'Reset save',exact:true}).click();await page.getByRole('button',{name:'Reset everything'}).click();await expect(page.locator('#energy')).toHaveText('0');await expect(page.locator('#start')).toBeVisible();
 expect(errors).toEqual([]);
});
test('enclosed rallies generate income and phones get an upright court with a bottom sheet',async({page})=>{
 await page.goto('/?mode=installation');await shortcut(page,'Power plant');
 await expect.poll(async()=>Number((await page.locator('#energy').textContent())?.replaceAll(',','')),{timeout:10000}).toBeGreaterThan(4000);
 await page.setViewportSize({width:390,height:844});await expect(page.locator('#game')).toBeVisible();expect(await fitsScreen(page)).toBe(true);
 await expect.poll(()=>page.locator('#game').evaluate(c=>c.clientHeight>c.clientWidth)).toBe(true);
 await expect(page.locator('#panel')).toBeHidden();await page.locator('[data-tab="shop"]').click();await expect(page.locator('#panel')).toBeVisible();
 await page.screenshot({path:'test-results/mobile.png'});
 await page.setViewportSize({width:1440,height:1050});await expect.poll(()=>page.locator('#game').evaluate(c=>c.clientWidth>c.clientHeight)).toBe(true);await page.screenshot({path:'test-results/installation.png'});
});

test('network expansion, controller, pulse and physics choice survive reload',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/?mode=installation');await shortcut(page,'Power plant');
 await page.locator('[data-buy="servo"]').click();await expect(page.locator('#controller-level')).toHaveText('1/2');
 await page.locator('#pulse').click();await expect(page.locator('#pulse')).toBeDisabled();await expect(page.locator('#announcement')).toContainText('RALLY PULSE');await page.locator('#pause').click();await page.locator('#restart').click();await expect(page.locator('#pulse')).toBeDisabled();
 await page.locator('[data-tab="grid"]').click();await page.locator('#build-annex').click();await expect(page.locator('#annex-0')).toBeVisible();await page.locator('[data-build="0"][data-value="surge"]').click();await expect(page.locator('#network-summary')).toContainText('battery dividend +20%');
 await page.reload();await expect(page.locator('[data-build="0"][data-value="surge"]')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#controller-level')).toHaveText('1/2');
 await shortcut(page,'Full grid');await page.locator('[data-tab="grid"]').click();await expect(page.locator('#annex-1')).toBeVisible();await expect(page.locator('#network-summary')).toContainText('3/3 courts');
 await page.locator('#manual').click();await expect(page.locator('#manual')).toHaveText('Back to autopilot');await page.keyboard.press('e');
 await page.screenshot({path:'test-results/network.png'});
 await page.setViewportSize({width:390,height:844});expect(await fitsScreen(page)).toBe(true);await page.screenshot({path:'test-results/network-mobile.png'});await page.setViewportSize({width:1440,height:1000});
 await shortcut(page,'Orbit');await page.locator('[data-tab="shop"]').click();await page.locator('[data-doctrine="elastic"]').click();await page.locator('#prestige-button').click();await expect(page.locator('#mode-label')).toContainText('ELASTIC');await expect(page.locator('#network')).toBeHidden();
 await page.reload();await expect(page.locator('#mode-label')).toContainText('ELASTIC');expect(errors).toEqual([]);
});
