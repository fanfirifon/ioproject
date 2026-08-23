import { Player } from '../entities/Player';
import { Bot } from '../entities/Bot';
import { Shape } from '../entities/Shape';
import { MAP } from '../config/Constants';

export class Minimap {
  public size: number = 135;
  public padding: number = 14;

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
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(0, 0, this.size, this.size, 10);
    ctx.fill();
    ctx.stroke();

    // 2. Merkez Bölge Çemberi (Alfa Beşgen Yuvası)
    const centerRadius = MAP.CENTER_ZONE_RADIUS * scale;
    ctx.fillStyle = 'rgba(236, 72, 153, 0.12)';
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(this.size / 2, this.size / 2, centerRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 3. Alfa Beşgenler (Pembe Noktalar)
    for (let i = 0; i < shapes.length; i++) {
      const shape = shapes[i]!;
      if (shape.active && shape.shapeType === 'Alpha_Pentagon') {
        ctx.fillStyle = '#ec4899';
        ctx.beginPath();
        ctx.arc(shape.x * scale, shape.y * scale, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Botlar (Kırmızı Noktalar)
    for (let i = 0; i < bots.length; i++) {
      const bot = bots[i]!;
      if (bot.active) {
        ctx.fillStyle = '#f87171';
        ctx.beginPath();
        ctx.arc(bot.x * scale, bot.y * scale, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 5. Oyuncu (Parlak Cyan + Görüş Konisi)
    if (player.active) {
      const px = player.x * scale;
      const py = player.y * scale;

      // Görüş Konisi
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.arc(px, py, 15, player.rotation - 0.45, player.rotation + 0.45);
      ctx.closePath();
      ctx.fill();

      // Oyuncu Noktası
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    ctx.restore();
  }
}
