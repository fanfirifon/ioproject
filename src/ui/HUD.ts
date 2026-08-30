import { Player } from '../entities/Player';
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

  // DOM Cache
  private evolutionOverlay: HTMLElement | null;
  private evolutionContainer: HTMLElement | null;
  private lastRenderedEvolutionsKey: string = '';

  constructor() {
    this.minimap = new Minimap();
    this.evolutionOverlay = document.getElementById('evolutionOverlay');
    this.evolutionContainer = document.getElementById('evolutionCards');
  }

  public render(
    ctx: CanvasRenderingContext2D,
    player: Player,
    otherPlayers: Player[],
    shapes: Shape[],
    killFeed: KillFeedEntry[],
    onlineCount: number,
    botCount: number,
    screenWidth: number,
    screenHeight: number
  ): void {
    // 1. Sağ Alt: Minimap
    this.minimap.render(ctx, player, otherPlayers, shapes, screenWidth, screenHeight);

    // 2. Sağ Üst: Lider Tablosu (Leaderboard)
    this.drawLeaderboard(ctx, player, otherPlayers, screenWidth);

    // 3. Sol Üst: Çok Oyunculu Durum Rozeti (Online / Bot Sayısı)
    this.drawServerStatusBadge(ctx, onlineCount, botCount);

    // 4. Alt Orta: Sağlık Barı (XP Barının Üstünde)
    this.drawHealthBar(ctx, player, screenWidth, screenHeight);

    // 5. Alt Orta: XP ve Seviye Çubuğu
    this.drawXPBar(ctx, player, screenWidth, screenHeight);

    // 6. Sol Alt: 8 Stat Geliştirme Paneli (Sadece Puan Varsa)
    if (player.availablePoints > 0) {
      this.drawStatPanel(ctx, player, screenHeight);
    }

    // 6. Sol: Kill Feed (Leş Bildirimleri)
    this.drawKillFeed(ctx, killFeed);

    // 7. Üst Orta: Durum Rozetleri (Oto-Ateş & Oto-Dönüş)
    this.drawStatusBadges(ctx, player, screenWidth);

    // 8. Sınıf Evrim Bildirimi / DOM Overlay Güncellemesi
    this.updateEvolutionOverlay(player);
  }

  // 1. LİDER TABLOSU (LEADERBOARD)
  private drawLeaderboard(ctx: CanvasRenderingContext2D, player: Player, otherPlayers: Player[], screenWidth: number): void {
    const isSmall = window.innerHeight < 520;
    const list: Player[] = [player, ...otherPlayers].filter(e => e.active);
    list.sort((a, b) => (b.level * 100 + b.xp) - (a.level * 100 + a.xp));

    const topCount = isSmall ? 5 : 8;
    const topList = list.slice(0, topCount);
    const boxWidth = isSmall ? 145 : 195;
    const itemHeight = isSmall ? 15 : 19;
    const boxHeight = topList.length * itemHeight + (isSmall ? 22 : 28);
    const x = screenWidth - boxWidth - (isSmall ? 8 : 14);
    const y = isSmall ? 36 : 44;

    ctx.save();
    ctx.translate(x, y);

    // Arka Plan
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(0, 0, boxWidth, boxHeight, 10);
    ctx.fill();
    ctx.stroke();

    // Başlık
    ctx.font = isSmall ? '800 9px "Plus Jakarta Sans", sans-serif' : '800 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    ctx.fillText('LİDERLİK TABLOSU', boxWidth / 2, isSmall ? 14 : 17);

    // Sıralama
    topList.forEach((item, index) => {
      const iy = (isSmall ? 26 : 34) + index * itemHeight;
      const isSelf = item.id === player.id;

      if (isSelf) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
        ctx.beginPath();
        ctx.roundRect(3, iy - (isSmall ? 9 : 12), boxWidth - 6, itemHeight - 2, 4);
        ctx.fill();
      }

      ctx.font = isSelf
        ? (isSmall ? '800 9.5px "Plus Jakarta Sans", sans-serif' : '800 11px "Plus Jakarta Sans", sans-serif')
        : (isSmall ? '600 9px "Plus Jakarta Sans", sans-serif' : '600 10.5px "Plus Jakarta Sans", sans-serif');
      ctx.textAlign = 'left';
      ctx.fillStyle = isSelf ? '#38bdf8' : (item.type === 'bot' ? '#e2e8f0' : '#34d399');

      ctx.fillText(`${index + 1}.`, 6, iy);

      const maxLen = isSmall ? 7 : 10;
      const name = item.name.length > maxLen ? item.name.substring(0, maxLen - 1) + '..' : item.name;
      ctx.fillText(name, isSmall ? 20 : 28, iy);

      ctx.textAlign = 'right';
      ctx.fillStyle = isSelf ? '#38bdf8' : '#64748b';
      ctx.fillText(`Lv ${item.level}`, boxWidth - 6, iy);
    });

    ctx.restore();
  }

  // 2. ÇEVRİMİÇİ VE BOT DURUM ROZETİ (SOL ÜST)
  private drawServerStatusBadge(ctx: CanvasRenderingContext2D, onlineCount: number, botCount: number): void {
    const isSmall = window.innerHeight < 520;
    const x = isSmall ? 8 : 14;
    const y = isSmall ? 8 : 14;
    const width = isSmall ? 140 : 175;
    const height = isSmall ? 20 : 24;

    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(0, 0, width, height, 6);
    ctx.fill();
    ctx.stroke();

    ctx.font = isSmall ? '700 8.5px "Plus Jakarta Sans", sans-serif' : '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#34d399';
    ctx.fillText(`🟢 Canlı: ${onlineCount}`, 6, isSmall ? 13 : 16);

    ctx.fillStyle = '#94a3b8';
    ctx.fillText('|', isSmall ? 66 : 82, isSmall ? 13 : 16);

    ctx.fillStyle = '#f87171';
    ctx.fillText(`🤖 Bot: ${botCount}`, isSmall ? 75 : 94, isSmall ? 13 : 16);

    ctx.restore();
  }

  // 3. XP VE SEVİYE ÇUBUĞU
  private drawXPBar(ctx: CanvasRenderingContext2D, player: Player, screenWidth: number, screenHeight: number): void {
    const isSmall = screenHeight < 520;
    const barWidth = Math.min(isSmall ? 320 : 460, screenWidth - (isSmall ? 160 : 280));
    const barHeight = isSmall ? 17 : 22;
    const x = (screenWidth - barWidth) / 2;
    const y = screenHeight - barHeight - (isSmall ? 8 : 16);

    const currentXp = player.xp;
    const maxXp = player.xpToNextLevel;
    const progress = maxXp === Infinity ? 1.0 : Math.max(0, Math.min(1, currentXp / maxXp));

    ctx.save();

    // Arka Plan
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, barWidth, barHeight, isSmall ? 8 : 11);
    ctx.fill();
    ctx.stroke();

    // XP İlerleme Dolgusu
    if (progress > 0) {
      const grad = ctx.createLinearGradient(x, y, x + barWidth * progress, y);
      grad.addColorStop(0, '#0284c7');
      grad.addColorStop(1, '#38bdf8');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, (barWidth - 4) * progress, barHeight - 4, isSmall ? 6 : 9);
      ctx.fill();
    }

    // Seviye ve XP Metni
    ctx.font = isSmall ? '800 9.5px "Plus Jakarta Sans", sans-serif' : '800 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;

    const xpLabel = maxXp === Infinity
      ? `SEVİYE ${player.level} — MAKSİMUM`
      : `SEVİYE ${player.level} — ${Math.floor(currentXp)} / ${maxXp} XP`;

    ctx.strokeText(xpLabel, x + barWidth / 2, y + barHeight / 2);
    ctx.fillText(xpLabel, x + barWidth / 2, y + barHeight / 2);

    // Kalan Puan Rozeti
    if (player.availablePoints > 0) {
      const badgeText = `+${player.availablePoints} GELİŞTİRME PUANI`;
      ctx.font = isSmall ? '900 10px "Plus Jakarta Sans", sans-serif' : '900 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.strokeText(badgeText, x + barWidth / 2, y - (isSmall ? 10 : 14));
      ctx.fillText(badgeText, x + barWidth / 2, y - (isSmall ? 10 : 14));
    }

    ctx.restore();
  }

  // 4. SAĞLIK BARI
  private drawHealthBar(ctx: CanvasRenderingContext2D, player: Player, screenWidth: number, screenHeight: number): void {
    const isSmall = screenHeight < 520;
    const barWidth = Math.min(isSmall ? 260 : 360, screenWidth - (isSmall ? 180 : 300));
    const barHeight = isSmall ? 14 : 18;
    const x = (screenWidth - barWidth) / 2;
    // XP Bar'ın tam üstüne yerleştir (Geliştirme rozeti y - 10 civarındaydı, onun da üstüne)
    const yOffset = player.availablePoints > 0 ? (isSmall ? 40 : 50) : (isSmall ? 30 : 42);
    const y = screenHeight - yOffset;

    const health = player.health;
    const maxHealth = player.maxHealth;
    const progress = Math.max(0, Math.min(1, health / maxHealth));

    ctx.save();
    // Arka Plan
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, barWidth, barHeight, isSmall ? 6 : 9);
    ctx.fill();
    ctx.stroke();

    // Can İlerleme Dolgusu
    if (progress > 0) {
      const grad = ctx.createLinearGradient(x, y, x + barWidth * progress, y);
      grad.addColorStop(0, '#059669'); // dark emerald
      grad.addColorStop(1, '#34d399'); // light emerald

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, (barWidth - 4) * progress, barHeight - 4, isSmall ? 4 : 7);
      ctx.fill();
    }

    // Can Metni
    ctx.font = isSmall ? '800 8.5px "Plus Jakarta Sans", sans-serif' : '800 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;

    const hpLabel = `${Math.floor(health)} / ${Math.floor(maxHealth)} HP`;
    ctx.strokeText(hpLabel, x + barWidth / 2, y + barHeight / 2);
    ctx.fillText(hpLabel, x + barWidth / 2, y + barHeight / 2);

    ctx.restore();
  }

  // 5. STAT GELİŞTİRME PANELİ (SOL ALT - Mobilde Kompakt)
  private drawStatPanel(ctx: CanvasRenderingContext2D, player: Player, screenHeight: number): void {
    const isSmall = screenHeight < 520;
    // Satır yüksekliğini mobilde 24 yapıp tıklamayı kolaylaştır
    const rowHeight = isSmall ? 24 : 20;
    const panelWidth = isSmall ? 220 : 250;
    const panelHeight = STATS.length * rowHeight + (isSmall ? 8 : 12);
    // Y pozisyonunu biraz daha yukarı al (joystick çakışmasını önle)
    const x = isSmall ? 8 : 16;
    const y = screenHeight - panelHeight - (isSmall ? 75 : 20);

    this.statButtonHitboxes = [];

    ctx.save();
    ctx.translate(x, y);

    // Arka Plan
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(0, 0, panelWidth, panelHeight, 10);
    ctx.fill();
    ctx.stroke();

    const hasPoints = player.availablePoints > 0;

    STATS.forEach((stat, idx) => {
      const ry = (isSmall ? 4 : 6) + idx * rowHeight;
      const points = player.stats[stat.id] || 0;

      // 1. Kısayol Tuşu & İsim
      ctx.font = isSmall ? '800 9px "Plus Jakarta Sans", sans-serif' : '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = stat.color;
      ctx.fillText(`[${stat.key}] ${stat.name}`, 8, ry + (isSmall ? 14 : 12));

      // 2. 10 Basamaklı Stat Barı
      const barStartX = isSmall ? 110 : 125;
      const segWidth = isSmall ? 6 : 7.5;
      const segSpacing = isSmall ? 2 : 2.5;
      const segHeight = isSmall ? 10 : 12;

      for (let s = 0; s < 10; s++) {
        const sx = barStartX + s * (segWidth + segSpacing);
        const isFilled = s < points;

        ctx.fillStyle = isFilled ? stat.color : 'rgba(51, 65, 85, 0.5)';
        ctx.fillRect(sx, ry + (isSmall ? 5 : 3), segWidth, segHeight);
      }

      // 3. [+] Yükseltme Butonu - Mobilde çok büyük (hitbox)
      const btnX = barStartX + 10 * (segWidth + segSpacing) + 2;
      const btnY = ry + (isSmall ? 1 : 0);
      const btnSize = isSmall ? 20 : 16;

      if (points < 10 && hasPoints) {
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.roundRect(btnX, btnY, btnSize, btnSize, 4);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = isSmall ? '900 14px monospace' : '900 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+', btnX + btnSize / 2, btnY + btnSize / 2 + 1);

        this.statButtonHitboxes.push({
          statId: stat.id,
          statIndex: idx,
          x: x + btnX,
          y: y + btnY,
          width: btnSize,
          height: btnSize
        });
      }
    });

    ctx.restore();
  }

  // 5. KILL FEED (LEŞ BİLDİRİMLERİ)
  private drawKillFeed(ctx: CanvasRenderingContext2D, killFeed: KillFeedEntry[]): void {
    const now = performance.now();
    const x = 14;
    let y = 46;

    ctx.save();
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';

    killFeed.forEach(entry => {
      const age = (now - entry.time) / 1000;
      if (age > 4.5) return;

      const alpha = age > 3.5 ? Math.max(0, 1 - (age - 3.5)) : 1.0;
      ctx.globalAlpha = alpha;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.beginPath();
      ctx.roundRect(x, y, 220, 22, 8);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.fillStyle = entry.killerColor;
      ctx.fillText(entry.killer, x + 8, y + 15);

      ctx.fillStyle = '#94a3b8';
      ctx.fillText('⚔️', x + 105, y + 15);

      ctx.fillStyle = '#f87171';
      ctx.fillText(entry.victim, x + 128, y + 15);

      y += 26;
    });

    ctx.restore();
  }

  // 6. DURUM ROZETLERİ (OTO-ATEŞ & OTO-DÖNÜŞ)
  private drawStatusBadges(ctx: CanvasRenderingContext2D, player: Player, screenWidth: number): void {
    let offsetX = screenWidth / 2 - 120;
    const y = 14;

    ctx.save();
    ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';

    if (player.autoFire) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.9)';
      ctx.beginPath();
      ctx.roundRect(offsetX, y, 110, 22, 6);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText('🔥 OTO-ATEŞ [E]', offsetX + 55, y + 15);
      offsetX += 120;
    }

    if (player.autoSpin) {
      ctx.fillStyle = 'rgba(168, 85, 247, 0.9)';
      ctx.beginPath();
      ctx.roundRect(offsetX, y, 110, 22, 6);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText('🌀 OTO-DÖNÜŞ [C]', offsetX + 55, y + 15);
    }

    ctx.restore();
  }

  // 7. SINIF EVRİM PANELİ (Optimize DOM)
  private updateEvolutionOverlay(player: Player): void {
    if (!this.evolutionOverlay || !this.evolutionContainer) return;

    const available = getAvailableEvolutions(player.currentClass.id, player.level);
    const key = available.map(a => a.id).join(',');

    if (available.length > 0 && player.active) {
      this.evolutionOverlay.classList.remove('hidden');

      if (this.lastRenderedEvolutionsKey !== key) {
        this.lastRenderedEvolutionsKey = key;
        this.evolutionContainer.innerHTML = '';

        available.forEach((wc: WeaponClass) => {
          const btn = document.createElement('button');
          btn.className =
            'evolution-card bg-slate-900/90 border border-slate-700 hover:border-sky-400 rounded-xl p-2.5 flex flex-col items-center gap-1 text-center cursor-pointer min-w-[105px] text-white shadow-lg transition-all';
          btn.innerHTML = `
            <span class="text-2xl">${wc.iconText}</span>
            <span class="text-xs font-bold text-sky-300">${wc.name}</span>
            <span class="text-[9px] text-slate-400 max-w-[95px] leading-tight">${wc.description}</span>
          `;

          btn.addEventListener('click', () => {
            player.evolve(wc.id);
            if (this.evolutionOverlay) this.evolutionOverlay.classList.add('hidden');
            if (this.onEvolveSelected) this.onEvolveSelected(wc.id);
          });

          if (this.evolutionContainer) {
            this.evolutionContainer.appendChild(btn);
          }
        });
      }
    } else {
      if (this.evolutionOverlay) {
        this.evolutionOverlay.classList.add('hidden');
      }
      this.lastRenderedEvolutionsKey = '';
    }
  }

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
