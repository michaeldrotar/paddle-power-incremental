import './style.css';
import {initial,parseSave,upgrades,cost,available,buy,credit,prestige,jump,annexCost,buyAnnex,builds,nextObjective,type Build,type Doctrine,type Save,type Upgrade,type Module,type Stage} from './rules.ts';
import {createCourt,newBall,stepCourt,pulse,colors,type Ball,type Court} from './engine.ts';

type Tab='shop'|'plant'|'grid';
/** k: CSS px per court unit. dpr: bitmap px per CSS px. rot: the court stands upright on portrait screens. */
interface View{rot:boolean;k:number;dpr:number;w:number;h:number}

const W=1000,H=570,SAVE_KEY='pong-takeover-v1',PRESTIGE_COST=12000;
const LIME='#c4f795',RED='#fa856b',MONO='ui-monospace,SFMono-Regular,Menlo,monospace',SANS='ui-rounded,system-ui,-apple-system,sans-serif';
const $=<T extends HTMLElement=HTMLElement>(s:string)=>document.querySelector<T>(s)!;
const fmt=(n:number)=>Math.floor(n).toLocaleString();

// 24-unit stroke icons, shared by the DOM and the canvas.
const icon={
 size:'M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4',
 spin:'M4 18C6 8 14 5 20 11M20 5v6h-6',
 balls:'M4 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0M14 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0M9 17a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
 auto:'M7 8h10a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3zM12 4v4M9.5 13v1.5M14.5 13v1.5',
 ownership:'M5 21V4h13l-3 4.5 3 4.5H5',
 servo:'M5 12a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 2v6M12 16v6M2 12h6M16 12h6',
 orbit:'M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M2 12c0-1.7 4.5-3.5 10-3.5S22 10.3 22 12s-4.5 3.5-10 3.5S2 13.7 2 12',
 battery:'M7 6h10v15H7zM10 3h4v3M10 11h4M10 16h4',
 accelerator:'M5 6l6 6-6 6M13 6l6 6-6 6',
 splitter:'M3 12h7l8-7M10 12l8 7M15 5h3v3M15 19h3v-3',
 cooler:'M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7',
 pause:'M8 5v14M16 5v14',
 play:'M7 4l13 8-13 8z',
 soundOn:'M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 0 1 0 6M19.5 6a8 8 0 0 1 0 12',
 soundOff:'M4 9v6h4l5 4V5L8 9zM17 9.5l5 5M22 9.5l-5 5',
 shop:'M4 8h16v12H4zM9 8V5h6v3M4 13h16',
 bolt:'M13 2L4 14h7l-1 8 9-12h-7z',
 grid:'M3 4h7v6H3zM14 4h7v6h-7zM8.5 14h7v6h-7zM6.5 10v2h11v-2M12 12v2',
 pulse:'M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',
 manual:'M7 7h10a5 5 0 0 1 0 10H7A5 5 0 0 1 7 7zM8 10v4M6 12h4M15 11h.01M17 13h.01',
 lock:'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
 check:'M5 12l5 5 9-10',
 restart:'M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5',
 plus:'M12 5v14M5 12h14',
 close:'M6 6l12 12M18 6L6 18',
 mark:'M5 4v16M9.2 17a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0M12 12l7-7M14 5h5v5',
};
const svg=(d:string)=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const paths=new Map<string,Path2D>();
const path2d=(d:string)=>{let p=paths.get(d);if(!p){p=new Path2D(d);paths.set(d,p);}return p;};
const moduleInfo:Record<Module,string>={battery:'Stores energy, straightens shots',accelerator:'Faster shots, more heat',splitter:'Spawns a 10s bonus ball',cooler:'Calms shots, sheds heat'};
const lockReason=(k:Upgrade)=>k==='orbit'?'Requires two annexes':'Requires Hire the machine';

