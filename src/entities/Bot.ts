import { Player } from './Player';
import { Entity } from './Entity';
import { Shape } from './Shape';
import { BulletPool } from './Bullet';
import { BOT_CONFIG } from '../config/Constants';
import { getAvailableEvolutions } from '../config/WeaponTree';

export type BotState = 'wander' | 'farming' | 'combat' | 'flee';

export class Bot extends Player {
  public state: BotState = 'wander';
  public stateTimer: number = 0;
  public wanderAngle: number = Math.random() * Math.PI * 2;
  public targetEntity: Entity | null = null;
  public targetAimAngle: number = 0;

  constructor(id: string, x: number, y: number, name: string, color: string) {
    super(id, x, y, name, color);
    this.type = 'bot';
  }

  // Yapay Zeka Güncellemesi (Her frame)
  public updateAI(
    dt: number,
    nearbyEntities: Entity[],
    player: Player,
    bulletPool: BulletPool,
    onShootSound?: (pitchMod: number, isHeavy: boolean) => void
  ): void {
    if (!this.active) return;

    this.stateTimer -= dt;

    // 1. Can kontrolü -> Kaçış (Flee)
    const hpRatio = this.health / this.maxHealth;
    if (hpRatio <= BOT_CONFIG.FLEE_HP_RATIO) {
      this.state = 'flee';
    }

    // 2. Durum Makinesi (State Machine) Mantığı
    switch (this.state) {
      case 'flee':
        this.handleFleeState(nearbyEntities, player, dt);
        break;

      case 'combat':
        this.handleCombatState(nearbyEntities, player, dt, bulletPool, onShootSound);
        break;

      case 'farming':
        this.handleFarmingState(nearbyEntities, dt, bulletPool, onShootSound);
        break;

      case 'wander':
      default:
        this.handleWanderState(nearbyEntities, player, dt, bulletPool, onShootSound);
        break;
    }

    // 3. Otomatik Stat ve Evrim
    this.autoUpgradeStats();
    this.autoEvolveClass();

    // 4. Fizik ve Rotasyon Güncellemesi
    // Rotasyonu hedef nişan açısına doğru yumuşak çevir
    const angleDiff = Math.atan2(
      Math.sin(this.targetAimAngle - this.rotation),
      Math.cos(this.targetAimAngle - this.rotation)
    );
    this.rotation += angleDiff * Math.min(1.0, 10.0 * dt);

    // Ana Player update'i (sürtünme, can yenilemesi, geri tepme)
    super.update(dt);
  }

  // --- DURUM İŞLEYİCİLERİ ---

  private handleWanderState(
    nearbyEntities: Entity[],
    player: Player,
    _dt: number,
    bulletPool: BulletPool,
    onShootSound?: (pitchMod: number, isHeavy: boolean) => void
  ): void {
    if (this.stateTimer <= 0) {
      this.wanderAngle = Math.random() * Math.PI * 2;
      this.stateTimer = 2.0 + Math.random() * 3.0;
    }

    // Yakındaki tehditleri/oyuncuyu kontrol et
    const distToPlayer = Math.hypot(player.x - this.x, player.y - this.y);
    if (player.active && distToPlayer < BOT_CONFIG.VISION_RANGE) {
      this.targetEntity = player;
      this.state = 'combat';
      return;
    }

    // Yakındaki XP şeklini bul
    const shape = this.findClosestShape(nearbyEntities, BOT_CONFIG.FARM_RANGE);
    if (shape) {
      this.targetEntity = shape;
      this.state = 'farming';
      return;
    }

    // Gezinme hareketi
    const speed = this.getEffectiveMovementSpeed() * 35;
    this.vx = Math.cos(this.wanderAngle) * speed;
    this.vy = Math.sin(this.wanderAngle) * speed;
    this.targetAimAngle = this.wanderAngle;

    // Ara sıra etrafta ateş et
    if (Math.random() < 0.02) {
      this.shoot(bulletPool, onShootSound);
    }
  }

  private handleFarmingState(
    nearbyEntities: Entity[],
    _dt: number,
    bulletPool: BulletPool,
    onShootSound?: (pitchMod: number, isHeavy: boolean) => void
  ): void {
    if (!this.targetEntity || !this.targetEntity.active || this.targetEntity.type !== 'shape') {
      const shape = this.findClosestShape(nearbyEntities, BOT_CONFIG.FARM_RANGE);
      if (shape) {
        this.targetEntity = shape;
      } else {
        this.state = 'wander';
        this.stateTimer = 1.0;
        return;
      }
    }

    const dx = this.targetEntity.x - this.x;
    const dy = this.targetEntity.y - this.y;
    const dist = Math.hypot(dx, dy);

    this.targetAimAngle = Math.atan2(dy, dx);

    // Şekle çok yaklaşmadan güvenli mesafede (140-200px) kal
    const speed = this.getEffectiveMovementSpeed() * 40;
    if (dist > 180) {
      this.vx = Math.cos(this.targetAimAngle) * speed;
      this.vy = Math.sin(this.targetAimAngle) * speed;
    } else {
      this.vx = -Math.cos(this.targetAimAngle) * (speed * 0.3);
      this.vy = -Math.sin(this.targetAimAngle) * (speed * 0.3);
    }

    // Şekle ateş et
    this.shoot(bulletPool, onShootSound);
  }

