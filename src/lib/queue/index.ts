import PQueue from 'p-queue';

declare global {
  // eslint-disable-next-line no-var
  var __queue: PQueue | undefined;
}

export function getQueue(): PQueue {
  if (!globalThis.__queue) {
    globalThis.__queue = new PQueue({ concurrency: 1 });
  }
  return globalThis.__queue;
}
