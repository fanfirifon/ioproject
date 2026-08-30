export interface ShapeTypeConfig {
  type: string;
  name: string;
  sides: number;
  color: string;
  stroke: string;
  size: number;
  health: number;
  xpValue: number;
  damage: number;
  spawnWeight: number;
  centerOnly?: boolean;
}

export const SHAPE_TYPES: ShapeTypeConfig[] = [
  {
    type: 'Triangle',
    name: 'Üçgen',
    sides: 3,
    color: '#eab308',
    stroke: '#ca8a04',
    size: 18,
    health: 25,
    xpValue: 15,
    damage: 8,
    spawnWeight: 55,
  },
  {
    type: 'Square',
    name: 'Kare',
    sides: 4,
    color: '#3b82f6',
    stroke: '#2563eb',
    size: 26,
    health: 60,
    xpValue: 45,
    damage: 14,
    spawnWeight: 35,
  },
  {
    type: 'Pentagon',
    name: 'Beşgen',
    sides: 5,
    color: '#a855f7',
    stroke: '#9333ea',
    size: 38,
    health: 180,
    xpValue: 160,
    damage: 22,
    spawnWeight: 9,
  },
  {
    type: 'Alpha_Pentagon',
    name: 'Alfa Beşgen',
    sides: 5,
    color: '#ec4899',
    stroke: '#db2777',
    size: 85,
    health: 1200,
    xpValue: 1500,
    damage: 45,
    spawnWeight: 1,
    centerOnly: true,
  },
  {
    type: 'Buff_Damage',
    name: 'Hasar Buff',
    sides: 6,
    color: '#ef4444',
    stroke: '#b91c1c',
    size: 30,
    health: 300,
    xpValue: 300,
    damage: 15,
    spawnWeight: 2,
  },
  {
    type: 'Buff_Speed',
    name: 'Hız Buff',
    sides: 6,
    color: '#06b6d4',
    stroke: '#0891b2',
    size: 30,
    health: 300,
    xpValue: 300,
    damage: 15,
    spawnWeight: 2,
  },
  {
    type: 'Buff_Regen',
    name: 'Yenilenme Buff',
    sides: 6,
    color: '#10b981',
    stroke: '#059669',
    size: 30,
    health: 300,
    xpValue: 300,
    damage: 15,
    spawnWeight: 2,
  }
];

export function getRandomShapeType(isCenter: boolean = false): ShapeTypeConfig {
  if (isCenter && Math.random() < 0.15) {
    // Merkezde %15 ihtimalle Alpha Pentagon veya Normal Pentagon
    return Math.random() < 0.3
      ? SHAPE_TYPES[3]! // Alpha Pentagon
      : SHAPE_TYPES[2]!; // Pentagon
  }

  // Ağırlıklı rastgele seçim (normal alanlar)
  const pool = isCenter
    ? SHAPE_TYPES
    : SHAPE_TYPES.filter(s => !s.centerOnly);

  const totalWeight = pool.reduce((acc, s) => acc + s.spawnWeight, 0);
  let random = Math.random() * totalWeight;

  for (const shape of pool) {
    if (random < shape.spawnWeight) {
      return shape;
    }
    random -= shape.spawnWeight;
  }

  return SHAPE_TYPES[0]!;
}
