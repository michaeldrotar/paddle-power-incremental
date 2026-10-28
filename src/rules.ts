export type Stage = 0 | 1 | 2;
export type Module = 'battery' | 'accelerator' | 'splitter' | 'cooler';
export type Upgrade = 'size' | 'spin' | 'balls' | 'auto' | 'ownership' | 'servo' | 'orbit';
export type Doctrine = 'gravity' | 'elastic';
export type Build = 'steady' | 'surge';
export interface Save { energy: number; total: number; stage: Stage; levels: Record<Upgrade, number>; modules: Module[]; risk: number; prestige: number; modifier: boolean; doctrine: Doctrine; annexes: Build[]; }
export const initial = (): Save => ({energy:0,total:0,stage:0,levels:{size:0,spin:0,balls:0,auto:0,ownership:0,servo:0,orbit:0},modules:['battery','accelerator','splitter'],risk:0,prestige:0,modifier:false,doctrine:'gravity',annexes:[]});
export const upgrades: Record<Upgrade,{name:string;cost:number;max:number;description:string}> = {
 size:{name:'Longer paddle',cost:18,max:3,description:'+24 px reach. Improve manual and machine returns.'},
 spin:{name:'Spin drive',cost:32,max:2,description:'Paddle motion bends shots and adds yield.'},
 balls:{name:'Multiball',cost:64,max:3,description:'Add one permanent ball. More work for your controller.'},
 auto:{name:'Hire the machine',cost:85,max:1,description:'Automate tracking. Rally pulse unlocks for active intervention.'},
 ownership:{name:'Hostile takeover',cost:240,max:1,description:'Enclose both ends. Safety rails rescue missed balls for reduced pay.'},
 servo:{name:'Predictive controller',cost:180,max:2,description:'Predict wall bounces; faster paddles. Level 2 aims through modules.'},
 orbit:{name:'Orbital acquisition',cost:24000,max:1,description:'Requires two annexes. Send the flagship court into orbit.'}
};
export const cost = (s:Save,key:Upgrade) => Math.round(upgrades[key].cost * 1.8 ** s.levels[key]);
export function available(s:Save,key:Upgrade) { return s.levels[key] < upgrades[key].max && (key !== 'ownership' || s.levels.auto > 0) && (key !== 'servo' || s.levels.auto > 0) && (key !== 'orbit' || s.stage === 1 && s.annexes.length===2); }
export function buy(s:Save,key:Upgrade):boolean { if(!available(s,key) || s.energy < cost(s,key)) return false; s.energy-=cost(s,key); s.levels[key]++; if(key==='ownership')s.stage=1;if(key==='orbit')s.stage=2;return true; }
export function reward(speed:number,risk:number,spin:number,stage:Stage):number {return Math.round((3+speed/120)*(1+risk*.8)*(1+spin*.25)*(stage===2?2:1));}
export function credit(s:Save,n:number) {if(Number.isFinite(n)&&n>0){s.energy+=n;s.total+=n;}}
export const annexCost=(s:Save)=>[2400,6500][s.annexes.length]??Infinity;
export function buyAnnex(s:Save){if(s.stage===0||s.energy<annexCost(s))return false;s.energy-=annexCost(s);s.annexes.push('steady');return true;}
export const builds:Record<Build,{modules:Module[];risk:number;description:string}>={steady:{modules:['battery','battery','cooler'],risk:0,description:'Two batteries + cooler. Feeds cooling to flagship.'},surge:{modules:['accelerator','splitter','battery'],risk:2,description:'Fast split rallies. +20% flagship battery yield.'}};
export function prestige(s:Save,doctrine:Doctrine='gravity'):Save | null {if(s.stage!==2 || s.energy<12000)return null; const n=initial();n.prestige=s.prestige+1;n.modifier=true;n.doctrine=doctrine;return n;}
export function jump(s:Save,stage:Stage) {s.stage=stage;s.energy=stage===0?120:stage===1?4000:14000;s.levels.auto=stage>0?1:0;s.levels.ownership=stage>0?1:0;s.levels.orbit=stage===2?1:0;s.levels.balls=stage>0?1:0;s.annexes=stage===2?['steady','surge']:[];}
export function nextObjective(s:Save):string {if(!s.levels.auto)return 'Return balls → hire the machine for 85 e. Paddle size helps; automation unlocks Rally pulse.';if(!s.levels.ownership)return 'Acquire both sides for 240 e. While saving, use Rally pulse to line up fast, profitable shots.';if(!s.levels.servo)return 'Upgrade the predictive controller for 180 e. Rail rescues pay only 1 e; accurate paddle returns pay fully.';if(s.annexes.length<2)return `Build annex ${s.annexes.length+1} for ${annexCost(s)} e. Choose cooling support or a surge battery dividend.`;if(s.stage<2)return 'Your three-court grid is live. Tune its builds, then acquire the orbital flagship for 24,000 e.';return 'Earn 12,000 e to reincorporate. Choose gravity-powered batteries or elastic walls and faster rally pulses.';}
export function parseSave(raw:string|null):Save {try {const v=JSON.parse(raw||'null');if(!v||![0,1,2].includes(v.stage))return initial(); const s=initial(); for(const key of ['energy','total','risk','prestige'] as const)if(Number.isFinite(v[key]))s[key]=Math.max(0,v[key]);s.risk=Math.min(2,Math.round(s.risk));s.prestige=Math.floor(s.prestige);s.stage=v.stage;s.modifier=!!v.modifier;s.doctrine=v.doctrine==='elastic'?'elastic':'gravity';for(const k of Object.keys(upgrades) as Upgrade[])s.levels[k]=Math.max(0,Math.min(upgrades[k].max,Math.floor(Number(v.levels?.[k])||0)));if(Array.isArray(v.modules)&&v.modules.length===3&&v.modules.every((m:unknown)=>['battery','accelerator','splitter','cooler'].includes(String(m))))s.modules=v.modules;if(Array.isArray(v.annexes))s.annexes=v.annexes.filter((b:unknown)=>b==='steady'||b==='surge').slice(0,2);return s;}catch{return initial();}}
