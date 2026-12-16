import { automationBuilds, type AutomationBuild } from './automation-builds.ts';
import { attributes, clock, stats, type Campaign } from './model.ts';

export function createAutomationPanel(onBuild: (build: AutomationBuild) => void) {
    const element = document.createElement('section');
    element.id = 'automation-comparison';
    element.hidden = true;
    element.setAttribute('aria-labelledby', 'compare-title');
    element.innerHTML = `<h3 id="compare-title">Compare builds</h3><p id="compare-budget"></p>
        <div class="compare-builds"></div>
        <div class="compare-stats" id="compare-stats" hidden>
            <dl><div><dt>Time</dt><dd id="compare-time"></dd></div><div><dt>Earned</dt><dd id="compare-earned"></dd></div>
                <div><dt>Best volley</dt><dd id="compare-best"></dd></div><div><dt>Misses</dt><dd id="compare-misses"></dd></div></dl>
            <div class="compare-heat"><label for="compare-you">Your heat</label><meter id="compare-you" min="0" max="100" low="50" high="85" optimum="0"></meter><span id="compare-you-peak"></span></div>
            <div class="compare-heat"><label for="compare-partner">Partner heat</label><meter id="compare-partner" min="0" max="100" low="50" high="85" optimum="0"></meter><span id="compare-partner-peak"></span></div>
            <p><span class="compare-bank">Gold dashes</span> show an upcoming wall bounce.</p>
        </div>`;
    const buttons = automationBuilds.map(([build, { name, upgrades }]) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = name;
        button.title = upgrades.map(([part, levels]) => `${stats[part].name} +${levels}`).join(', ');
        button.onclick = () => {
            onBuild(build);
            button.focus({ preventScroll: true });
        };
        element.querySelector('.compare-builds')!.append(button);
        return { build, button };
    });
    const find = <T extends HTMLElement>(id: string) => element.querySelector<T>(`#compare-${id}`)!;
    const readouts = { time: find('time'), earned: find('earned'), best: find('best'), misses: find('misses') };
    const heat = ['you', 'partner'].map(id => ({ meter: find<HTMLMeterElement>(id), peakLabel: find(`${id}-peak`), current: 0, peak: 0 }));
    const summary = find('stats');
    let initialEnergy = 0, initialMisses = 0;

    return {
        element,
        begin(s: Campaign, build?: AutomationBuild) {
            find('budget').textContent = `Each build spends ${s.capital.toLocaleString('en')} e and restarts the same court. Compare at 90 seconds.`;
            initialEnergy = s.earned;
            initialMisses = s.wins + s.losses;
            for (const h of heat) h.current = h.peak = 0;
            summary.hidden = !build;
            for (const entry of buttons) entry.button.setAttribute('aria-pressed', String(entry.build === build));
        },
        observe(s: Campaign) {
            for (const [index, h] of heat.entries()) {
                const p = index ? s.enemy : s.player;
                h.current = Math.round(100 * p.heat / attributes(s, index === 1).capacity);
                h.peak = Math.max(h.peak, h.current);
            }
        },
        render(s: Campaign, visible: boolean) {
            element.hidden = !visible;
            if (!visible || summary.hidden) return;
            readouts.time.textContent = clock(s.time);
            readouts.earned.textContent = `${(s.earned - initialEnergy).toLocaleString('en')} e`;
            readouts.best.textContent = String(Math.max(s.bestRally, s.returns));
            readouts.misses.textContent = String(s.wins + s.losses - initialMisses);
            for (const h of heat) {
                h.meter.value = h.current;
                h.peakLabel.textContent = `${h.current}% · peak ${h.peak}%`;
            }
        },
    };
}
