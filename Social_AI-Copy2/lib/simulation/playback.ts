import type { PlaybackSpeed } from "@/types";

export interface PlaybackTick {
  round: number;
  playing: boolean;
  finished: boolean;
}

/**
 * PlaybackController — steps through pre-computed simulation frames on a timer.
 *
 * The simulation is computed in full up front; this controller only governs how
 * fast the cascade is revealed, so pause / resume / replay / speed are instant
 * and never re-run the engine.
 */
export class PlaybackController {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private round = 0;
  private maxRound = 0;
  private speed: PlaybackSpeed = 1;
  private playing = false;

  /** base ms per round at 1x */
  private static readonly BASE_INTERVAL = 1500;

  constructor(private readonly onTick: (tick: PlaybackTick) => void) {}

  load(maxRound: number, opts: { autoplay?: boolean; speed?: PlaybackSpeed } = {}): void {
    this.clear();
    this.maxRound = Math.max(0, maxRound);
    this.round = 0;
    this.speed = opts.speed ?? this.speed;
    this.playing = Boolean(opts.autoplay) && this.maxRound > 0;
    this.emit();
    if (this.playing) this.schedule();
  }

  play(): void {
    if (this.round >= this.maxRound) this.round = 0;
    this.playing = true;
    this.emit();
    this.schedule();
  }

  pause(): void {
    this.playing = false;
    this.clear();
    this.emit();
  }

  toggle(): void {
    this.playing ? this.pause() : this.play();
  }

  replay(): void {
    this.clear();
    this.round = 0;
    this.playing = this.maxRound > 0;
    this.emit();
    if (this.playing) this.schedule();
  }

  seek(round: number): void {
    this.clear();
    this.round = Math.min(this.maxRound, Math.max(0, Math.round(round)));
    this.playing = false;
    this.emit();
  }

  setSpeed(speed: PlaybackSpeed): void {
    this.speed = speed;
    if (this.playing) this.schedule();
  }

  getSpeed(): PlaybackSpeed {
    return this.speed;
  }

  dispose(): void {
    this.clear();
  }

  private schedule(): void {
    this.clear();
    if (!this.playing) return;
    if (this.round >= this.maxRound) {
      this.playing = false;
      this.emit();
      return;
    }
    this.timer = setTimeout(() => {
      this.round += 1;
      const finished = this.round >= this.maxRound;
      if (finished) this.playing = false;
      this.emit();
      if (!finished) this.schedule();
    }, PlaybackController.BASE_INTERVAL / this.speed);
  }

  private emit(): void {
    this.onTick({
      round: this.round,
      playing: this.playing,
      finished: this.round >= this.maxRound && this.maxRound > 0,
    });
  }

  private clear(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
