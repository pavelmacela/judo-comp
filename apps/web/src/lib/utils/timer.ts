export class PrecisionTimer {
  private startedAt = 0;
  private remaining: number;
  private running = false;
  private direction: 'up' | 'down' = 'down';
  private rafId = 0;
  private onTick: (ms: number) => void;
  private onExpired: () => void;

  constructor(onTick: (ms: number) => void, onExpired: () => void) {
    this.remaining = 0;
    this.onTick = onTick;
    this.onExpired = onExpired;
  }

  start(remainingMs: number, direction: 'up' | 'down' = 'down') {
    this.remaining = remainingMs;
    this.direction = direction;
    this.startedAt = performance.now();
    this.running = true;
    this.tick();
  }

  stop(): number {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    if (this.startedAt) {
      const elapsed = performance.now() - this.startedAt;
      this.remaining = this.direction === 'down'
        ? this.remaining - elapsed
        : elapsed;
    }
    return Math.max(0, this.remaining);
  }

  resume() {
    if (!this.running) {
      this.startedAt = performance.now();
      this.running = true;
      this.tick();
    }
  }

  setRemaining(ms: number) {
    this.remaining = ms;
    this.startedAt = performance.now();
  }

  getCurrentMs(): number {
    if (!this.running) return Math.max(0, this.remaining);
    const elapsed = performance.now() - this.startedAt;
    if (this.direction === 'down') {
      return Math.max(0, this.remaining - elapsed);
    }
    return elapsed;
  }

  get isRunning() {
    return this.running;
  }

  destroy() {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  private tick = () => {
    if (!this.running) return;

    const current = this.getCurrentMs();

    if (this.direction === 'down' && current <= 0) {
      this.running = false;
      this.onTick(0);
      this.onExpired();
      return;
    }

    this.onTick(current);
    this.rafId = requestAnimationFrame(this.tick);
  };
}

export function formatTime(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (totalSeconds <= 10 && ms > 0) {
    const tenths = Math.floor((ms % 1000) / 100);
    return `${seconds}.${tenths}`;
  }

  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export function formatOsaekomi(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  return seconds.toString();
}
