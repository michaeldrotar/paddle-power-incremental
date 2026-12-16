import test from 'node:test';
import assert from 'node:assert/strict';
import {createCampaign as createFreshCampaign,startRound,tick,attributes,buy,cost,unlocked,finishRound,acknowledgeStory,revealed,blueprintNote,updateHeat,forecast,advanceBall,guide,guideWidth,controlTarget,takeoverCost,takeover,parseCampaign,progressStory,storyBeats} from '../src/rally/model.ts';
import {runSimulation,simStep,STEP} from '../src/rally/simulation.ts';
const createCampaign=(seed)=>{const s=createFreshCampaign(seed);s.intro.completed=true;return s;};
const acknowledge=s=>{while(s.storySeen<s.story)acknowledgeStory(s);};
test('camping a corner hands points to the partner',()=>{
 for(const corner of[20,550])for(const seed of[1,19,21413]){const s=createCampaign(seed);startRound(s);for(let i=0;i<90*60;i++){acknowledge(s);if(s.phase==='break')startRound(s);tick(s,STEP,s.returns===0?{director:true}:{target:corner});}assert.ok(s.enemyScore>s.playerScore);assert.equal(s.enemyScore,s.losses);}
});
test('by hand, the hit spot aims the return, Aim sight narrows its spread, and paddle motion curves it',()=>{
 const hit=(offset,{aim=0,target=285,seed=1}={})=>{const s=createCampaign(seed);s.levels.aim=aim;startRound(s);s.ball={x:51,y:285+offset,vx:-300,vy:0,spin:0,noise:0};tick(s,STEP,{target});assert.ok(s.ball.vx>0);return s.ball;};
 for(const[offset,sign]of[[30,1],[-30,-1]])assert.equal(Math.sign(hit(offset).vy),sign);
 const widest=aim=>Math.max(...[1,2,3,4,5,6,7,8].map(seed=>{const b=hit(0,{aim,seed});return Math.abs(b.vy/b.vx);}));
 assert.ok(widest(0)>.05&&widest(0)<=.22);assert.ok(widest(5)<=.016);
 assert.equal(hit(0).spin,0);assert.ok(hit(0,{target:400}).spin>0);assert.ok(hit(0,{target:170}).spin<0);
});
test('once shared, a partner offers nearby varied returns and holds the light near a resting paddle',()=>{
 for(const y of[60,285,510]){
  const landings=[];for(let seed=1;seed<=12;seed++){const s=createCampaign(seed);s.levels.automation=1;startRound(s);s.player.y=y;s.enemy.y=285;s.ball={x:949,y:285,vx:170,vy:0,spin:0,noise:0};tick(s,STEP,{target:y,automation:true});landings.push(forecast(s.ball).landing);}
  assert.ok(landings.every(v=>Math.abs(v-y)<75));assert.ok(new Set(landings.map(Math.round)).size>2);
 }
 const hot=createCampaign();hot.levels.automation=1;startRound(hot);hot.player.locked=true;hot.player.heat=100;hot.player.lockTime=.6;hot.ball={x:949,y:285,vx:170,vy:0,spin:0,noise:0};tick(hot,STEP,{target:500,automation:true});assert.ok(Math.abs(forecast(hot.ball).landing-hot.player.y)<1);
});
test('by hand only your touches pay; once shared either paddle’s does, and only you grow the partner',()=>{
 for(const shared of[false,true])for(const enemy of[false,true]){const s=createCampaign();if(shared)s.levels.automation=1;startRound(s);const before=attributes(s,false),partner=attributes(s,true);s.ball={x:enemy?949:51,y:285,vx:enemy?170:-170,vy:0,spin:0,noise:0};tick(s,STEP,{director:true});assert.equal(s.sharedReturns,1);assert.equal(s.capital>0,shared||!enemy);assert.ok(s.control>0);assert.ok(attributes(s,false).speed>before.speed);assert.deepEqual(attributes(s,true),partner);}
 const s=createCampaign();s.story=5;s.storySeen=5;s.capital=1000;s.levels.mateCooling=1;const partner=attributes(s,true);assert.equal(buy(s,'mateDrive'),true);assert.ok(attributes(s,true).speed>partner.speed);
});
test('heat comes from actual movement; stopping and stutter rests cool the drive',()=>{const s=createCampaign(),a=attributes(s,false);const still=structuredClone(s.player);for(let i=0;i<120;i++)updateHeat(still,0,STEP,a);assert.equal(still.heat,0);const continuous=structuredClone(still),stutter=structuredClone(still);updateHeat(continuous,220,1,a);updateHeat(stutter,110,.5,a);for(let i=0;i<30;i++)updateHeat(stutter,0,STEP,a);updateHeat(stutter,110,.5,a);assert.ok(continuous.heat>stutter.heat);});
test('heat boosts travel; overheat stops motion, then venting restarts it',()=>{const cold=createCampaign(),hot=createCampaign();for(const s of[cold,hot]){startRound(s);s.ball={x:500,y:285,vx:330,vy:0,spin:0,noise:0};}hot.player.heat=65;tick(cold,STEP,{target:500});tick(hot,STEP,{target:500});assert.ok(hot.player.y>cold.player.y);const a=attributes(hot,false);updateHeat(hot.player,1000,STEP,a);assert.equal(hot.player.locked,true);const before=hot.player.y;tick(hot,STEP,{target:500});assert.equal(hot.player.y,before);for(let i=0;i<600;i++)updateHeat(hot.player,0,STEP,a);assert.equal(hot.player.locked,false);});
test('overheated paddles on either side remain solid while their drives cannot move',()=>{for(const enemy of[false,true])for(const contact of[true,false]){const s=createCampaign();startRound(s);const p=enemy?s.enemy:s.player;p.heat=attributes(s,enemy).capacity;p.locked=true;p.lockTime=.6;const before=p.y;s.ball={x:enemy?949:51,y:contact?before:30,vx:enemy?700:-700,vy:0,spin:0,noise:0};tick(s,STEP,{target:500});assert.equal(p.y,before);assert.equal(p.locked,true);if(contact){assert.equal(s.phase,'rally');assert.equal(s.wins+s.losses,0);assert.equal(Math.sign(s.ball.vx),enemy?-1:1);}else{assert.equal(s.wins,enemy?1:0);assert.equal(s.losses,enemy?0:1);}}});
test('thermal upgrades lower heat per pixel, increase cooling and expand capacity independently',()=>{const s=createCampaign();s.story=3;s.storySeen=3;s.capital=1000;const a=attributes(s,false);assert.equal(buy(s,'recovery'),true);assert.ok(attributes(s,false).cooling>a.cooling);assert.equal(buy(s,'endurance'),true);assert.ok(attributes(s,false).heatPerPixel<a.heatPerPixel);assert.equal(buy(s,'capacity'),true);assert.ok(attributes(s,false).capacity>a.capacity);});
test('a missed opportunity reveals help while keeping previously gathered energy',()=>{const s=createCampaign();s.capital=24;assert.deepEqual(Object.keys(s.levels).filter(k=>unlocked(s,k)),[]);finishRound(s,false);assert.equal(s.story,1);assert.deepEqual(Object.keys(s.levels).filter(k=>unlocked(s,k)),['recovery','orbSpeed']);assert.equal(s.capital,24);assert.equal(buy(s,'recovery'),true);assert.equal(buy(s,'endurance'),false);const t=s.time;tick(s,STEP,{target:10});assert.equal(s.time,t);acknowledge(s);finishRound(s,false);finishRound(s,false);assert.equal(s.story,2);assert.equal(unlocked(s,'endurance'),true);});
test('parts are built outward from the part they wire to, and the next stage shows as a blueprint',()=>{const s=createCampaign();s.story=3;s.storySeen=3;s.capital=1e4;assert.equal(revealed(s,'endurance'),false);assert.equal(buy(s,'endurance'),false);assert.equal(buy(s,'recovery'),true);assert.equal(buy(s,'endurance'),true);assert.equal(revealed(s,'drive'),true);assert.equal(buy(s,'drive'),false);assert.equal(blueprintNote(s,'drive'),'Opens after 8 points and 5 upgrades.');});
test('by hand a point to you pays and a miss pays nothing; once shared, points pay nothing',()=>{
 for(const shared of[false,true])for(const enemy of[false,true]){const s=createCampaign();s.capital=100;s.control=2;if(shared)s.levels.automation=1;startRound(s);s.ball={x:enemy?949:51,y:30,vx:enemy?700:-700,vy:0,spin:0,noise:0};tick(s,STEP,{target:285,automation:shared});const scored=enemy&&!shared;assert.equal(s.phase,'break');assert.equal(s.control,2);assert.equal(s.capital>100,scored);assert.equal(s.lastResult.paid>0,scored);assert.equal(enemy?s.playerScore:s.enemyScore,1);}
});
test('bank forecasts require explicit upgrades; uncertainty narrows to exact landing',()=>{const s=createCampaign();s.levels.analysis=1;s.ball={x:900,y:300,vx:-400,vy:240,spin:0,noise:0};assert.equal(guide(s).landing,null);s.levels.bank1=1;assert.notEqual(guide(s).landing,null);s.ball.vy=480;assert.equal(guide(s).landing,null);s.levels.bank2=1;assert.notEqual(guide(s).landing,null);assert.ok(guideWidth(1)>guideWidth(4));assert.equal(guideWidth(6),0);assert.ok(cost(s,'bank2')>cost(s,'bank1')*5);});
test('the exact guide agrees with actual curved flight and does not mutate its seed',()=>{const s=createCampaign();s.levels.analysis=6;s.levels.bank2=1;s.ball={x:600,y:260,vx:-420,vy:170,spin:80,noise:.3};const before=structuredClone(s),g=guide(s);const b={...s.ball};while(b.x>50.0001)advanceBall(b,Math.min(STEP,(50-b.x)/b.vx));assert.ok(Math.abs(g.landing-b.y)<.01);assert.deepEqual(s,before);});
test('resonant returns strengthen the curve of a moving paddle; director mode does not give the partner better sensing',()=>{{const curve=attack=>{const s=createCampaign(18);startRound(s);s.levels.attack=attack;s.ball={x:51,y:285,vx:-330,vy:0,spin:0,noise:0};tick(s,STEP,{target:400});return s.ball.spin;};assert.ok(curve(4)>curve(0)&&curve(0)>0);}const a=createCampaign(),b=createCampaign();for(const s of[a,b]){startRound(s);s.levels.attack=8;s.ball={x:600,y:200,vx:500,vy:40,spin:0,noise:1};}tick(a,STEP,{director:true});tick(b,STEP,{target:285});assert.deepEqual(a.enemy,b.enemy);});
test('save migration preserves capital and training while introducing heat and story safely',()=>{const old={...createCampaign(),version:3,capital:456,losses:6,levels:{drive:4,analysis:10,endurance:3,recovery:2}};const loaded=parseCampaign(JSON.stringify(old));assert.equal(loaded.version,4);assert.equal(loaded.capital,456);assert.equal(loaded.levels.drive,4);assert.equal(loaded.levels.analysis,6);assert.equal(loaded.player.heat,0);assert.ok(loaded.story>=3);assert.deepEqual(parseCampaign('{bad'),createFreshCampaign());});
test('closing the owned circuit starts three balls and shared generation without PvP losses',()=>{const s=createCampaign();s.story=6;s.storySeen=6;s.takeovers=1;s.levels.automation=3;s.levels.recovery=12;s.levels.endurance=12;s.levels.capacity=6;s.levels.income=1;s.capital=10000;assert.equal(buy(s,'sync'),true);acknowledge(s);startRound(s);const before=s.capital;for(let i=0;i<1200;i++)tick(s,STEP,{automation:true});assert.equal(s.echoes.length,2);assert.ok(s.capital>before);assert.ok(s.syncEnergy>0);assert.ok(s.control>0);assert.equal(s.losses,0);});
test('takeovers retain training and spend actual capital',()=>{const s=createCampaign();s.capital=5000;s.levels.drive=4;assert.equal(takeover(s,'wall'),false);s.control=controlTarget(s);const before=s.capital,price=takeoverCost(s);assert.equal(takeover(s,'wall'),true);assert.equal(s.capital,before-price);assert.equal(s.levels.drive,4);});
test('rapid and watched simulation produce identical states, including story and heat',()=>{const options={hours:.03,seed:19,policy:'adaptive'};const rapid=runSimulation(options),live=createFreshCampaign(19);for(let i=0;i<Math.round(options.hours*3600/STEP);i++)simStep(live,'adaptive');assert.deepEqual(rapid.state,live);const copy=structuredClone(live);for(let i=0;i<120;i++){simStep(live,'adaptive');simStep(copy,'adaptive');}assert.deepEqual(copy,live);});
test('early guide bands contain the truth without giving away the exact center',()=>{const s=createCampaign();s.levels.analysis=1;s.ball={x:600,y:285,vx:-400,vy:0,spin:0,noise:1};const exact=forecast(s.ball).landing,rough=guide(s);assert.notEqual(rough.landing,exact);assert.ok(Math.abs(rough.landing-exact)<=rough.width);s.levels.analysis=6;assert.equal(guide(s).landing,exact);});
test('assistant training reduces unnecessary travel and adds thermal coasting',()=>{const a=createCampaign(),b=createCampaign();for(const s of[a,b]){s.story=6;s.storySeen=6;s.levels.analysis=6;s.levels.bank2=1;startRound(s);s.ball={x:500,y:300,vx:-400,vy:0,spin:0,noise:0};}a.levels.automation=1;b.levels.automation=2;tick(a,STEP,{automation:true});tick(b,STEP,{automation:true});assert.ok(a.player.heat>b.player.heat);const c=structuredClone(a),d=structuredClone(a);for(const s of[c,d]){s.player.y=100;s.player.heat=90;s.ball={x:500,y:300,vx:-400,vy:0,spin:0,noise:0};}c.levels.automation=4;d.levels.automation=5;tick(c,STEP,{automation:true});tick(d,STEP,{automation:true});assert.ok(d.player.heat<c.player.heat);});

