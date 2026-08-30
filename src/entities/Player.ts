import { Entity } from './Entity';
import { BulletPool } from './Bullet';
import { PLAYER_CONFIG, STATS } from '../config/Constants';
import { WEAPON_CLASSES, WeaponClass } from '../config/WeaponTree';

export interface PlayerStats {
  movement_speed: number;
  bullet_speed: number;
  bullet_damage: number;
  bullet_penetration: number;
  fire_rate: number;
  max_health: number;
  health_regen: number;
  body_damage: number;
  [key: string]: number;
}

export class Player extends Entity {
  public name: string;
  public color: string;
  public level: number = 1;
  public xp: number = 0;
  public xpToNextLevel: number = 15;
  public availablePoints: number = 0;
  public totalKills: number = 0;
  public survivalTime: number = 0;

  // 8 Stat (0-10 arası)
  public stats: PlayerStats = {
    movement_speed: 0,
    bullet_speed: 0,
    bullet_damage: 0,
    bullet_penetration: 0,
    fire_rate: 0,
    max_health: 0,
    health_regen: 0,
    body_damage: 0,
  };

  // Silah sınıfı ve namlular
  public currentClass: WeaponClass;
  public barrelRecoilTimers: number[] = [];

  // Ateş kontrolü
  public autoFire: boolean = false;
  public autoSpin: boolean = false;
  public lastFireTime: number = 0;
  public fireTimer: number = 0;

  // Can yenilenmesi
  public lastDamageTime: number = 0;

  // Geri tepme hızı
  public recoilVx: number = 0;
  public recoilVy: number = 0;

  // Doğuş Koruma Kalkanı
  public invulnerableTimer: number = 3.5;

  // Aktif Buff'lar: { buffTürü: kalanSüre(saniye) }
  public activeBuffs: Record<string, number> = {};

  constructor(id: string, x: number, y: number, name: string = 'Survivor', color: string = '#3b82f6') {
    super(id, x, y, PLAYER_CONFIG.RADIUS, 'player');
    this.name = name;
    this.color = color;
    this.currentClass = WEAPON_CLASSES['basic']!;
    this.initBarrels();
    this.updateMaxHealth();
    this.health = this.maxHealth;
    this.calculateXpToNextLevel();
  }

  private initBarrels(): void {
    this.barrelRecoilTimers = this.currentClass.barrels.map(() => 0);
  }

  // Efektif Stat Hesaplayıcıları
  public getEffectiveMovementSpeed(): number {
    const base = STATS.find(s => s.id === 'movement_speed')!;
    let val = base.base + this.stats.movement_speed * base.per_point;
    if (this.activeBuffs['Buff_Speed']) val *= 1.5; // %50 Hız Bonusu
    return val;
  }

  public getEffectiveBulletSpeed(): number {
    const base = STATS.find(s => s.id === 'bullet_speed')!;
    return base.base + this.stats.bullet_speed * base.per_point;
  }

  public getEffectiveBulletDamage(): number {
    const base = STATS.find(s => s.id === 'bullet_damage')!;
    let val = base.base + this.stats.bullet_damage * base.per_point;
    if (this.activeBuffs['Buff_Damage']) val *= 2.0; // %100 Hasar Bonusu
    return val;
  }

  public getEffectiveBulletPenetration(): number {
    const base = STATS.find(s => s.id === 'bullet_penetration')!;
    return base.base + this.stats.bullet_penetration * base.per_point;
  }

  public getEffectiveFireRateMs(): number {
    const base = STATS.find(s => s.id === 'fire_rate')!;
    return Math.max(90, base.base + this.stats.fire_rate * base.per_point);
  }

  public getEffectiveMaxHealth(): number {
    const base = STATS.find(s => s.id === 'max_health')!;
    // Seviyeye bağlı ekstra can (+2 her seviyede)
    return base.base + (this.level * 2) + this.stats.max_health * base.per_point;
  }

  public getEffectiveHealthRegen(): number {
    const base = STATS.find(s => s.id === 'health_regen')!;
    let val = base.base + this.stats.health_regen * base.per_point;
    if (this.activeBuffs['Buff_Regen']) val *= 5.0; // 5x Can Yenileme
    return val;
  }

  public getEffectiveBodyDamage(): number {
    const base = STATS.find(s => s.id === 'body_damage')!;
    return base.base + this.stats.body_damage * base.per_point;
  }

  public updateMaxHealth(): void {
    const oldMax = this.maxHealth;
    this.maxHealth = this.getEffectiveMaxHealth();
    // Oransal canı koru veya can artışını ekle
    if (this.maxHealth > oldMax) {
      this.health += (this.maxHealth - oldMax);
    }
  }

