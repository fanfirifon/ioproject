import { Entity } from './Entity';
import { ShapeTypeConfig } from '../config/ShapeData';

export class Shape extends Entity {
  public shapeType: string;
  public sides: number;
  public color: string;
  public strokeColor: string;
  public xpValue: number;
  public bodyDamage: number;
  public rotationSpeed: number;

  // Çarpışma geri tepme (Knockback) hızı
  public kbVx: number = 0;
  public kbVy: number = 0;

  constructor(id: string, x: number, y: number, config: ShapeTypeConfig) {
    super(id, x, y, config.size, 'shape');
    this.shapeType = config.type;
    this.sides = config.sides;
    this.color = config.color;
    this.strokeColor = config.stroke;
    this.health = config.health;
    this.maxHealth = config.health;
    this.xpValue = config.xpValue;
    this.bodyDamage = config.damage;
    this.rotation = Math.random() * Math.PI * 2;
    // Yavaş dönüş hızı
    this.rotationSpeed = (Math.random() - 0.5) * (config.type === 'Alpha_Pentagon' ? 0.3 : 0.8);
  }

  public applyKnockback(vx: number, vy: number): void {
    this.kbVx += vx;
    this.kbVy += vy;
  }

  public override update(dt: number): void {
    if (!this.active) return;

    // Hasar flaş süresini azalt
    if (this.damageFlashTimer > 0) {
      this.damageFlashTimer -= dt;
    }

    // Yavaş rotasyon
    this.rotation += this.rotationSpeed * dt;

    // Geri tepme hareketi ve sürtünme
    this.x += this.kbVx * dt;
    this.y += this.kbVy * dt;
    this.kbVx *= Math.pow(0.85, dt * 60);
    this.kbVy *= Math.pow(0.85, dt * 60);

    // Harita sınırları kontrolü
    this.clampToMap();
  }

  public override render(ctx: CanvasRenderingContext2D): void {
    if (!this.active) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);

    // Hasar flaşı: Beyaz, normalde şekil rengi
    if (this.damageFlashTimer > 0) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#ffffff';
    } else {
      ctx.fillStyle = this.color;
      ctx.strokeStyle = this.strokeColor;
    }

    ctx.lineWidth = Math.max(2.5, this.radius * 0.12);
    ctx.lineJoin = 'round';

    ctx.beginPath();
    for (let i = 0; i < this.sides; i++) {
      const angle = (Math.PI * 2 / this.sides) * i - Math.PI / 2;
      const px = this.radius * Math.cos(angle);
      const py = this.radius * Math.sin(angle);
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // Sağlık çubuğu (Hasar aldığında başının üstünde)
    this.drawHealthBar(ctx);
  }
}