let save:Save=parseSave(localStorage.getItem(SAVE_KEY));
const app=$('#app');
app.innerHTML=`<header class="hud">
 <div class="hud-side"><button id="pause" class="icon-btn" aria-label="Pause and open menu">${svg(icon.pause)}</button><div class="brand"><span class="mark">${svg(icon.mark)}</span><span>PADDLE POWER<small>Incremental</small></span></div></div>
 <div class="wallet"><div class="wallet-main"><span class="bolt">${svg(icon.bolt)}</span><strong id="energy">0</strong><span class="unit">e</span></div><small id="output">+0.0 e/s</small></div>
 <div class="hud-side end"><button id="sound" class="icon-btn" aria-label="Sound" aria-pressed="false">${svg(icon.soundOff)}</button></div>
</header>
<button id="objective" class="objective">
 <span class="objective-top"><span class="tag">Next</span><b id="goal-title"></b><span id="goal-progress"></span></span>
 <span class="objective-meter"><span class="meter"><i id="goal-fill"></i></span><span id="milestones" class="milestones" aria-label="Acquisition milestones"></span></span>
 <span id="goal"></span>
</button>
<main id="court" class="court">
 <div id="arena" class="arena">
  <canvas id="game" tabindex="0" aria-label="Pong arena. Move with W and S, the arrow keys, the mouse or touch. Space pauses."></canvas>
  <div class="arena-hud"><span><strong id="arena-title"></strong> <span id="mode-label"></span></span><span><b id="rally">RALLY 00</b> <span id="record">BEST 0</span></span></div>
  <div id="announcement" role="status"></div>
 </div>
</main>
<div class="dock">
 <section id="panel" class="panel">
  <div class="sheet-head"><span class="grip"></span><button id="close-sheet" class="icon-btn small" aria-label="Close panel">${svg(icon.close)}</button></div>
  <div class="pane" data-pane="shop" role="tabpanel">
   <header class="pane-head"><h2>Acquire &amp; expand</h2><span>Capital expenditure</span></header>
   <div id="prestige" class="prestige" hidden>
    <span class="eyebrow">The final acquisition</span><h3>Liquidate the sky.</h3>
    <p>Collapse the whole network and found a new company with different physics. Every charter keeps a permanent ×1.5 energy dividend.</p>
    <div class="charters" role="radiogroup" aria-label="Next company charter"><button role="radio" data-doctrine="gravity"><b>Gravity</b><small>Curved shots · double battery charge</small></button><button role="radio" data-doctrine="elastic"><b>Elastic</b><small>Faster wall bounces · pulse every 8s</small></button></div>
    <button id="prestige-button" class="btn gold">Collapse &amp; reincorporate <span>${fmt(PRESTIGE_COST)} e</span></button>
   </div>
   <div id="upgrades"></div>
   <div id="owned" class="owned"></div>
  </div>
  <div id="engineer" class="pane" data-pane="plant" role="tabpanel">
   <header class="pane-head"><h2>Rally engineering</h2><span>Flagship routing</span></header>
   <div class="module-slots"></div>
   <p class="note">Tap a slot to swap its module. Each module fires once per crossing.</p>
   <h3 class="section-label">Intensity <span id="risk-label"></span></h3>
   <div id="risk" class="seg" role="radiogroup" aria-label="Rally intensity">${['Steady','Boosted','Volatile'].map((n,i)=>`<button role="radio" data-risk="${i}"><b>${n}</b><small>${['×1','×1.8','×2.6'][i]} yield</small></button>`).join('')}</div>
   <p class="note">Hot rallies trip the plant: balls slow down and half the stored charge vents.</p>
   <h3 class="section-label">Operations</h3>
   <div class="stats"><div class="stat"><b id="controller-level">0/2</b><span>Controller</span></div><div class="stat"><b id="rescues">0</b><span>Rail rescues</span></div><div class="stat"><b id="trips">0</b><span>Thermal trips</span></div></div>
   <p class="note">Batteries straighten shots and store energy. Coolers calm hot rallies. Accelerators feed fast battery crossings; splitters trade extra balls for heat. Safety rails rescue misses for only 1 e.</p>
  </div>
  <div id="network" class="pane" data-pane="grid" role="tabpanel">
   <header class="pane-head"><h2>The court network</h2><span>More real estate</span></header>
   <p id="network-summary"></p>
   <div id="annexes"></div>
   <button id="build-annex" class="build-annex"></button>
   <p class="note">Steady annexes cool the flagship by 2%/s each. Surge annexes add 20% to flagship battery yield. Every annex earns energy from its own live rally.</p>
  </div>
 </section>
 <div class="console">
  <p class="control-hint"><span class="touch">Drag across the court to move your paddle</span><span class="mouse"><kbd>W</kbd><kbd>S</kbd> / <kbd>↑</kbd><kbd>↓</kbd> or the mouse to move · <kbd>Space</kbd> pause</span></p>
  <div class="gauge"><span class="gauge-label">HEAT <b id="heat-text">0%</b></span><span class="meter"><i id="heat-fill"></i></span><small id="charge-text"></small></div>
  <button id="manual" class="btn ghost"></button>
  <button id="pulse" class="pulse-btn" aria-label="Rally pulse"><span class="ring"></span>${svg(icon.pulse)}<b id="pulse-label">Pulse</b><kbd>E</kbd></button>
 </div>
 <nav class="tabs" role="tablist" aria-label="Operations">
  <button role="tab" data-tab="shop">${svg(icon.shop)}<span>Acquire</span><i id="badge-shop" class="badge" hidden></i></button>
  <button role="tab" data-tab="plant">${svg(icon.bolt)}<span>Plant</span></button>
  <button role="tab" data-tab="grid">${svg(icon.grid)}<span>Grid</span><i id="badge-grid" class="badge dot" hidden></i></button>
 </nav>
</div>
<div class="title">
 <div class="title-card">
  <div class="logo">${svg(icon.mark)}</div>
  <h1>PADDLE POWER<small>Incremental</small></h1>
  <p class="tagline">First, return the ball.<br><em>Then, own the game.</em></p>
  <button id="start" class="btn primary big"></button>
  <button id="title-menu" class="link">Demo shortcuts</button>
  <small class="title-foot">An incremental act of corporate aggression</small>
 </div>
</div>
<div id="toast" role="status"></div>
<dialog id="menu" aria-labelledby="menu-title">
 <h2 id="menu-title">Paused</h2>
 <button id="resume" class="btn primary" autofocus>${svg(icon.play)}<span id="resume-label">Resume</span></button>
 <button id="restart" class="btn ghost">${svg(icon.restart)}Re-serve flagship</button>
 <section class="menu-section"><h3 class="section-label">Controls</h3><ul class="controls">
  <li><span>Move paddle</span><span><kbd>W</kbd><kbd>S</kbd> <kbd>↑</kbd><kbd>↓</kbd> mouse or drag</span></li>
  <li><span>Upright court</span><span><kbd>A</kbd><kbd>D</kbd> <kbd>←</kbd><kbd>→</kbd></span></li>
  <li><span>Rally pulse</span><kbd>E</kbd></li>
  <li><span>Re-serve</span><kbd>R</kbd></li>
  <li><span>Pause</span><span><kbd>Space</kbd> <kbd>Esc</kbd></span></li>
 </ul></section>
 <section class="menu-section"><h3 class="section-label">Demo shortcuts <span>Progression spoilers</span></h3><div class="demo-grid"><button data-jump="0">Rally +120e</button><button data-jump="1">Power plant</button><button data-jump="3">Full grid</button><button data-jump="2">Orbit</button></div></section>
 <footer><span id="save-status">● Saved on this browser</span><button id="reset" class="link">Reset save</button></footer>
</dialog>
<dialog id="reset-dialog"><h2>Erase the acquisition?</h2><p>This clears all local energy, upgrades and physics modifiers.</p><div class="dialog-actions"><button id="cancel-reset" class="btn ghost">Keep playing</button><button id="confirm-reset" class="btn danger">Reset everything</button></div></dialog>`;

