import type { ChangeSpec, DailyData } from '../types';
import type { Answer } from '../answer/analyze';

let worker: Worker | null = null;
let queue: Promise<unknown> = Promise.resolve();

function getWorker(): Worker {
  worker ??= new Worker(new URL('./analysis.worker.ts', import.meta.url), { type: 'module' });
  return worker;
}

/** Stop a worker that failed and forget it, so the next request starts a fresh one. */
function discard(w: Worker): void {
  w.terminate();
  if (worker === w) worker = null;
}

function post(data: DailyData, change: ChangeSpec): Promise<Answer> {
  return new Promise((resolve, reject) => {
    const w = getWorker();
    const fail = (message: string) => {
      discard(w);
      reject(new Error(message));
    };
    w.onmessage = (e: MessageEvent<Answer | { error: string }>) => {
      if ('error' in e.data) fail(e.data.error);
      else resolve(e.data);
    };
    w.onmessageerror = () => fail('Analysis result could not be read');
    w.onerror = (e) => {
      e.preventDefault();
      fail(e.message || 'Analysis worker failed');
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
