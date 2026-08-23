import { Entity } from '../entities/Entity';
import { Player } from '../entities/Player';
import { Bot } from '../entities/Bot';
import { Bullet } from '../entities/Bullet';
import { Shape } from '../entities/Shape';
import { ParticleSystem } from './ParticleSystem';
import { AudioManager } from './AudioManager';
import { QuadTree, SpatialEntity } from './QuadTree';
import { PLAYER_CONFIG } from '../config/Constants';

export interface KillFeedEntry {
  killer: string;
  victim: string;
  killerColor: string;
  time: number;
}

export class CollisionSystem {
  private particles: ParticleSystem;
  private audio: AudioManager;
  public killFeed: KillFeedEntry[] = [];

  constructor(particles: ParticleSystem, audio: AudioManager) {
    this.particles = particles;
    this.audio = audio;
  }

  public processAllCollisions(
    player: Player,
    bots: Bot[],
    bullets: Bullet[],
    shapes: Shape[],
    quadTree: QuadTree,
    onPlayerDeath: (killedBy: string) => void
  ): void {
    // 1. Mermiler ile Şekiller & Oyuncular Çarpışması
    for (const bullet of bullets) {
      if (!bullet.active) continue;

      // QuadTree'den merminin çevresindeki nesneleri al
      const queryRange = {
        x: bullet.x,
        y: bullet.y,
        halfWidth: bullet.radius + 60,
        halfHeight: bullet.radius + 60,
      };
      const candidates = quadTree.query(queryRange, []) as (SpatialEntity & Entity)[];

      for (const target of candidates) {
        if (!bullet.active || !target.active) continue;
        if (target.id === bullet.ownerId || target.id === bullet.id) continue;

        // Daire Çarpışması Kontrolü
        const dx = target.x - bullet.x;
        const dy = target.y - bullet.y;
        const distSq = dx * dx + dy * dy;
        const minDist = target.radius + bullet.radius;

        if (distSq <= minDist * minDist) {
          this.handleBulletCollision(bullet, target, player, bots, onPlayerDeath);
        }
      }
    }

    // 2. Mermi ↔ Mermi Çarpışması
    for (let i = 0; i < bullets.length; i++) {
      const b1 = bullets[i]!;
      if (!b1.active) continue;

      for (let j = i + 1; j < bullets.length; j++) {
        const b2 = bullets[j]!;
        if (!b2.active || b1.ownerId === b2.ownerId) continue;

        const dx = b2.x - b1.x;
        const dy = b2.y - b1.y;
        const distSq = dx * dx + dy * dy;
        const minDist = b1.radius + b2.radius;

        if (distSq <= minDist * minDist) {
          // Karşılıklı penetrasyon eritme
          const dmg = Math.min(b1.penetration, b2.penetration);
          b1.takeDamage(dmg);
          b2.takeDamage(dmg);
          this.particles.emitBulletImpact((b1.x + b2.x) / 2, (b1.y + b2.y) / 2, '#ffffff', Math.atan2(dy, dx));
        }
      }
    }

    // 3. Karakterler ↔ Şekiller Çarpışması (Body Damage)
    const characters: Player[] = [player, ...bots];
    for (const char of characters) {
      if (!char.active) continue;

      for (const shape of shapes) {
        if (!shape.active) continue;

        const dx = shape.x - char.x;
        const dy = shape.y - char.y;
        const dist = Math.hypot(dx, dy);
        const minDist = char.radius + shape.radius;

        if (dist < minDist && dist > 0.001) {
          // Örtüşmeyi çöz (Push apart)
          const overlap = (minDist - dist) * 0.5;
          const nx = dx / dist;
          const ny = dy / dist;

          char.x -= nx * overlap;
          char.y -= ny * overlap;
          shape.x += nx * overlap;
          shape.y += ny * overlap;

          // Çift yönlü gövde hasarı
          const charBodyDmg = char.getEffectiveBodyDamage();
          const shapeBodyDmg = shape.bodyDamage;

          // Şekle hasar
          const shapeDied = shape.takeDamage(charBodyDmg, char);
          this.particles.addFloatingText(shape.x, shape.y, `-${Math.round(charBodyDmg)}`, '#ef4444', 13);
          shape.applyKnockback(nx * 120, ny * 120);

          // Karaktere hasar
          const charDied = char.takeDamage(shapeBodyDmg, shape);
          this.particles.addFloatingText(char.x, char.y, `-${Math.round(shapeBodyDmg)}`, '#f97316', 14);

          if (char === player) {
            this.audio.playHit();
          }

          if (shapeDied) {
            this.awardXP(char, shape.xpValue, player);
            this.particles.emitShapeBreak(shape.x, shape.y, shape.color, shape.strokeColor, shape.sides, 10, shape.radius);
            this.audio.playXPPickup();
          }

          if (charDied) {
            this.handleCharacterDeath(char, shape.shapeType, player, onPlayerDeath);
          }
        }
      }
    }

    // 4. Karakter ↔ Karakter Çarpışması (PvP / PvE Body Damage)
    for (let i = 0; i < characters.length; i++) {
      const c1 = characters[i]!;
      if (!c1.active) continue;

      for (let j = i + 1; j < characters.length; j++) {
        const c2 = characters[j]!;
        if (!c2.active) continue;

        const dx = c2.x - c1.x;
        const dy = c2.y - c1.y;
        const dist = Math.hypot(dx, dy);
        const minDist = c1.radius + c2.radius;

        if (dist < minDist && dist > 0.001) {
          const overlap = (minDist - dist) * 0.5;
          const nx = dx / dist;
          const ny = dy / dist;

          c1.x -= nx * overlap;
          c1.y -= ny * overlap;
          c2.x += nx * overlap;
          c2.y += ny * overlap;

          const dmg1 = c1.getEffectiveBodyDamage();
          const dmg2 = c2.getEffectiveBodyDamage();

          const c2Died = c2.takeDamage(dmg1, c1);
          const c1Died = c1.takeDamage(dmg2, c2);

          if (c1 === player || c2 === player) {
            this.audio.playHit();
          }

          if (c2Died) {
            this.awardKill(c1, c2, player);
            this.handleCharacterDeath(c2, c1.name, player, onPlayerDeath);
          }

          if (c1Died) {
            this.awardKill(c2, c1, player);
            this.handleCharacterDeath(c1, c2.name, player, onPlayerDeath);
          }
        }
      }
    }
  }

