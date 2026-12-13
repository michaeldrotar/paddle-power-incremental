import type {Campaign,Input} from './model.ts';
import {moveHeatedPaddle,updateHeat,type ThermalStats} from './thermal.ts';
export interface Introduction {
 completed:boolean;hits:number;misses:number;elapsed:number;wait:number;landing:number;flash:number;
 illumination:number;handoff:number;narration:string;narrationAge:number;missesAtHit:number;narratedTrip:number;
}
export const hitLines=[
 'Warmth. You can move. Just a little.',
 'You sent something back.',
 'And it returned to you.',
 'Something is keeping the light alive.',
 'There is room around you.',
 'You are beginning to feel its edges.',
 'The warmth follows when you move.',
 'Now you can follow the light all the way.',
 'There. At the other end.',
 'Another presence. Waiting for your return.',
 'It has been reaching for you.',
 'Keep the light between you.'
];
export const INTRO_RETURNS=hitLines.length;
/** The contact that introduces warmth: movement heat builds from here. */
export const WARMTH_HIT=7;
export const FIRST_LIGHT_LINE='A flicker of awareness. Almost nothing.';
export const APPROACH_LINE='Something is moving towards you.';
/** The first flicker fades well before this, leaving a dark pause; then the light sets off and the approach is named. */
export const APPROACH_AT=10;
export const HANDOFF_LINE='It returns the light. You know what to do.';
const missLines=[
 ['The light slipped past. It will return.','Not quite. You still have what it gave you.','A quiet moment. Then another chance.'],
 ['You reached. Not quite far enough.','The light is gone. The warmth is not.','There is time to find it again.'],
 ['The room stays. Nothing you earned is lost.','Pause. Let the warmth settle.','You are learning the distance.'],
 ['It waits, then sends another light.','A missed touch. Another chance to grow.','You are still finding each other.']
];
export const createIntro=():Introduction=>({completed:false,hits:0,misses:0,elapsed:0,wait:APPROACH_AT,landing:285,flash:0,illumination:0,handoff:0,narration:FIRST_LIGHT_LINE,narrationAge:0,missesAtHit:0,narratedTrip:0});
export const introCharge=(s:Campaign)=>Math.min(1,s.intro.hits/INTRO_RETURNS);
const chargedSpeed=(hits:number)=>7*Math.pow(1.29,Math.max(0,Math.min(INTRO_RETURNS,hits)-1));
export const introSpeed=(s:Campaign)=>s.intro.hits===0?0:chargedSpeed(s.intro.hits)+(150-chargedSpeed(INTRO_RETURNS))*s.intro.handoff;
export const introLight=(s:Campaign)=>s.intro.completed?Math.max(s.intro.illumination,s.intro.hits<INTRO_RETURNS?1:0):s.intro.illumination;
export const introDriveFactor=(s:Campaign)=>s.intro.hits>=INTRO_RETURNS?introSpeed(s)/150:1;
export const introPartnerVisibility=(s:Campaign)=>Math.max(0,Math.min(1,(introLight(s)-.7)/.18));
export function introBallVisibility(s:Campaign,x:number){
 if(s.intro.completed)return 1;
 if(s.intro.wait>0)return 0;
 const reach=180+introLight(s)*1200;
 const amount=Math.max(0,Math.min(1,(reach+150-Math.abs(x-50))/150));
 return s.intro.hits===0?Math.max(.12,amount):amount;
}
export function introNarrationOpacity(s:Campaign){const t=s.intro,life=t.narration===FIRST_LIGHT_LINE?7:11;return Math.max(0,Math.min(1,t.narrationAge/1.5,(life-t.narrationAge)/2.5));}
function speak(s:Campaign,text:string){s.intro.narration=text;s.intro.narrationAge=0;}
export function advanceIntroPresentation(s:Campaign,dt:number){
 const t=s.intro;t.flash=Math.max(0,t.flash-dt*.7);t.narrationAge+=dt;
 t.illumination+=(introCharge(s)-t.illumination)*(1-Math.exp(-dt*.65));
 if(t.hits>=INTRO_RETURNS)t.handoff=Math.min(1,t.handoff+dt/18);
}
export function beginIntro(s:Campaign){s.phase='rally';s.round=0;s.returns=0;s.echoes=[];s.intro.wait=s.intro.elapsed<APPROACH_AT?APPROACH_AT-s.intro.elapsed:2;s.ball={x:850,y:s.intro.landing,vx:0,vy:0,spin:0,noise:0};}
const ballSpeed=(hits:number)=>90+hits*9;
export function tickIntro(s:Campaign,dt:number,input:Input,credit:(n:number)=>void,thermal:ThermalStats){
 const t=s.intro;t.elapsed+=dt;s.time+=dt;s.roundTime+=dt;
 if(t.hits===0&&t.elapsed>=APPROACH_AT&&t.narration===FIRST_LIGHT_LINE)speak(s,APPROACH_LINE);
 const target=input.director?t.landing:input.target??s.player.y;
 const heatFactor=Math.max(0,Math.min(1,(t.hits-WARMTH_HIT+1)/5));
 const stats={...thermal,heatPerPixel:thermal.heatPerPixel*heatFactor};
 moveHeatedPaddle(s.player,target,introSpeed(s),dt,stats,76);
 if(s.player.trips>t.narratedTrip){speak(s,'So much warmth. Rest; you can still return the light.');t.narratedTrip=s.player.trips;}
 if(s.phase==='break'){beginIntro(s);return;}
 if(t.wait>0){t.wait=Math.max(0,t.wait-dt);if(t.wait===0){if(t.hits===0)t.landing=s.player.y;s.ball={x:850,y:t.landing,vx:-ballSpeed(t.hits),vy:0,spin:0,noise:0};}return;}
 const b=s.ball;b.x+=b.vx*dt;b.y+=b.vy*dt;
 if(b.vx>0){
  s.enemy.y+=Math.max(-450*dt,Math.min(450*dt,b.y-s.enemy.y));
  if(b.x>=950){
   b.x=950;
   if(t.hits>=INTRO_RETURNS){
    t.completed=true;s.round=1;s.returns=0;s.roundTime=0;s.enemy.y=b.y;
    s.strategyCounts[s.enemyStyle]++;
    speak(s,HANDOFF_LINE);
    return;
   }
   const offsets=[0,48,-52,58,-64,72,-80,90,-100,112,-126,142];
   t.landing=Math.max(85,Math.min(485,t.landing+offsets[t.hits]));
   b.vx=-ballSpeed(t.hits);b.vy=(t.landing-b.y)/900*Math.abs(b.vx);
   s.sharedReturns++;credit(1);
  }
  return;
 }
 if(b.x>50)return;
 // A resting or overheated paddle still reflects a ball that reaches it.
 if(Math.abs(b.y-s.player.y)<=43){
  b.x=50;t.hits++;s.sharedReturns++;s.returns=t.hits;t.flash=1;
  credit(1);
  const recovered=t.misses>t.missesAtHit;
  const line=(recovered?'You found it again. ':'')+hitLines[Math.min(INTRO_RETURNS-1,t.hits-1)];
  t.missesAtHit=t.misses;
  if(t.hits>=WARMTH_HIT){s.player.heat+=Math.min(10,(t.hits-WARMTH_HIT+1)*1.2);updateHeat(s.player,0,0,stats);}
  speak(s,line+(s.player.locked?' Stay here while the warmth settles.':''));t.narratedTrip=s.player.trips;
  b.vx=ballSpeed(t.hits);b.vy=0;
 }else{
  t.misses++;t.wait=5;s.ball.vx=0;s.ball.x=-20;
  const chapter=t.hits===0?0:t.hits<5?1:t.hits<9?2:3;
  const lines=missLines[chapter];
  speak(s,s.player.locked?'Too much warmth to follow. Rest. It will send the light again.':lines[(t.misses-1)%lines.length]);
 }
}