const canvas=$<HTMLCanvasElement>('#game'),arena=$('#arena'),courtBox=$('#court'),energyEl=$('#energy');
const menu=$<HTMLDialogElement>('#menu'),resetDialog=$<HTMLDialogElement>('#reset-dialog'),pulseBtn=$<HTMLButtonElement>('#pulse');
const wideLayout=matchMedia('(orientation: landscape) and (min-width: 640px)');
const demoSave=initial(),attract=createCourt(demoSave);
let court=createCourt(save),annexCourts=save.annexes.map(()=>createCourt(save));
let started=false,paused=false,manual=false,sound=false,target=H/2,last=0,shake=0,shown=save.energy,announceTimer=0,toastTimer=0;
let tab:Tab='shop',sheetOpen=false,charter:Doctrine=save.doctrine;
let mainView:View={rot:false,k:1,dpr:1,w:W,h:H};
let earnings:{t:number;n:number}[]=[];
let floats:{x:number;y:number;text:string;life:number;color:string}[]=[];
let sparks:{x:number;y:number;vx:number;vy:number;life:number}[]=[];
const keys=new Set<string>();
let audio:AudioContext|undefined;

const htmlCache=new WeakMap<Element,string>();
function setHTML(selector:string,html:string){const el=$(selector);if(htmlCache.get(el)!==html){el.innerHTML=html;htmlCache.set(el,html);}}
function setText(selector:string,text:string){const el=$(selector);if(el.textContent!==text)el.textContent=text;}
function tone(freq:number,duration=.1,type:OscillatorType='sine',volume=.025){if(!sound)return;audio??=new AudioContext();const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.connect(g);g.connect(audio.destination);o.frequency.value=freq;g.gain.setValueAtTime(volume,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.start();o.stop(audio.currentTime+duration);}
function toast(text:string){const el=$('#toast');el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>el.classList.remove('show'),2800);}
function replay(el:HTMLElement,className:string){el.classList.remove(className);void el.offsetWidth;el.classList.add(className);}
const chime=()=>{tone(660,.12);tone(990,.2);};
const shortfall=(price:number)=>`Need ${fmt(price-save.energy)} more e`;
function deny(el:HTMLElement|null,reason:string){tone(150,.12,'square',.015);toast(reason);if(el)replay(el,'deny');}
function persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));$('#save-status').textContent='● Saved on this browser';}catch{$('#save-status').textContent='Storage unavailable — session only';}}
function serve(reset=true){const previous=court;court=createCourt(save);court.record=previous.record;if(reset){annexCourts=save.annexes.map(()=>createCourt(save));earnings=[];}else{const freshBalls=court.balls;court={...previous,balls:freshBalls,combo:0};}}
const dividend=()=>save.modifier?1.5:1;
function payout(n:number){n=Math.round(n*dividend());credit(save,n);earnings.push({t:court.time,n});}
function announce(text:string){const el=$('#announcement');el.textContent=text;replay(el,'pop');announceTimer=2.6;}
const paddleSize=()=>88+save.levels.size*24;

function goal():{title:string;cost:number;tab:Tab}{
 const next=(k:Upgrade)=>({title:upgrades[k].name,cost:cost(save,k),tab:'shop' as Tab});
 if(!save.levels.auto)return next('auto');if(!save.levels.ownership)return next('ownership');if(!save.levels.servo)return next('servo');
 if(save.annexes.length<2)return {title:`Build annex ${save.annexes.length+1}`,cost:annexCost(save),tab:'grid'};
 if(save.stage<2)return next('orbit');
 return {title:'Reincorporate',cost:PRESTIGE_COST,tab:'shop'};
}

