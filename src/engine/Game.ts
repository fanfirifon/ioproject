import { Camera } from './Camera';
import { QuadTree } from './QuadTree';
import { AudioManager } from './AudioManager';
import { ParticleSystem } from './ParticleSystem';
import { CollisionSystem } from './CollisionSystem';
import { EntitySpawner } from './EntitySpawner';
import { Player } from '../entities/Player';
import { BulletPool } from '../entities/Bullet';
import { InputManager } from '../controls/InputManager';
import { HUD } from '../ui/HUD';
import { GameOverModal } from '../ui/GameOverModal';
import { MAP } from '../config/Constants';

export class Game {
  public canvas: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;

  public camera: Camera;
  public quadTree: QuadTree;
  public audio: AudioManager;
  public particles: ParticleSystem;
  public collisionSystem: CollisionSystem;
  public spawner: EntitySpawner;
  public bulletPool: BulletPool;
  public input: InputManager;
  public hud: HUD;
  public gameOverModal: GameOverModal;

  public player: Player;
  public isRunning: boolean = false;
  private lastTime: number = 0;

  constructor(canvas: HTMLCanvasElement, playerName: string, playerColor: string) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;

    this.camera = new Camera();
    this.quadTree = new QuadTree({
      x: MAP.WIDTH / 2,
      y: MAP.HEIGHT / 2,
      halfWidth: MAP.WIDTH / 2,
      halfHeight: MAP.HEIGHT / 2,
    });

    this.audio = new AudioManager();
    this.particles = new ParticleSystem();
    this.collisionSystem = new CollisionSystem(this.particles, this.audio);
    this.spawner = new EntitySpawner();
    this.bulletPool = new BulletPool(300);

    // Oyuncuyu haritanın güvenli bir noktasında başlat
    const startPos = this.spawner.getRandomMapPosition(500);
    this.player = new Player('player_main', startPos.x, startPos.y, playerName, playerColor);

    this.input = new InputManager(canvas, this.camera);
    this.hud = new HUD();
    this.gameOverModal = new GameOverModal();

