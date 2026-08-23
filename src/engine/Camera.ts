import { CAMERA_CONFIG, MAP } from '../config/Constants';

export interface ViewportBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export class Camera {
  public x: number = MAP.WIDTH / 2;
  public y: number = MAP.HEIGHT / 2;
  public zoom: number = 1.0;
  public targetZoom: number = 1.0;

  // Ekran pikselleri
  public screenWidth: number = window.innerWidth;
  public screenHeight: number = window.innerHeight;

  // Sanal çözünürlük ölçeği
  public scale: number = 1.0;

  constructor() {
    this.updateScreenDimensions(window.innerWidth, window.innerHeight);
  }

  public updateScreenDimensions(w: number, h: number): void {
    this.screenWidth = w;
    this.screenHeight = h;

    // 1920x1080 referans sanal kamera projeksiyonu
    const scaleX = w / CAMERA_CONFIG.VIRTUAL_WIDTH;
    const scaleY = h / CAMERA_CONFIG.VIRTUAL_HEIGHT;
    // FOV tutarlılığı için 'cover' veya 'contain' ölçekleme
    this.scale = Math.max(scaleX, scaleY);
  }

  public setTargetZoom(newZoom: number): void {
    this.targetZoom = Math.max(0.7, Math.min(2.0, newZoom));
  }

  public update(targetX: number, targetY: number, dt: number): void {
    // Smooth Lerp Takip (Delta Time ölçekli)
    const lerpFactor = 1 - Math.pow(1 - CAMERA_CONFIG.LERP_FACTOR, dt * 60);
    this.x += (targetX - this.x) * lerpFactor;
    this.y += (targetY - this.y) * lerpFactor;

    // Zoom Lerp
    const zoomLerpFactor = 1 - Math.pow(1 - CAMERA_CONFIG.ZOOM_LERP_FACTOR, dt * 60);
    this.zoom += (this.targetZoom - this.zoom) * zoomLerpFactor;

    // Kamera harita sınırlarında kısmi yumuşatma (oyuncunun merkezde kalması serbest)
  }

  public applyTransform(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.translate(this.screenWidth / 2, this.screenHeight / 2);
    ctx.scale(this.scale * this.zoom, this.scale * this.zoom);
    ctx.translate(-this.x, -this.y);
  }

  public restoreTransform(ctx: CanvasRenderingContext2D): void {
    ctx.restore();
  }

  // Ekran koordinatından dünya koordinatına çeviri (Fare / Dokunmatik için)
  public screenToWorld(screenX: number, screenY: number): { x: number; y: number } {
    const effectiveScale = this.scale * this.zoom;
    const worldX = (screenX - this.screenWidth / 2) / effectiveScale + this.x;
    const worldY = (screenY - this.screenHeight / 2) / effectiveScale + this.y;
    return { x: worldX, y: worldY };
  }

  // Dünya koordinatından ekran koordinatına çeviri (HUD / Minimap / İsimler için)
  public worldToScreen(worldX: number, worldY: number): { x: number; y: number } {
    const effectiveScale = this.scale * this.zoom;
    const screenX = (worldX - this.x) * effectiveScale + this.screenWidth / 2;
    const screenY = (worldY - this.y) * effectiveScale + this.screenHeight / 2;
    return { x: screenX, y: screenY };
  }

  // Görüş alanı sınırları (Viewport Culling için)
  public getViewBounds(margin: number = 100): ViewportBounds {
    const effectiveScale = this.scale * this.zoom;
    const halfW = (this.screenWidth / 2) / effectiveScale + margin;
    const halfH = (this.screenHeight / 2) / effectiveScale + margin;

    return {
      left: this.x - halfW,
      top: this.y - halfH,
      right: this.x + halfW,
      bottom: this.y + halfH,
    };
  }

  // Objenin ekranda görünüp görünmediği kontrolü (Viewport Culling)
  public isVisible(x: number, y: number, radius: number = 50): boolean {
    const bounds = this.getViewBounds(radius);
    return (
      x + radius >= bounds.left &&
      x - radius <= bounds.right &&
      y + radius >= bounds.top &&
      y - radius <= bounds.bottom
    );
  }
}
