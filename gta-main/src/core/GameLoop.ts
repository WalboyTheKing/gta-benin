import type { WebGLRenderer } from 'three';

export class GameLoop {
  private running = false;
  private frameId = 0;
  private lastTime = 0;
  private readonly isSoftwareGl: boolean;
  private readonly renderer: WebGLRenderer;
  private readonly onTick: (dt: number) => void;

  constructor(renderer: WebGLRenderer, isSoftwareGl: boolean, onTick: (dt: number) => void) {
    this.renderer = renderer;
    this.isSoftwareGl = isSoftwareGl;
    this.onTick = onTick;
  }

  public start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.scheduleNext();
  }

  public stop(): void {
    this.running = false;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  }

  private scheduleNext(): void {
    if (!this.running) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.step());
    } else {
      this.frameId = requestAnimationFrame(() => this.step());
    }
  }

  private afterDraw(cb: () => void): void {
    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (!this.running) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            this.frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            this.frameId = window.setTimeout(cb, 80);
          }
        };
        this.frameId = window.setTimeout(poll, 5);
        return;
      }
    } catch {
      // fall through
    }
    this.frameId = window.setTimeout(cb, 80);
  }

  private frameCount = 0;
  private fpsAccum = 0;
  public fps = 0;
  public frameMs = 0;

  private step(): void {
    if (!this.running) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.1);
    const t0 = performance.now();
    this.onTick(dt);
    const renderMs = performance.now() - t0;
    this.frameMs = this.frameMs === 0 ? renderMs : this.frameMs * 0.85 + renderMs * 0.15;
    this.frameCount++;
    this.fpsAccum += rawDt;
    if (this.fpsAccum >= 0.6) {
      this.fps = Math.round(this.frameCount / this.fpsAccum);
      this.frameCount = 0;
      this.fpsAccum = 0;
    }
    this.scheduleNext();
  }
}
