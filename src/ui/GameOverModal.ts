export interface GameOverStats {
  level: number;
  score: number;
  kills: number;
  survivalTimeSec: number;
  killedBy: string;
}

export class GameOverModal {
  private modal: HTMLElement;
  private killedByText: HTMLElement;
  private statLevel: HTMLElement;
  private statScore: HTMLElement;
  private statKills: HTMLElement;
  private statTime: HTMLElement;
  private btnRespawn: HTMLButtonElement;

  constructor() {
    this.modal = document.getElementById('gameOverModal')!;
    this.killedByText = document.getElementById('gameOverKilledBy')!;
    this.statLevel = document.getElementById('statFinalLevel')!;
    this.statScore = document.getElementById('statFinalScore')!;
    this.statKills = document.getElementById('statFinalKills')!;
    this.statTime = document.getElementById('statFinalTime')!;
    this.btnRespawn = document.getElementById('btnRespawn') as HTMLButtonElement;
  }

  public show(stats: GameOverStats): void {
    this.killedByText.innerHTML = `Seni alt eden: <span class="text-white font-bold">${stats.killedBy}</span>`;
    this.statLevel.textContent = `Lv ${stats.level}`;
    this.statScore.textContent = Math.floor(stats.score).toLocaleString('tr-TR');
    this.statKills.textContent = `${stats.kills} Leş`;

    const mins = Math.floor(stats.survivalTimeSec / 60);
    const secs = Math.floor(stats.survivalTimeSec % 60);
    this.statTime.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

    this.modal.classList.remove('hidden');
  }

  public hide(): void {
    this.modal.classList.add('hidden');
  }

  public onRespawn(callback: () => void): void {
    this.btnRespawn.onclick = () => {
      this.hide();
      callback();
    };
  }
}
