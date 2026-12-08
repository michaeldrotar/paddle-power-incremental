import { reward, type Save, type Module, type Stage } from './rules.ts';
export interface Ball {x:number;y:number;vx:number;vy:number;trail:{x:number;y:number}[];ttl:number;cool:number;}
export interface Court {balls:Ball[];left:number;right:number;target:number;combo:number;record:number;heat:number;charge:number;time:number;pulse:number;cooldown:number;trips:number;rescues:number;earned:number;flash:number;}
export interface Config {stage:Stage;modules:Module[];risk:number;manual:boolean;target:number;cooling:number;batteryBonus:number;}
export interface Events {pay:(n:number)=>void;hit?:(b:Ball,n:number)=>void;rescue?:(b:Ball)=>void;notice?:(s:string)=>void;}
export const colors:Record<Module,string>={battery:'#e7bd6a',accelerator:'#fa856b',splitter:'#9b9af6',cooler:'#7ed8df'};
export function newBall(direction=1):Ball {return {x:500,y:285+(Math.random()-.5)*100,vx:direction*340,vy:(Math.random()-.5)*230,trail:[],ttl:0,cool:1};}
export function createCourt(s:Save):Court {return {balls:Array.from({length:1+s.levels.balls},(_,i)=>newBall(i%2?-1:1)),left:285,right:285,target:285,combo:0,record:0,heat:0,charge:0,time:0,pulse:0,cooldown:0,trips:0,rescues:0,earned:0,flash:0};}
export function reflectedY(y:number){const v=((y-20)%1060+1060)%1060;return 20+(v>530?1060-v:v);}
export function predictY(b:Ball,x:number){return reflectedY(b.y+b.vy*Math.max(0,(x-b.x)/b.vx));}
// Retain lateral motion even after spin, gravity, and thermal recovery.
export function constrainVelocity(b:Ball,cap=850){const sign=b.vx<0?-1:1;const speed=Math.hypot(b.vx,b.vy);if(speed>cap){b.vx*=cap/speed;b.vy*=cap/speed;}b.vx=sign*Math.max(210,Math.abs(b.vx));b.vy=Math.max(-cap*.85,Math.min(cap*.85,b.vy));}
export function batteryValue(s:Save,risk:number,bonus:number){return (16+risk*6)*bonus*(s.modifier&&s.doctrine==='gravity'?2:1);}
export function thermalStep(heat:number,risk:number,cooling:number,dt:number){const next=Math.max(0,heat+dt*([-.055,.025,.09][risk]-cooling));return {heat:next>=1?.2:next,tripped:next>=1};}
export function pulse(c:Court,s:Save,pay:(n:number)=>void){if(!s.levels.auto||c.cooldown>0)return false;c.pulse=5;c.cooldown=s.modifier&&s.doctrine==='elastic'?8:16;c.heat=Math.max(0,c.heat-.45);pay(Math.round(c.charge));c.charge=0;for(const b of c.balls){b.vx=(b.vx<0?-1:1)*560;b.vy=(285-b.y)*1.3;b.cool=0;}return true;}
export function stepCourt(c:Court,s:Save,cfg:Config,dt:number,events:Events){
 const pay=(n:number)=>{c.earned+=n;events.pay(n);};c.time+=dt;c.pulse=Math.max(0,c.pulse-dt);c.cooldown=Math.max(0,c.cooldown-dt);c.flash=Math.max(0,c.flash-dt);
 const ph=88+s.levels.size*24;const old=c.left;
 const incoming=(direction:number)=>c.balls.filter(b=>Math.sign(b.vx)===direction).sort((a,b)=>direction<0?a.x/Math.abs(a.vx)-b.x/Math.abs(b.vx):(1000-a.x)/a.vx-(1000-b.x)/b.vx)[0];
 const a=incoming(-1),z=incoming(1),predict=s.levels.servo>0;
 c.target=cfg.manual?cfg.target:a?(predict?predictY(a,49):a.y):285;
 const move=(from:number,to:number,speed:number)=>from+Math.max(-speed*dt,Math.min(speed*dt,to-from));
 c.left=move(c.left,c.target,cfg.manual?700:440+s.levels.servo*240);c.left=Math.max(ph/2+18,Math.min(552-ph/2,c.left));
 c.right=move(c.right,z?(predict?predictY(z,951):z.y):285,cfg.stage===0?420:440+s.levels.servo*240);c.right=Math.max(ph/2+18,Math.min(552-ph/2,c.right));
 const hit=(b:Ball,paddle:boolean)=>{if(paddle){c.combo++;c.record=Math.max(c.record,c.combo);const n=Math.round(reward(Math.hypot(b.vx,b.vy),cfg.risk,s.levels.spin,cfg.stage)*(c.pulse>0?1.6:1)*(cfg.manual&&s.levels.auto?1.5:1));pay(n);events.hit?.(b,n);}else{c.rescues++;c.combo=0;c.heat+=.012;pay(1);events.rescue?.(b);}};
 for(const b of [...c.balls]){
 b.cool-=dt;if(b.ttl>0){b.ttl-=dt;if(b.ttl<=0){c.balls.splice(c.balls.indexOf(b),1);continue;}}b.trail.push({x:b.x,y:b.y});if(b.trail.length>12)b.trail.shift();
 if(s.modifier&&s.doctrine==='gravity')b.vy+=Math.sin(c.time*.8)*65*dt;
 const desired=340+cfg.risk*140;if(Math.hypot(b.vx,b.vy)<desired){b.vx*=1+dt*.3;b.vy*=1+dt*.3;}constrainVelocity(b);
 const previousX=b.x;b.x+=b.vx*dt;b.y+=b.vy*dt;
 if(cfg.stage===2){const dx=b.x-500,dy=b.y-285,r=Math.hypot(dx,dy);if(r>230){const nx=dx/r,ny=dy/r,dot=b.vx*nx+b.vy*ny;b.x=500+nx*228;b.y=285+ny*228;if(dot>0){b.vx-=2*dot*nx;b.vy-=2*dot*ny;hit(b,true);}}}
 else {
 if(b.y<20||b.y>550){b.y=Math.max(20,Math.min(550,b.y));b.vy*=-1;if(s.modifier&&s.doctrine==='elastic'){b.vx*=1.08;b.vy*=1.08;}}
 for(const side of [-1,1]){const isLeft=side<0,boundary=isLeft?49:951,paddle=isLeft?c.left:c.right;
 if(Math.sign(b.vx)!==side||!(isLeft?b.x<boundary:b.x>boundary))continue;
 const caught=Math.abs(b.y-paddle)<ph/2+7 && Math.abs(b.x-boundary)<35;
 if(caught||cfg.stage>0){b.x=boundary;b.vx=-side*Math.abs(b.vx)*1.015;
 if(caught){b.vy=(!cfg.manual&&s.levels.servo===2||c.pulse>0)?(285-b.y)*.8:b.vy*.5+(b.y-paddle)*2+(isLeft?s.levels.spin*(c.left-old)/dt*.12:0);}else{b.vy*=.7;}
 hit(b,caught);
 }else if(b.x<-12||b.x>1012){c.combo=0;Object.assign(b,newBall(-side));events.notice?.('RALLY LOST · SERVING AGAIN');}
 }
 }
 if(cfg.stage>0&&b.cool<=0){for(let i=0;i<3;i++){const mx=320+i*180;if((previousX-mx)*(b.x-mx)>0||Math.abs(b.y-285)>104)continue;
 const m=cfg.modules[i];b.cool=.08;c.flash=.12;
 if(m==='battery'){c.charge+=batteryValue(s,cfg.risk,cfg.batteryBonus);b.vy*=.7;}
 else if(m==='cooler'){c.heat=Math.max(0,c.heat-.09);b.vx*=.87;b.vy*=.55;}
 else if(m==='accelerator'){b.vx*=1.35;b.vy*=1.1;c.heat+=.035;}
 else if(c.balls.length<6){c.balls.push({...b,vx:-b.vx,vy:b.vy+150,trail:[],ttl:10,cool:.8});c.heat+=.025;}break;
 }}
 }
 if(cfg.stage>0){const therm=thermalStep(c.heat,cfg.risk,cfg.cooling,dt);c.heat=therm.heat;if(therm.tripped){c.trips++;c.charge=Math.floor(c.charge*.5);for(const b of c.balls){b.vx*=.5;b.vy*=.5;}events.notice?.('THERMAL TRIP · HALF OF STORED CHARGE VENTED');}
 if(Math.floor(c.time/6)>Math.floor((c.time-dt)/6)&&c.charge>0){pay(Math.round(c.charge));c.charge=0;}}
}
