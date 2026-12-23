/// <reference lib="webworker" />
import type { ChangeSpec, DailyData } from '../types';
import { analyzeChange, stripAnswer } from '../answer/analyze';
import { planTest } from '../answer/plan';

declare const self: DedicatedWorkerGlobalScope;

type Request = { kind?: 'answer'; data: DailyData; change: ChangeSpec } | { kind: 'plan'; data: DailyData };

self.onmessage = (e: MessageEvent<Request>) => {
  try {
    const req = e.data;
    self.postMessage(req.kind === 'plan' ? planTest(req.data) : stripAnswer(analyzeChange(req.data, req.change)));
  } catch (err) {
    self.postMessage({ error: err instanceof Error ? err.message : String(err) });
  }
};
