export interface StatAttribute {
  id: string;
  name: string;
  key: string;
  base: number;
  per_point: number;
  description: string;
  color: string;
}

export const MAP = {
  WIDTH: 4000,
  HEIGHT: 4000,
  GRID_SIZE: 40,
  CENTER_ZONE_RADIUS: 550,
  BORDER_PUSH_FORCE: 3.5,
};

export const PLAYER_CONFIG = {
  RADIUS: 24,
  MAX_LEVEL: 45,
  XP_FORMULA_MULTIPLIER: 15,
  XP_FORMULA_EXPONENT: 1.65,
  KILL_XP_REWARD_PERCENT: 0.5,
  REGEN_DELAY_MS: 3000,
  BARREL_COLOR: '#4b5563',
  BARREL_STROKE: '#1f2937',
  DEFAULT_NAME: 'Survivor',
};

export const STATS: StatAttribute[] = [
  {
    id: 'movement_speed',
    name: 'Hareket Hızı',
    key: '1',
    base: 4.0,
    per_point: 0.35,
    description: 'Karakterin haritada hareket etme hızı',
    color: '#06b6d4', // cyan
  },
  {
    id: 'bullet_speed',
    name: 'Mermi Hızı',
    key: '2',
    base: 6.5,
    per_point: 0.7,
    description: 'Silahtan çıkan merminin kat ettiği hız',
    color: '#3b82f6', // blue
  },
  {
    id: 'bullet_damage',
    name: 'Mermi Hasarı',
    key: '3',
    base: 12,
    per_point: 4.5,
    description: 'Merminin temas ettiği nesneye verdiği zarar',
    color: '#ef4444', // red
  },
  {
    id: 'bullet_penetration',
    name: 'Mermi Dayanıklılığı',
    key: '4',
    base: 10,
    per_point: 6.0,
    description: 'Merminin delip geçme ve çarpışma canı',
    color: '#f97316', // orange
  },
  {
    id: 'fire_rate',
    name: 'Ateş Hızı (Reload)',
    key: '5',
    base: 500,
    per_point: -32,
    description: 'Mermiler arası bekleme süresi (ms azalır)',
    color: '#eab308', // yellow
  },
  {
    id: 'max_health',
    name: 'Maksimum Can',
    key: '6',
    base: 100,
    per_point: 25,
    description: 'Karakterin toplam can kapasitesi',
    color: '#10b981', // emerald
  },
  {
    id: 'health_regen',
    name: 'Can Yenilemesi',
    key: '7',
    base: 0.5,
    per_point: 0.8,
    description: 'Saniyede yenilenen can (3 sn hasarsızlık sonrası)',
    color: '#84cc16', // lime
  },
  {
    id: 'body_damage',
    name: 'Gövde Hasarı',
    key: '8',
    base: 15,
    per_point: 6.0,
    description: 'Düşmanlara çarptığında verilen gövde hasarı',
    color: '#a855f7', // purple
  },
];

export const COLOR_PALETTE = [
  '#3b82f6', // Mavi (Varsayılan)
  '#ef4444', // Kırmızı
  '#10b981', // Zümrüt Yeşili
  '#eab308', // Altın Sarısı
  '#a855f7', // Mor
  '#06b6d4', // Camgöbeği
  '#f97316', // Turuncu
  '#ec4899', // Pembe
];

export const BOT_CONFIG = {
  COUNT: 15,
  VISION_RANGE: 650,
  FARM_RANGE: 450,
  FLEE_HP_RATIO: 0.25,
  RESPAWN_DELAY_MIN_MS: 3000,
  RESPAWN_DELAY_MAX_MS: 7000,
  BOT_NAMES: [
    'Savaşçı', 'Avcı', 'Gölge', 'Fırtına', 'Yıldırım',
    'Kurtadam', 'Kartal', 'Ejder', 'Viking', 'Samuray',
    'Ninja', 'Titan', 'Şimşek', 'Canavar', 'Yıkıcı',
    'Barbar', 'Gladyatör', 'Korsan', 'Kahraman', 'Patron'
  ],
};

export const SHAPE_CONFIG = {
  MAX_ENTITIES: 350,
  RESPAWN_BATCH: 12,
  RESPAWN_INTERVAL_MS: 400,
};

export const BULLET_CONFIG = {
  DEFAULT_LIFETIME_SEC: 3.2,
  DEFAULT_SIZE: 8,
  POOL_SIZE: 300,
};

export const PARTICLE_CONFIG = {
  POOL_SIZE: 600,
};

export const CAMERA_CONFIG = {
  VIRTUAL_WIDTH: 1920,
  VIRTUAL_HEIGHT: 1080,
  LERP_FACTOR: 0.085,
  ZOOM_LERP_FACTOR: 0.06,
  BASE_ZOOM: 1.0,
};
