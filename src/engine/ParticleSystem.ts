import { Camera } from './Camera';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  strokeColor?: string;
  rotation: number;
  vRot: number;
  sides: number;
  alpha: number;
  active: boolean;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  size: number;
  active: boolean;
}

export class ParticleSystem {
  private particles: Particle[] = [];
  private texts: FloatingText[] = [];
  private readonly MAX_PARTICLES = 300; // Optimize havuz boyutu
  private readonly MAX_TEXTS = 35;

  constructor() {
    for (let i = 0; i < this.MAX_PARTICLES; i++) {
      this.particles.push({
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        size: 4,
        color: '#ffffff',
        rotation: 0,
        vRot: 0,
        sides: 0,
        alpha: 1,
        active: false,
      });
    }

    for (let i = 0; i < this.MAX_TEXTS; i++) {
      this.texts.push({
        x: 0,
        y: 0,
        vy: -25,
        text: '',
        color: '#ffffff',
        life: 0,
        maxLife: 1,
        size: 13,
        active: false,
      });
    }
  }

  private getFreeParticle(): Particle | null {
    for (let i = 0; i < this.MAX_PARTICLES; i++) {
      if (!this.particles[i]!.active) {
        return this.particles[i]!;
      }
    }
    return null;
  }

  private getFreeText(): FloatingText | null {
    for (let i = 0; i < this.MAX_TEXTS; i++) {
      if (!this.texts[i]!.active) {
        return this.texts[i]!;
      }
    }
    return null;
  }

  // 1. Şekil Kırılma Parçacıkları (Sadece 5-6 hafif kıvılcım)
  public emitShapeBreak(
    x: number,
    y: number,
    color: string,
    strokeColor: string,
    sides: number,
    count: number = 6,
    radius: number = 18
  ): void {
    const toSpawn = Math.min(count, 6);
    for (let i = 0; i < toSpawn; i++) {
      const p = this.getFreeParticle();
      if (!p) break;

      const angle = (Math.PI * 2 / toSpawn) * i + (Math.random() - 0.5) * 0.5;
      const speed = 70 + Math.random() * 120;

      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.size = Math.max(3, radius * 0.28);
      p.color = color;
      p.strokeColor = strokeColor;
      p.sides = sides;
      p.rotation = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 6;
      p.life = 0.35 + Math.random() * 0.25;
      p.maxLife = p.life;
      p.alpha = 1;
    }
  }

  // 2. Ölüm / Patlama Parçacıkları
  public emitDeath(x: number, y: number, color: string): void {
    for (let i = 0; i < 12; i++) {
      const p = this.getFreeParticle();
      if (!p) break;

      const angle = Math.random() * Math.PI * 2;
      const speed = 90 + Math.random() * 180;

      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.size = 5 + Math.random() * 8;
      p.color = color;
      p.strokeColor = '#ffffff';
      p.sides = 0;
      p.rotation = 0;
      p.vRot = 0;
      p.life = 0.45 + Math.random() * 0.3;
      p.maxLife = p.life;
      p.alpha = 1;
    }
  }

  // 3. Mermi Vuruş Kıvılcımları (Sadece 2 hafif kıvılcım)
  public emitBulletImpact(x: number, y: number, color: string, hitAngle: number): void {
    for (let i = 0; i < 2; i++) {
      const p = this.getFreeParticle();
      if (!p) break;

      const angle = hitAngle + Math.PI + (Math.random() - 0.5) * 1.0;
      const speed = 40 + Math.random() * 80;

      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.size = 2.5 + Math.random() * 2.5;
      p.color = color;
      p.strokeColor = undefined;
      p.sides = 0;
      p.rotation = 0;
      p.vRot = 0;
      p.life = 0.15 + Math.random() * 0.15;
      p.maxLife = p.life;
      p.alpha = 1;
    }
  }

  // 4. Seviye Atlama Parıltı Efekti
  public emitLevelUp(x: number, y: number): void {
    for (let i = 0; i < 16; i++) {
      const p = this.getFreeParticle();
      if (!p) break;

      const angle = (Math.PI * 2 / 16) * i;
      const speed = 100 + Math.random() * 120;

      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.size = 4 + Math.random() * 4;
      p.color = Math.random() < 0.5 ? '#facc15' : '#38bdf8';
      p.strokeColor = '#ffffff';
      p.sides = 0;
      p.rotation = 0;
      p.vRot = 0;
      p.life = 0.5 + Math.random() * 0.3;
      p.maxLife = p.life;
      p.alpha = 1;
    }
  }

  // 5. Kayan Hasar / XP Sayısı
  public addFloatingText(x: number, y: number, text: string, color: string, size: number = 13): void {
    const t = this.getFreeText();
    if (!t) return;

    t.active = true;
    t.x = x + (Math.random() - 0.5) * 12;
    t.y = y - 8 + (Math.random() - 0.5) * 8;
    t.vy = -35 - Math.random() * 15;
    t.text = text;
    t.color = color;
    t.size = size;
    t.life = 0.55;
    t.maxLife = 0.55;
  }

  public update(dt: number): void {
    for (let i = 0; i < this.MAX_PARTICLES; i++) {
      const p = this.particles[i]!;
      if (!p.active) continue;

      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }

      p.vx *= 0.92;
      p.vy *= 0.92;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = p.life / p.maxLife;
    }

    for (let i = 0; i < this.MAX_TEXTS; i++) {
      const t = this.texts[i]!;
      if (!t.active) continue;

      t.life -= dt;
      if (t.life <= 0) {
        t.active = false;
        continue;
      }

      t.y += t.vy * dt;
      t.vy *= 0.94;
    }
  }

  public render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    // 1. Parçacıkları Çiz (Hafif tek geçiş)
    for (let i = 0; i < this.MAX_PARTICLES; i++) {
      const p = this.particles[i]!;
      if (!p.active || !camera.isVisible(p.x, p.y, p.size * 2)) continue;

      ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Kayan Yazıları Çiz (Tek seferde font tanımı, strokeText kaldırıldı)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';

    for (let i = 0; i < this.MAX_TEXTS; i++) {
      const t = this.texts[i]!;
      if (!t.active || !camera.isVisible(t.x, t.y, 40)) continue;

      const alpha = Math.min(1, t.life / (t.maxLife * 0.7));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }

    ctx.globalAlpha = 1.0;
  }
}
