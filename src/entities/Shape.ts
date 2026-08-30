import { Entity } from './Entity';
import { ShapeTypeConfig } from '../config/ShapeData';

// Önceden hesaplanmış birim poligon köşe noktaları (Sıfır trigonometri maliyeti)
const POLYGON_VERTICES: Record<number, { x: number; y: number }[]> = {
  3: [ // Üçgen
    { x: Math.cos(-Math.PI / 2), y: Math.sin(-Math.PI / 2) },
    { x: Math.cos(-Math.PI / 2 + (Math.PI * 2 / 3)), y: Math.sin(-Math.PI / 2 + (Math.PI * 2 / 3)) },
    { x: Math.cos(-Math.PI / 2 + (Math.PI * 4 / 3)), y: Math.sin(-Math.PI / 2 + (Math.PI * 4 / 3)) },
  ],
  4: [ // Kare
    { x: Math.cos(-Math.PI / 4), y: Math.sin(-Math.PI / 4) },
    { x: Math.cos(Math.PI / 4), y: Math.sin(Math.PI / 4) },
    { x: Math.cos(Math.PI * 3 / 4), y: Math.sin(Math.PI * 3 / 4) },
    { x: Math.cos(-Math.PI * 3 / 4), y: Math.sin(-Math.PI * 3 / 4) },
  ],
  5: Array.from({ length: 5 }, (_, i) => {
    const angle = (Math.PI * 2 / 5) * i - Math.PI / 2;
    return { x: Math.cos(angle), y: Math.sin(angle) };
  }),
  6: Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI * 2 / 6) * i;
    return { x: Math.cos(angle), y: Math.sin(angle) };
  }),
};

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
    this.rotationSpeed = (Math.random() - 0.5) * (config.type === 'Alpha_Pentagon' ? 0.3 : 0.6);
  }

  public applyKnockback(vx: number, vy: number): void {
    this.kbVx += vx;
    this.kbVy += vy;
  }

  public override update(dt: number): void {
    if (!this.active) return;

    if (this.damageFlashTimer > 0) {
      this.damageFlashTimer -= dt;
    }

    this.rotation += this.rotationSpeed * dt;

    // Sadece hareket varsa fizik hesapla (CPU optimizasyonu)
    if (this.kbVx !== 0 || this.kbVy !== 0) {
      this.x += this.kbVx * dt;
      this.y += this.kbVy * dt;

      const friction = Math.max(0, 1 - 10 * dt);
      this.kbVx *= friction;
      this.kbVy *= friction;

      if (Math.abs(this.kbVx) < 0.1) this.kbVx = 0;
      if (Math.abs(this.kbVy) < 0.1) this.kbVy = 0;

      this.clampToMap();
    }
  }

  public override render(ctx: CanvasRenderingContext2D): void {
    if (!this.active) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);

    if (this.damageFlashTimer > 0) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#ffffff';
    } else {
      ctx.fillStyle = this.color;
      ctx.strokeStyle = this.strokeColor;
    }

    ctx.lineWidth = Math.max(2.5, this.radius * 0.12);
    ctx.lineJoin = 'round';

    const vertices = POLYGON_VERTICES[this.sides];
    ctx.beginPath();

    if (vertices) {
      for (let i = 0; i < vertices.length; i++) {
        const v = vertices[i]!;
        const px = this.radius * v.x;
        const py = this.radius * v.y;
        if (i === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }
    } else {
      for (let i = 0; i < this.sides; i++) {
        const angle = (Math.PI * 2 / this.sides) * i - Math.PI / 2;
        const px = this.radius * Math.cos(angle);
        const py = this.radius * Math.sin(angle);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    }

    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    this.drawHealthBar(ctx);
  }
}