function upgrade(key:Upgrade,el:HTMLElement){
 if(!available(save,key)){deny(el,lockReason(key));return;}
 if(!buy(save,key)){deny(el,shortfall(cost(save,key)));return;}
 chime();toast(key==='ownership'?'Hostile takeover acquired · Plant & Grid unlocked':`${upgrades[key].name} acquired`);
 if(key==='balls')court.balls.push(newBall(-1));
 if(key==='ownership'||key==='orbit'){serve();announce(key==='orbit'?'YOU NOW OWN THE SKY':'BOTH SIDES. YOURS.');}
 renderUI();persist();
}

function syncTabs(){
 const unlocked=save.stage>0;
 for(const t of ['plant','grid'] as const){$(`[data-tab="${t}"]`).hidden=!unlocked;$(`[data-pane="${t}"]`).hidden=!unlocked;}
 if(!unlocked)tab='shop';
 app.dataset.panel=tab;app.dataset.sheet=sheetOpen?'open':'closed';
 for(const b of document.querySelectorAll<HTMLElement>('[data-tab]'))b.setAttribute('aria-selected',String(b.dataset.tab===tab&&(wideLayout.matches||sheetOpen)));
}
function openTab(t:Tab,toggle=true){if(toggle&&!wideLayout.matches&&sheetOpen&&tab===t)sheetOpen=false;else{tab=t;sheetOpen=true;}syncTabs();}
function closeSheet(){if(!sheetOpen)return;sheetOpen=false;syncTabs();}