test('a new light arrives within reach, and serve speed grows with shared experience up to the fastest an orb flies',()=>{
 for(const sharedReturns of[0,300]){const s=createCampaign(19);s.sharedReturns=sharedReturns;startRound(s);assert.ok(Math.abs(forecast(s.ball).landing-s.player.y)<20);assert.equal(Math.abs(s.ball.vx),sharedReturns===0?240:330);}
 const fast=createCampaign(19);fast.levels.orbSpeed=80;startRound(fast);assert.equal(Math.abs(fast.ball.vx),2600);
});

test('bought lights appear on the court, and by hand only the ones you send the orb through pay',()=>{
 const s=createCampaign();startRound(s);tick(s,STEP);assert.deepEqual(s.targets,[]);
 s.levels.glimmer=1;for(let i=0;i<70;i++)tick(s,STEP);assert.equal(s.targets.length,1);assert.equal(s.targets[0].wait,0);
 const through=vx=>{const t=structuredClone(s);t.targets[0]={...t.targets[0],x:500,y:300};t.ball={x:500-vx/60,y:300,vx,vy:0,spin:0,noise:0};const before=t.capital;tick(t,STEP);assert.ok(t.targets[0].wait>0);return t.capital-before;};
 assert.ok(through(600)>0);assert.equal(through(-600),0);
});
test('each light changes the orb in its own way',()=>{
 const through=(kind,setup=()=>{})=>{const s=createCampaign();startRound(s);s.levels[kind]=1;s.targets=[{kind,x:500,y:300,wait:0,hit:-99}];s.ball={x:490,y:300,vx:600,vy:0,spin:0,noise:0};setup(s);tick(s,STEP);return s;};
 assert.ok(through('frost',s=>s.player.heat=80).player.heat<60);
 assert.ok(through('gust').ball.vx>700);assert.ok(through('drift').ball.vx<500);
 assert.ok(through('mirror').ball.vx<0);
 assert.ok(through('eddy',s=>s.enemy.y=200).ball.spin>0);
 const split=through('prism');assert.equal(split.echoes.length,1);assert.equal(split.echoes[0].vx,split.ball.vx);
});
test('split orbs play the same: each scores its own point and slips away, and the volley ends with the last one',()=>{
 const s=createCampaign();startRound(s);s.enemy.y=500;s.player.y=500;
 s.ball={x:945,y:60,vx:600,vy:0,spin:0,noise:0};s.echoes=[{x:55,y:60,vx:-600,vy:0,spin:0,noise:0},{x:500,y:285,vx:300,vy:0,spin:0,noise:0}];
 tick(s,STEP);assert.equal(s.phase,'rally');assert.equal(s.wins,1);assert.equal(s.losses,1);assert.ok(s.capital>0);assert.equal(s.slips.length,2);assert.ok(s.ball.x>500&&s.ball.x<510);assert.deepEqual(s.echoes,[]);
 Object.assign(s.ball,{x:945,y:60,vx:600,vy:0});tick(s,STEP);assert.equal(s.phase,'break');assert.equal(s.wins,2);
 // The closed circuit lets extra orbs slip away but keeps its three in play.
 const c=createCampaign();c.synchronized=true;startRound(c);c.player.y=c.enemy.y=500;c.echoes.push({x:945,y:60,vx:600,vy:0,spin:0,noise:0});
 tick(c,STEP);assert.equal(c.echoes.length,2);Object.assign(c.echoes[0],{x:945,y:60,vx:600,vy:0});tick(c,STEP);assert.equal(c.echoes.length,2);assert.equal(c.slips.length,1);assert.equal(c.phase,'rally');
});
test('assistant’s aim sends a shared return through a light that still lands within the partner’s reach',()=>{
 const s=createCampaign();s.levels.automation=1;s.levels.aimAssist=4;s.levels.glimmer=1;startRound(s);s.player.y=285;s.enemy.y=300;
 s.targets=[{kind:'glimmer',x:500,y:300,wait:0,hit:-99}];s.ball={x:51,y:285,vx:-300,vy:0,spin:0,noise:0};
 tick(s,STEP,{automation:true});assert.ok(Math.abs(s.ball.vy/s.ball.vx-15/450)<1e-9);assert.equal(s.ball.spin,0);
});
test('assistant banks through Glimmer when the direct route would leave the partner behind', () => {
    const s = createCampaign();
    s.story = s.storySeen = 6;
    Object.assign(s.levels, { automation: 1, aimAssist: 1, glimmer: 1 });
    startRound(s);
    s.enemy.y = 348;
    const glimmer = { kind: 'glimmer', x: 650, y: 150, wait: 0, hit: -99 };
    s.targets = [glimmer];
    s.ball = { x: 51, y: 285, vx: -300, vy: 0, spin: 0, noise: 0 };

    tick(s, STEP, { automation: true });
    const route = forecast(s.ball, true);
    assert.equal(route.bounces, 1);
    assert.ok(Math.abs(route.landing - s.enemy.y) < 5);
    const returnEnergy = s.earned;
    while (s.ball.x < glimmer.x && s.phase === 'rally') tick(s, STEP, { automation: true });
    assert.ok(glimmer.hit > 0);
    assert.ok(s.earned > returnEnergy);
});
test('only a new phase of play tells a story; progress between phases unlocks silently',()=>{
 const s=createCampaign();finishRound(s,false);assert.equal(s.storySeen,0);acknowledgeStory(s);
 for(let i=0;i<8;i++)finishRound(s,i%2===0);assert.ok(s.story>=3);assert.equal(s.storySeen,s.story);
 s.levels.analysis=2;s.purchases=12;s.levels.automation=1;progressStory(s);assert.equal(s.storySeen,s.story-1);assert.equal(storyBeats[s.storySeen].title,'Let the rhythm carry you.');
});