    this.setupEvents();
    this.setupMobileControls();
  }

  private setupEvents(): void {
    // 1. Ekran yeniden boyutlandırma
    window.addEventListener('resize', () => {
      this.resizeCanvas();
    });
    this.resizeCanvas();

    // 2. Stat yükseltme tuşları (1-8)
    this.input.onUpgradeRequested = (statIndex: number) => {
      const statsList = [
        'movement_speed',
        'bullet_speed',
        'bullet_damage',
        'bullet_penetration',
        'fire_rate',
        'max_health',
        'health_regen',
        'body_damage',
      ];
      const statId = statsList[statIndex];
      if (statId) {
        const upgraded = this.player.upgradeStat(statId);
        if (upgraded) {
          this.audio.playXPPickup();
        }
      }
    };

    // 3. Canvas üzeri HUD tıklamaları (Stat butonları)
    this.canvas.addEventListener('pointerdown', (e: PointerEvent) => {
      const clicked = this.hud.handleClick(e.clientX, e.clientY, this.player);
      if (clicked) {
        this.audio.playXPPickup();
      }
    });

    // 4. Yeniden Doğma (Respawn)
    this.gameOverModal.onRespawn(() => {
      this.respawnPlayer();
    });
  }

  private setupMobileControls(): void {
    const mobileControls = document.getElementById('mobileControls');
    const isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

    if (mobileControls && isMobile) {
      mobileControls.classList.remove('hidden');

      const btnAutoFire = document.getElementById('btnMobileAutoFire');
      const textAutoFire = document.getElementById('mobileAutoFireText');
      if (btnAutoFire && textAutoFire) {
        btnAutoFire.addEventListener('click', () => {
          this.player.autoFire = !this.player.autoFire;
          this.input.autoFire = this.player.autoFire;
          textAutoFire.textContent = this.player.autoFire ? 'Oto-Ateş: AÇIK' : 'Oto-Ateş: KAPALI';
          btnAutoFire.className = this.player.autoFire
            ? 'pointer-events-auto absolute top-4 right-4 bg-red-600 border border-red-400 text-white rounded-xl px-3 py-2 text-xs font-bold shadow-lg backdrop-blur flex items-center gap-1.5 transition-all select-none'
            : 'pointer-events-auto absolute top-4 right-4 bg-gray-900/80 border border-cyan-500/50 text-cyan-300 rounded-xl px-3 py-2 text-xs font-bold shadow-lg backdrop-blur flex items-center gap-1.5 transition-all select-none';
        });
      }

      const btnFullscreen = document.getElementById('btnMobileFullscreen');
      if (btnFullscreen) {
        btnFullscreen.addEventListener('click', () => {
          if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
          } else {
            document.exitFullscreen().catch(() => {});
          }
        });
      }
    }
  }

  public resizeCanvas(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.0); // DPR clamping
    const w = window.innerWidth;
    const h = window.innerHeight;

    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;

    this.ctx.scale(dpr, dpr);
    this.camera.updateScreenDimensions(w, h);
  }

  public start(): void {
    this.isRunning = true;
    this.lastTime = performance.now();
    requestAnimationFrame(this.gameLoop.bind(this));
  }

  private respawnPlayer(): void {
    const pos = this.spawner.getRandomMapPosition(500);
    this.player.x = pos.x;
    this.player.y = pos.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.level = 1;
    this.player.xp = 0;
    this.player.availablePoints = 0;
    this.player.totalKills = 0;
    this.player.survivalTime = 0;
    this.player.evolve('basic');
    // Statları sıfırla
    Object.keys(this.player.stats).forEach(k => {
      this.player.stats[k] = 0;
    });
    this.player.updateMaxHealth();
    this.player.health = this.player.maxHealth;
    this.player.calculateXpToNextLevel();
    this.player.active = true;

    // Kamerayı anında oyuncuya taşı
    this.camera.x = pos.x;
    this.camera.y = pos.y;
  }

  private handlePlayerDeath(killedBy: string): void {
    this.gameOverModal.show({
      level: this.player.level,
      score: this.player.level * 100 + this.player.xp,
      kills: this.player.totalKills,
      survivalTimeSec: this.player.survivalTime,
      killedBy,
    });
  }

  // --- ANA OYUN DÖNGÜSÜ ---
  private gameLoop(timestamp: number): void {
    if (!this.isRunning) return;

    const dt = Math.min((timestamp - this.lastTime) / 1000, 0.1); // Max 100ms delta time clamp
    this.lastTime = timestamp;

    this.update(dt);
    this.render();

    requestAnimationFrame(this.gameLoop.bind(this));
  }

  private update(dt: number): void {
    // 1. Oyuncu Kontrolleri & Hareketi
    if (this.player.active) {
      const moveVec = this.input.getMovementVector();
      const speed = this.player.getEffectiveMovementSpeed() * 60;

      // Hıza göre sürtünmeli ivmelenme
      const targetVx = moveVec.x * speed;
      const targetVy = moveVec.y * speed;
      this.player.vx += (targetVx - this.player.vx) * Math.min(1.0, 12 * dt);
      this.player.vy += (targetVy - this.player.vy) * Math.min(1.0, 12 * dt);

      // Nişan Açısı
      if (!this.player.autoSpin) {
        this.player.rotation = this.input.getAimAngle(this.player.x, this.player.y);
      }

      this.player.autoFire = this.input.autoFire;
      this.player.autoSpin = this.input.autoSpin;

      // Ateş Etme
      if (this.input.isFiring()) {
        this.player.shoot(this.bulletPool, (pitchMod, isHeavy) => {
          this.audio.playShoot(pitchMod, isHeavy);
        });
      }

      this.player.update(dt);

      // Kamera zoom çarpanını sınıfa göre ayarla
      this.camera.setTargetZoom(this.player.currentClass.zoomMultiplier || 1.0);
    }

    // 2. Bot AI ve Hareketi
    const activeBullets = this.bulletPool.getActiveBullets();
    for (const bot of this.spawner.bots) {
      if (bot.active) {
        // Bot çevresindeki nesneler
        const nearby = this.quadTree.query(
          { x: bot.x, y: bot.y, halfWidth: 500, halfHeight: 500 },
          []
        ) as any[];

        bot.updateAI(dt, nearby, this.player, this.bulletPool, (pitchMod, isHeavy) => {
          // Ses sadece oyuncuya yakınsa çalınır
          const distToPlayer = Math.hypot(bot.x - this.player.x, bot.y - this.player.y);
          if (distToPlayer < 900) {
            this.audio.playShoot(pitchMod, isHeavy);
          }
        });
      }
    }

    // 3. Mermileri Güncelle
    for (const b of activeBullets) {
      b.update(dt);
    }

    // 4. Şekilleri Güncelle
    for (const s of this.spawner.shapes) {
      s.update(dt);
    }

    // 5. Spawner Güncelle (Şekil ve Bot yeniden doğmaları)
    this.spawner.update(dt);

    // 6. QuadTree'yi Sıfırla ve Doldur
    this.quadTree.clear();
    if (this.player.active) this.quadTree.insert(this.player);
    for (const b of this.spawner.bots) if (b.active) this.quadTree.insert(b);
    for (const s of this.spawner.shapes) if (s.active) this.quadTree.insert(s);
    for (const bl of activeBullets) if (bl.active) this.quadTree.insert(bl);

    // 7. Çarpışmaları Hesapla
    this.collisionSystem.processAllCollisions(
      this.player,
      this.spawner.bots,
      activeBullets,
      this.spawner.shapes,
      this.quadTree,
      (killedBy) => this.handlePlayerDeath(killedBy)
    );

    // 8. Parçacık Efektlerini Güncelle
    this.particles.update(dt);

    // 9. Kamera Takibi
    if (this.player.active) {
      this.camera.update(this.player.x, this.player.y, dt);
    }
  }

  private render(): void {
    const w = this.camera.screenWidth;
    const h = this.camera.screenHeight;

    // 1. Ekranı Temizle (Koyu arka plan)
    this.ctx.fillStyle = '#0b0f19';
    this.ctx.fillRect(0, 0, w, h);

    // 2. Kamera Dönüşümünü Uygula (Dünya Alanı)
    this.camera.applyTransform(this.ctx);

    // 3. Grid ve Harita Sınırlarını Çiz
    this.renderGridAndBorders();

    // 4. XP Şekillerini Çiz (Viewport Culling)
    for (const shape of this.spawner.shapes) {
      if (shape.active && this.camera.isVisible(shape.x, shape.y, shape.radius * 2)) {
        shape.render(this.ctx);
      }
    }

    // 5. Mermileri Çiz (Viewport Culling)
    const activeBullets = this.bulletPool.getActiveBullets();
    for (const bullet of activeBullets) {
      if (bullet.active && this.camera.isVisible(bullet.x, bullet.y, bullet.radius * 2)) {
        bullet.render(this.ctx);
      }
    }

    // 6. Botları Çiz
    for (const bot of this.spawner.bots) {
      if (bot.active && this.camera.isVisible(bot.x, bot.y, bot.radius * 2)) {
        bot.render(this.ctx);
      }
    }

    // 7. Oyuncuyu Çiz
    if (this.player.active) {
      this.player.render(this.ctx);
    }

    // 8. Parçacıkları Çiz
    this.particles.render(this.ctx, this.camera);

    // 9. Kamera Dönüşümünü Sıfırla (Ekran Alanı)
    this.camera.restoreTransform(this.ctx);

    // 10. Mobil Joystick Görsellerini Çiz
    this.input.joystick.render(this.ctx);

    // 11. HUD Çiz (Sağlık, XP, Statlar, Liderlik, Minimap)
    this.hud.render(
      this.ctx,
      this.player,
      this.spawner.bots,
      this.spawner.shapes,
      this.collisionSystem.killFeed,
      w,
      h
    );
  }

  // Izgara ve Harita Sınırları Çizimi
  private renderGridAndBorders(): void {
    const bounds = this.camera.getViewBounds(50);
    const gridSize = MAP.GRID_SIZE;

    // 1. Grid Çizgileri
    const startX = Math.max(0, Math.floor(bounds.left / gridSize) * gridSize);
    const endX = Math.min(MAP.WIDTH, Math.ceil(bounds.right / gridSize) * gridSize);
    const startY = Math.max(0, Math.floor(bounds.top / gridSize) * gridSize);
    const endY = Math.min(MAP.HEIGHT, Math.ceil(bounds.bottom / gridSize) * gridSize);

    this.ctx.save();
    this.ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();

    for (let x = startX; x <= endX; x += gridSize) {
      this.ctx.moveTo(x, startY);
      this.ctx.lineTo(x, endY);
    }
    for (let y = startY; y <= endY; y += gridSize) {
      this.ctx.moveTo(startX, y);
      this.ctx.lineTo(endX, y);
    }
    this.ctx.stroke();

    // 2. Harita Merkez Bölgesi (Alfa Beşgen Alanı Parıltısı)
    this.ctx.fillStyle = 'rgba(236, 72, 153, 0.04)';
    this.ctx.strokeStyle = 'rgba(236, 72, 153, 0.25)';
    this.ctx.lineWidth = 3;
    this.ctx.beginPath();
    this.ctx.arc(MAP.WIDTH / 2, MAP.HEIGHT / 2, MAP.CENTER_ZONE_RADIUS, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.stroke();

    // 3. Harita Dış Duvarları (Sert Kırmızı/Mavi Neon Sınırlar)
    this.ctx.strokeStyle = '#ef4444';
    this.ctx.lineWidth = 6;
    this.ctx.shadowColor = '#ef4444';
    this.ctx.shadowBlur = 15;
    this.ctx.strokeRect(0, 0, MAP.WIDTH, MAP.HEIGHT);

    this.ctx.restore();
  }
}
