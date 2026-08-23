import { Player } from '../entities/Player';
import { Shape } from '../entities/Shape';
import { MAP } from '../config/Constants';

export class Minimap {
  public size: number = 135;
  public padding: number = 14;

  public render(
    ctx: CanvasRenderingContext2D,
    player: Player,
    otherPlayers: Player[],
    shapes: Shape[],
    screenWidth: number,
    screenHeight: number
  ): void {
    const isSmall = screenHeight < 520;
    this.size = isSmall ? 95 : 135;
    this.padding = isSmall ? 8 : 14;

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

    // 4. Diğer Oyuncular & Botlar
    for (let i = 0; i < otherPlayers.length; i++) {
      const op = otherPlayers[i]!;
      if (op.active && op.id !== player.id) {
        // Gerçek online oyuncular yeşilimsi/kendi renginde, botlar kırmızı
        ctx.fillStyle = op.type === 'bot' ? '#f87171' : '#34d399';
        ctx.beginPath();
        ctx.arc(op.x * scale, op.y * scale, op.type === 'bot' ? 1.8 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 5. Yerel Oyuncu (Parlak Cyan + Görüş Konisi)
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
