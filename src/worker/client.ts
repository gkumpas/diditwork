import type { ChangeSpec, DailyData } from '../types';
import type { Answer } from '../answer/analyze';

let worker: Worker | null = null;
let queue: Promise<unknown> = Promise.resolve();

function getWorker(): Worker {
  worker ??= new Worker(new URL('./analysis.worker.ts', import.meta.url), { type: 'module' });
  return worker;
}

function post(data: DailyData, change: ChangeSpec): Promise<Answer> {
  return new Promise((resolve, reject) => {
    const w = getWorker();
    w.onmessage = (e: MessageEvent<Answer | { error: string }>) => {
      if ('error' in e.data) reject(new Error(e.data.error));
      else resolve(e.data);
    };
    w.onerror = (e) => {
      e.preventDefault();
      reject(new Error(e.message || 'Analysis worker failed'));
    };
    w.postMessage({ data, change });
  });
}

/** Analyze one change in the background worker. Requests run one at a time, in the order made. */
export function runAnalysis(data: DailyData, change: ChangeSpec): Promise<Answer> {
  const run = queue.then(() => post(data, change));
  queue = run.catch(() => undefined);
  return run;
}
