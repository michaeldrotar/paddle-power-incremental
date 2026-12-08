import {runSimulation} from '../src/rally/simulation.ts';
import {writeFileSync,mkdirSync} from 'node:fs';
const hours=Number(process.argv[2]??24),policy=process.argv[3]??'adaptive',seed=Number(process.argv[4]??21413);
if(!Number.isFinite(hours)||hours<=0||hours>168||!['adaptive','balanced','greedy'].includes(policy)||!Number.isInteger(seed))throw Error('Usage: npm run simulate -- <hours 0–168> <adaptive|balanced|greedy> <integer seed>');
const report=runSimulation({hours,policy,seed});mkdirSync('simulation-results',{recursive:true});const path=`simulation-results/${hours}h-${policy}-${seed}.json`;writeFileSync(path,JSON.stringify(report,null,2));
console.log(JSON.stringify({path,simulatedHours:report.simulatedSeconds/3600,wallSeconds:report.wallMs/1000,sharedReturns:report.state.sharedReturns,linkedCourts:report.takeovers,firstSharedRally:report.checkpoints.find(c=>c.label==='First shared rally')?.state.time,linkedMinutes:report.takeoverAt.map(t=>Math.round(t/60)),playerPurchases:report.playerPurchases,partnerPurchases:report.enemyPurchases,strategyCounts:report.strategyCounts,bestRally:report.bestRally},null,2));
