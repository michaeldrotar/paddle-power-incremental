import { runSimulation, type SimOptions } from './simulation.ts';
self.onmessage = (event: MessageEvent<SimOptions>) => { const options = event.data; const report = runSimulation(options, r => self.postMessage({ progress: r.state.time / (options.hours * 3600) })); self.postMessage({ report }); };