function renderUI(){
 const auto=!!save.levels.auto;
 app.dataset.stage=String(save.stage);app.dataset.auto=String(auto);app.dataset.manual=String(manual);
 setText('#arena-title',['PUBLIC COURT','CLOSED-LOOP POWER PLANT','ORBITAL MONOPOLY'][save.stage]);
 setText('#mode-label',save.modifier?(save.doctrine==='gravity'?'· GRAVITY DIVIDEND':'· ELASTIC DIVIDEND'):auto?'· AUTONOMOUS':'· MANUAL');
 const g=goal(),have=Math.min(g.cost,Math.floor(save.energy));
 setText('#goal-title',g.title);setText('#goal-progress',`${fmt(have)} / ${fmt(g.cost)} e`);setText('#goal',nextObjective(save));
 $('#goal-fill').style.width=`${have/g.cost*100}%`;$('#objective').classList.toggle('ready',have>=g.cost);
 const milestones=[auto,!!save.levels.ownership,!!save.levels.servo,save.annexes.length>0,save.annexes.length>1,save.stage===2];
 setHTML('#milestones',milestones.map((done,i)=>`<i class="${done?'on':''}" title="${['Automation','Ownership','Prediction','First annex','Second annex','Orbit'][i]}"></i>`).join(''));
 setHTML('#manual',manual?`${svg(icon.auto)}<span>Back to autopilot</span>`:`${svg(icon.manual)}<span>Take control <small>×1.5</small></span>`);
 setHTML('#start',save.total>0?`Continue <small>${fmt(save.energy)} e</small>`:'Start the rally');
 renderShop();renderPlant();renderNetwork();syncTabs();
}
function renderShop(){
 const all=Object.keys(upgrades) as Upgrade[],maxed=(k:Upgrade)=>save.levels[k]>=upgrades[k].max;
 setHTML('#upgrades',all.filter(k=>!maxed(k)).map(k=>{const u=upgrades[k],open=available(save,k);return `<button class="item" data-buy="${k}"><span class="item-icon">${svg(icon[k])}</span><span class="item-body"><span class="item-name">${u.name}${u.max>1?`<span class="pips">${Array.from({length:u.max},(_,i)=>`<i class="${i<save.levels[k]?'on':''}"></i>`).join('')}</span>`:''}</span><span class="item-desc">${open?u.description:lockReason(k)}</span></span><span class="price">${open?`<b>${fmt(cost(save,k))}</b><small>e</small>`:svg(icon.lock)}</span><span class="fill"></span></button>`;}).join(''));
 const owned=all.filter(maxed);
 setHTML('#owned',owned.length?`<span class="owned-label">Acquired</span>${owned.map(k=>`<span class="chip">${svg(icon.check)}${upgrades[k].name}</span>`).join('')}`:'');
 for(const el of document.querySelectorAll<HTMLElement>('[data-buy]')){const k=el.dataset.buy as Upgrade,open=available(save,k),c=cost(save,k),ready=open&&save.energy>=c;el.classList.toggle('ready',ready);el.classList.toggle('locked',!open);el.setAttribute('aria-disabled',String(!ready));el.style.setProperty('--p',open?String(Math.min(1,save.energy/c)):'0');}
 const affordable=all.filter(k=>available(save,k)&&save.energy>=cost(save,k)).length,badge=$('#badge-shop');
 badge.hidden=!affordable;badge.textContent=String(affordable);
 $('#prestige').hidden=save.stage!==2;$<HTMLButtonElement>('#prestige-button').disabled=save.energy<PRESTIGE_COST;
 for(const b of document.querySelectorAll<HTMLElement>('[data-doctrine]'))b.setAttribute('aria-checked',String(b.dataset.doctrine===charter));
}
function renderPlant(){
 setHTML('.module-slots',save.modules.map((m,i)=>`<button class="slot" data-slot="${i}" style="--c:${colors[m]}"><span class="slot-n">0${i+1}</span>${svg(icon[m])}<b>${m}</b><small>${moduleInfo[m]}</small></button>`).join(''));
 for(const b of document.querySelectorAll<HTMLElement>('[data-risk]'))b.setAttribute('aria-checked',String(Number(b.dataset.risk)===save.risk));
 setText('#risk-label',['Steady · baseline yield','Boosted · ×1.8 yield','Volatile · ×2.6 yield'][save.risk]);
 setText('#controller-level',`${save.levels.servo}/2`);setText('#rescues',String(court.rescues));setText('#trips',String(court.trips));
}
function renderNetwork(){
 setHTML('#annexes',save.annexes.map((_,i)=>`<article class="annex"><header><b>Annex 0${i+1}</b><span class="seg small">${(['steady','surge'] as Build[]).map(v=>`<button data-build="${i}" data-value="${v}">${v}</button>`).join('')}</span></header><canvas id="annex-${i}" aria-label="Annex ${i+1} live automated Pong rally"></canvas><p id="annex-desc-${i}"></p><footer><span class="meter"><i id="annex-heat-${i}"></i></span><small id="annex-output-${i}"></small></footer></article>`).join(''));
 save.annexes.forEach((b,i)=>{for(const btn of document.querySelectorAll<HTMLElement>(`[data-build="${i}"]`))btn.setAttribute('aria-pressed',String(btn.dataset.value===b));setText(`#annex-desc-${i}`,builds[b].description);});
 annexCourts.forEach((c,i)=>{if(!document.getElementById(`annex-output-${i}`))return;setText(`#annex-output-${i}`,`${(c.earned/Math.max(1,c.time)*dividend()).toFixed(1)} e/s average · ${c.rescues} rescues · ${c.trips} trips`);$(`#annex-heat-${i}`).style.width=`${c.heat*100}%`;});
 const full=save.annexes.length>=2,price=annexCost(save),ready=!full&&save.energy>=price,build=$('#build-annex');
 setHTML('#build-annex',full?`${svg(icon.check)}<span>Three-court grid complete</span>`:`${svg(icon.plus)}<span>Build annex ${save.annexes.length+1}</span><b>${fmt(price)} e</b><span class="fill"></span>`);
 build.classList.toggle('ready',ready);build.classList.toggle('complete',full);build.setAttribute('aria-disabled',String(!ready));build.style.setProperty('--p',full?'0':String(Math.min(1,save.energy/price)));
 $('#badge-grid').hidden=!(save.stage>0&&ready);
 setText('#network-summary',`${1+save.annexes.length}/3 courts · flagship cooling ${save.annexes.filter(b=>b==='steady').length*2}%/s · battery dividend +${save.annexes.filter(b=>b==='surge').length*20}%`);
}
/** Per-frame readouts that should move smoothly. */
function renderLive(dt:number){
 shown=Math.abs(save.energy-shown)<1?save.energy:shown+(save.energy-shown)*Math.min(1,dt*12);
 const energy=fmt(shown);if(energyEl.textContent!==energy)energyEl.textContent=energy;
 const max=save.modifier&&save.doctrine==='elastic'?8:16;
 pulseBtn.style.setProperty('--cd',(court.cooldown/max).toFixed(3));pulseBtn.disabled=court.cooldown>0||!started||paused;
 setText('#pulse-label',court.cooldown>0?`${Math.ceil(court.cooldown)}s`:'Pulse');
 if(save.stage>0){$('#heat-fill').style.width=`${court.heat*100}%`;$('.gauge').classList.toggle('hot',court.heat>.7);setText('#heat-text',`${Math.round(court.heat*100)}%`);setText('#charge-text',`STORED ${Math.floor(court.charge)} e · PAYS IN ${6-Math.floor(court.time%6)}s`);}
}
function renderStats(){
 earnings=earnings.filter(e=>court.time-e.t<8);
 setText('#output',`+${(earnings.reduce((n,e)=>n+e.n,0)/8).toFixed(1)} e/s${save.modifier?` · ${save.doctrine} ×1.5`:''}`);
 setText('#rally','RALLY '+String(court.combo).padStart(2,'0'));setText('#record','BEST '+court.record);
}