  // Stat Puanı Yükseltme
  public upgradeStat(statId: string): boolean {
    if (this.availablePoints <= 0) return false;
    if (this.stats[statId] === undefined || this.stats[statId] >= 10) return false;

    this.stats[statId]++;
    this.availablePoints--;

    if (statId === 'max_health') {
      this.updateMaxHealth();
    }
    return true;
  }

  // Seviye ve XP Sistemi
  public calculateXpToNextLevel(): void {
    if (this.level >= PLAYER_CONFIG.MAX_LEVEL) {
      this.xpToNextLevel = Infinity;
      return;
    }
    this.xpToNextLevel = Math.floor(
      PLAYER_CONFIG.XP_FORMULA_MULTIPLIER * Math.pow(this.level, PLAYER_CONFIG.XP_FORMULA_EXPONENT)
    );
  }

  public addXP(amount: number): boolean {
    if (this.level >= PLAYER_CONFIG.MAX_LEVEL) {
      this.xp += amount;
      return false;
    }

    this.xp += amount;
    let leveledUp = false;

    while (this.xp >= this.xpToNextLevel && this.level < PLAYER_CONFIG.MAX_LEVEL) {
      this.xp -= this.xpToNextLevel;
      this.level++;
      this.availablePoints++;
      this.updateMaxHealth(); // Seviye atlayınca canı güncelle
      this.calculateXpToNextLevel();
      leveledUp = true;
    }

    return leveledUp;
  }

  // Sınıf Evrimi
  public evolve(classId: string): boolean {
    const targetClass = WEAPON_CLASSES[classId];
    if (!targetClass) return false;
    if (this.level < targetClass.requiredLevel) return false;

    this.currentClass = targetClass;
    this.initBarrels();
    return true;
  }

  public override takeDamage(amount: number, source?: Entity): boolean {
    if (this.invulnerableTimer > 0) return false;
    this.lastDamageTime = performance.now();
    return super.takeDamage(amount, source);
  }

  // Ateş Etme Fonksiyonu (Tüm namlular için mermi üretimi)
  public shoot(bulletPool: BulletPool, onShootSound?: (pitchMod: number, isHeavy: boolean) => void): boolean {
    const now = performance.now();
    const baseFireRate = this.getEffectiveFireRateMs();

    if (now - this.lastFireTime < baseFireRate * 0.5) {
      return false;
    }

    this.lastFireTime = now;
    let anyBulletFired = false;

    const baseDmg = this.getEffectiveBulletDamage();
    const basePen = this.getEffectiveBulletPenetration();
    const baseSpeed = this.getEffectiveBulletSpeed() * 60; // saniye bazında

    this.currentClass.barrels.forEach((barrel, index) => {
      // Namlu açısı radyan
      const barrelRad = (barrel.angle * Math.PI) / 180;
      let finalAngle = this.rotation + barrelRad;

      // Saçılma (Spread)
      if (barrel.spread) {
        finalAngle += (Math.random() - 0.5) * barrel.spread;
      }

      // Namlu ofset hesaplamaları
      const offsetX = barrel.offset_x || 0;
      const offsetY = barrel.offset_y || 0;
      const cos = Math.cos(this.rotation);
      const sin = Math.sin(this.rotation);

      // Gövde merkezine göre ofset
      const rotatedOffsetX = offsetX * cos - offsetY * sin;
      const rotatedOffsetY = offsetX * sin + offsetY * cos;

      // Namlu ucu konumu
      const barrelTipX = this.x + rotatedOffsetX + Math.cos(finalAngle) * (barrel.length + this.radius * 0.6);
      const barrelTipY = this.y + rotatedOffsetY + Math.sin(finalAngle) * (barrel.length + this.radius * 0.6);

      // Hasar ve hız çarpanları
      let dmg = baseDmg * (barrel.damage_bonus || 1.0);
      if (barrel.damage_penalty) dmg *= barrel.damage_penalty;

      let spd = baseSpeed * (barrel.bullet_speed_bonus || 1.0);
      const size = barrel.bullet_size || (this.radius * 0.42);

      // Botlar için adil dengeleme: Bot mermi hasarı %45 daha az, mermileri biraz daha yavaş
      if (this.type === 'bot') {
        dmg *= 0.55;
        spd *= 0.82;
      }

      // Geri tepme (Recoil)
      const recoilFactor = barrel.recoil || 1.0;
      const recoilForce = (barrel.is_propulsion ? 380 : 180) * recoilFactor;
      this.recoilVx -= Math.cos(finalAngle) * recoilForce;
      this.recoilVy -= Math.sin(finalAngle) * recoilForce;

      // Namlu tepme animasyonu sayacı
      this.barrelRecoilTimers[index] = 0.15; // 150ms animasyon

      // İtici namlu (Tri-Angle arkası) mermisi görünür/küçük veya normal mermi
      const bullet = bulletPool.acquire();
      bullet.init(
        barrelTipX,
        barrelTipY,
        finalAngle,
        spd,
        dmg,
        basePen,
        size,
        this.id,
        this.color,
        Boolean(barrel.is_propulsion)
      );

      anyBulletFired = true;
    });

    if (anyBulletFired && onShootSound) {
      const isHeavy = this.currentClass.id === 'destroyer';
      const pitchMod = this.currentClass.id === 'sniper' ? 0.75 : (this.currentClass.id === 'machine_gun' ? 1.25 : 1.0);
      onShootSound(pitchMod, isHeavy);
    }

    return anyBulletFired;
  }

