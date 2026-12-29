export class TimeoutError extends Error {}

/**
 * Runs one job at a time in a worker. Starting a new job, or running past the
 * limit (say, a runaway ignore pattern), terminates the worker; a superseded
 * job's promise resolves to null.
 */
export class LatestJob<In, Out> {
  private worker: Worker | null = null;
  private cancel: (() => void) | null = null;

  constructor(private spawn: () => Worker, private limitMs: number) {}

  /** Drops the job in progress, if any, and frees the worker. */
  stop() {
    this.cancel?.();
    this.worker?.terminate();
    this.worker = null;
  }

  run(input: In): Promise<Out | null> {
    this.cancel?.();
    const worker = (this.worker ??= this.spawn());
    return new Promise((resolve, reject) => {
      const done = (kill: boolean) => {
        clearTimeout(timer);
        this.cancel = null;
        worker.onmessage = worker.onerror = null;
        if (kill) { worker.terminate(); this.worker = null; }
      };
      const timer = setTimeout(() => { done(true); reject(new TimeoutError()); }, this.limitMs);
      this.cancel = () => { done(true); resolve(null); };
      worker.onmessage = (e) => { done(false); resolve(e.data as Out); };
      worker.onerror = (e) => { done(true); reject(new Error(e.message)); };
      worker.postMessage(input);
    });
  }
}
