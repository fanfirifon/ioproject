import { COLOR_PALETTE } from '../config/Constants';

export class LoginScreen {
  private overlay: HTMLElement;
  private usernameInput: HTMLInputElement;
  private colorPaletteContainer: HTMLElement;
  private btnStart: HTMLButtonElement;
  private tankPreviewBody: HTMLElement | null;
  public selectedColor: string = COLOR_PALETTE[0]!;

  constructor() {
    this.overlay = document.getElementById('loginOverlay')!;
    this.usernameInput = document.getElementById('usernameInput') as HTMLInputElement;
    this.colorPaletteContainer = (document.getElementById('colorPalette') || document.getElementById('colorPickerContainer')) as HTMLElement;
    this.btnStart = document.getElementById('btnStartGame') as HTMLButtonElement;
    this.tankPreviewBody = document.getElementById('tankPreviewBody');

    this.renderColorPalette();
    this.updatePreview();
  }

  private updatePreview(): void {
    if (this.tankPreviewBody) {
      this.tankPreviewBody.style.backgroundColor = this.selectedColor;
      this.tankPreviewBody.style.boxShadow = `0 0 15px ${this.selectedColor}88`;
    }
  }

  private renderColorPalette(): void {
    if (!this.colorPaletteContainer) return;
    this.colorPaletteContainer.innerHTML = '';

    COLOR_PALETTE.forEach((color, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `w-7 h-7 rounded-full border-2 transition-all cursor-pointer shadow-sm ${
        index === 0 ? 'border-white scale-110 ring-2 ring-sky-400' : 'border-slate-700 hover:scale-105'
      }`;
      btn.style.backgroundColor = color;

      btn.addEventListener('click', () => {
        this.selectedColor = color;
        const allBtns = this.colorPaletteContainer.querySelectorAll('button');
        allBtns.forEach(b => {
          b.className = 'w-7 h-7 rounded-full border-2 border-slate-700 hover:scale-105 transition-all cursor-pointer shadow-sm';
        });
        btn.className = 'w-7 h-7 rounded-full border-2 border-white scale-110 ring-2 ring-sky-400 transition-all cursor-pointer shadow-sm';
        this.updatePreview();
      });

      this.colorPaletteContainer.appendChild(btn);
    });
  }

  public show(): void {
    this.overlay.classList.remove('hidden');
  }

  public hide(): void {
    this.overlay.classList.add('hidden');
  }

  public onStart(callback: (name: string, color: string) => void): void {
    let started = false;

    const handleStart = () => {
      if (started) return;
      started = true;

      let name = this.usernameInput.value.trim();
      if (!name) name = 'Survivor';
      if (name.length > 15) name = name.substring(0, 15);

      // Sadece mobilde otomatik fullscreen ve landscape dene
      const isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      if (isMobile) {
        this.requestMobileFullscreen();
      }

      callback(name, this.selectedColor);
    };

    this.btnStart.addEventListener('click', handleStart);

    this.usernameInput.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        handleStart();
      }
    });
  }

  private requestMobileFullscreen(): void {
    try {
      const elem = document.documentElement;
      if (elem.requestFullscreen) {
        elem.requestFullscreen().catch(() => {});
      } else if ((elem as any).webkitRequestFullscreen) {
        (elem as any).webkitRequestFullscreen();
      }

      if (screen.orientation && (screen.orientation as any).lock) {
        (screen.orientation as any).lock('landscape').catch(() => {});
      }
    } catch {
      // Ignore
    }
  }
}
