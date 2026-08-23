import { Player } from '../entities/Player';
import { Bot } from '../entities/Bot';
import { Shape } from '../entities/Shape';
import { MAP } from '../config/Constants';

export class Minimap {
  public size: number = 140;
  public padding: number = 16;

  public render(
    ctx: CanvasRenderingContext2D,
    player: Player,
    bots: Bot[],
    shapes: Shape[],
    screenWidth: number,
    screenHeight: number
  ): void {
    const mmX = screenWidth - this.size - this.padding;
    const mmY = screenHeight - this.size - this.padding;
    const scale = this.size / MAP.WIDTH;

    ctx.save();
    ctx.translate(mmX, mmY);

    // 1. Minimap Arka Planı
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.rect(0, 0, this.size, this.size);
    ctx.fill();
    ctx.stroke();

    // 2. Merkez Bölge Çemberi (Alfa Beşgen Yuvası)
    const centerRadius = MAP.CENTER_ZONE_RADIUS * scale;
    ctx.fillStyle = 'rgba(236, 72, 153, 0.15)';
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(this.size / 2, this.size / 2, centerRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 3. Alfa Beşgenleri Göster (Büyük Pembe Noktalar)
    for (const shape of shapes) {
      if (shape.active && shape.shapeType === 'Alpha_Pentagon') {
        ctx.fillStyle = '#ec4899';
        ctx.beginPath();
        ctx.arc(shape.x * scale, shape.y * scale, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Botlar (Kırmızı Noktalar)
    for (const bot of bots) {
      if (bot.active) {
        ctx.fillStyle = '#f87171';
        ctx.beginPath();
        ctx.arc(bot.x * scale, bot.y * scale, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 5. Oyuncu (Parlak Beyaz / Cyan Nokta + Görüş Açısı)
    if (player.active) {
      const px = player.x * scale;
      const py = player.y * scale;

      // Görüş Konisi
      ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.arc(px, py, 14, player.rotation - 0.5, player.rotation + 0.5);
      ctx.closePath();
      ctx.fill();

      // Oyuncu Noktası
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.restore();
  }
}
