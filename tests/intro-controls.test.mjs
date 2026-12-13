import test from 'node:test';
import assert from 'node:assert/strict';
import {PaddleControls} from '../src/rally/controls.ts';
import {createCampaign,startRound,tick,parseCampaign,acknowledgeStory,cost} from '../src/rally/model.ts';
import {introLight,introCharge,introSpeed,introBallVisibility,introPartnerVisibility,introNarrationOpacity,hitLines,INTRO_RETURNS,FIRST_LIGHT_LINE,APPROACH_LINE,HANDOFF_LINE} from '../src/rally/intro.ts';
const STEP=1/60;
const run=(s,seconds,input)=>{for(let i=0;i<seconds*60;i++)tick(s,STEP,input);};
test('keyboard release holds current position despite an old cursor target',()=>{const c=new PaddleControls();c.pointer(510,0,0,true);c.keyDown('w');assert.ok(c.target(320,STEP)<320);c.keyUp('w');assert.equal(c.target(300,STEP),300);assert.equal(c.pointer(510,0,0),false);assert.equal(c.target(300,STEP),300);});
test('new volleys and menus rebase input without switching keyboard back to the mouse',()=>{const c=new PaddleControls();c.pointer(510,0,0,true);c.keyDown('s');c.keyUp('s');c.rebase(285);assert.equal(c.mode,'keyboard');assert.equal(c.target(285,STEP),285);c.suspend(350);assert.equal(c.target(350,STEP),350);});
test('deliberate pointer movement and touch can take over, while jitter and held keys cannot',()=>{const c=new PaddleControls();c.keyDown('w');assert.equal(c.pointer(510,30,0),false);c.keyUp('w');assert.equal(c.pointer(510,1,1),false);assert.equal(c.pointer(510,12,0),true);assert.equal(c.target(285,STEP),510);c.keyDown('s');c.keyUp('s');assert.equal(c.pointer(180,0,0,true),true);assert.equal(c.target(285,STEP),180);});
const until=(s,condition,input={director:true},limit=600)=>{for(let i=0;i<limit*60&&!condition();i++)tick(s,STEP,input);assert.ok(condition(),'The expected awakening beat was not reached');};
test('awareness precedes the approaching light, and first contact grants only a tiny movement',()=>{
 const s=createCampaign();startRound(s);const y=s.player.y;
 assert.equal(s.intro.narration,FIRST_LIGHT_LINE);run(s,7.5,{target:500});assert.equal(introNarrationOpacity(s),0);run(s,2.5,{target:500});assert.equal(s.intro.narration,APPROACH_LINE);assert.equal(s.player.y,y);
 until(s,()=>s.intro.hits===1,{target:500});assert.equal(s.player.y,y);assert.ok(s.time>15);assert.equal(s.intro.narration,hitLines[0]);assert.equal(s.player.heat,0);
 assert.equal(introSpeed(s),7);run(s,1,{target:500});assert.ok(s.player.y>y&&s.player.y<=y+7.1);
});
test('misses vary the story, retain gathered energy and lead to a recovery beat',()=>{
 const s=createCampaign();startRound(s);until(s,()=>s.intro.hits===1);run(s,40,{target:285});assert.ok(s.intro.misses>=2);assert.equal(s.intro.hits,1);
 const capital=s.capital,first=s.intro.narration,misses=s.intro.misses;until(s,()=>s.intro.misses>misses,{target:285});assert.notEqual(s.intro.narration,first);assert.equal(s.capital,capital);
 assert.equal(s.losses,0);assert.equal(s.story,0);until(s,()=>s.intro.hits===2);assert.ok(s.intro.narration.startsWith('You found it again. '));assert.ok(s.capital>capital);
});
test('the second shot asks for a small reachable movement instead of returning to a stationary paddle',()=>{
 const s=createCampaign();startRound(s);until(s,()=>s.intro.hits===1);const y=s.player.y;run(s,35,{target:y});assert.equal(s.intro.hits,1);assert.ok(s.intro.misses>0);assert.ok(Math.abs(s.intro.landing-y)>43&&Math.abs(s.intro.landing-y)<60);
});
test('reliable contacts build a distinct story over a few minutes and carry the same ball into shared play',()=>{
 const replay=createCampaign();startRound(replay);const lines=[];let hits=0,capital=0,charge=0,speed=0;
 for(let i=0;i<600*60&&!replay.intro.completed;i++){
  tick(replay,STEP,{director:true});if(replay.intro.hits===hits)continue;
  hits=replay.intro.hits;lines.push(replay.intro.narration);assert.ok(replay.capital>capital);assert.ok(introCharge(replay)>charge);assert.ok(introSpeed(replay)>speed);
  capital=replay.capital;charge=introCharge(replay);speed=introSpeed(replay);
  if(hits===INTRO_RETURNS){assert.equal(replay.intro.completed,false);assert.equal(replay.ball.x,50);}
 }
 const s=replay;assert.equal(s.intro.completed,true);assert.equal(lines.length,INTRO_RETURNS);assert.equal(new Set(lines).size,INTRO_RETURNS);assert.ok(s.time>120&&s.time<240);assert.equal(s.intro.hits,INTRO_RETURNS);assert.equal(s.losses,0);assert.equal(s.story,0);
 assert.equal(s.ball.x,950);assert.ok(s.ball.vx>0);assert.ok(introLight(s)>.99);assert.ok(s.intro.handoff>0&&s.intro.handoff<1);assert.equal(s.intro.narration,HANDOFF_LINE);
 const ball=s.ball,y=s.player.y;tick(s,STEP,{target:y});assert.equal(s.ball,ball);assert.ok(ball.vx<0);assert.equal(s.player.y,y);assert.equal(s.round,1);
});
test('the entire ball route is visible before the partner can emerge',()=>{
 const s=createCampaign();s.intro.wait=0;
 for(let light=0;light<=1;light+=.01){s.intro.illumination=light;if(introPartnerVisibility(s)>0)for(let x=50;x<=950;x+=25)assert.equal(introBallVisibility(s,x),1);}
 s.intro.hits=1;s.intro.illumination=1/INTRO_RETURNS;assert.equal(introBallVisibility(s,850),0);assert.equal(introBallVisibility(s,50),1);
});
test('progress and completed careers migrate without erasing charge or replaying the awakening',()=>{
 const s=createCampaign();s.intro.hits=4;s.intro.elapsed=70;s.player.y=350;s.capital=8;s.sharedReturns=7;
 const restored=parseCampaign(JSON.stringify(s));assert.equal(restored.intro.hits,4);assert.equal(restored.sharedReturns,7);assert.equal(restored.player.y,350);assert.equal(restored.capital,8);
 const old={...s,losses:8};delete old.intro;const established=parseCampaign(JSON.stringify(old));assert.equal(established.intro.completed,true);assert.equal(established.intro.narration,'');assert.equal(established.intro.handoff,1);
 const legacy=structuredClone(s);delete legacy.intro.illumination;assert.equal(parseCampaign(JSON.stringify(legacy)).intro.illumination,4/INTRO_RETURNS);
 s.intro.completed=true;s.intro.hits=10;assert.equal(parseCampaign(JSON.stringify(s)).intro.completed,true);
});
test('heat develops late, while a venting paddle still reflects contact',()=>{
 const s=createCampaign();startRound(s);s.intro.hits=8;s.intro.wait=0;s.ball={x:51,y:285,vx:-130,vy:0,spin:0,noise:0};s.player.heat=100;s.player.locked=true;s.player.lockTime=.6;
 tick(s,STEP,{target:500});assert.equal(s.player.y,285);assert.equal(s.player.locked,true);assert.equal(s.intro.hits,9);assert.ok(s.ball.vx>0);assert.ok(s.intro.narration.includes('Stay here'));
 const moving=createCampaign();startRound(moving);moving.intro.hits=10;moving.intro.wait=100;
 for(let i=0;i<30*60&&!moving.player.locked;i++)tick(moving,STEP,{target:Math.floor(i/180)%2?60:510});assert.ok(moving.player.trips>0);
});
test('the handoff keeps accumulated heat and position',()=>{
 const s=createCampaign();startRound(s);s.intro.hits=INTRO_RETURNS;s.intro.wait=0;s.intro.illumination=.99;s.intro.handoff=.5;s.player.y=350;s.player.heat=70;s.ball={x:949,y:350,vx:160,vy:0,spin:0,noise:0};
 tick(s,STEP,{target:350});assert.equal(s.intro.completed,true);assert.equal(s.player.y,350);assert.ok(s.player.heat>69&&s.player.heat<70);tick(s,STEP,{target:350});assert.ok(s.player.heat>68);assert.equal(s.round,1);
});
test('the awakening leaves enough for the first upgrade, not a stockpile',()=>{
 const s=createCampaign();startRound(s);until(s,()=>{while(s.storySeen<s.story)acknowledgeStory(s);return s.story>=1;});
 assert.ok(s.capital>=cost(s,'recovery')&&s.capital<cost(s,'recovery')*5);
});
