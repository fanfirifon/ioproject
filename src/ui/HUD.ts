import { Player } from '../entities/Player';
import { Bot } from '../entities/Bot';
import { Shape } from '../entities/Shape';
import { Minimap } from './Minimap';
import { KillFeedEntry } from '../engine/CollisionSystem';
import { STATS } from '../config/Constants';
import { getAvailableEvolutions, WeaponClass } from '../config/WeaponTree';

export interface StatButtonHitbox {
  statId: string;
  statIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export class HUD {
  private minimap: Minimap;
  private statButtonHitboxes: StatButtonHitbox[] = [];
  public onEvolveSelected?: (classId: string) => void;

  constructor() {
    this.minimap = new Minimap();
  }

  public render(
    ctx: CanvasRenderingContext2D,
    player: Player,
    bots: Bot[],
    shapes: Shape[],
    killFeed: KillFeedEntry[],
    screenWidth: number,
    screenHeight: number
  ): void {
    // 1. Sağ Alt: Minimap
    this.minimap.render(ctx, player, bots, shapes, screenWidth, screenHeight);

    // 2. Sağ Üst: Lider Tablosu (Leaderboard)
    this.drawLeaderboard(ctx, player, bots, screenWidth);

    // 3. Alt Orta: XP ve Seviye Çubuğu
    this.drawXPBar(ctx, player, screenWidth, screenHeight);

    // 4. Sol Alt: 8 Stat Geliştirme Paneli
    this.drawStatPanel(ctx, player, screenHeight);

    // 5. Sol Üst: Kill Feed (Leş Bildirimleri)
    this.drawKillFeed(ctx, killFeed);

    // 6. Üst Orta: Durum Rozetleri (Oto-Ateş & Oto-Dönüş)
    this.drawStatusBadges(ctx, player, screenWidth);

    // 7. Sınıf Evrim Bildirimi / DOM Overlay Güncellemesi
    this.updateEvolutionOverlay(player);
  }

  // 1. LİDER TABLOSU (LEADERBOARD)
  private drawLeaderboard(ctx: CanvasRenderingContext2D, player: Player, bots: Bot[], screenWidth: number): void {
    const list: Player[] = [player, ...bots].filter(e => e.active);
    // Skora göre sırala (Seviye * 100 + XP)
    list.sort((a, b) => (b.level * 100 + b.xp) - (a.level * 100 + a.xp));

    const top10 = list.slice(0, 8);
    const boxWidth = 180;
    const itemHeight = 18;
    const boxHeight = top10.length * itemHeight + 28;
    const x = screenWidth - boxWidth - 16;
    const y = 16;

    ctx.save();
    ctx.translate(x, y);

    // Arka Plan
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(0, 0, boxWidth, boxHeight, 10);
    ctx.fill();
    ctx.stroke();

    // Başlık
    ctx.font = 'bold 11px "Rubik", sans-serif';
    ctx.fillStyle = '#facc15';
    ctx.textAlign = 'center';
    ctx.fillText('🏆 LİDER TABLOSU', boxWidth / 2, 16);

    // Sıralama Listesi
    top10.forEach((item, index) => {
      const iy = 32 + index * itemHeight;
      const isSelf = item.id === player.id;

      ctx.font = isSelf ? 'bold 11px "Rubik", sans-serif' : '500 10px "Rubik", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = isSelf ? '#38bdf8' : '#e2e8f0';

      const rankText = `${index + 1}.`;
      ctx.fillText(rankText, 10, iy);

      // İsim (kırpılmış)
      const name = item.name.length > 10 ? item.name.substring(0, 9) + '..' : item.name;
      ctx.fillText(name, 28, iy);

      // Skor / Seviye
      ctx.textAlign = 'right';
      ctx.fillStyle = isSelf ? '#facc15' : '#94a3b8';
      ctx.fillText(`Lv ${item.level}`, boxWidth - 10, iy);
    });

    ctx.restore();
  }

  // 2. XP VE SEVİYE ÇUBUĞU
  private drawXPBar(ctx: CanvasRenderingContext2D, player: Player, screenWidth: number, screenHeight: number): void {
    const barWidth = Math.min(480, screenWidth - 280);
    const barHeight = 22;
    const x = (screenWidth - barWidth) / 2;
    const y = screenHeight - barHeight - 16;

    const currentXp = player.xp;
    const maxXp = player.xpToNextLevel;
    const progress = maxXp === Infinity ? 1.0 : Math.max(0, Math.min(1, currentXp / maxXp));

    ctx.save();

    // Arka Plan
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, barWidth, barHeight, 11);
    ctx.fill();
    ctx.stroke();

    // XP İlerleme Dolgusu (Gradient)
    if (progress > 0) {
      const grad = ctx.createLinearGradient(x, y, x + barWidth * progress, y);
      grad.addColorStop(0, '#0284c7');
      grad.addColorStop(0.5, '#38bdf8');
      grad.addColorStop(1, '#facc15');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, (barWidth - 4) * progress, barHeight - 4, 9);
      ctx.fill();
    }

