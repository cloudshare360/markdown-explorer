import { state } from '../common/state.js';

export function initWorker(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  try {
    const w = new Worker(new URL('./worker.ts', import.meta.url));
    w.onmessage = (e) => {
      const { type, result, error } = e.data || {};
      if (type === 'list') {
        // background tree listing result
      } else if (type === 'error') {
        console.error('worker error', error);
      }
    };
    return w;
  } catch (e) {
    return null;
  }
}
