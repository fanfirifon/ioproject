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

export class QuadTree {
  private static readonly MAX_OBJECTS = 10;
  private static readonly MAX_DEPTH = 5;

  public boundary: AABB;
  public depth: number;
  public items: SpatialEntity[] = [];
  public children: QuadTree[] = [];
  public isSubdivided: boolean = false;

  // Node havuzu ile sıfır GC re-allocation
  private pool: QuadTree[] = [];
  private poolIndex: number = 0;

  constructor(boundary: AABB, depth: number = 0) {
    this.boundary = boundary;
    this.depth = depth;
  }

  public reset(boundary: AABB): void {
    this.boundary = boundary;
    this.clear();
  }

  public clear(): void {
    this.items.length = 0;
    this.children.length = 0;
    this.isSubdivided = false;
    this.poolIndex = 0;
  }

  private getNodeFromPool(boundary: AABB, depth: number): QuadTree {
    if (this.poolIndex < this.pool.length) {
      const node = this.pool[this.poolIndex++]!;
      node.boundary = boundary;
      node.depth = depth;
      node.items.length = 0;
      node.children.length = 0;
      node.isSubdivided = false;
      return node;
    }
    const newNode = new QuadTree(boundary, depth);
    this.pool.push(newNode);
    this.poolIndex++;
    return newNode;
  }

  public insert(item: SpatialEntity): boolean {
    if (!aabbIntersectsCircle(this.boundary, item)) {
      return false;
    }

    if (this.items.length < QuadTree.MAX_OBJECTS || this.depth >= QuadTree.MAX_DEPTH) {
      this.items.push(item);
      return true;
    }

    if (!this.isSubdivided) {
      this.subdivide();
    }

    // Çocuk düğümlere ekle
    for (let i = 0; i < 4; i++) {
      if (this.children[i]!.insert(item)) {
        return true;
      }
    }

    // Eğer çocuklara tam sığmıyorsa ebeveynde tut
    this.items.push(item);
    return true;
  }

  private subdivide(): void {
    const { x, y, halfWidth, halfHeight } = this.boundary;
    const nextWidth = halfWidth * 0.5;
    const nextHeight = halfHeight * 0.5;
    const nextDepth = this.depth + 1;

    // NW, NE, SW, SE
    this.children[0] = this.getNodeFromPool(
      { x: x - nextWidth, y: y - nextHeight, halfWidth: nextWidth, halfHeight: nextHeight },
      nextDepth
    );
    this.children[1] = this.getNodeFromPool(
      { x: x + nextWidth, y: y - nextHeight, halfWidth: nextWidth, halfHeight: nextHeight },
      nextDepth
    );
    this.children[2] = this.getNodeFromPool(
      { x: x - nextWidth, y: y + nextHeight, halfWidth: nextWidth, halfHeight: nextHeight },
      nextDepth
    );
    this.children[3] = this.getNodeFromPool(
      { x: x + nextWidth, y: y + nextHeight, halfWidth: nextWidth, halfHeight: nextHeight },
      nextDepth
    );

    this.isSubdivided = true;
  }

  public query(range: AABB, found: SpatialEntity[] = []): SpatialEntity[] {
    if (!this.intersectsRange(this.boundary, range)) {
      return found;
    }

    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i]!;
      if (aabbIntersectsCircle(range, item)) {
        found.push(item);
      }
    }

    if (this.isSubdivided) {
      for (let i = 0; i < 4; i++) {
        this.children[i]!.query(range, found);
      }
    }

    return found;
  }

  private intersectsRange(a: AABB, b: AABB): boolean {
    return !(
      Math.abs(a.x - b.x) > a.halfWidth + b.halfWidth ||
      Math.abs(a.y - b.y) > a.halfHeight + b.halfHeight
    );
  }
}
