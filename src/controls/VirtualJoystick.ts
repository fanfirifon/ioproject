export interface JoystickState {
  isActive: boolean;
  vectorX: number; // -1.0 ile 1.0 arası
  vectorY: number; // -1.0 ile 1.0 arası
  angle: number;   // radyan
  intensity: number; // 0.0 ile 1.0 arası
}

interface TouchPoint {
  touchId: number;
  originX: number;
  originY: number;
  currentX: number;
  currentY: number;
}

export class DualVirtualJoystick {
  private leftTouch: TouchPoint | null = null;
  private rightTouch: TouchPoint | null = null;

  public leftState: JoystickState = { isActive: false, vectorX: 0, vectorY: 0, angle: 0, intensity: 0 };
  public rightState: JoystickState = { isActive: false, vectorX: 0, vectorY: 0, angle: 0, intensity: 0 };

  private readonly maxRadius: number = 65;
  private readonly deadzone: number = 0.12;
  public isMobile: boolean = false;

  constructor(targetElement: HTMLElement | Window = window) {
    this.isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

    targetElement.addEventListener('touchstart', this.handleTouchStart.bind(this) as EventListener, { passive: false });
    targetElement.addEventListener('touchmove', this.handleTouchMove.bind(this) as EventListener, { passive: false });
    targetElement.addEventListener('touchend', this.handleTouchEnd.bind(this) as EventListener, { passive: false });
    targetElement.addEventListener('touchcancel', this.handleTouchEnd.bind(this) as EventListener, { passive: false });
  }

  private handleTouchStart(e: TouchEvent): void {
    // UI butonlarına dokunulduğunda joystiği tetikleme
    const target = e.target as HTMLElement;
    if (target && target.closest('button, input, #loginOverlay, #gameOverModal, #evolutionOverlay')) {
      return;
    }

    e.preventDefault();
    const screenHalfWidth = window.innerWidth / 2;

    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i]!;
      const x = touch.clientX;
      const y = touch.clientY;

      if (x < screenHalfWidth && !this.leftTouch) {
        // Sol Bölge: Hareket Joystiği
        this.leftTouch = { touchId: touch.identifier, originX: x, originY: y, currentX: x, currentY: y };
        this.updateState(this.leftTouch, this.leftState);
      } else if (x >= screenHalfWidth && !this.rightTouch) {
        // Sağ Bölge: Nişan & Tetik Joystiği
        this.rightTouch = { touchId: touch.identifier, originX: x, originY: y, currentX: x, currentY: y };
        this.updateState(this.rightTouch, this.rightState);
      }
    }
  }

  private handleTouchMove(e: TouchEvent): void {
    const target = e.target as HTMLElement;
    if (target && target.closest('button, input, #loginOverlay, #gameOverModal, #evolutionOverlay')) {
      return;
    }

    e.preventDefault();

    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i]!;

      if (this.leftTouch && touch.identifier === this.leftTouch.touchId) {
        this.leftTouch.currentX = touch.clientX;
        this.leftTouch.currentY = touch.clientY;
        this.updateState(this.leftTouch, this.leftState);
      } else if (this.rightTouch && touch.identifier === this.rightTouch.touchId) {
        this.rightTouch.currentX = touch.clientX;
        this.rightTouch.currentY = touch.clientY;
        this.updateState(this.rightTouch, this.rightState);
      }
    }
  }

  private handleTouchEnd(e: TouchEvent): void {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i]!;

      if (this.leftTouch && touch.identifier === this.leftTouch.touchId) {
        this.leftTouch = null;
        this.resetState(this.leftState);
      } else if (this.rightTouch && touch.identifier === this.rightTouch.touchId) {
        this.rightTouch = null;
        this.resetState(this.rightState);
      }
    }
  }

  private updateState(touch: TouchPoint, state: JoystickState): void {
    const dx = touch.currentX - touch.originX;
    const dy = touch.currentY - touch.originY;
    const dist = Math.hypot(dx, dy);

    if (dist < this.maxRadius * this.deadzone) {
      state.isActive = true;
      state.vectorX = 0;
      state.vectorY = 0;
      state.angle = 0;
      state.intensity = 0;
      return;
    }

    const angle = Math.atan2(dy, dx);
    const clampedDist = Math.min(dist, this.maxRadius);
    const normalizedIntensity = clampedDist / this.maxRadius;

    state.isActive = true;
    state.vectorX = (dx / dist) * normalizedIntensity;
    state.vectorY = (dy / dist) * normalizedIntensity;
    state.angle = angle;
    state.intensity = normalizedIntensity;
  }

  private resetState(state: JoystickState): void {
    state.isActive = false;
    state.vectorX = 0;
    state.vectorY = 0;
    state.angle = 0;
    state.intensity = 0;
  }

  // Mobil Joystick HUD Çizimi
  public render(ctx: CanvasRenderingContext2D): void {
    if (this.leftTouch) {
      this.drawJoystickVisual(
        ctx,
        this.leftTouch.originX,
        this.leftTouch.originY,
        this.leftTouch.currentX,
        this.leftTouch.currentY,
        '#38bdf8',
        'Hareket'
      );
    }
    if (this.rightTouch) {
      this.drawJoystickVisual(
        ctx,
        this.rightTouch.originX,
        this.rightTouch.originY,
        this.rightTouch.currentX,
        this.rightTouch.currentY,
        '#f43f5e',
        'Ateş / Nişan'
      );
    }
  }

  private drawJoystickVisual(
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    cx: number,
    cy: number,
    color: string,
    label: string
  ): void {
    const dx = cx - ox;
    const dy = cy - oy;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    const knobDist = Math.min(dist, this.maxRadius);
    const kx = ox + Math.cos(angle) * knobDist;
    const ky = oy + Math.sin(angle) * knobDist;

    ctx.save();

    // 1. Dış Halka
    ctx.beginPath();
    ctx.arc(ox, oy, this.maxRadius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.fill();
    ctx.stroke();

    // 2. İç Top (Knob)
    ctx.beginPath();
    ctx.arc(kx, ky, 24, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.fill();

    // 3. Etiket
    ctx.font = 'bold 10px "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillText(label, ox, oy + this.maxRadius + 16);

    ctx.restore();
  }
}
