import { MAP } from '../config/Constants';

export interface AABB {
  x: number;          // Merkez X
  y: number;          // Merkez Y
  halfWidth: number;  // Yarı genişlik
  halfHeight: number; // Yarı yükseklik
}

export interface SpatialEntity {
  id: string;
  x: number;
  y: number;
  radius: number;
  queryTag?: number;
  active: boolean;
  [key: string]: any;
}

export function aabbIntersectsCircle(box: AABB, circle: SpatialEntity): boolean {
  const distX = Math.abs(circle.x - box.x);
  const distY = Math.abs(circle.y - box.y);

  if (distX > box.halfWidth + circle.radius) return false;
  if (distY > box.halfHeight + circle.radius) return false;

  if (distX <= box.halfWidth) return true;
  if (distY <= box.halfHeight) return true;

  const dx = distX - box.halfWidth;
  const dy = distY - box.halfHeight;
  return dx * dx + dy * dy <= circle.radius * circle.radius;
}

/**
 * Sıfır Tahsisli, Ultra Hızlı Spatial Grid.
 * Her karede 0 GC çöpü üretir, Map/Hash tablosu kullanmaz, integer queryTag ile çalışır.
 */
export class QuadTree {
  private cellSize: number = 300;
  private cols: number;
  private rows: number;
  private grid: SpatialEntity[][];
  private currentQueryTag: number = 0;
  private sharedResultBuffer: SpatialEntity[] = [];

  constructor(_boundary?: AABB, _depth: number = 0) {
    this.cols = Math.ceil(MAP.WIDTH / this.cellSize) + 1;
    this.rows = Math.ceil(MAP.HEIGHT / this.cellSize) + 1;
    this.grid = [];

    const totalCells = this.cols * this.rows;
    for (let i = 0; i < totalCells; i++) {
      this.grid.push([]);
    }
  }

  public reset(_boundary?: AABB): void {
    this.clear();
  }

  public clear(): void {
    const totalCells = this.grid.length;
    for (let i = 0; i < totalCells; i++) {
      this.grid[i]!.length = 0;
    }
  }

  public insert(item: SpatialEntity): boolean {
    if (!item.active) return false;

    const minX = Math.max(0, Math.floor((item.x - item.radius) / this.cellSize));
    const maxX = Math.min(this.cols - 1, Math.floor((item.x + item.radius) / this.cellSize));
    const minY = Math.max(0, Math.floor((item.y - item.radius) / this.cellSize));
    const maxY = Math.min(this.rows - 1, Math.floor((item.y + item.radius) / this.cellSize));

    for (let cy = minY; cy <= maxY; cy++) {
      const rowOffset = cy * this.cols;
      for (let cx = minX; cx <= maxX; cx++) {
        const cellIndex = rowOffset + cx;
        if (cellIndex >= 0 && cellIndex < this.grid.length) {
          this.grid[cellIndex]!.push(item);
        }
      }
    }

    return true;
  }

  public query(range: AABB, found?: SpatialEntity[]): SpatialEntity[] {
    const results = found || this.sharedResultBuffer;
    results.length = 0;

    const minX = Math.max(0, Math.floor((range.x - range.halfWidth) / this.cellSize));
    const maxX = Math.min(this.cols - 1, Math.floor((range.x + range.halfWidth) / this.cellSize));
    const minY = Math.max(0, Math.floor((range.y - range.halfHeight) / this.cellSize));
    const maxY = Math.min(this.rows - 1, Math.floor((range.y + range.halfHeight) / this.cellSize));

    const tag = ++this.currentQueryTag;
    if (this.currentQueryTag > 2000000000) {
      this.currentQueryTag = 1;
    }

    for (let cy = minY; cy <= maxY; cy++) {
      const rowOffset = cy * this.cols;
      for (let cx = minX; cx <= maxX; cx++) {
        const cellIndex = rowOffset + cx;
        if (cellIndex < 0 || cellIndex >= this.grid.length) continue;

        const cell = this.grid[cellIndex]!;
        for (let i = 0; i < cell.length; i++) {
          const item = cell[i]!;
          if (!item.active) continue;

          // Hızlı integer tag kontrolü (Map veya Set allocation yok!)
          if (item.queryTag === tag) {
            continue;
          }
          item.queryTag = tag;

          if (aabbIntersectsCircle(range, item)) {
            results.push(item);
          }
        }
      }
    }

    return results;
  }
}
