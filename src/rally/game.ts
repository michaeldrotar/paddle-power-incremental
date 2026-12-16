import './game.css';
import { createCampaign, parseCampaign, tick, startRound, buy, cost, cap, unlocked, revealed, blueprintNote, stats, controlTarget, takeoverCost, takeover, useFocus, clock, storyBeats, acknowledgeStory, upgradeEffect, SLIP, guide, cooperative, type Ball, type Campaign, type Stat, type Style, type Policy, type Track } from './model.ts';
import { STEP, simStep, type SimReport } from './simulation.ts';
import { createScenario, scenarios, type ScenarioId } from './scenarios.ts';
import { applyAutomationBuild, type AutomationBuild } from './automation-builds.ts';
import { createAutomationPanel } from './automation-panel.ts';
import { PaddleControls, movementKeys } from './controls.ts';
import { introLight,introNarrationOpacity,INTRO_RETURNS } from './intro.ts';
import { drawCourt, journal, fitCourt, toScreen, courtY, upright, lights, type Float } from './view.ts';
import { labMarkup } from './lab-markup.ts';
const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
// 24-unit stroke icons.
const icon: Record<Stat | 'menu' | 'pause' | 'core', string> = {
    recovery: 'M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7',
    endurance: 'M5 12a7 7 0 1 0 14 0a7 7 0 1 0-14 0M9.5 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
    capacity: 'M7 6h10v15H7zM10 3h4v3M10 11h4M10 16h4',
    analysis: 'M5 12a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 2v6M12 16v6M2 12h6M16 12h6',
    reach: 'M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4',
    drive: 'M5 6l6 6-6 6M13 6l6 6-6 6',
    attack: 'M4 18C6 8 14 5 20 11M20 5v6h-6',
    bank1: 'M4 4l8 14 8-14M3 21h18',
    bank2: 'M2 4l5 14 5-14 5 14 5-14M2 21h20',
    income: 'M13 2L4 14h7l-1 8 9-12h-7z',
    automation: 'M7 8h10a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3zM12 4v4M9.5 13v1.5M14.5 13v1.5',
    sync: 'M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4',
    mateDrive: 'M5 6l6 6-6 6M13 6l6 6-6 6',
    mateReach: 'M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4',
    mateCooling: 'M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7',
    mateSight: 'M5 12a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 2v6M12 16v6M2 12h6M16 12h6',
    orbSpeed: 'M13 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M3 9h7M5 15h5',
    aim: 'M4 18 20 6M4 18l16-4M4 18l16 2',
    aimAssist: 'M4 18 20 6M4 18l16-4M4 18l16 2M17 18h4M19 16v4',
    glimmer: lights.glimmer.glyph, frost: lights.frost.glyph, gust: lights.gust.glyph, drift: lights.drift.glyph, eddy: lights.eddy.glyph, mirror: lights.mirror.glyph, prism: lights.prism.glyph,
    menu: 'M4 7h16M4 12h16M4 17h16',
    pause: 'M8 5v14M16 5v14',
    core: 'M10 3h4v18h-4zM6 8v8M18 8v8'
};
const trackName: Record<Track, string> = { you: 'You', partner: 'Your partner', orb: 'The orb', court: 'The court' };
/** Where each part sits on the machine schematic, in grid cells around your paddle's core at the centre. */
const CORE: [number, number] = [3, 3];
const at: Record<Stat, [number, number]> = { drive: [0, 3], endurance: [1, 3], recovery: [2, 3], capacity: [1, 2], reach: [2, 4], attack: [1, 4], aim: [2, 2], orbSpeed: [3, 2], income: [3, 1], sync: [3, 0], analysis: [3, 4], bank1: [3, 5], bank2: [3, 6], automation: [4, 5], aimAssist: [5, 5], glimmer: [4, 2], frost: [4, 1], gust: [5, 1], eddy: [6, 1], drift: [5, 2], mirror: [6, 2], prism: [5, 0], mateReach: [5, 3], mateSight: [6, 3], mateCooling: [5, 4], mateDrive: [6, 4] };
/** Assembly labels sit in empty cells beside their parts. */
const assemblies: [Track, number, number][] = [['orb', 2, 0], ['court', 6, 0], ['partner', 6, 5]];
const partState = (s: Campaign, k: Stat) => s.levels[k] ? 'built' : unlocked(s, k) ? 'open' : 'plan';
/** The part shown in detail: the one pointed at or focused, else the first that can be built now. */
let selected: Stat | null = null;
function selection(s: Campaign) {
    const shown = (Object.keys(stats) as Stat[]).filter(k => revealed(s, k));
    return selected && shown.includes(selected) ? selected : shown.find(k => affordable(s, k)) ?? shown.find(k => unlocked(s, k) && s.levels[k] < cap(s, k)) ?? shown[0];
}
function schematic(s: Campaign) {
    const shown = (Object.keys(stats) as Stat[]).filter(k => revealed(s, k)), cell = ([c, r]: [number, number]) => `--c:${c};--r:${r}`;
    const wires = shown.map(k => { const [x1, y1] = stats[k].parent ? at[stats[k].parent!] : CORE, [x2, y2] = at[k]; return `<line class="wire" data-state="${partState(s, k)}" x1="${x1 + .5}" y1="${y1 + .5}" x2="${x2 + .5}" y2="${y2 + .5}"/>`; }).join('');
    const labels = assemblies.filter(([t]) => shown.some(k => stats[k].track === t)).map(([t, c, r]) => `<span class="assembly" style="${cell([c, r])}">${trackName[t]}</span>`).join('');
    const nodes = shown.map(k => { const lv = s.levels[k], max = lv >= cap(s, k), st = partState(s, k); return `<button class="node" data-stat="${k}" data-state="${st}" style="${cell(at[k])}" aria-label="${stats[k].name}${lv ? `, level ${lv}` : ''}"${st === 'plan' ? ' aria-disabled="true"' : ''}><span class="node-icon">${svg(icon[k])}${lv ? `<b class="node-level">${max ? 'MAX' : lv}</b>` : ''}</span><span class="node-name">${stats[k].name}</span>${st === 'plan' || max ? '' : `<span class="node-price">${money(cost(s, k))} e</span>`}</button>`; }).join('');
    return `<div class="board"><svg class="wires" viewBox="0 0 7 7" preserveAspectRatio="none" aria-hidden="true">${wires}</svg>${labels}<div class="node core" style="${cell(CORE)}" aria-hidden="true"><span class="node-icon">${svg(icon.core)}</span><span class="node-name">Your paddle</span></div>${nodes}</div>`;
}
function partDetails(s: Campaign, k: Stat) {
    const lv = s.levels[k], max = lv >= cap(s, k), st = partState(s, k), effect = upgradeEffect(s, k);
    const action = st === 'plan' ? `<p class="part-note">${blueprintNote(s, k)}</p>` : max ? '<p class="part-note">Fully built.</p>' : `<button class="build" data-build="${k}"${s.capital < cost(s, k) ? ' disabled' : ''}>${lv ? 'Upgrade' : 'Build'} · ${money(cost(s, k))} e</button>`;
    return `<div class="part-head"><span class="node-icon">${svg(icon[k])}</span><div><small>${trackName[stats[k].track]}${lv ? ` · Level ${lv}` : ''}</small><h3>${stats[k].name}</h3></div></div><p>${stats[k].description}</p>${effect === stats[k].description ? '' : `<em>${effect}</em>`}${action}`;
}
const svg = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
function replay(el: HTMLElement, className: string) { el.classList.remove(className); void el.offsetWidth; el.classList.add(className); }
const markup = new Map<string, string>();
const html = (selector: string, value: string) => {
    if (markup.get(selector) !== value) {
        const active=document.activeElement as HTMLElement|null;
        const stat=$(selector).contains(active)?active?.dataset.stat:undefined;
        $(selector).innerHTML = value;
        markup.set(selector, value);
        if(stat)($(selector).querySelector<HTMLButtonElement>(`[data-stat="${stat}"]:enabled`) ?? $(selector).querySelector<HTMLButtonElement>('button:enabled') ?? $('#workshop-close')).focus({preventScroll:true});
    }
};
function load() {
    try {
        return parseCampaign(localStorage.getItem('hostile-rally-v4') ?? localStorage.getItem('hostile-rally-v3'));
    }
    catch {
        return createCampaign();
    }
}
type Screen = 'opening' | 'playing' | 'signal' | 'menu' | 'upgrades' | 'journal' | 'lab';
type CareerScreen = 'opening' | 'playing' | 'signal' | 'upgrades';
type SandboxKind = 'story' | 'director' | ScenarioId;
interface Sandbox {
    kind: SandboxKind;
    automationBuild?: AutomationBuild;
    career: { screen: CareerScreen; operator: boolean; selected: Stat | null; taught: boolean; tipsShown: Set<string> };
}
let screen: Screen = 'opening';
let menuOrigin: CareerScreen = 'opening';
let devMode = true;
try { devMode = localStorage.getItem('paddle-power-dev-mode') !== 'off'; } catch {}
let promptDevice:'keyboard'|'pointer'|'touch'=matchMedia('(pointer:coarse)').matches?'touch':'keyboard';
const paddleInput = new PaddleControls();
let observedRound = 0;
let live = load(), state = live, operator = live.levels.automation > 0, speed = 1, accumulator = 0, previous = 0, uiTime = 0, saveTime = 0, report: SimReport | null = null, worker: Worker | null = null, policy: Policy = 'adaptive', trail = new Map<Ball, { x: number; y: number }[]>(), seenReturns = 0;
let sandbox: Sandbox | null = null, careerStarted = false;
let shownShop = '', floats: Float[] = [], gained = 0, floatTime = 0, tipTime = 0, taught = false, shownScore = '', earnings: { t: number; e: number }[] = [], rate = 0;
let tipsShown = new Set<string>();
const isDirector = () => sandbox?.kind === 'director';
const activeScenario = () => {
    const kind = sandbox?.kind;
    return kind && kind !== 'story' && kind !== 'director' ? kind : null;
};
const scenarioIds = Object.keys(scenarios) as ScenarioId[];
const scenarioButtons = scenarioIds.map(id => `<button id="${id}" class="game-prompt menu-tool">${scenarios[id]}</button>`).join('');
const sandboxActions = (prefix = '', style = '') => `<button id="${prefix}restart-scenario" class="${style}" hidden>Restart scenario</button><button id="${prefix}exit-sandbox" class="${style}" hidden>Return to career</button>`;
$('#app').innerHTML = `<section id="opening" class="opening-screen" data-screen="opening"><div class="opening-scene" aria-hidden="true"><i class="scene-paddle"></i><i class="scene-light"></i></div><button id="opening-menu" class="menu-entry" aria-label="Open menu">${svg(icon.menu)}<small data-dev-label>Dev mode on</small></button><div class="opening-title"><small>A LITTLE MOTION GOES A LONG WAY</small><h1>Paddle Power<span>Incremental</span></h1><button id="play" class="game-prompt">Begin</button><button id="opening-back" hidden>Return to career</button></div></section><main id="game-screen" class="game" hidden><header class="hud"><div class="hud-side"><div id="progress-bar" class="wallet" hidden><span class="bolt">${svg(icon.income)}</span><strong id="capital">0 <small>e</small></strong><span id="return-pay"></span></div></div><div class="hud-center"><div class="score" aria-label="Score"><b id="player-score">0</b><span id="score-label">returns</span><b id="enemy-score"></b></div><span id="court-status"></span></div><div class="hud-side end"><button id="menu-open" class="menu-entry" aria-label="Open menu">${svg(icon.pause)}<small data-dev-label>DEV</small></button></div></header><div id="sandbox-banner" hidden><span id="sandbox-label">DIRECTOR SANDBOX</span><label id="speed-control"><select id="watch-speed"><option value="1">1× real time</option><option value="10">10×</option><option value="100">100×</option></select></label>${sandboxActions()}</div>
<section class="arena"><canvas id="rally-canvas" tabindex="0" aria-label="Paddle Power Incremental. Drag or use W and S to move. Space pauses."></canvas><p id="intro-narration" class="intro-narration" role="status" aria-live="polite"></p><div id="move-hint" class="move-hint" aria-hidden="true" hidden><span class="hint-dot"></span><span class="hint-keys"><kbd class="key-back"></kbd><kbd class="key-forward"></kbd></span></div><p id="quiet-hint" class="tip" role="status"></p><div id="story-overlay" class="story" hidden><div id="chapters" class="chapters" aria-hidden="true"></div><span class="signal">— THE LIGHT BETWEEN YOU —</span><h1 id="story-title"></h1><p id="story-text"></p><button id="story-continue" class="game-prompt" aria-label="Continue"><span>Continue</span><span id="continue-input" aria-hidden="true">Enter</span></button></div><div id="result-overlay" class="point-message" hidden><span id="result-title"></span><small id="result-body"></small><button id="next-round">Birth a new orb</button></div></section>
<footer class="dock"><div class="abilities"><button id="focus" class="ability" hidden><span class="ability-icon">${svg(icon.recovery)}</span><span id="focus-label" class="ability-label">Cool</span></button><button id="operator" class="ability" hidden><span class="ability-icon">${svg(icon.automation)}</span><span id="operator-label" class="ability-label">Assistant off</span></button><button id="generator" class="ability" hidden><span class="ability-icon">${svg(icon.sync)}</span><span id="generator-label" class="ability-label">Close circuit</span></button></div></footer><section id="workshop" class="shop" aria-labelledby="workshop-title" hidden><div class="shop-content"><div class="sheet-head"><div class="sheet-title"><small id="workshop-signal"></small><h2 id="workshop-title"></h2></div><div class="wallet"><span class="bolt">${svg(icon.income)}</span><strong id="shop-capital">0</strong></div><button id="workshop-close" class="serve">Birth a new orb</button></div><p id="workshop-note" class="sheet-note"></p><div class="machine"><div id="training" role="group" aria-label="Machine schematic"></div><aside id="part" aria-live="polite"></aside></div><div id="ownership" hidden><p id="control-label"></p><span class="meter"><i id="control-fill"></i></span><button id="acquire-open">Link another court</button></div></div></section></main>
<section id="menu" class="state-screen pause-screen" data-screen="menu" aria-labelledby="menu-title" hidden><header class="pause-heading"><small>PADDLE POWER / INCREMENTAL</small><h1 id="menu-title">Paused</h1><p id="career-time"></p></header><div class="pause-columns"><nav class="pause-actions" aria-label="Pause menu"><button id="menu-close" class="game-prompt menu-action"><span id="resume-label">Resume</span><kbd>Esc</kbd></button><button id="audio" class="game-prompt menu-action" aria-pressed="false">Sound <span id="audio-value">off</span></button><button id="journal-open" class="game-prompt menu-action">The signal</button><button id="story-preview" class="game-prompt menu-action">Replay opening</button>${sandboxActions('menu-', 'game-prompt menu-action')}</nav><aside class="dev-section" aria-label="Development"><button id="dev-toggle" class="game-prompt menu-action" aria-pressed="true">Dev mode <span id="dev-value">on</span></button><p class="dev-description">Playtest scenarios, simulator and instant career reset.</p><div id="dev-tools">${scenarioButtons}<button id="lab-open" class="game-prompt menu-tool"><span>Simulator</span><small>Advance time rapidly. Watch any stage at 1×.</small></button><button id="reset" class="game-prompt menu-tool"><span>Quick reset</span><small>Erase this career and restart the opening.<br>Immediate. No confirmation.</small></button></div></aside></div><footer class="pause-footer"><p id="save-label">Saved on this browser</p><p class="menu-keyboard-hint">↑ ↓ Select · Enter Choose · Esc Back</p></footer></section>
<section id="journal" class="state-screen" data-screen="journal" hidden><div class="sheet-head"><h2>The signal</h2><button id="journal-close" aria-label="Back to menu">←</button></div><div id="journal-entries"></div></section>
${labMarkup}`;
const canvas = $<HTMLCanvasElement>('#rally-canvas'), ctx = canvas.getContext('2d')!;
const comparison = createAutomationPanel(build => launchScenario('first-automation', build));
$('#workshop-note').before(comparison.element);
document.querySelectorAll<HTMLElement>('.state-screen').forEach(el => { const content = document.createElement('div'); content.className = 'screen-content'; while (el.firstChild)
    content.append(el.firstChild); el.append(content); });