  private handleBulletCollision(
    bullet: Bullet,
    target: Entity,
    player: Player,
    bots: Bot[],
    onPlayerDeath: (killedBy: string) => void
  ): void {
    const angle = Math.atan2(target.y - bullet.y, target.x - bullet.x);

    // Mermi ve hedef hasar takası
    const bulletDmg = bullet.damage;
    const targetDmg = target.type === 'shape' ? (target as Shape).bodyDamage : (target as Player).getEffectiveBodyDamage();

    // Mermi canı (penetration) azalır
    bullet.takeDamage(targetDmg * 0.5);

    // Hedefe mermi hasarı
    const targetDied = target.takeDamage(bulletDmg, bullet);

    // Efektler
    this.particles.emitBulletImpact(bullet.x, bullet.y, bullet.ownerColor, angle);
    this.particles.addFloatingText(target.x, target.y, `-${Math.round(bulletDmg)}`, '#ef4444', 13);

    // Sahibini bul
    const owner: Player | undefined = bullet.ownerId === player.id ? player : bots.find(b => b.id === bullet.ownerId);

    if (owner === player || target === player) {
      this.audio.playHit();
    }

    if (targetDied) {
      if (target.type === 'shape') {
        const s = target as Shape;
        if (owner) {
          this.awardXP(owner, s.xpValue, player);
        }
        this.particles.emitShapeBreak(s.x, s.y, s.color, s.strokeColor, s.sides, 10, s.radius);
        this.audio.playXPPickup();
      } else if (target.type === 'player' || target.type === 'bot') {
        const victim = target as Player;
        if (owner) {
          this.awardKill(owner, victim, player);
        }
        this.handleCharacterDeath(victim, owner ? owner.name : 'Bilinmeyen Savaşçı', player, onPlayerDeath);
      }
    }
  }

  private awardXP(receiver: Player, amount: number, player: Player): void {
    const leveledUp = receiver.addXP(amount);
    if (receiver === player) {
      this.particles.addFloatingText(receiver.x, receiver.y - 30, `+${amount} XP`, '#38bdf8', 15);
      if (leveledUp) {
        this.particles.emitLevelUp(receiver.x, receiver.y);
        this.particles.addFloatingText(receiver.x, receiver.y - 50, 'SEVİYE ATLADIN!', '#facc15', 18);
        this.audio.playLevelUp();
      }
    }
  }

  private awardKill(killer: Player, victim: Player, player: Player): void {
    killer.totalKills++;

    // Ölen oyuncunun XP'sinin %50'si katile verilir
    const totalVictimXP = (victim.level * 80) + victim.xp;
    const rewardXP = Math.floor(totalVictimXP * PLAYER_CONFIG.KILL_XP_REWARD_PERCENT);
    this.awardXP(killer, rewardXP, player);

    // Kill Feed ekle
    this.killFeed.unshift({
      killer: killer.name,
      victim: victim.name,
      killerColor: killer.color,
      time: performance.now(),
    });

    if (this.killFeed.length > 5) {
      this.killFeed.pop();
    }

    if (killer === player) {
      this.particles.addFloatingText(killer.x, killer.y - 70, `☠️ +${rewardXP} XP (LEŞ!)`, '#10b981', 19);
    }
  }

  private handleCharacterDeath(
    victim: Player,
    killerName: string,
    player: Player,
    onPlayerDeath: (killedBy: string) => void
  ): void {
    this.particles.emitDeath(victim.x, victim.y, victim.color);
    this.audio.playExplosion();

    if (victim === player) {
      this.audio.playDeath();
      onPlayerDeath(killerName);
    }
  }
}
