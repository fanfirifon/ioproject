import { MAP } from '../config/Constants';

export type EntityType = 'player' | 'bot' | 'bullet' | 'shape';

export abstract class Entity {
  public id: string;
  public x: number;
  public y: number;
  public vx: number = 0;
  public vy: number = 0;
  public radius: number = 20;
  public rotation: number = 0;
  public health: number = 100;
  public maxHealth: number = 100;
  public active: boolean = true;
  public type: EntityType;

  // Hasar alma görsel geri bildirimi (Flash efekti)
  public damageFlashTimer: number = 0;

  // Spatial Grid sorgu etiketi (Tekrarlı eklemeleri sıfır GC ile önler)
  public queryTag: number = 0;

  constructor(id: string, x: number, y: number, radius: number, type: EntityType) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.type = type;
  }

  public takeDamage(amount: number, _source?: Entity): boolean {
    this.health = Math.max(0, this.health - amount);
    this.damageFlashTimer = 0.12; // 120ms beyaz flaş

    if (this.health <= 0) {
      this.active = false;
      return true; // Öldü
    }
    return false; // Hayatta
  }

  public heal(amount: number): void {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  // Harita sınırları dışına çıkmayı engelleme ve esnek geri itme
  public clampToMap(pushForce: number = MAP.BORDER_PUSH_FORCE): void {
    const minX = this.radius;
    const maxX = MAP.WIDTH - this.radius;
    const minY = this.radius;
    const maxY = MAP.HEIGHT - this.radius;

    if (this.x < minX) {
      this.x = minX;
      this.vx = Math.abs(this.vx) * 0.5 + pushForce;
    } else if (this.x > maxX) {
      this.x = maxX;
      this.vx = -Math.abs(this.vx) * 0.5 - pushForce;
    }

    if (this.y < minY) {
      this.y = minY;
      this.vy = Math.abs(this.vy) * 0.5 + pushForce;
    } else if (this.y > maxY) {
      this.y = maxY;
      this.vy = -Math.abs(this.vy) * 0.5 - pushForce;
    }
  }

  // Standart sağlık çubuğu çizimi (Hasar aldığında başının üstünde görünür)
  public drawHealthBar(ctx: CanvasRenderingContext2D, offsetY: number = 0, customWidth?: number): void {
    // Sadece tam canda değilse veya özel durumlarda göster
    if (this.health >= this.maxHealth) return;

    const barWidth = customWidth ?? Math.max(34, this.radius * 2.2);
    const barHeight = 5;
    const x = this.x - barWidth / 2;
    const y = this.y - this.radius - 12 + offsetY;
    const healthPercent = Math.max(0, Math.min(1, this.health / this.maxHealth));

    // Arka plan (Siyah/Koyu gri)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x - 1, y - 1, barWidth + 2, barHeight + 2);

    // Sağlık dolgusu (Yeşil / Sarı / Kırmızı dinamik renk)
    let barColor = '#10b981'; // Yeşil
    if (healthPercent < 0.3) {
      barColor = '#ef4444'; // Kırmızı
    } else if (healthPercent < 0.6) {
      barColor = '#f59e0b'; // Sarı
    }

    ctx.fillStyle = barColor;
    ctx.fillRect(x, y, barWidth * healthPercent, barHeight);
  }

  public abstract update(dt: number): void;
  public abstract render(ctx: CanvasRenderingContext2D): void;
}
