import type {Paddle} from './model.ts';
export interface ThermalStats {capacity:number;cooling:number;heatPerPixel:number;}
export function updateHeat(p:Paddle,distance:number,dt:number,a:ThermalStats){
 const moving=distance>dt*4;
 p.rest=moving?0:p.rest+dt;
 const ratio=p.heat/a.capacity;
 p.heat=Math.max(0,p.heat+distance*a.heatPerPixel*(1+ratio*2)-a.cooling*(moving||p.rest<.12?.25:1)*dt);
 p.lockTime=Math.max(0,p.lockTime-dt);
 if(p.heat>=a.capacity&&!p.locked){p.locked=true;p.lockTime=.6;p.trips++;p.heat=a.capacity;}
 if(p.locked&&p.lockTime===0&&p.heat<a.capacity*.4)p.locked=false;
}
export function moveHeatedPaddle(p:Paddle,target:number,baseSpeed:number,dt:number,a:ThermalStats,height:number,boost=1){
 p.speed=p.locked?0:baseSpeed*(1+Math.min(1,p.heat/a.capacity)*.8)*boost;
 const before=p.y,destination=Math.max(20+height/2,Math.min(550-height/2,target));
 p.y+=Math.max(-p.speed*dt,Math.min(p.speed*dt,destination-p.y));
 p.vy=dt>0?(p.y-before)/dt:0;
 updateHeat(p,Math.abs(p.y-before),dt,a);
}
