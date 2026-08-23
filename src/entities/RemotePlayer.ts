import { Player } from './Player';

export class RemotePlayer extends Player {
  public targetX: number;
  public targetY: number;
  public targetRotation: number;
  public lastPacketTime: number = performance.now();

  constructor(id: string, x: number, y: number, name: string, color: string) {
    super(id, x, y, name, color);
    this.type = 'player';
    this.targetX = x;
    this.targetY = y;
    this.targetRotation = 0;
  }

  public updateNetworkState(
    x: number,
    y: number,
    rotation: number,
    vx: number,
    vy: number,
    health: number,
    maxHealth: number,
    level: number,
    classId: string,
    stats: any
  ): void {
    this.targetX = x;
    this.targetY = y;
    this.targetRotation = rotation;
    this.vx = vx;
    this.vy = vy;
    this.health = health;
    this.maxHealth = maxHealth;
    this.level = level;
    this.lastPacketTime = performance.now();

    if (this.currentClass.id !== classId) {
      this.evolve(classId);
    }
    if (stats) {
      this.stats = { ...this.stats, ...stats };
    }
  }

  public override update(dt: number): void {
    if (!this.active) return;

    // Smooth Lerp Ağ İnterpolasyonu
    const lerpFactor = Math.min(1.0, 18.0 * dt);
    this.x += (this.targetX - this.x) * lerpFactor;
    this.y += (this.targetY - this.y) * lerpFactor;

    // Açı interpolasyonu
    const angleDiff = Math.atan2(
      Math.sin(this.targetRotation - this.rotation),
      Math.cos(this.targetRotation - this.rotation)
    );
    this.rotation += angleDiff * lerpFactor;

    // Hasar flaşı ve animasyonlar
    if (this.damageFlashTimer > 0) {
      this.damageFlashTimer -= dt;
    }
    for (let i = 0; i < this.barrelRecoilTimers.length; i++) {
      if (this.barrelRecoilTimers[i]! > 0) {
        this.barrelRecoilTimers[i]! -= dt;
      }
    }

    // 10 saniye paket gelmezse inaktif yap
    if (performance.now() - this.lastPacketTime > 10000) {
      this.active = false;
    }
  }
}