$('#upgrades').onclick=e=>{const b=(e.target as HTMLElement).closest<HTMLElement>('[data-buy]');if(b)upgrade(b.dataset.buy as Upgrade,b);};
$('.module-slots').onclick=e=>{const b=(e.target as HTMLElement).closest<HTMLElement>('[data-slot]');if(!b)return;const i=Number(b.dataset.slot),types:Module[]=['battery','accelerator','splitter','cooler'];save.modules[i]=types[(types.indexOf(save.modules[i])+1)%types.length];tone(520,.06);renderUI();persist();};
$('#risk').onclick=e=>{const b=(e.target as HTMLElement).closest<HTMLElement>('[data-risk]');if(!b)return;save.risk=Number(b.dataset.risk);renderUI();persist();};
$('#annexes').onclick=e=>{const b=(e.target as HTMLElement).closest<HTMLElement>('[data-build]');if(!b)return;save.annexes[Number(b.dataset.build)]=b.dataset.value as Build;renderUI();persist();};
$('#build-annex').onclick=()=>{if(save.annexes.length>=2)return;if(!buyAnnex(save)){deny($('#build-annex'),shortfall(annexCost(save)));return;}annexCourts.push(createCourt(save));chime();renderUI();persist();announce('ANOTHER COURT. ANOTHER REVENUE STREAM.');};
$('.charters').onclick=e=>{const b=(e.target as HTMLElement).closest<HTMLElement>('[data-doctrine]');if(!b)return;charter=b.dataset.doctrine as Doctrine;renderUI();};
$('#prestige-button').onclick=()=>{const next=prestige(save,charter);if(!next)return;save=next;manual=false;serve();begin();renderUI();persist();announce(`${save.doctrine.toUpperCase()} IS NOW A COMPANY ASSET`);toast('New charter acquired. Your next company starts with different physics.');};
$('.tabs').onclick=e=>{const b=(e.target as HTMLElement).closest<HTMLElement>('[data-tab]');if(b)openTab(b.dataset.tab as Tab);};
$('#close-sheet').onclick=closeSheet;
$('#objective').onclick=()=>openTab(goal().tab,false);
wideLayout.addEventListener('change',syncTabs);

function begin(){started=true;paused=false;app.dataset.started='';if(menu.open)menu.close();if(!court.balls.length)serve();canvas.focus({preventScroll:true});}
function openMenu(){setText('#menu-title',started?'Paused':'Menu');setText('#resume-label',started?'Resume':'Play');if(!menu.open)menu.showModal();}
function setPaused(p:boolean){if(!started)return;paused=p;keys.clear();if(p)openMenu();else if(menu.open)menu.close();}
menu.addEventListener('close',()=>{paused=false;});
$('#start').onclick=begin;
$('#pause').onclick=()=>started?setPaused(true):openMenu();
$('#title-menu').onclick=openMenu;
$('#resume').onclick=()=>started?setPaused(false):begin();
$('#restart').onclick=()=>{serve(false);begin();announce('NEW RALLY');};
$('#sound').onclick=()=>{sound=!sound;setHTML('#sound',svg(sound?icon.soundOn:icon.soundOff));$('#sound').setAttribute('aria-pressed',String(sound));if(sound)tone(440);};
for(const b of document.querySelectorAll<HTMLElement>('[data-jump]'))b.onclick=()=>{const grid=b.dataset.jump==='3';jump(save,grid?1:Number(b.dataset.jump) as Stage);if(grid){save.annexes=['steady','surge'];save.energy=26000;save.levels.servo=1;}serve();begin();renderUI();persist();announce(['BACK TO THE RALLY','INSTALLATION ACQUIRED','WELCOME TO THE ORBIT'][save.stage]);};
$('#reset').onclick=()=>resetDialog.showModal();
$('#cancel-reset').onclick=()=>resetDialog.close();
$('#confirm-reset').onclick=()=>{save=initial();charter=save.doctrine;serve();court.record=0;started=false;paused=false;manual=false;shown=0;earnings=[];floats=[];sparks=[];tab='shop';sheetOpen=false;delete app.dataset.started;$('#announcement').textContent='';resetDialog.close();menu.close();renderUI();renderStats();persist();};

