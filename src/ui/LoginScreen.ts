import { COLOR_PALETTE } from '../config/Constants';

export class LoginScreen {
  private overlay: HTMLElement;
  private usernameInput: HTMLInputElement;
  private colorPaletteContainer: HTMLElement;
  private btnStart: HTMLButtonElement;
  public selectedColor: string = COLOR_PALETTE[0]!;

  constructor() {
    this.overlay = document.getElementById('loginOverlay')!;
    this.usernameInput = document.getElementById('usernameInput') as HTMLInputElement;
    this.colorPaletteContainer = document.getElementById('colorPalette')!;
    this.btnStart = document.getElementById('btnStartGame') as HTMLButtonElement;

    this.renderColorPalette();
  }

  private renderColorPalette(): void {
    this.colorPaletteContainer.innerHTML = '';

    COLOR_PALETTE.forEach((color, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `w-8 h-8 rounded-full border-2 transition-all cursor-pointer shadow-md ${
        index === 0 ? 'border-white scale-110 ring-2 ring-cyan-400' : 'border-gray-600 hover:scale-105'
      }`;
      btn.style.backgroundColor = color;

      btn.addEventListener('click', () => {
        this.selectedColor = color;
        // Seçili durumunu güncelle
        const allBtns = this.colorPaletteContainer.querySelectorAll('button');
        allBtns.forEach(b => {
          b.className = 'w-8 h-8 rounded-full border-2 border-gray-600 hover:scale-105 transition-all cursor-pointer shadow-md';
        });
        btn.className = 'w-8 h-8 rounded-full border-2 border-white scale-110 ring-2 ring-cyan-400 transition-all cursor-pointer shadow-md';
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
    const handleStart = () => {
      let name = this.usernameInput.value.trim();
      if (!name) name = 'Survivor';
      if (name.length > 15) name = name.substring(0, 15);

      // Fullscreen ve landscape kilidi talep et
      this.requestFullscreenAndLock();

      callback(name, this.selectedColor);
    };

    this.btnStart.addEventListener('click', handleStart);

    this.usernameInput.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        handleStart();
      }
    });
  }

  private requestFullscreenAndLock(): void {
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
      // Fullscreen API engellenirse sessizce geç
    }
  }
}
