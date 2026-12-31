import type { DialogueLine } from '../types';

export class DialogueSystem {
  private queue: DialogueLine[] = [];
  private index = 0;
  private onComplete: (() => void) | null = null;

  public start(lines: DialogueLine[], onComplete?: () => void): void {
    if (!lines.length) {
      onComplete?.();
      return;
    }
    this.queue = lines;
    this.index = 0;
    this.onComplete = onComplete ?? null;
  }

  public isActive(): boolean {
    return this.queue.length > 0;
  }

  public getCurrent(): {
    speaker: string;
    role: string;
    text: string;
    lineIndex: number;
    totalLines: number;
  } | null {
    if (!this.queue.length) return null;
    const line = this.queue[this.index];
    return {
      speaker: line.speaker,
      role: line.role,
      text: line.text,
      lineIndex: this.index,
      totalLines: this.queue.length,
    };
  }

  public advance(): boolean {
    if (!this.queue.length) return false;
    this.index++;
    if (this.index >= this.queue.length) {
      const cb = this.onComplete;
      this.queue = [];
      this.index = 0;
      this.onComplete = null;
      cb?.();
      return false;
    }
    return true;
  }

  public cancel(): void {
    this.queue = [];
    this.index = 0;
    this.onComplete = null;
  }
}
