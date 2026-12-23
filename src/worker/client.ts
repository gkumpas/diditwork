import type { ChangeSpec, DailyData } from '../types';
import type { Answer } from '../answer/analyze';
import type { PlanResult } from '../answer/plan';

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

function post<T>(message: unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    const w = getWorker();
    const fail = (message: string) => {
      discard(w);
      reject(new Error(message));
    };
    w.onmessage = (e: MessageEvent<T | { error: string }>) => {
      const m = e.data as T | { error: string };
      if (m && typeof m === 'object' && 'error' in m) fail(m.error);
      else resolve(m as T);
    };
    w.onmessageerror = () => fail('Analysis result could not be read');
    w.onerror = (e) => {
      e.preventDefault();
      fail(e.message || 'Analysis worker failed');
    };
    w.postMessage(message);
  });
}

/** Analyze one change in the background worker. Requests run one at a time, in the order made. */
export function runAnalysis(data: DailyData, change: ChangeSpec): Promise<Answer> {
  const run = queue.then(() => post<Answer>({ kind: 'answer', data, change }));
  queue = run.catch(() => undefined);
  return run;
}

/** Work out how long to run a test, in the background worker, after any analysis already queued. */
export function runPlan(data: DailyData): Promise<PlanResult> {
  const run = queue.then(() => post<PlanResult>({ kind: 'plan', data }));
  queue = run.catch(() => undefined);
  return run;
}
