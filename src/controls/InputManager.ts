import { DualVirtualJoystick } from './VirtualJoystick';
import { Camera } from '../engine/Camera';

export class InputManager {
  private keys: Set<string> = new Set();
  public mouseX: number = window.innerWidth / 2;
  public mouseY: number = window.innerHeight / 2;
  public mouseDown: boolean = false;

  public autoFire: boolean = false;
  public autoSpin: boolean = false;

  public joystick: DualVirtualJoystick;
  private camera: Camera;

  // Stat yükseltme tetikleyicisi callback
  public onUpgradeRequested?: (statIndex: number) => void;
  public onAutoFireToggled?: (state: boolean) => void;
  public onAutoSpinToggled?: (state: boolean) => void;

  constructor(canvas: HTMLCanvasElement, camera: Camera) {
    this.camera = camera;
    this.joystick = new DualVirtualJoystick(canvas);
    this.bindEvents(canvas);
  }

  private bindEvents(canvas: HTMLCanvasElement): void {
    // 1. Klavye Olayları
    window.addEventListener('keydown', (e: KeyboardEvent) => {
      // Input odaklıysa oyun tuşlarını yoksay
      if ((e.target as HTMLElement).tagName === 'INPUT') return;

      this.keys.add(e.code);

      // E: Oto-Ateş Toggle
      if (e.code === 'KeyE') {
        this.autoFire = !this.autoFire;
        if (this.onAutoFireToggled) this.onAutoFireToggled(this.autoFire);
      }

      // C: Oto-Dönüş Toggle
      if (e.code === 'KeyC') {
        this.autoSpin = !this.autoSpin;
        if (this.onAutoSpinToggled) this.onAutoSpinToggled(this.autoSpin);
      }

      // 1-8 Sayı Tuşları: Stat Yükseltme
      if (e.code.startsWith('Digit') || e.code.startsWith('Numpad')) {
        const digit = parseInt(e.key, 10);
        if (!isNaN(digit) && digit >= 1 && digit <= 8) {
          if (this.onUpgradeRequested) {
            this.onUpgradeRequested(digit - 1);
          }
        }
      }
    });

    window.addEventListener('keyup', (e: KeyboardEvent) => {
      this.keys.delete(e.code);
    });

    // 2. Fare Olayları
    window.addEventListener('mousemove', (e: MouseEvent) => {
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;
    });

    canvas.addEventListener('mousedown', (e: MouseEvent) => {
      if (e.button === 0) {
        // Sol tık
        this.mouseDown = true;
      }
    });

    window.addEventListener('mouseup', (e: MouseEvent) => {
      if (e.button === 0) {
        this.mouseDown = false;
      }
    });

    // Sağ tık menüsünü engelle
    canvas.addEventListener('contextmenu', (e: MouseEvent) => {
      e.preventDefault();
    });
  }

  // Karakter Hareket Vektörü (-1.0 ile 1.0 arası)
  public getMovementVector(): { x: number; y: number } {
    // 1. Mobil joystick aktifse
    if (this.joystick.leftState.isActive && this.joystick.leftState.intensity > 0.05) {
      return {
        x: this.joystick.leftState.vectorX,
        y: this.joystick.leftState.vectorY,
      };
    }

    // 2. Klavye (WASD / Ok Tuşları)
    let kx = 0;
    let ky = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) ky -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) ky += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;

    if (kx !== 0 && ky !== 0) {
      // Çapraz normalize et
      const length = Math.SQRT2;
      kx /= length;
      ky /= length;
    }

    return { x: kx, y: ky };
  }

  // Karakter Nişan Açısı (Radyan)
  public getAimAngle(playerWorldX: number, playerWorldY: number): number {
    // 1. Sağ dokunmatik joystick aktifse
    if (this.joystick.rightState.isActive && this.joystick.rightState.intensity > 0.1) {
      return this.joystick.rightState.angle;
    }

    // 2. Fare pozisyonundan dünya açısı
    const worldMouse = this.camera.screenToWorld(this.mouseX, this.mouseY);
    return Math.atan2(worldMouse.y - playerWorldY, worldMouse.x - playerWorldX);
  }

  // Ateş Etme Durumu (Mouse 1 / Space / Sağ Joystick / Auto-Fire)
  public isFiring(): boolean {
    if (this.autoFire) return true;
    if (this.mouseDown) return true;
    if (this.keys.has('Space')) return true;
    if (this.joystick.rightState.isActive && this.joystick.rightState.intensity > 0.25) return true;
    return false;
  }
}
