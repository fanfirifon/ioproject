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
    _shapes: Shape[],
    quadTree: QuadTree,
    onPlayerDeath: (killedBy: string) => void
  ): void {
    // 1. Mermiler ile Şekiller & Oyuncular Çarpışması
    for (let i = 0; i < bullets.length; i++) {
      const bullet = bullets[i]!;
      if (!bullet.active) continue;

      const queryRange = {
        x: bullet.x,
        y: bullet.y,
        halfWidth: bullet.radius + 50,
        halfHeight: bullet.radius + 50,
      };
      const candidates = quadTree.query(queryRange, []) as (SpatialEntity & Entity)[];

      for (let j = 0; j < candidates.length; j++) {
        const target = candidates[j]!;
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

    // 2. Mermi ↔ Mermi Çarpışması (Sadece yakın mermiler)
    for (let i = 0; i < bullets.length; i++) {
      const b1 = bullets[i]!;
      if (!b1.active) continue;

      const nearby = quadTree.query(
        { x: b1.x, y: b1.y, halfWidth: b1.radius + 30, halfHeight: b1.radius + 30 },
        []
      ) as (SpatialEntity & Entity)[];

      for (let j = 0; j < nearby.length; j++) {
        const b2 = nearby[j]!;
        if (!b1.active || !b2.active || b2.type !== 'bullet' || b2.id === b1.id) continue;
        const bullet2 = b2 as Bullet;
        if (b1.ownerId === bullet2.ownerId) continue;

        const dx = bullet2.x - b1.x;
        const dy = bullet2.y - b1.y;
        const distSq = dx * dx + dy * dy;
        const minDist = b1.radius + bullet2.radius;

        if (distSq <= minDist * minDist) {
          const dmg = Math.min(b1.penetration, bullet2.penetration);
          b1.takeDamage(dmg);
          bullet2.takeDamage(dmg);
          this.particles.emitBulletImpact((b1.x + bullet2.x) / 2, (b1.y + bullet2.y) / 2, '#ffffff', Math.atan2(dy, dx));
        }
      }
    }

    // 3. Karakterler ↔ Şekiller ve Karakterler ↔ Karakterler Çarpışması (Spatial Query)
    const characters: Player[] = [player, ...bots];
    for (let i = 0; i < characters.length; i++) {
      const char = characters[i]!;
      if (!char.active) continue;

      const candidates = quadTree.query(
        { x: char.x, y: char.y, halfWidth: char.radius + 80, halfHeight: char.radius + 80 },
        []
      ) as (SpatialEntity & Entity)[];

      for (let j = 0; j < candidates.length; j++) {
        const target = candidates[j]!;
        if (!char.active || !target.active || target.id === char.id) continue;

        const dx = target.x - char.x;
        const dy = target.y - char.y;
        const dist = Math.hypot(dx, dy);
        const minDist = char.radius + target.radius;

        if (dist < minDist && dist > 0.001) {
          const overlap = (minDist - dist) * 0.5;
          const nx = dx / dist;
          const ny = dy / dist;

          char.x -= nx * overlap;
          char.y -= ny * overlap;
          target.x += nx * overlap;
          target.y += ny * overlap;

          if (target.type === 'shape') {
            const shape = target as Shape;
            const charBodyDmg = char.getEffectiveBodyDamage();
            const shapeBodyDmg = shape.bodyDamage;

            const shapeDied = shape.takeDamage(charBodyDmg, char);
            this.particles.addFloatingText(shape.x, shape.y, `-${Math.round(charBodyDmg)}`, '#ef4444', 13);
            shape.applyKnockback(nx * 120, ny * 120);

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
          } else if (target.type === 'player' || target.type === 'bot') {
            const otherChar = target as Player;
            const dmg1 = char.getEffectiveBodyDamage();
            const dmg2 = otherChar.getEffectiveBodyDamage();

            const c2Died = otherChar.takeDamage(dmg1, char);
            const c1Died = char.takeDamage(dmg2, otherChar);

            if (char === player || otherChar === player) {
              this.audio.playHit();
            }

            if (c2Died) {
              this.awardKill(char, otherChar, player);
              this.handleCharacterDeath(otherChar, char.name, player, onPlayerDeath);
            }

            if (c1Died) {
              this.awardKill(otherChar, char, player);
              this.handleCharacterDeath(char, otherChar.name, player, onPlayerDeath);
            }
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

    const bulletDmg = bullet.damage;
    const targetDmg = target.type === 'shape' ? (target as Shape).bodyDamage : (target as Player).getEffectiveBodyDamage();

    bullet.takeDamage(targetDmg * 0.5);
    const targetDied = target.takeDamage(bulletDmg, bullet);

    this.particles.emitBulletImpact(bullet.x, bullet.y, bullet.ownerColor, angle);
    this.particles.addFloatingText(target.x, target.y, `-${Math.round(bulletDmg)}`, '#ef4444', 13);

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

    const totalVictimXP = (victim.level * 80) + victim.xp;
    const rewardXP = Math.floor(totalVictimXP * PLAYER_CONFIG.KILL_XP_REWARD_PERCENT);
    this.awardXP(killer, rewardXP, player);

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