  public override update(dt: number): void {
    if (!this.active) return;

    this.survivalTime += dt;

    // Doğuş kalkan süresi
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer -= dt;
    }

    // Buff sürelerini güncelle
    for (const buff in this.activeBuffs) {
      if (this.activeBuffs[buff]! > 0) {
        this.activeBuffs[buff]! -= dt;
        if (this.activeBuffs[buff]! <= 0) {
          delete this.activeBuffs[buff];
        }
      }
    }

    // Hasar flaşı süresi
    if (this.damageFlashTimer > 0) {
      this.damageFlashTimer -= dt;
    }

    // Namlu tepme animasyonlarını güncelle
    for (let i = 0; i < this.barrelRecoilTimers.length; i++) {
      if (this.barrelRecoilTimers[i]! > 0) {
        this.barrelRecoilTimers[i]! -= dt;
      }
    }

    // Otomatik Dönüş (Auto-Spin)
    if (this.autoSpin) {
      this.rotation += 2.0 * dt;
    }

    // Can Yenilenmesi (3 saniye hasarsızlık sonrası)
    const now = performance.now();
    if (now - this.lastDamageTime >= PLAYER_CONFIG.REGEN_DELAY_MS && this.health < this.maxHealth) {
      const regenRate = this.getEffectiveHealthRegen();
      this.heal(regenRate * dt);
    }

    // Geri tepme sürtünmesi ve hareketi
    this.x += this.recoilVx * dt;
    this.y += this.recoilVy * dt;
    this.recoilVx *= Math.pow(0.75, dt * 60);
    this.recoilVy *= Math.pow(0.75, dt * 60);

    // Ana hareket
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Harita sınırları kontrolü
    this.clampToMap();
  }

  public override render(ctx: CanvasRenderingContext2D): void {
    if (!this.active) return;

    ctx.save();
    ctx.translate(this.x, this.y);

    // 1. NAMLULARI ÇİZ
    this.currentClass.barrels.forEach((barrel, index) => {
      ctx.save();
      ctx.rotate(this.rotation + (barrel.angle * Math.PI) / 180);

      const offsetX = barrel.offset_x || 0;
      const offsetY = barrel.offset_y || 0;

      // Tepme animasyonu (namlu geriye kayar)
      const recoilProgress = Math.max(0, this.barrelRecoilTimers[index]! / 0.15);
      const recoilOffset = -Math.sin(recoilProgress * Math.PI) * 6;

      ctx.fillStyle = '#4b5563';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3.5;
      ctx.lineJoin = 'miter';

      const barrelWidth = barrel.width;
      const barrelLength = barrel.length + recoilOffset;

      ctx.beginPath();
      ctx.rect(offsetX, offsetY - barrelWidth / 2, barrelLength, barrelWidth);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    });

    // 2. GÖVDE DAİRESİNİ ÇİZ
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);

    if (this.damageFlashTimer > 0) {
      ctx.fillStyle = '#ffffff';
    } else {
      ctx.fillStyle = this.color;
    }
    ctx.fill();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.stroke();

    // 3. DOĞUŞ KALKANI ÇİZİMİ (Pulsing Shield Bubble)
    if (this.invulnerableTimer > 0) {
      const shieldAlpha = 0.4 + Math.sin(performance.now() * 0.01) * 0.25;
      ctx.strokeStyle = `rgba(56, 189, 248, ${shieldAlpha})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    // 4. SAĞLIK ÇUBUĞU VE İSİM ETİKETİ
    this.drawHealthBar(ctx, -14);

    // İsim ve Seviye Metni
    ctx.save();
    ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    const label = `${this.name} [Lv ${this.level}]`;
    ctx.strokeText(label, this.x, this.y - this.radius - 22);
    ctx.fillText(label, this.x, this.y - this.radius - 22);
    ctx.restore();
  }
}
