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
  sides: number; // 0 = daire/kıvılcım, 3 = üçgen, 4 = kare, 5 = beşgen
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
  private readonly MAX_PARTICLES = 600;
  private readonly MAX_TEXTS = 60;

  constructor() {
    // Parçacık havuzunu önceden doldur (GC optimizasyonu)
    for (let i = 0; i < this.MAX_PARTICLES; i++) {
      this.particles.push({
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        size: 5,
        color: '#ffffff',
        rotation: 0,
        vRot: 0,
        sides: 0,
        alpha: 1,
        active: false,
      });
    }

    // Kayan yazı havuzu
    for (let i = 0; i < this.MAX_TEXTS; i++) {
      this.texts.push({
        x: 0,
        y: 0,
        vy: -25,
        text: '',
        color: '#ffffff',
        life: 0,
        maxLife: 1,
        size: 14,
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

  // 1. Şekil Kırılma Parçacıkları (Geometrik parçalar)
  public emitShapeBreak(
    x: number,
    y: number,
    color: string,
    strokeColor: string,
    sides: number,
    count: number = 8,
    radius: number = 20
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.getFreeParticle();
      if (!p) break;

      const angle = (Math.PI * 2 / count) * i + (Math.random() - 0.5);
      const speed = 70 + Math.random() * 140;

      p.active = true;
      p.x = x + Math.cos(angle) * (radius * 0.3);
      p.y = y + Math.sin(angle) * (radius * 0.3);
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.size = (radius * 0.35) + Math.random() * (radius * 0.25);
      p.color = color;
      p.strokeColor = strokeColor;
      p.sides = sides;
      p.rotation = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 8;
      p.life = 0.4 + Math.random() * 0.4;
      p.maxLife = p.life;
      p.alpha = 1;
    }
  }

  // 2. Oyuncu / Bot Ölüm Patlaması
  public emitDeath(x: number, y: number, color: string): void {
    for (let i = 0; i < 24; i++) {
      const p = this.getFreeParticle();
      if (!p) break;

      const angle = Math.random() * Math.PI * 2;
      const speed = 100 + Math.random() * 250;

      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.size = 6 + Math.random() * 12;
      p.color = color;
      p.strokeColor = '#ffffff';
      p.sides = Math.random() < 0.5 ? 0 : 4;
      p.rotation = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 10;
      p.life = 0.6 + Math.random() * 0.5;
      p.maxLife = p.life;
      p.alpha = 1;
    }
  }

  // 3. Mermi Vuruş Kıvılcımları
  public emitBulletImpact(x: number, y: number, color: string, hitAngle: number): void {
    for (let i = 0; i < 4; i++) {
      const p = this.getFreeParticle();
      if (!p) break;

      const spread = (Math.random() - 0.5) * 1.5;
      const angle = hitAngle + Math.PI + spread;
      const speed = 50 + Math.random() * 120;

      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.size = 3 + Math.random() * 4;
      p.color = color;
      p.strokeColor = undefined;
      p.sides = 0;
      p.rotation = 0;
      p.vRot = 0;
      p.life = 0.2 + Math.random() * 0.2;
      p.maxLife = p.life;
      p.alpha = 1;
    }
  }

  // 4. Seviye Atlama Parıltı Efekti
  public emitLevelUp(x: number, y: number): void {
    for (let i = 0; i < 30; i++) {
      const p = this.getFreeParticle();
      if (!p) break;

      const angle = (Math.PI * 2 / 30) * i;
      const speed = 120 + Math.random() * 150;

      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.size = 5 + Math.random() * 6;
      p.color = Math.random() < 0.5 ? '#facc15' : '#38bdf8';
      p.strokeColor = '#ffffff';
      p.sides = 0;
      p.rotation = 0;
      p.vRot = 0;
      p.life = 0.7 + Math.random() * 0.4;
      p.maxLife = p.life;
      p.alpha = 1;
    }
  }

  // 5. Kayan Hasar / XP Sayısı
  public addFloatingText(x: number, y: number, text: string, color: string, size: number = 14): void {
    const t = this.getFreeText();
    if (!t) return;

    t.active = true;
    t.x = x + (Math.random() - 0.5) * 16;
    t.y = y - 10 + (Math.random() - 0.5) * 10;
    t.vy = -45 - Math.random() * 20;
    t.text = text;
    t.color = color;
    t.size = size;
    t.life = 0.7;
    t.maxLife = 0.7;
  }

  public update(dt: number): void {
    // Parçacıkları güncelle
    for (let i = 0; i < this.MAX_PARTICLES; i++) {
      const p = this.particles[i]!;
      if (!p.active) continue;

      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }

      // Sürtünme ve hareket
      p.vx *= 0.95;
      p.vy *= 0.95;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vRot * dt;
      p.alpha = p.life / p.maxLife;
    }

    // Kayan yazıları güncelle
    for (let i = 0; i < this.MAX_TEXTS; i++) {
      const t = this.texts[i]!;
      if (!t.active) continue;

      t.life -= dt;
      if (t.life <= 0) {
        t.active = false;
        continue;
      }

      t.y += t.vy * dt;
      t.vy *= 0.96;
    }
  }

  public render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    // Parçacıkları çiz
    for (let i = 0; i < this.MAX_PARTICLES; i++) {
      const p = this.particles[i]!;
      if (!p.active || !camera.isVisible(p.x, p.y, p.size * 2)) continue;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);

      if (p.sides === 0) {
        // Dairesel kıvılcım
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        if (p.strokeColor) {
          ctx.strokeStyle = p.strokeColor;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      } else {
        // Geometrik parça
        ctx.beginPath();
        for (let s = 0; s < p.sides; s++) {
          const angle = (Math.PI * 2 / p.sides) * s - Math.PI / 2;
          const px = p.size * Math.cos(angle);
          const py = p.size * Math.sin(angle);
          s === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = p.color;
        ctx.fill();
        if (p.strokeColor) {
          ctx.strokeStyle = p.strokeColor;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    // Kayan hasar ve XP yazılarını çiz
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < this.MAX_TEXTS; i++) {
      const t = this.texts[i]!;
      if (!t.active || !camera.isVisible(t.x, t.y, 40)) continue;

      const alpha = Math.min(1, t.life / (t.maxLife * 0.7));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${t.size}px 'Rubik', sans-serif`;

      // Yazı gölgesi (okunabilirlik)
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3;
      ctx.strokeText(t.text, t.x, t.y);

      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }
}