function setScreen(next: Screen) {
    paddleInput.suspend(state.player.y); accumulator = 0; screen = next; render();
    if (next === 'playing') canvas.focus();
    else if (next === 'signal') $('#story-continue').focus();
    else if (next === 'menu') $('#menu-close').focus();
    else if (next === 'opening') $('#play').focus();
    else if (next === 'lab') $('#lab-close').focus();
    else if (next === 'journal') $('#journal-close').focus();
    else if (next === 'upgrades') ($(`#training [data-stat="${selection(state)}"]`) ?? $('#workshop-close')).focus({ preventScroll: true });
}
function openMenu() {
    if (screen === 'opening' || screen === 'playing' || screen === 'signal' || screen === 'upgrades') menuOrigin = screen;
    persist();
    setScreen('menu');
}
function resume() { setScreen(menuOrigin); }
function rebaseRound() { observedRound = state.round; paddleInput.rebase(state.player.y); }
/** By hand, upgrades wait for a rest. Once the paddle plays itself, they stay open beside the court. */
const playsItself = () => !isDirector() && (state.synchronized || operator && state.levels.automation > 0);
const affordable = (s: Campaign, k: Stat) => unlocked(s, k) && s.levels[k] < cap(s, k) && s.capital >= cost(s, k);
/** By hand, every point ends at the upgrades; a new orb is born when the player is ready. */
function restStop() { if (state.phase === 'break' && state.story > 0 && state.storySeen === state.story && !playsItself() && !isDirector()) setScreen('upgrades'); }
function serve() { startRound(state); rebaseRound(); render(); canvas.focus(); }
const money = (n: number) => Intl.NumberFormat('en', { notation: n >= 1e6 ? 'compact' : 'standard', maximumFractionDigits: 0 }).format(n);
let sound = false, audio: AudioContext | undefined, lastSound = 0;
function persist() {
    if (!sandbox && careerStarted) saveCareer();
}
function saveCareer() {
    try {
        localStorage.setItem('hostile-rally-v4', JSON.stringify(live));
        $('#save-label').textContent = 'Saved on this browser';
    }
    catch {
        $('#save-label').textContent = 'Storage unavailable · session only';
    }
}
function beep(freq: number) {
    if (!sound || performance.now() - lastSound < 60)
        return;
    lastSound = performance.now();
    audio ??= new AudioContext();
    const o = audio.createOscillator(), g = audio.createGain();
    o.connect(g);
    g.connect(audio.destination);
    o.frequency.value = freq;
    g.gain.setValueAtTime(.025, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .08);
    o.start();
    o.stop(audio.currentTime + .09);
}
function render() {
    const s = state, director = isDirector(), scenario = activeScenario();
    if (director && screen === 'playing')
        s.storySeen = s.story;
    const pending = s.storySeen < s.story;
    updateInputHints();
    if ((screen === 'playing' || screen === 'signal') && pending)
        screen = 'signal';
    if (screen === 'signal' && !pending)
        screen = 'playing';
    const visibleState: Record<string, Screen> = { 'opening': 'opening', 'menu': 'menu', 'journal': 'journal', 'lab': 'lab' };
    document.querySelectorAll<HTMLElement>('[data-screen]').forEach(el => { el.hidden = visibleState[el.dataset.screen!] !== screen; });
    $('#game-screen').hidden = screen !== 'playing' && screen !== 'signal' && screen !== 'upgrades';
    const shop = screen === 'upgrades' ? 'rest' : screen === 'playing' && playsItself() ? 'dock' : '';
    $('#game-screen').dataset.shop = shop;
    $('#workshop').hidden = !shop;
    $('#workshop-close').hidden = shop !== 'rest';
    const comparingCourt = scenario === 'first-automation';
    comparison.render(s, comparingCourt && !!shop);
    if (shop) {
        const r = s.lastResult, rest = shop === 'rest';
        $('#workshop-signal').textContent = rest ? `You ${s.playerScore} · ${s.enemyScore} Partner · ${money(s.roundIncome)} e this volley` : 'The paddle plays itself';
        $('#workshop-title').textContent = !rest ? 'Tune the rhythm.' : r?.won ? 'Point to you.' : 'The orb slipped past.';
        $('#workshop-note').textContent = rest ? r?.reason ?? '' : '';
    }
    $('#game-screen').classList.toggle('learning', !s.intro.completed);
    const light=introLight(s);
    const presence=!s.intro.completed?0:s.intro.hits<INTRO_RETURNS?1:s.intro.handoff;
    document.documentElement.style.setProperty('--intro-light',String(light));
    document.documentElement.style.setProperty('--game-presence',String(presence));
    $('.score').style.visibility=presence===0?'hidden':'visible';
    const narration=$('#intro-narration');
    if(narration.textContent!==s.intro.narration)narration.textContent=s.intro.narration;
    narration.hidden=pending||s.phase!=='rally'||s.intro.completed&&s.intro.narrationAge>=11;
    narration.style.opacity=String(introNarrationOpacity(s));
    $('#play').textContent = s.phase === 'ready' ? 'Begin' : 'Continue';
    $('#opening-back').hidden = !sandbox;
    $('#menu-title').textContent = menuOrigin === 'opening' ? 'Main menu' : 'Paused';
    $('#resume-label').textContent = menuOrigin === 'opening' ? 'Back to title' : 'Resume';
    $('#dev-toggle').setAttribute('aria-pressed', String(devMode));
    $('#dev-value').textContent = devMode ? 'on' : 'off';
    $('#dev-tools').hidden = !devMode;
    document.querySelectorAll<HTMLElement>('[data-dev-label]').forEach(el => { el.hidden = !devMode; });
    $('#sandbox-banner').hidden = !sandbox;
    $('#sandbox-label').textContent = scenario ? scenarios[scenario] : director ? 'DIRECTOR SANDBOX' : 'STORY PREVIEW · career untouched';
    $('#sandbox-banner').classList.toggle('scenario', !!scenario);
    for (const prefix of ['', 'menu-']) {
        $(`#${prefix}restart-scenario`).hidden = !scenario;
        $(`#${prefix}exit-sandbox`).hidden = !sandbox;
    }
    $('#speed-control').hidden = !director;
    // By hand the score is Pong's; once the paddle plays itself, the volley is what counts.
    const shared = cooperative(s, { automation: operator, director });
    const score = shared ? String(s.returns) : `${s.playerScore}:${s.enemyScore}`;
    $('#player-score').textContent = shared ? String(s.returns) : String(s.playerScore);
    $('#enemy-score').textContent = shared ? '' : String(s.enemyScore);
    $('#score-label').textContent = shared ? 'returns' : 'you · partner';
    if (score !== shownScore && (shared ? s.returns > 0 : s.playerScore + s.enemyScore > 0)) replay($('.score'), 'pop');
    shownScore = score;
    $('#capital').innerHTML = `${money(s.capital)}<small>e</small>`;
    $('#shop-capital').textContent = money(s.capital);
    // The opening is story alone: energy and score arrive with the first real rally.
    $('#progress-bar').hidden = !s.intro.completed || pending;
    $('#story-overlay').hidden = !pending;
    $('#result-overlay').hidden = s.phase !== 'break' || pending || screen === 'upgrades' || 3 - s.breakTime < SLIP;
    if (pending) {
        const beat = storyBeats[s.storySeen]!;
        $('#story-title').textContent = beat.title;
        $('#story-text').textContent = beat.text;
        html('#chapters', storyBeats.flatMap((b, i) => b ? [`<i class="${i < s.storySeen ? 'seen' : i === s.storySeen ? 'now' : ''}"></i>`] : []).join(''));
    }
    if (s.phase === 'break') {
        const r = s.lastResult;
        $('#result-title').textContent = !r ? 'Ready.' : r.won ? 'Point to you.' : 'The orb slipped past.';
        $('#result-body').textContent = r ? `${money(s.roundIncome)} e gathered · ${r.reason}` : '';
    }
    $('#court-status').textContent = director ? 'DIRECTOR' : s.synchronized ? 'IN UNISON' : operator && s.levels.automation ? 'ASSISTANT' : '';
    $('#return-pay').textContent = !s.intro.completed ? '' : playsItself() ? (rate ? `${money(rate)} e / min` : '') : s.phase === 'rally' && s.roundIncome ? `+${money(s.roundIncome)} this volley` : '';
    $('#focus').hidden = s.story < 3;
    $('#focus-label').textContent = s.focusCooldown > 0 ? `${Math.ceil(s.focusCooldown)}s` : 'Cool';
    $('#focus').style.setProperty('--cd', String(Math.min(1, s.focusCooldown / 24)));
    $('#focus').toggleAttribute('disabled', s.focusCooldown > 0 || s.phase !== 'rally' || pending);
    $('#operator').hidden = !s.levels.automation;
    $('#operator-label').textContent = operator ? 'Assistant on' : 'Assistant off';
    $('#operator').classList.toggle('active', operator);
    $('#generator').hidden = !s.levels.sync;
    $('#generator-label').textContent = s.synchronized ? 'Circuit running' : 'Close circuit';
    $('#generator').classList.toggle('active', s.synchronized);
    if (shop) {
        html('#training', schematic(s));
        const chosen = selection(s);
        html('#part', partDetails(s, chosen));
        for (const b of document.querySelectorAll<HTMLElement>('#training [data-stat]')) { const k = b.dataset.stat as Stat; b.classList.toggle('ready', affordable(s, k)); b.toggleAttribute('aria-current', k === chosen); b.style.setProperty('--p', String(Math.min(1, s.capital / cost(s, k)))); }
        if (shop !== shownShop) {
            if (comparingCourt) $('#workshop').scrollTop = 0;
            else $(`#training [data-stat="${chosen}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' });
        }
    }
    shownShop = shop;
    $('#ownership').hidden = s.story < 6;
    $('#acquire-open').textContent = 'Link another court';
    $('#control-label').textContent = `${s.control.toFixed(1)} / ${controlTarget(s)} connection · ${money(takeoverCost(s))} e to link a court`;
    $('#control-fill').style.width = `${Math.min(1, s.control / controlTarget(s)) * 100}%`;
    $('#acquire-open').toggleAttribute('disabled', s.control < controlTarget(s) || s.capital < takeoverCost(s));
    // Controls are taught once, in context: the hint waits for the first deliberate move after movement awakens.
    const teach = screen === 'playing' && !pending && (!sandbox || scenario === 'first-contact') && !s.intro.completed && s.intro.hits > 0 && !taught;
    $('#move-hint').hidden = !teach;
    if (teach) {
        const [x, y] = toScreen(130, s.player.y), hint = $('#move-hint');
        hint.style.left = `${x}px`; hint.style.top = `${y}px`; hint.dataset.axis = upright() ? 'x' : 'y';
    }
    // Tips appear once, when they first become relevant, then fade.
    const prediction = s.phase === 'rally' ? guide(s) : null;
    const forecastHint = prediction && prediction.landing === null ? (s.levels.bank2 ? 'This shot goes beyond two wall bounces.' : s.levels.bank1 ? 'Two wall bounces. A deeper forecast is needed.' : 'The wall hides this landing. Research a one-bounce forecast.') : null;
    const tip = !s.intro.completed ? '' : s.story >= 2 && !pending ? (s.player.locked ? 'Let it cool. The drive will restart.' : s.synchronized ? 'The rhythm is carrying itself.' : forecastHint ?? 'Moving heats the drive. Heat adds speed. Stop before it burns.') : '';
    if (tip && screen === 'playing' && !director && !tipsShown.has(tip)) { tipsShown.add(tip); $('#quiet-hint').textContent = tip; tipTime = 6; }
    $('#quiet-hint').classList.toggle('show', tipTime > 0);
    $('#career-time').textContent = `${clock(s.time)} · ${s.takeovers} courts linked · ${s.sharedReturns} shared returns`;
    html('#journal-entries', journal(s));
}
$('#play').onclick = () => { if (!sandbox) careerStarted = true; startRound(state); rebaseRound(); setScreen('playing'); };
$('#story-continue').onclick = () => { acknowledgeStory(state); persist(); render(); canvas.focus(); restStop(); };
$('#next-round').onclick = serve;
$('#story-preview').onclick = () => enterSandbox('story', createCampaign(), 'opening');
$('#menu-open').onclick = openMenu;
$('#opening-menu').onclick = openMenu;
$('#menu-close').onclick = resume;
$('#dev-toggle').onclick = () => {
    devMode = !devMode;
    if (!devMode) {
        if (worker) $('#lab-cancel').click();
        if (isDirector() || activeScenario()) leaveSandbox('menu');
    }
    try { localStorage.setItem('paddle-power-dev-mode', devMode ? 'on' : 'off'); } catch {}
    render();
};
$('#workshop-close').onclick = () => { setScreen('playing'); serve(); };
$('#journal-open').onclick = () => setScreen('journal');
$('#journal-close').onclick = () => setScreen('menu');
$('#audio').onclick = () => {
    sound = !sound;
    $('#audio-value').textContent = sound ? 'on' : 'off';
    $('#audio').setAttribute('aria-pressed', String(sound));
    if (sound)
        beep(440);
};
$('#focus').onclick = () => { useFocus(state); render(); canvas.focus(); };
$('#operator').onclick = () => { operator = !operator; render(); canvas.focus(); };
$('#generator').onclick = () => { state.synchronized = !state.synchronized; startRound(state); persist(); render(); };
function purchase(k: Stat) {
    if (!buy(state, k)) return;
    // The first assistant takes over at once: the next rally plays itself.
    if (k === 'automation' && state.levels.automation === 1) operator = true;
    beep(660);
    persist();
    render();
}
const partAt = (e: Event) => (e.target as HTMLElement).closest<HTMLElement>('#training [data-stat]')?.dataset.stat as Stat | undefined;
const choose = (k: Stat) => { if (k !== selected) { selected = k; render(); } };
// A mouse points at a part to inspect it and clicks to build; touch taps once to inspect and again to build.
$('#training').onpointerover = e => { const k = partAt(e); if (k && e.pointerType === 'mouse') choose(k); };
$('#training').addEventListener('focusin', e => { const k = partAt(e); if (k && (e.target as HTMLElement).matches(':focus-visible')) choose(k); });
$('#training').onclick = e => { const k = partAt(e); if (!k) return; if (k === selection(state)) purchase(k); else choose(k); };
$('#part').onclick = e => { const k = (e.target as HTMLElement).closest<HTMLElement>('[data-build]')?.dataset.build as Stat | undefined; if (k) purchase(k); };
$('#acquire-open').onclick = () => {
    if (takeover(state, (['wall', 'trickster', 'marathon', 'press'] as Style[])[state.rival % 4])) {
        persist();
        render();
        setScreen('playing');
    }
};
function pointerInput(e: PointerEvent, pressed = false) { if (screen !== 'playing' || isDirector() || state.synchronized)
    return; const rect = canvas.getBoundingClientRect(); const y = courtY(e.clientX - rect.left, e.clientY - rect.top); if (paddleInput.pointer(y, e.movementX, e.movementY, pressed)){operator = false;inputDevice(e.pointerType==='touch'?'touch':'pointer');learnMovement();} }
/** Movement only counts as learned once the paddle is awake enough to move. */
function learnMovement() { if (state.intro.hits > 0 || state.intro.completed) taught = true; }
// Once the paddle plays itself, only a press or drag takes over, so the mouse can reach the upgrades.
canvas.onpointermove = e => { if (e.pointerType === 'mouse' && !playsItself() || e.buttons)
    pointerInput(e); };
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); pointerInput(e, true); canvas.focus(); };
type Shortcut={key:string;selector:string;label?:string};
const sandboxShortcuts: Shortcut[] = [{key:'r',selector:'#restart-scenario'}, {key:'b',selector:'#exit-sandbox'}];
const shortcuts:Partial<Record<Screen,Shortcut[]>>={
 opening:[{key:'enter',selector:'#play'},{key:'escape',selector:'#opening-menu'},{key:'b',selector:'#opening-back'}],
 playing:[{key:'escape',selector:'#menu-open',label:'Esc'},{key:' ',selector:'#menu-open',label:'Esc'}, {key:'e',selector:'#focus'}, {key:'a',selector:'#operator'}, {key:'c',selector:'#generator'}, {key:'enter',selector:'#next-round'}, ...sandboxShortcuts],
 signal:sandboxShortcuts,
 menu:[{key:'escape',selector:'#menu-close'}, {key:'s',selector:'#audio'}, {key:'j',selector:'#journal-open'}, {key:'o',selector:'#story-preview'}, {key:'d',selector:'#dev-toggle'}, {key:'l',selector:'#lab-open'}, {key:'r',selector:'#menu-restart-scenario'}, {key:'b',selector:'#menu-exit-sandbox'}, ...scenarioIds.map((id, index) => ({key:String(index + 1),selector:`#${id}`}))],
 upgrades:[{key:'escape',selector:'#workshop-close'}, {key:'c',selector:'#acquire-open'}, ...sandboxShortcuts],
 journal:[{key:'escape',selector:'#journal-close'}],lab:[{key:'escape',selector:'#lab-close'},{key:'r',selector:'#lab-run'},{key:'w',selector:'#watch-opening'},{key:'x',selector:'#lab-cancel'},{key:'d',selector:'#export-report'}]
};
for(const action of new Set(Object.values(shortcuts).flat())){
 const el=$(action.selector);el.dataset.shortcut=action.label??({enter:'Enter',escape:'Esc'}[action.key]??action.key.toUpperCase());
 const key=action.key===' '?'Space':action.key==='escape'?'Escape':action.key==='enter'?'Enter':action.key.toUpperCase();
 el.setAttribute('aria-keyshortcuts',[el.getAttribute('aria-keyshortcuts'),key].filter(Boolean).join(' '));
}
function updateInputHints(){
 document.documentElement.dataset.input=promptDevice;
 $('#continue-input').hidden=promptDevice!=='keyboard';
}
function inputDevice(device:typeof promptDevice){promptDevice=device;updateInputHints();}
function usable(el:HTMLElement|null):el is HTMLElement{return !!el&&el.getClientRects().length>0&&!el.matches(':disabled');}
window.addEventListener('pointerdown',e=>inputDevice(e.pointerType==='touch'?'touch':'pointer'));
window.addEventListener('keydown', e => {
 const k=e.key.toLowerCase();
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 if(!['shift','control','alt','meta'].includes(k))inputDevice('keyboard');
 const nativeConfirm=(k==='enter'||k===' ')&&(e.target as HTMLElement).matches('button,a');
 if(screen==='signal'&&(k==='enter'||k===' ')&&!nativeConfirm){e.preventDefault();if(!e.repeat)$('#story-continue').click();return;}
 const field=(e.target as HTMLElement).matches('input,select,textarea');
 if(k==='escape'){
  e.preventDefault();if(e.repeat)return;
  if(screen==='signal')openMenu();
  else{const action=shortcuts[screen]?.find(a=>a.key===k);if(action)$(action.selector).click();}
  return;
 }
 if(field)return;
 const part=(document.activeElement as HTMLElement|null)?.closest<HTMLElement>('#training [data-stat]');
 if(part&&k.startsWith('arrow')){
  // Arrows follow the schematic: the nearest part in that direction.
  e.preventDefault();
  const [dx,dy]=({arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]} as Record<string,number[]>)[k]??[0,0],[x,y]=at[part.dataset.stat as Stat];
  const next=[...document.querySelectorAll<HTMLElement>('#training [data-stat]')].map(el=>{const [nx,ny]=at[el.dataset.stat as Stat],along=(nx-x)*dx+(ny-y)*dy;return {el,along,score:along+Math.abs((nx-x)*dy-(ny-y)*dx)*2};}).filter(o=>o.along>0).sort((a,b)=>a.score-b.score)[0];
  next?.el.focus();return;
 }
 if(screen!=='playing'&&screen!=='signal'&&(k==='arrowup'||k==='arrowdown')){
  e.preventDefault();
  const container=screen==='upgrades'?$('#workshop'):$('#'+screen);
  const choices=[...container.querySelectorAll<HTMLElement>('button,a[href]')].filter(usable);
  const current=choices.indexOf(document.activeElement as HTMLElement);
  choices[(current+(k==='arrowdown'?1:-1)+choices.length)%choices.length]?.focus();return;
 }
 // Enter and Space activate focused buttons through the browser's native behavior.
 if(!nativeConfirm){
  const action=shortcuts[screen]?.find(a=>a.key===k);
  const el=action?$(action.selector):null;
  if(usable(el)){e.preventDefault();if(!e.repeat){el.focus({preventScroll:true});el.click();}return;}
 }
 if(screen!=='playing')return;
 if(movementKeys.has(k)){e.preventDefault();paddleInput.keyDown(k);learnMovement();if(!isDirector())operator=false;}
});
window.addEventListener('keyup', e => paddleInput.keyUp(e.key));
window.addEventListener('blur', () => { paddleInput.suspend(state.player.y); persist(); });
window.addEventListener('pagehide', persist);
$('#reset').onclick = () => {
    if (!devMode) return;
    worker?.terminate(); worker = null; report = null;
    $('#lab-run').removeAttribute('disabled');
    $('#lab-cancel').setAttribute('disabled', '');
    $('#export-report').setAttribute('disabled', '');
    $<HTMLProgressElement>('#lab-progress').value = 0;
    markup.delete('#lab-result');
    html('#lab-result', 'Choose a duration. A 24-hour run usually takes a few seconds.');
    html('#lab-checkpoints', '');
    live = createCampaign(); state = live; sandbox = null; careerStarted = false;
    operator = false; selected = null; taught = false; tipsShown = new Set();
    saveTime = 0; menuOrigin = 'opening'; clearRunDisplay(); saveCareer(); setScreen('opening');
};
function clearRunDisplay() {
    speed = 1;
    previous = 0;
    trail.clear();
    floats = []; gained = 0; floatTime = 0; tipTime = 0;
    earnings = []; rate = 0; shownScore = ''; seenReturns = state.returns;
    rebaseRound();
    $<HTMLSelectElement>('#watch-speed').value = '1';
}
function enterSandbox(kind: SandboxKind, next: Campaign, nextScreen: Screen = 'playing', automationBuild?: AutomationBuild) {
    persist();
    sandbox = { kind, automationBuild, career: sandbox?.career ?? { screen: menuOrigin, operator, selected, taught, tipsShown } };
    state = next;
    operator = state.levels.automation > 0;
    selected = null; taught = false; tipsShown = new Set();
    clearRunDisplay();
    setScreen(nextScreen);
}
function watch(s: Campaign) { enterSandbox('director', structuredClone(s)); }
function launchScenario(id: ScenarioId, build?: AutomationBuild) {
    if (!devMode) return;
    const next = createScenario(id);
    if (id === 'first-automation') {
        comparison.begin(next, build);
        if (build) applyAutomationBuild(next, build);
    }
    if (next.phase === 'ready') startRound(next);
    enterSandbox(id, next, 'playing', build);
}
for (const id of scenarioIds) $(`#${id}`).onclick = () => launchScenario(id);
$('#opening-back').onclick = () => $('#exit-sandbox').click();
function leaveSandbox(next?: 'menu') {
    if (!sandbox) return;
    const career = sandbox.career;
    state = live; sandbox = null;
    ({ operator, selected, taught, tipsShown } = career);
    clearRunDisplay();
    menuOrigin = career.screen;
    setScreen(next ?? career.screen);
}
for (const prefix of ['', 'menu-']) {
    $(`#${prefix}restart-scenario`).onclick = () => { const id = activeScenario(); if (id) launchScenario(id, sandbox?.automationBuild); };
    $(`#${prefix}exit-sandbox`).onclick = () => leaveSandbox();
}
$('#watch-speed').onchange = () => { speed = Number($<HTMLSelectElement>('#watch-speed').value); };
$('#lab-open').onclick = () => { if (devMode) setScreen('lab'); };
$('#lab-close').onclick = () => setScreen('menu');
$('#watch-opening').onclick = () => { policy = $<HTMLSelectElement>('#lab-policy').value as Policy; watch(createCampaign(Number($<HTMLInputElement>('#lab-seed').value) || 21413)); };
function showReport(r: SimReport) { const first = r.checkpoints.find(c => c.label === 'First shared rally'); html('#lab-result', `<div class="report-stats"><span>SIMULATED<b>${clock(r.simulatedSeconds)}</b></span><span>COMPUTE<b>${(r.wallMs / 1000).toFixed(2)}s</b></span><span>SHARED RETURNS<b>${r.state.sharedReturns}</b></span><span>LINKED<b>${r.takeovers} courts</b></span><span>UPGRADES / PARTNER<b>${r.playerPurchases} / ${r.enemyPurchases}</b></span><span>RHYTHM FOUND<b>${first ? clock(first.state.time) : 'Not reached'}</b></span></div><p>${r.version} · ${r.steps.toLocaleString()} physics steps · ${r.options.policy} · seed ${r.options.seed}. Best volley: ${r.bestRally} returns.</p><div class="timing-table"><table><thead><tr><th>At</th><th>Court</th><th>Returns</th><th>Rests</th><th>Upgrades</th></tr></thead><tbody>${r.samples.filter((_, i) => i === 0 || i === r.samples.length - 1 || Math.abs(r.samples[i].time / 3600 - Math.round(r.samples[i].time / 3600)) < .001).map(v => `<tr><td>${clock(v.time)}</td><td>${v.rival + 1}</td><td>${v.sharedReturns}</td><td>${v.wins+v.losses}</td><td>${v.upgrades}</td></tr>`).join('')}</tbody></table></div>`); html('#lab-checkpoints', `<label>WATCH A RECORDED CHECKPOINT AT 1×</label><div>${r.checkpoints.map((c, i) => `<button data-checkpoint="${i}">${c.label}<small>${clock(c.state.time)}</small></button>`).join('')}</div>`); $('#export-report').removeAttribute('disabled'); }
$('#lab-run').onclick = () => {
    const seed = Number($<HTMLInputElement>('#lab-seed').value);
    if (!Number.isInteger(seed) || seed < 1 || seed > 4294967295) {
        $('#lab-result').textContent = 'Enter an integer seed from 1 to 4294967295.';
        return;
    }
    worker?.terminate();
    policy = $<HTMLSelectElement>('#lab-policy').value as Policy;
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    $('#lab-run').setAttribute('disabled', '');
    $('#lab-cancel').removeAttribute('disabled');
    $('#lab-result').textContent = 'Running the exact live physics rapidly in a worker…';
    worker.onmessage = e => {
        if (e.data.progress !== undefined)
            $<HTMLProgressElement>('#lab-progress').value = e.data.progress;
        if (e.data.report) {
            report = e.data.report;
            showReport(report!);
            $('#lab-run').removeAttribute('disabled');
            $('#lab-cancel').setAttribute('disabled', '');
            $<HTMLProgressElement>('#lab-progress').value = 1;
            worker?.terminate();
            worker = null;
        }
    };
    worker.onerror = e => { $('#lab-result').textContent = `Simulation failed: ${e.message}`; $('#lab-run').removeAttribute('disabled'); $('#lab-cancel').setAttribute('disabled', ''); worker?.terminate(); worker = null; };
    worker.postMessage({ hours: Number($<HTMLSelectElement>('#lab-hours').value), policy, seed });
};
$('#lab-cancel').onclick = () => { worker?.terminate(); worker = null; $('#lab-run').removeAttribute('disabled'); $('#lab-cancel').setAttribute('disabled', ''); $('#lab-result').textContent = 'Simulation cancelled. Career untouched.'; };
$('#lab-checkpoints').onclick = e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-checkpoint]');
    if (b && report) {
        policy = report.options.policy;
        watch(report.checkpoints[Number(b.dataset.checkpoint)].state);
    }
};
$('#export-report').onclick = () => {
    if (!report)
        return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `rally-${report.options.hours}h-${report.options.policy}-${report.options.seed}.json`;
    a.click();
    URL.revokeObjectURL(url);
};
function frame(now: number) {
    const elapsed = previous ? Math.min(!sandbox && (state.synchronized || operator && state.levels.automation) ? 28800 : .1, (now - previous) / 1000) : 0;
    previous = now;
    const dt = Math.min(.1, elapsed), capital = state.capital, director = isDirector();
    const comparingBuild = !!sandbox?.automationBuild;
    if (screen === 'playing') {
        tipTime = Math.max(0, tipTime - dt);
        accumulator += elapsed * speed;
        while (accumulator >= STEP) {
            if (director)
                simStep(state, policy);
            else {
                if (observedRound !== state.round)
                    rebaseRound();
                tick(state, STEP, { target: paddleInput.target(state.player.y, STEP), automation: operator });
                if (comparingBuild) comparison.observe(state);
                if (observedRound !== state.round)
                    rebaseRound();
                if (state.storySeen < state.story) {
                    screen = 'signal';
                    accumulator = STEP;
                }
            }
            accumulator -= STEP;
        }
        // Let the orb slip past before the point settles into the upgrades.
        if (state.phase === 'break' && 3 - state.breakTime >= SLIP) restStop();
        // Energy per minute over the last half minute of play, for judging upgrades once the paddle plays itself.
        const mark = earnings.at(-1);
        if (!mark || state.time < mark.t) { earnings = [{ t: state.time, e: state.earned }]; rate = 0; }
        else if (state.time - mark.t >= 2) { earnings.push({ t: state.time, e: state.earned }); if (earnings.length > 16) earnings.shift(); rate = (state.earned - earnings[0].e) / (state.time - earnings[0].t) * 60; }
        if (state.returns !== seenReturns) {
            seenReturns = state.returns;
            beep(state.ball.vx > 0 ? 360 : 240);
        }
        // Energy rises from the paddle that earned it. Payments close together share one number.
        if (!director) gained += Math.max(0, state.capital - capital);
        floatTime -= dt;
        if (gained >= 1 && floatTime <= 0) {
            const b = [state.ball, ...state.echoes].reduce((a, c) => Math.min(c.x, 1000 - c.x) < Math.min(a.x, 1000 - a.x) ? c : a);
            if (state.intro.completed || b.x < 500) floats.push({ x: Math.max(110, Math.min(890, b.x)), y: b.y, text: `+${money(gained)}`, life: 1 });
            gained = 0; floatTime = .25;
            if (floats.length > 12) floats.shift();
        }
        for (const f of floats) f.life -= dt * 1.1;
        floats = floats.filter(f => f.life > 0);
    }
    uiTime += elapsed;
    saveTime += elapsed;
    if (uiTime > .12) {
        render();
        uiTime = 0;
    }
    if (saveTime > 3) {
        persist();
        saveTime = 0;
    }
    // Every orb in play leaves its own trail.
    if (state.phase === 'rally' && state.story === state.storySeen) {
        const orbs = [state.ball, ...state.echoes];
        for (const b of trail.keys()) if (!orbs.includes(b)) trail.delete(b);
        for (const b of orbs) { const t = trail.get(b) ?? []; t.push({ x: b.x, y: b.y }); if (t.length > 12) t.shift(); trail.set(b, t); }
    }
    else
        trail.clear();
    if (screen === 'playing' || screen === 'signal' || screen === 'upgrades')
        drawCourt(ctx, state, [...trail.values()], floats, !playsItself() && !director, comparingBuild && operator);
    requestAnimationFrame(frame);
}
// The canvas fills the screen; the court fits between the HUD and the dock unless the layout floats them over its margins.
function layout() {
    const arena = $('.arena'), reserve = getComputedStyle(arena).getPropertyValue('--reserve').trim() !== '0';
    const top = reserve ? $('.hud').offsetHeight + $('#sandbox-banner').offsetHeight : 0, bottom = reserve ? $('.dock').offsetHeight : 0;
    arena.style.setProperty('--top', `${top}px`); arena.style.setProperty('--bottom', `${bottom}px`);
    fitCourt(canvas, arena.clientWidth, arena.clientHeight, top, bottom);
    arena.toggleAttribute('data-upright', upright());
}
const resizes = new ResizeObserver(layout);
for (const el of [canvas, $('.hud'), $('#sandbox-banner'), $('.dock')]) resizes.observe(el);
setScreen('opening');
requestAnimationFrame(frame);
