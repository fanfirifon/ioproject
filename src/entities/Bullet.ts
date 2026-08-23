import { Entity } from './Entity';
import { BULLET_CONFIG, MAP } from '../config/Constants';

export class Bullet extends Entity {
  public ownerId: string = '';
  public ownerColor: string = '#ffffff';
  public damage: number = 10;
  public penetration: number = 10;
  public maxPenetration: number = 10;
  public lifetime: number = BULLET_CONFIG.DEFAULT_LIFETIME_SEC;
  public maxLifetime: number = BULLET_CONFIG.DEFAULT_LIFETIME_SEC;
  public isPropulsion: boolean = false;
  public alpha: number = 1.0;

  constructor() {
    super('bullet_' + Math.random(), 0, 0, BULLET_CONFIG.DEFAULT_SIZE, 'bullet');
    this.active = false;
  }

  public init(
    x: number,
    y: number,
    angle: number,
    speed: number,
    damage: number,
    penetration: number,
    size: number,
    ownerId: string,
    ownerColor: string,
    isPropulsion: boolean = false
  ): void {
    this.x = x;
    this.y = y;
    this.radius = size;
    this.rotation = angle;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.damage = damage;
    this.penetration = penetration;
    this.maxPenetration = penetration;
    this.health = penetration;
    this.maxHealth = penetration;
    this.ownerId = ownerId;
    this.ownerColor = ownerColor;
    this.isPropulsion = isPropulsion;
    this.lifetime = BULLET_CONFIG.DEFAULT_LIFETIME_SEC;
    this.maxLifetime = BULLET_CONFIG.DEFAULT_LIFETIME_SEC;
    this.alpha = 1.0;
    this.active = true;
    this.damageFlashTimer = 0;
  }

  public reset(): void {
    this.active = false;
    this.vx = 0;
    this.vy = 0;
  }

  public override update(dt: number): void {
    if (!this.active) return;

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    this.lifetime -= dt;
    if (this.lifetime <= 0) {
      this.active = false;
      return;
    }

    if (this.lifetime < 0.4) {
      this.alpha = this.lifetime / 0.4;
    }

    if (
      this.x < 0 ||
      this.x > MAP.WIDTH ||
      this.y < 0 ||
      this.y > MAP.HEIGHT
    ) {
      this.active = false;
    }
  }

  public override render(ctx: CanvasRenderingContext2D): void {
    if (!this.active) return;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, this.alpha));

    if (this.damageFlashTimer > 0) {
      ctx.fillStyle = '#ffffff';
    } else {
      ctx.fillStyle = this.ownerColor;
    }

    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(1.5, this.radius * 0.18);
    ctx.stroke();

    ctx.restore();
  }
}

export class BulletPool {
  public pool: Bullet[] = [];
  private activeBulletsCache: Bullet[] = [];

  constructor(size: number = BULLET_CONFIG.POOL_SIZE) {
    for (let i = 0; i < size; i++) {
      this.pool.push(new Bullet());
    }
  }

  public acquire(): Bullet {
    for (let i = 0; i < this.pool.length; i++) {
      if (!this.pool[i]!.active) {
        return this.pool[i]!;
      }
    }
    const newBullet = new Bullet();
    this.pool.push(newBullet);
    return newBullet;
  }

  // Sıfır tahsisli aktif mermi listesi
  public getActiveBullets(): Bullet[] {
    this.activeBulletsCache.length = 0;
    for (let i = 0; i < this.pool.length; i++) {
      if (this.pool[i]!.active) {
        this.activeBulletsCache.push(this.pool[i]!);
      }
    }
    return this.activeBulletsCache;
  }

  public clear(): void {
    for (let i = 0; i < this.pool.length; i++) {
      this.pool[i]!.reset();
    }
    this.activeBulletsCache.length = 0;
  }
}
