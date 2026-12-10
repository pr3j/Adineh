/**
 * Shared Wind Controller driven by instantaneous scroll velocity and direction.
 *
 * Uses monotonic phase integration (`windPhase`) and smooth aerodynamic inertia so
 * rapid or slow scrolling waves flags smoothly without phase snapping or cloth thrashing.
 */

export interface WindState {
  /** Signed scroll polarity (+1 forward/down scroll, -1 reverse/up scroll) */
  direction: number;
  /** Signed world-space Z wind direction (-1 blowing South with forward scroll, +1 blowing North on reverse scroll) */
  worldWindZ: number;
  /** Clamped overall wind strength [baseline, MAX_INTENSITY] driven by scroll speed */
  intensity: number;
  /** Monotonically increasing integrated wave phase (never jumps backward when scroll speed changes!) */
  windPhase: number;
  /** Running cloud/mist density factor [0..1] activated during high-speed scroll sprints */
  sprintCloudFactor: number;
  /** Exponentially smoothed scroll velocity scalar [-1, 1] */
  smoothedVelocity: number;
  /** Subtle gust modulation scalar */
  gustFactor: number;
  /** Lateral cross-draft component */
  crossDraft: number;
}

const BASELINE_INTENSITY = 0.12;
const MAX_INTENSITY = 0.86;

export class SharedWindController {
  private lastScrollY: number | null = null;
  private smoothedVel = 0;
  private intensity = BASELINE_INTENSITY;
  private direction = 1;
  private gustClock = 0;
  private phaseClock = 0;
  private cloudFactor = 0;

  /**
   * Feeds a scroll position sample (usually window.scrollY) and delta time (seconds).
   * Scroll speed smoothly accelerates/decays wind speed and sprint clouds; scroll direction sets worldWindZ.
   */
  public update(scrollY: number, dt: number, prefersReducedMotion: boolean): WindState {
    const safeDt = Math.max(0.001, Math.min(dt, 0.06));
    this.gustClock += safeDt;

    if (prefersReducedMotion) {
      this.phaseClock += safeDt * 1.4;
      return {
        direction: 1,
        worldWindZ: -1,
        intensity: 0.08,
        windPhase: this.phaseClock,
        sprintCloudFactor: 0,
        smoothedVelocity: 0,
        gustFactor: 0.15,
        crossDraft: Math.sin(this.gustClock * 0.4) * 0.04,
      };
    }

    if (this.lastScrollY === null) {
      this.lastScrollY = scrollY;
    }

    const deltaScroll = scrollY - this.lastScrollY;
    this.lastScrollY = scrollY;

    // Normalize instantaneous scroll velocity gently with tanh soft-clipping (~1350 px/s -> ~0.8)
    const rawPxPerSec = deltaScroll / safeDt;
    const rawVelocity = Math.tanh(rawPxPerSec / 1350);

    // Aerodynamic inertia: responsive rise without instant mechanical snapping
    const velAlpha =
      Math.abs(rawVelocity) > Math.abs(this.smoothedVel)
        ? 1 - Math.exp(-7.5 * safeDt)
        : 1 - Math.exp(-3.2 * safeDt);

    this.smoothedVel = this.smoothedVel + (rawVelocity - this.smoothedVel) * velAlpha;

    // Smoothly turn wind polarity when scroll direction crosses deadband
    if (Math.abs(this.smoothedVel) > 0.02) {
      const targetDir = this.smoothedVel >= 0 ? 1 : -1;
      const dirAlpha = 1 - Math.exp(-6.5 * safeDt);
      this.direction = this.direction + (targetDir - this.direction) * dirAlpha;
    }

    // Target wind speed rises along a natural aerodynamic curve and caps cleanly at MAX_INTENSITY
    const speedMag = Math.min(1.0, Math.pow(Math.abs(this.smoothedVel), 0.85));
    const targetIntensity = Math.min(
      MAX_INTENSITY,
      BASELINE_INTENSITY + speedMag * (MAX_INTENSITY - BASELINE_INTENSITY),
    );
    const rate = targetIntensity > this.intensity ? 5.2 : 1.7;
    this.intensity = this.intensity + (targetIntensity - this.intensity) * (1 - Math.exp(-rate * safeDt));
    this.intensity = Math.max(BASELINE_INTENSITY, Math.min(MAX_INTENSITY, this.intensity));

    // Monotonic phase integration: speed up gently with wind without ever rewinding or snapping!
    this.phaseClock += safeDt * (1.8 + this.intensity * 3.4);

    // Running-speed cloud & mist veil activates smoothly when scrolling rapidly (intensity > 0.36)
    const targetCloud = Math.max(0, Math.min(1, (this.intensity - 0.36) / 0.42));
    const cloudRate = targetCloud > this.cloudFactor ? 3.8 : 1.8;
    this.cloudFactor = this.cloudFactor + (targetCloud - this.cloudFactor) * (1 - Math.exp(-cloudRate * safeDt));

    const gustWave =
      Math.sin(this.gustClock * 1.15) * 0.55 +
      Math.sin(this.gustClock * 2.35 + 1.1) * 0.30 +
      Math.cos(this.gustClock * 0.48) * 0.15;
    const gustFactor = (0.5 + 0.5 * gustWave) * (0.35 + 0.65 * this.intensity);
    const crossDraft = Math.sin(this.gustClock * 0.68 + 0.7) * 0.22 * this.intensity;

    const dirSign = this.direction >= 0 ? 1 : -1;

    return {
      direction: dirSign,
      worldWindZ: -dirSign,
      intensity: this.intensity,
      windPhase: this.phaseClock,
      sprintCloudFactor: this.cloudFactor,
      smoothedVelocity: this.smoothedVel,
      gustFactor,
      crossDraft,
    };
  }

  public reset(scrollY = 0): void {
    this.lastScrollY = scrollY;
    this.smoothedVel = 0;
    this.intensity = BASELINE_INTENSITY;
    this.direction = 1;
    this.cloudFactor = 0;
  }
}