  private handleCombatState(
    _nearbyEntities: Entity[],
    _player: Player,
    _dt: number,
    bulletPool: BulletPool,
    onShootSound?: (pitchMod: number, isHeavy: boolean) => void
  ): void {
    if (!this.targetEntity || !this.targetEntity.active) {
      this.state = 'wander';
      return;
    }

    const dx = this.targetEntity.x - this.x;
    const dy = this.targetEntity.y - this.y;
    const dist = Math.hypot(dx, dy);

    if (dist > BOT_CONFIG.VISION_RANGE * 1.2) {
      this.state = 'wander';
      this.targetEntity = null;
      return;
    }

    // Lead Prediction (Hedefin hızına göre gelecekteki konumuna nişan al)
    const bulletSpeed = this.getEffectiveBulletSpeed() * 60;
    const timeToHit = dist / Math.max(1, bulletSpeed);
    const predictedX = this.targetEntity.x + this.targetEntity.vx * timeToHit * 0.7;
    const predictedY = this.targetEntity.y + this.targetEntity.vy * timeToHit * 0.7;

    this.targetAimAngle = Math.atan2(predictedY - this.y, predictedX - this.x);

    // İdeal savaş mesafesini koru (250 - 400px arası)
    const speed = this.getEffectiveMovementSpeed() * 45;
    if (dist > 360) {
      this.vx = Math.cos(this.targetAimAngle) * speed;
      this.vy = Math.sin(this.targetAimAngle) * speed;
    } else if (dist < 220) {
      // Çok yakınsa geri çekil
      this.vx = -Math.cos(this.targetAimAngle) * speed;
      this.vy = -Math.sin(this.targetAimAngle) * speed;
    } else {
      // Yan hareket (Strafe)
      const strafeAngle = this.targetAimAngle + Math.PI / 2;
      this.vx = Math.cos(strafeAngle) * (speed * 0.6);
      this.vy = Math.sin(strafeAngle) * (speed * 0.6);
    }

    // Sürekli ateş
    this.shoot(bulletPool, onShootSound);
  }

  private handleFleeState(nearbyEntities: Entity[], player: Player, _dt: number): void {
    // Can %50'yi geçerse normale dön
    if (this.health / this.maxHealth > 0.5) {
      this.state = 'wander';
      return;
    }

    // En yakın tehdidi belirle
    let threat: Entity | null = player.active ? player : null;
    let minDist = threat ? Math.hypot(player.x - this.x, player.y - this.y) : Infinity;

    for (const ent of nearbyEntities) {
      if (ent.id !== this.id && (ent.type === 'player' || ent.type === 'bot')) {
        const d = Math.hypot(ent.x - this.x, ent.y - this.y);
        if (d < minDist) {
          minDist = d;
          threat = ent;
        }
      }
    }

    const speed = this.getEffectiveMovementSpeed() * 55;

    if (threat && minDist < BOT_CONFIG.VISION_RANGE) {
      const awayAngle = Math.atan2(this.y - threat.y, this.x - threat.x);
      this.vx = Math.cos(awayAngle) * speed;
      this.vy = Math.sin(awayAngle) * speed;
      // Kaçarken arkaya doğru nişan al
      this.targetAimAngle = Math.atan2(threat.y - this.y, threat.x - this.x);
    } else {
      // Tehdit yoksa rastgele uzaklaş
      this.vx = Math.cos(this.wanderAngle) * speed;
      this.vy = Math.sin(this.wanderAngle) * speed;
    }
  }

  private findClosestShape(entities: Entity[], maxRange: number): Shape | null {
    let closest: Shape | null = null;
    let minDist = maxRange;

    for (const ent of entities) {
      if (ent.type === 'shape' && ent.active) {
        const dist = Math.hypot(ent.x - this.x, ent.y - this.y);
        if (dist < minDist) {
          minDist = dist;
          closest = ent as Shape;
        }
      }
    }

    return closest;
  }

  // Bot Statlarını Akıllıca Dağıt
  private autoUpgradeStats(): void {
    if (this.availablePoints <= 0) return;

    // Öncelikli stat listesi
    const statPool = [
      'bullet_damage',
      'bullet_penetration',
      'bullet_speed',
      'fire_rate',
      'movement_speed',
      'max_health',
      'health_regen',
      'body_damage',
    ];

    while (this.availablePoints > 0) {
      const randomStat = statPool[Math.floor(Math.random() * statPool.length)]!;
      if (!this.upgradeStat(randomStat)) {
        break;
      }
    }
  }

  // Bot Sınıfını Seviyeye Göre Evrimleştir
  private autoEvolveClass(): void {
    const available = getAvailableEvolutions(this.currentClass.id, this.level);
    if (available.length > 0) {
      const chosen = available[Math.floor(Math.random() * available.length)]!;
      this.evolve(chosen.id);
    }
  }
}
