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
import { NetworkManager } from '../network/NetworkManager';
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
  public network: NetworkManager;

  public player: Player;
  public isRunning: boolean = false;
  private lastTime: number = 0;

  constructor(canvas: HTMLCanvasElement, playerName: string, playerColor: string) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false, desynchronized: true })!;

    this.camera = new Camera();
    this.quadTree = new QuadTree();
    this.audio = new AudioManager();
    this.particles = new ParticleSystem();
    this.collisionSystem = new CollisionSystem(this.particles, this.audio);
    this.spawner = new EntitySpawner();
    this.bulletPool = new BulletPool(400);
    this.network = new NetworkManager();

    // Oyuncuyu haritanın güvenli bir dış bölgesinde başlat
    const startPos = this.spawner.getRandomMapPosition(1000);
    this.player = new Player('player_main', startPos.x, startPos.y, playerName, playerColor);
    this.camera.x = startPos.x;
    this.camera.y = startPos.y;

    this.input = new InputManager(canvas, this.camera);
    this.hud = new HUD();
    this.gameOverModal = new GameOverModal();

    this.setupEvents();
    this.setupMobileControls();

    // Ağdan gelen leş bildirimlerini kill feed'e ekle
    this.network.onKillReceived = (killer, victim, killerColor) => {
      this.collisionSystem.killFeed.unshift({
        killer,
        victim,
        killerColor,
        time: performance.now(),
      });
      if (this.collisionSystem.killFeed.length > 5) {
        this.collisionSystem.killFeed.pop();
      }
    };
  }

  private setupEvents(): void {
    const handleResize = () => {
      this.resizeCanvas();
      setTimeout(() => this.resizeCanvas(), 100);
      setTimeout(() => this.resizeCanvas(), 300);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    if (screen.orientation) {
      screen.orientation.addEventListener('change', handleResize);
    }
    this.resizeCanvas();

    // 1-8 Sayı Tuşları ile Stat Geliştirme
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

    // Canvas üzeri dokunmatik / fare HUD tıklamaları
    this.canvas.addEventListener('pointerdown', (e: PointerEvent) => {
      const clicked = this.hud.handleClick(e.clientX, e.clientY, this.player);
      if (clicked) {
        this.audio.playXPPickup();
      }
    });

    // Üst Kontrol Barı: Tam Ekran ve Ses Butonları
    const btnFullscreen = document.getElementById('btnFullscreenToggle');
    if (btnFullscreen) {
      btnFullscreen.addEventListener('click', () => {
        this.toggleFullscreen();
      });
    }

    const btnMute = document.getElementById('btnMuteToggle');
    const muteIcon = document.getElementById('muteIcon');
    if (btnMute) {
      btnMute.addEventListener('click', () => {
        const isMuted = this.audio.toggleMute();
        if (muteIcon) {
          muteIcon.textContent = isMuted ? '🔇' : '🔊';
        }
      });
    }

    // F tuşu ile Tam Ekran aç/kapat
    window.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.code === 'KeyF' && (e.target as HTMLElement).tagName !== 'INPUT') {
        this.toggleFullscreen();
      }
    });

    // Yeniden Doğma
    this.gameOverModal.onRespawn(() => {
      this.respawnPlayer();
    });
  }

  public toggleFullscreen(): void {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    } catch {
      // Ignore
    }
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
            ? 'pointer-events-auto absolute top-14 right-3 bg-red-600 border border-red-400 text-white rounded-xl px-3 py-2 text-xs font-bold shadow-lg backdrop-blur flex items-center gap-1.5 transition-all select-none'
            : 'pointer-events-auto absolute top-14 right-3 bg-slate-900/90 border border-slate-700 text-sky-300 rounded-xl px-3 py-2 text-xs font-bold shadow-lg backdrop-blur flex items-center gap-1.5 transition-all select-none';
        });
      }
    }
  }

  public resizeCanvas(): void {
    // 60 FPS akıcılığı için DPR'ı 1.25 ile sınırla (Yüksek çözünürlüklü ekranlarda GPU yükünü %70 azaltır)
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    const w = window.innerWidth;
    const h = window.innerHeight;

    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;

    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.scale(dpr, dpr);
    this.camera.updateScreenDimensions(w, h);
  }

  public start(): void {
    this.isRunning = true;
    this.lastTime = performance.now();

    const topBar = document.getElementById('topControlBar');
    if (topBar) {
      topBar.classList.remove('hidden');
    }

    requestAnimationFrame(this.gameLoop.bind(this));
  }

  private respawnPlayer(): void {
    const pos = this.spawner.getRandomMapPosition(1000);
    this.player.x = pos.x;
    this.player.y = pos.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.level = 1;
    this.player.xp = 0;
    this.player.availablePoints = 0;
    this.player.totalKills = 0;
    this.player.survivalTime = 0;
    this.player.invulnerableTimer = 3.5;
    this.player.evolve('basic');
    Object.keys(this.player.stats).forEach(k => {
      this.player.stats[k] = 0;
    });
    this.player.updateMaxHealth();
    this.player.health = this.player.maxHealth;
    this.player.calculateXpToNextLevel();
    this.player.active = true;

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

  // --- ANA OYUN DÖNGÜSÜ (Kilitlenmeyi ve donmayı %100 engelleyen try-catch korumalı döngü) ---
  private gameLoop(timestamp: number): void {
    if (!this.isRunning) return;

    try {
      const dt = Math.max(0.001, Math.min((timestamp - this.lastTime) / 1000, 0.05));
      this.lastTime = timestamp;

      this.update(dt);
      this.render();
    } catch (err) {
      console.error('SurvIO Game Loop Hatası:', err);
    }

    requestAnimationFrame(this.gameLoop.bind(this));
  }

  private update(dt: number): void {
    const activeBullets = this.bulletPool.getActiveBullets();
    const remotePlayers = this.network.getActiveRemotePlayers();

    // 1. Ağ Yöneticisini Güncelle (Remote Players)
    this.network.update(dt);

    // 2. Mermileri ve Şekilleri Güncelle
    for (let i = 0; i < activeBullets.length; i++) {
      activeBullets[i]!.update(dt);
    }
    for (let i = 0; i < this.spawner.shapes.length; i++) {
      this.spawner.shapes[i]!.update(dt);
    }

    // 3. Spawner Güncelle (Dinamik Bot Dengeleme: Oyuncu çoksa bot az, oyuncu azsa bot çok)
    const targetBotCount = this.network.getDynamicTargetBotCount();
    this.spawner.update(dt, targetBotCount);

    // 4. SpatialGrid'i her frame başında doldur
    this.quadTree.clear();
    if (this.player.active) this.quadTree.insert(this.player);

    for (let i = 0; i < remotePlayers.length; i++) {
      const rp = remotePlayers[i]!;
      if (rp.active) this.quadTree.insert(rp);
    }

    for (let i = 0; i < this.spawner.bots.length; i++) {
      const b = this.spawner.bots[i]!;
      if (b.active) this.quadTree.insert(b);
    }
    for (let i = 0; i < this.spawner.shapes.length; i++) {
      const s = this.spawner.shapes[i]!;
      if (s.active) this.quadTree.insert(s);
    }

    // 5. Oyuncu Kontrolleri & Hareketi
    if (this.player.active) {
      const moveVec = this.input.getMovementVector();
      const speed = this.player.getEffectiveMovementSpeed() * 60;

      const targetVx = moveVec.x * speed;
      const targetVy = moveVec.y * speed;
      this.player.vx += (targetVx - this.player.vx) * Math.min(1.0, 14 * dt);
      this.player.vy += (targetVy - this.player.vy) * Math.min(1.0, 14 * dt);

      if (!this.player.autoSpin) {
        this.player.rotation = this.input.getAimAngle(this.player.x, this.player.y);
      }

      this.player.autoFire = this.input.autoFire;
      this.player.autoSpin = this.input.autoSpin;

      if (this.input.isFiring()) {
        this.player.shoot(this.bulletPool, (pitchMod, isHeavy) => {
          this.audio.playShoot(pitchMod, isHeavy);
        });
      }

      this.player.update(dt);
      this.camera.setTargetZoom(this.player.currentClass.zoomMultiplier || 1.0);

      // Konumu ve durumu çevrimiçi ağa yayınla
      this.network.broadcastPlayerState(this.player);
    }

    // 6. Bot AI ve Hareketi
    for (let i = 0; i < this.spawner.bots.length; i++) {
      const bot = this.spawner.bots[i]!;
      if (bot.active) {
        const nearby = this.quadTree.query(
          { x: bot.x, y: bot.y, halfWidth: 380, halfHeight: 380 },
          []
        ) as any[];

        bot.updateAI(dt, nearby, this.player, this.bulletPool, (pitchMod, isHeavy) => {
          const distToPlayer = Math.hypot(bot.x - this.player.x, bot.y - this.player.y);
          if (distToPlayer < 380) {
            this.audio.playShoot(pitchMod, isHeavy);
          }
        });
      }
    }

    // 7. Çarpışmaları Hesapla (Oyuncu, Uzak Oyuncular, Botlar, Mermiler, Şekiller)
    this.collisionSystem.processAllCollisions(
      this.player,
      [...remotePlayers, ...this.spawner.bots] as any,
      activeBullets,
      this.spawner.shapes,
      this.quadTree,
      (killedBy) => {
        this.network.broadcastKill(killedBy, this.player.name, '#ef4444');
        this.handlePlayerDeath(killedBy);
      }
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
    const remotePlayers = this.network.getActiveRemotePlayers();

    // 1. Ekranı Temizle
    this.ctx.fillStyle = '#0f172a';
    this.ctx.fillRect(0, 0, w, h);

    // 2. Kamera Dönüşümünü Uygula (Dünya Alanı)
    this.camera.applyTransform(this.ctx);

    // 3. Grid ve Harita Sınırlarını Çiz
    this.renderGridAndBorders();

    // 4. XP Şekillerini Çiz (Viewport Culling)
    for (let i = 0; i < this.spawner.shapes.length; i++) {
      const shape = this.spawner.shapes[i]!;
      if (shape.active && this.camera.isVisible(shape.x, shape.y, shape.radius * 2)) {
        shape.render(this.ctx);
      }
    }

    // 5. Mermileri Çiz (Viewport Culling)
    const activeBullets = this.bulletPool.getActiveBullets();
    for (let i = 0; i < activeBullets.length; i++) {
      const bullet = activeBullets[i]!;
      if (bullet.active && this.camera.isVisible(bullet.x, bullet.y, bullet.radius * 2)) {
        bullet.render(this.ctx);
      }
    }

    // 6. Botları Çiz
    for (let i = 0; i < this.spawner.bots.length; i++) {
      const bot = this.spawner.bots[i]!;
      if (bot.active && this.camera.isVisible(bot.x, bot.y, bot.radius * 2)) {
        bot.render(this.ctx);
      }
    }

    // 7. Uzak Çevrimiçi Oyuncuları Çiz
    for (let i = 0; i < remotePlayers.length; i++) {
      const rp = remotePlayers[i]!;
      if (rp.active && this.camera.isVisible(rp.x, rp.y, rp.radius * 2)) {
        rp.render(this.ctx);
      }
    }

    // 8. Yerel Oyuncuyu Çiz
    if (this.player.active) {
      this.player.render(this.ctx);
    }

    // 9. Parçacıkları Çiz
    this.particles.render(this.ctx, this.camera);

    // 10. Kamera Dönüşümünü Sıfırla (Ekran Alanı)
    this.camera.restoreTransform(this.ctx);

    // 11. Mobil Joystick Görsellerini Çiz
    this.input.joystick.render(this.ctx);

    // 12. HUD Çiz (Sağlık, XP, Statlar, Liderlik, Minimap, Online / Bot Sayısı)
    const allOtherPlayers = [...remotePlayers, ...this.spawner.bots];
    const onlineCount = remotePlayers.length + 1;
    const botCount = this.spawner.bots.filter(b => b.active).length;

    this.hud.render(
      this.ctx,
      this.player,
      allOtherPlayers,
      this.spawner.shapes,
      this.collisionSystem.killFeed,
      onlineCount,
      botCount,
      w,
      h
    );
  }

  private renderGridAndBorders(): void {
    const bounds = this.camera.getViewBounds(60);
    const gridSize = MAP.GRID_SIZE;

    // 1. Grid Çizgileri
    const startX = Math.max(0, Math.floor(bounds.left / gridSize) * gridSize);
    const endX = Math.min(MAP.WIDTH, Math.ceil(bounds.right / gridSize) * gridSize);
    const startY = Math.max(0, Math.floor(bounds.top / gridSize) * gridSize);
    const endY = Math.min(MAP.HEIGHT, Math.ceil(bounds.bottom / gridSize) * gridSize);

    this.ctx.save();
    this.ctx.strokeStyle = 'rgba(51, 65, 85, 0.4)';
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
    this.ctx.fillStyle = 'rgba(236, 72, 153, 0.05)';
    this.ctx.strokeStyle = 'rgba(236, 72, 153, 0.35)';
    this.ctx.lineWidth = 4;
    this.ctx.beginPath();
    this.ctx.arc(MAP.WIDTH / 2, MAP.HEIGHT / 2, MAP.CENTER_ZONE_RADIUS, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.stroke();

    // 3. Harita Dış Duvarları
    this.ctx.strokeStyle = '#ef4444';
    this.ctx.lineWidth = 8;
    this.ctx.strokeRect(0, 0, MAP.WIDTH, MAP.HEIGHT);

    this.ctx.restore();
  }
}
