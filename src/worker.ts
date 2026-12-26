import { findSwaps, type Change, type Day, type Limits } from './engine.ts';

self.onmessage = (event: MessageEvent<{ day: Day; change: Change; limits: Limits }>) => {
  const { day, change, limits } = event.data;
  for (const step of findSwaps(day, change, limits)) if ('swap' in step) self.postMessage({ swap: step.swap, minutes: step.result.minutes, late: step.result.late });
  self.postMessage('done');
};