function aim(e:PointerEvent){const r=canvas.getBoundingClientRect();target=mainView.rot?(e.clientX-r.left)/r.width*H:(e.clientY-r.top)/r.height*H;}
courtBox.onpointermove=aim;
courtBox.onpointerdown=e=>{if(!wideLayout.matches)closeSheet();courtBox.setPointerCapture(e.pointerId);aim(e);};
const moveKeys=['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d'];
window.addEventListener('keydown',e=>{
 const el=e.target as HTMLElement,key=e.key.toLowerCase();
 if(el.closest('dialog')||el.matches('input,select,textarea'))return;
 if((key===' '||key==='enter')&&el.matches('button'))return;
 if(moveKeys.includes(key)){e.preventDefault();keys.add(key);return;}
 if(e.repeat)return;
 if(key==='escape'){if(sheetOpen&&!wideLayout.matches)closeSheet();else setPaused(true);}
 else if(key===' '){e.preventDefault();if(started)setPaused(!paused);else begin();}
 else if(key==='e')activatePulse();
 else if(key==='r'){serve(false);begin();}
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{keys.clear();if(started&&!paused)setPaused(true);});
function activatePulse(){if(!started||paused)return;if(pulse(court,save,payout)){announce('RALLY PULSE · ×1.6 FOR 5s');tone(520,.25,'triangle');tone(780,.3,'triangle');renderUI();}}
pulseBtn.onclick=activatePulse;
$('#manual').onclick=()=>{manual=!manual;target=court.left;renderUI();canvas.focus({preventScroll:true});};

function onHit(b:Ball,n:number){
 tone(240+court.combo%12*35);
 floats.push({x:b.x,y:b.y,text:`+${Math.round(n*dividend())}`,life:1,color:LIME});
 for(let i=0;i<7;i++){const a=Math.random()*Math.PI*2,speed=80+Math.random()*180;sparks.push({x:b.x,y:b.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:.5});}
 if(floats.length>24)floats.shift();if(sparks.length>140)sparks.splice(0,sparks.length-140);
}
function onRescue(b:Ball){tone(130,.08,'triangle');floats.push({x:b.x,y:b.y,text:'+1 rail',life:1,color:RED});}
function update(dt:number){
 const dir=(['w','a','arrowup','arrowleft'].some(k=>keys.has(k))?-1:0)+(['s','d','arrowdown','arrowright'].some(k=>keys.has(k))?1:0);
 if(dir)target=court.left+dir*700*dt;
 const trips=court.trips;
 stepCourt(court,save,{stage:save.stage,modules:save.modules,risk:save.risk,manual:!save.levels.auto||manual,target,cooling:save.annexes.filter(b=>b==='steady').length*.02,batteryBonus:1+save.annexes.filter(b=>b==='surge').length*.2},dt,{pay:payout,hit:onHit,rescue:onRescue,notice:announce});
 if(court.trips>trips){shake=.5;tone(110,.3,'sawtooth',.02);}
 annexCourts.forEach((c,i)=>{const build=builds[save.annexes[i]];stepCourt(c,save,{stage:1,modules:build.modules,risk:build.risk,manual:false,target:285,cooling:0,batteryBonus:1},dt,{pay:payout});});
 shake=Math.max(0,shake-dt);announceTimer-=dt;if(announceTimer<=0)$('#announcement').textContent='';
 for(const f of floats)f.life-=dt*1.1;floats=floats.filter(f=>f.life>0);
 for(const p of sparks){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt*2;}sparks=sparks.filter(p=>p.life>0);
}

/** Size a canvas bitmap to its box, standing the court upright when that makes it meaningfully larger. */
function fit(c:HTMLCanvasElement,boxW:number,boxH:number,canRotate:boolean):View{
 const land=Math.min(boxW/W,boxH/H),port=Math.min(boxW/H,boxH/W),rot=canRotate&&port>land*1.15,k=Math.max(.05,rot?port:land);
 const w=Math.max(1,Math.floor((rot?H:W)*k)),h=Math.max(1,Math.floor((rot?W:H)*k)),px=Math.min(2,window.devicePixelRatio||1),bw=Math.round(w*px),bh=Math.round(h*px);
 if(c.width!==bw)c.width=bw;if(c.height!==bh)c.height=bh;
 return {rot,k:w/(rot?H:W),dpr:bw/w,w,h};
}
new ResizeObserver(([e])=>{mainView=fit(canvas,e.contentRect.width,e.contentRect.height,true);arena.style.width=`${mainView.w}px`;arena.style.height=`${mainView.h}px`;}).observe(courtBox);

function drawArena(el:HTMLCanvasElement,v:View,c:Court,stage:Stage,modules:Module[],ph:number,flagship:boolean){
 const ctx=el.getContext('2d')!,s=v.k*v.dpr,glow=16*v.dpr*Math.min(1,v.k*1.5);
 const at=(x:number,y:number)=>v.rot?[y*v.k,(W-x)*v.k]:[x*v.k,y*v.k];
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,el.width,el.height);
 if(v.rot)ctx.setTransform(0,-s,s,0,0,W*s);else ctx.setTransform(s,0,0,s,0,0);
 if(flagship&&shake)ctx.translate((Math.random()-.5)*16*shake,(Math.random()-.5)*16*shake);
 const bg=ctx.createRadialGradient(500,285,40,500,285,620);bg.addColorStop(0,'#13222a');bg.addColorStop(1,'#0a1014');ctx.fillStyle=bg;ctx.fillRect(-20,-20,W+40,H+40);
 ctx.fillStyle='#1e2c32';for(let x=20;x<W;x+=40)for(let y=25;y<H;y+=40)ctx.fillRect(x,y,2,2);
 if(stage===2){
  ctx.save();ctx.translate(500,285);ctx.rotate(c.time*.08);ctx.lineWidth=1.5;
  for(let r=245;r<=265;r+=10){ctx.strokeStyle=r===255?'#3d5650':'#22323a';ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();}
  ctx.setLineDash([4,12]);ctx.beginPath();ctx.arc(0,0,170,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
  ctx.shadowColor=LIME;ctx.shadowBlur=glow;ctx.strokeStyle=LIME;ctx.lineWidth=9;ctx.lineCap='round';
  for(const b of c.balls){const a=Math.atan2(b.y-285,b.x-500)-c.time*.08;ctx.beginPath();ctx.arc(0,0,238,a-.19,a+.19);ctx.stroke();}
  ctx.restore();
  const earth=ctx.createRadialGradient(485,270,6,500,285,47);earth.addColorStop(0,'#2d5a55');earth.addColorStop(1,'#0f2226');
  ctx.fillStyle=earth;ctx.beginPath();ctx.arc(500,285,47,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#719d77';ctx.lineWidth=1.5;ctx.stroke();
 }else{
  ctx.strokeStyle='#2c3b42';ctx.lineWidth=2;ctx.setLineDash([10,14]);ctx.beginPath();ctx.moveTo(500,24);ctx.lineTo(500,H-24);ctx.stroke();ctx.setLineDash([]);
  ctx.strokeStyle=stage===1?'#4f6d5a':'#26343a';ctx.beginPath();ctx.roundRect(28,16,W-56,H-32,14);ctx.stroke();
  if(stage===1){ctx.fillStyle='#b3f48a2e';ctx.fillRect(30,24,5,H-48);ctx.fillRect(W-35,24,5,H-48);}
  ctx.shadowColor=LIME;ctx.shadowBlur=glow;ctx.fillStyle=LIME;ctx.beginPath();ctx.roundRect(36,c.left-ph/2,10,ph,5);ctx.fill();
  if(stage===0){ctx.shadowColor='#adbdc3';ctx.fillStyle='#adbdc3';}
  ctx.beginPath();ctx.roundRect(W-46,c.right-ph/2,10,ph,5);ctx.fill();ctx.shadowBlur=0;
 }
 if(stage>0)modules.forEach((m,i)=>{const x=320+i*180;ctx.fillStyle=colors[m]+'14';ctx.strokeStyle=colors[m]+'70';ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(x-22,181,44,208,10);ctx.fill();ctx.stroke();});
 if(c.pulse>0){ctx.strokeStyle=`rgba(196,247,149,${.3+.25*Math.sin(c.time*14)})`;ctx.lineWidth=8;ctx.beginPath();ctx.roundRect(6,6,W-12,H-12,18);ctx.stroke();}
 for(const b of c.balls){
  const r=stage===2?9:6;
  for(let i=0;i<b.trail.length;i++){ctx.globalAlpha=i/b.trail.length*.35;ctx.fillStyle=stage===2?'#e5c990':'#c9f6a6';ctx.beginPath();ctx.arc(b.trail[i].x,b.trail[i].y,(r-2)*i/b.trail.length,0,Math.PI*2);ctx.fill();}
  ctx.globalAlpha=1;ctx.shadowColor='#d4f6b9';ctx.shadowBlur=glow*.8;ctx.fillStyle=stage===2?'#e7d4ae':'#eefbe6';ctx.beginPath();ctx.arc(b.x,b.y,r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
  if(stage===2){ctx.fillStyle='#ac9c80';ctx.beginPath();ctx.arc(b.x+2,b.y-2,3,0,Math.PI*2);ctx.fill();}
 }
 if(flagship){ctx.fillStyle=LIME;for(const p of sparks){ctx.globalAlpha=p.life*2;ctx.fillRect(p.x-2,p.y-2,4,4);}ctx.globalAlpha=1;}
 // Text and icons are drawn in screen space so they stay upright and legible at any scale.
 ctx.setTransform(v.dpr,0,0,v.dpr,0,0);ctx.textBaseline='middle';
 if(stage>0){const size=Math.max(14,Math.min(26,46*v.k));modules.forEach((m,i)=>{
  const [sx,sy]=at(320+i*180,285);ctx.save();ctx.translate(sx-size/2,sy-size/2);ctx.scale(size/24,size/24);ctx.strokeStyle=colors[m];ctx.lineWidth=2;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke(path2d(icon[m]));ctx.restore();
  if(v.k>.45){const [lx,ly]=at(320+i*180,v.rot?398:414);ctx.fillStyle=colors[m];ctx.font=`700 ${Math.round(Math.min(11,Math.max(9,18*v.k)))}px ${MONO}`;ctx.textAlign=v.rot?'left':'center';ctx.fillText(m.toUpperCase(),lx,ly);}
 });}
 if(flagship){ctx.textAlign='center';ctx.font=`800 ${Math.round(Math.max(12,Math.min(17,28*v.k)))}px ${SANS}`;for(const f of floats){const [sx,sy]=at(f.x,f.y);ctx.globalAlpha=Math.min(1,f.life*1.6);ctx.fillStyle=f.color;ctx.fillText(f.text,sx,sy-10-(1-f.life)*36);}ctx.globalAlpha=1;}
}
function draw(){
 drawArena(canvas,mainView,started?court:attract,started?save.stage:0,save.modules,started?paddleSize():88,true);
 annexCourts.forEach((c,i)=>{const el=document.getElementById(`annex-${i}`) as HTMLCanvasElement|null,w=el?.clientWidth;if(el&&w)drawArena(el,fit(el,w,w*H/W,false),c,1,builds[save.annexes[i]].modules,paddleSize(),false);});
}

let uiTimer=0,saveTimer=0;
function frame(t:number){
 const dt=Math.min((t-last)/1000||0,.033);last=t;
 if(started&&!paused){update(dt);uiTimer+=dt;saveTimer+=dt;if(uiTimer>.3){renderStats();renderUI();uiTimer=0;}if(saveTimer>2){persist();saveTimer=0;}}
 else if(!started)stepCourt(attract,demoSave,{stage:0,modules:[],risk:0,manual:false,target:285,cooling:0,batteryBonus:1},dt,{pay:()=>{}});
 renderLive(dt);draw();requestAnimationFrame(frame);
}
serve();renderUI();renderStats();requestAnimationFrame(frame);window.addEventListener('pagehide',persist);