    // Seviye ve XP Metni
    ctx.font = 'bold 12px "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;

    const xpLabel = maxXp === Infinity
      ? `SEVİYE ${player.level} (MAKSİMUM)`
      : `SEVİYE ${player.level} — XP: ${Math.floor(currentXp)} / ${maxXp}`;

    ctx.strokeText(xpLabel, x + barWidth / 2, y + barHeight / 2);
    ctx.fillText(xpLabel, x + barWidth / 2, y + barHeight / 2);

    // Kalan Puan Rozeti
    if (player.availablePoints > 0) {
      const badgeText = `+${player.availablePoints} PUAN!`;
      ctx.font = '900 13px "Rubik", sans-serif';
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3;
      ctx.strokeText(badgeText, x + barWidth / 2, y - 12);
      ctx.fillText(badgeText, x + barWidth / 2, y - 12);
    }

    ctx.restore();
  }

  // 3. STAT GELİŞTİRME PANELİ (SOL ALT)
  private drawStatPanel(ctx: CanvasRenderingContext2D, player: Player, screenHeight: number): void {
    const rowHeight = 18;
    const panelWidth = 230;
    const panelHeight = STATS.length * rowHeight + 10;
    const x = 16;
    const y = screenHeight - panelHeight - 16;

    this.statButtonHitboxes = [];

    ctx.save();
    ctx.translate(x, y);

    // Arka Plan
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(0, 0, panelWidth, panelHeight, 10);
    ctx.fill();
    ctx.stroke();

    const hasPoints = player.availablePoints > 0;

    STATS.forEach((stat, idx) => {
      const ry = 6 + idx * rowHeight;
      const points = player.stats[stat.id] || 0;

      // 1. Kısayol Tuşu & İsim
      ctx.font = 'bold 9px "Rubik", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = stat.color;
      ctx.fillText(`[${stat.key}] ${stat.name}`, 8, ry + 12);

      // 2. 10 Basamaklı Stat Barı
      const barStartX = 118;
      const segWidth = 7;
      const segSpacing = 2;

      for (let s = 0; s < 10; s++) {
        const sx = barStartX + s * (segWidth + segSpacing);
        const isFilled = s < points;

        ctx.fillStyle = isFilled ? stat.color : 'rgba(75, 85, 99, 0.4)';
        ctx.beginPath();
        ctx.rect(sx, ry + 3, segWidth, 11);
        ctx.fill();
      }

      // 3. [+] Yükseltme Butonu
      const btnX = barStartX + 10 * (segWidth + segSpacing) + 4;
      const btnY = ry + 2;
      const btnSize = 13;

      if (points < 10 && hasPoints) {
        // Parlayan yükseltme butonu
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.roundRect(btnX, btnY, btnSize, btnSize, 3);
        ctx.fill();

        ctx.font = '900 11px "Rubik", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0f172a';
        ctx.fillText('+', btnX + btnSize / 2, btnY + 10.5);

        // Tıklama hitbox'ı kaydet (ekran mutlak koordinatları)
        this.statButtonHitboxes.push({
          statId: stat.id,
          statIndex: idx,
          x: x + btnX - 4,
          y: y + btnY - 2,
          width: btnSize + 8,
          height: btnSize + 4,
        });
      }
    });

    ctx.restore();
  }

  // 4. KILL FEED (LEŞ BİLDİRİMLERİ)
  private drawKillFeed(ctx: CanvasRenderingContext2D, killFeed: KillFeedEntry[]): void {
    const now = performance.now();
    const x = 16;
    let y = 20;

    ctx.save();
    ctx.font = 'bold 11px "Rubik", sans-serif';

    killFeed.forEach(entry => {
      const age = (now - entry.time) / 1000;
      if (age > 4.5) return; // 4.5 sn sonra solar

      const alpha = age > 3.5 ? Math.max(0, 1 - (age - 3.5)) : 1.0;
      ctx.globalAlpha = alpha;

      // Arka plan hapı
      ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
      ctx.beginPath();
      ctx.roundRect(x, y, 220, 20, 6);
      ctx.fill();

      // Metin
      ctx.textAlign = 'left';
      ctx.fillStyle = entry.killerColor;
      ctx.fillText(entry.killer, x + 8, y + 14);

      ctx.fillStyle = '#94a3b8';
      ctx.fillText('⚔️', x + 105, y + 14);

      ctx.fillStyle = '#f87171';
      ctx.fillText(entry.victim, x + 128, y + 14);

      y += 24;
    });

    ctx.restore();
  }

  // 5. DURUM ROZETLERİ (OTO-ATEŞ & OTO-DÖNÜŞ)
  private drawStatusBadges(ctx: CanvasRenderingContext2D, player: Player, screenWidth: number): void {
    let offsetX = screenWidth / 2 - 120;
    const y = 20;

    ctx.save();
    ctx.font = 'bold 10px "Rubik", sans-serif';

    if (player.autoFire) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
      ctx.beginPath();
      ctx.roundRect(offsetX, y, 110, 22, 6);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText('🔥 OTO-ATEŞ: AÇIK [E]', offsetX + 55, y + 15);
      offsetX += 120;
    }

    if (player.autoSpin) {
      ctx.fillStyle = 'rgba(168, 85, 247, 0.85)';
      ctx.beginPath();
      ctx.roundRect(offsetX, y, 110, 22, 6);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText('🌀 OTO-DÖNÜŞ: AÇIK [C]', offsetX + 55, y + 15);
    }

    ctx.restore();
  }

  // 6. SINIF EVRİM PANELİ DOM GÜNCELLEMESİ
  private updateEvolutionOverlay(player: Player): void {
    const overlay = document.getElementById('evolutionOverlay');
    const container = document.getElementById('evolutionCards');
    if (!overlay || !container) return;

    const available = getAvailableEvolutions(player.currentClass.id, player.level);

    if (available.length > 0 && player.active) {
      overlay.classList.remove('hidden');

      // İçerik zaten doğru mu kontrol et
      const currentCards = container.querySelectorAll('.evolution-card');
      if (currentCards.length !== available.length) {
        container.innerHTML = '';

        available.forEach((wc: WeaponClass) => {
          const btn = document.createElement('button');
          btn.className =
            'evolution-card bg-gray-900/90 border border-cyan-500/50 hover:border-cyan-400 rounded-xl p-2.5 flex flex-col items-center gap-1 text-center cursor-pointer min-w-[110px] text-white shadow-lg';
          btn.innerHTML = `
            <span class="text-2xl">${wc.iconText}</span>
            <span class="text-xs font-bold text-cyan-300">${wc.name}</span>
            <span class="text-[9px] text-gray-400 max-w-[100px] leading-tight">${wc.description}</span>
          `;

          btn.addEventListener('click', () => {
            player.evolve(wc.id);
            overlay.classList.add('hidden');
            if (this.onEvolveSelected) this.onEvolveSelected(wc.id);
          });

          container.appendChild(btn);
        });
      }
    } else {
      overlay.classList.add('hidden');
    }
  }

  // Tıklama Algılama (Stat butonları için)
  public handleClick(screenX: number, screenY: number, player: Player): boolean {
    for (const hb of this.statButtonHitboxes) {
      if (
        screenX >= hb.x &&
        screenX <= hb.x + hb.width &&
        screenY >= hb.y &&
        screenY <= hb.y + hb.height
      ) {
        return player.upgradeStat(hb.statId);
      }
    }
    return false;
  }
}
