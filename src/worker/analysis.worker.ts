/// <reference lib="webworker" />
import type { ChangeSpec, DailyData } from '../types';
import { analyzeChange, stripAnswer } from '../answer/analyze';

declare const self: DedicatedWorkerGlobalScope;

self.onmessage = (e: MessageEvent<{ data: DailyData; change: ChangeSpec }>) => {
  try {
    self.postMessage(stripAnswer(analyzeChange(e.data.data, e.data.change)));
  } catch (err) {
    self.postMessage({ error: err instanceof Error ? err.message : String(err) });
  }
};
