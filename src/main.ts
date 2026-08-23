import './style.css';
import { Game } from './engine/Game';
import { LoginScreen } from './ui/LoginScreen';

function init(): void {
  const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
  if (!canvas) {
    console.error('Oyun canvas elementi bulunamadı!');
    return;
  }

  const loginScreen = new LoginScreen();
  let gameInstance: Game | null = null;

  loginScreen.show();

  loginScreen.onStart((name: string, color: string) => {
    loginScreen.hide();

    if (!gameInstance) {
      gameInstance = new Game(canvas, name, color);
      gameInstance.start();
    }
  });
}

// DOM yüklendiğinde başlat
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
