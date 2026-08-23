import { Shape } from '../entities/Shape';
import { Bot } from '../entities/Bot';
import { MAP, SHAPE_CONFIG, BOT_CONFIG, COLOR_PALETTE } from '../config/Constants';
import { getRandomShapeType } from '../config/ShapeData';

interface PendingBotRespawn {
  botId: string;
  bot: Bot;
  respawnTime: number;
}

export class EntitySpawner {
  public shapes: Shape[] = [];
  public bots: Bot[] = [];
  private pendingBotRespawns: PendingBotRespawn[] = [];
  private shapeSpawnTimer: number = 0;
  private shapeIdCounter: number = 0;

  constructor() {
    this.initBots();
    this.initShapes();
  }

  // 1. Oyun Başında Başlangıç Botlarını Oluştur
  private initBots(): void {
    this.bots = [];
    for (let i = 0; i < BOT_CONFIG.COUNT; i++) {
      this.createNewBot(i);
    }
  }

  private createNewBot(index: number): Bot {
    const name = BOT_CONFIG.BOT_NAMES[index % BOT_CONFIG.BOT_NAMES.length]!;
    const color = COLOR_PALETTE[(index + 1) % COLOR_PALETTE.length]!;
    const pos = this.getRandomMapPosition(600);

    const bot = new Bot(`bot_${index}_${Math.floor(Math.random() * 1000)}`, pos.x, pos.y, name, color);
    const startLvl = 1 + Math.floor(Math.random() * 3);
    for (let l = 1; l < startLvl; l++) {
      bot.addXP(bot.xpToNextLevel);
    }
    this.bots.push(bot);
    return bot;
  }

  // 2. Oyun Başında Şekilleri Dağıt
  private initShapes(): void {
    this.shapes = [];
    for (let i = 0; i < SHAPE_CONFIG.MAX_ENTITIES; i++) {
      this.spawnSingleShape();
    }
  }

  private spawnSingleShape(): void {
    const isCenter = Math.random() < 0.1;
    let pos: { x: number; y: number };

    if (isCenter) {
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * MAP.CENTER_ZONE_RADIUS;
      pos = {
        x: MAP.WIDTH / 2 + Math.cos(angle) * radius,
        y: MAP.HEIGHT / 2 + Math.sin(angle) * radius,
      };
    } else {
      pos = this.getRandomMapPosition(200);
    }

    const config = getRandomShapeType(isCenter);
    const shape = new Shape(`shape_${this.shapeIdCounter++}`, pos.x, pos.y, config);
    this.shapes.push(shape);
  }

  public getRandomMapPosition(margin: number = 200): { x: number; y: number } {
    return {
      x: margin + Math.random() * (MAP.WIDTH - margin * 2),
      y: margin + Math.random() * (MAP.HEIGHT - margin * 2),
    };
  }

  /**
   * Spawner Güncellemesi:
   * targetBotCount parametresi sayesinde gerçek online oyuncu sayısına göre
   * bot sayısı dinamik olarak dengelenir (Oyuncu azsa bot artar, oyuncu çoksa bot azalır).
   */
  public update(dt: number, targetBotCount: number = BOT_CONFIG.COUNT): void {
    const now = performance.now();

    // 1. Ölü Şekilleri Temizle ve Eksikleri Doldur
    this.shapes = this.shapes.filter(s => s.active);

    this.shapeSpawnTimer += dt * 1000;
    if (this.shapeSpawnTimer >= SHAPE_CONFIG.RESPAWN_INTERVAL_MS) {
      this.shapeSpawnTimer = 0;
      const needed = SHAPE_CONFIG.MAX_ENTITIES - this.shapes.length;
      const toSpawn = Math.min(SHAPE_CONFIG.RESPAWN_BATCH, needed);

      for (let i = 0; i < toSpawn; i++) {
        this.spawnSingleShape();
      }
    }

    // 2. Dinamik Bot Dengeleme: Eksik botları oluştur
    const activeBots = this.bots.filter(b => b.active);
    if (activeBots.length < targetBotCount && this.bots.length < targetBotCount + 5) {
      const neededBots = targetBotCount - activeBots.length;
      for (let i = 0; i < neededBots; i++) {
        this.createNewBot(this.bots.length + i);
      }
    }

    // 3. Ölü Botları Takip Et (Eğer aktif bot hedef kotanın altındaysa yeniden doğur)
    for (let i = 0; i < this.bots.length; i++) {
      const bot = this.bots[i]!;
      if (!bot.active) {
        // Hedef bot sayısı aşılmışsa fazla botu kuyruğa alma
        if (activeBots.length >= targetBotCount) {
          continue;
        }

        const exists = this.pendingBotRespawns.some(p => p.botId === bot.id);
        if (!exists) {
          const delay =
            BOT_CONFIG.RESPAWN_DELAY_MIN_MS +
            Math.random() * (BOT_CONFIG.RESPAWN_DELAY_MAX_MS - BOT_CONFIG.RESPAWN_DELAY_MIN_MS);
          this.pendingBotRespawns.push({
            botId: bot.id,
            bot,
            respawnTime: now + delay,
          });
        }
      }
    }

    // 4. Zamanı dolan botları yeniden doğur
    if (this.pendingBotRespawns.length > 0) {
      this.pendingBotRespawns = this.pendingBotRespawns.filter(item => {
        if (now >= item.respawnTime) {
          const pos = this.getRandomMapPosition(600);
          item.bot.x = pos.x;
          item.bot.y = pos.y;
          item.bot.health = item.bot.maxHealth;
          item.bot.active = true;
          item.bot.vx = 0;
          item.bot.vy = 0;
          item.bot.state = 'wander';
          return false; // Kuyruktan çıkar
        }
        return true;
      });
    }
  }
}
