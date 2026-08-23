export interface StatAttribute {
  id: string;
  name: string;
  key: string;
  base: number;
  per_point: number;
  description: string;
  color: string;
}

// GENİŞ VE RAHAT ARENA (6000 x 6000 - 144 FPS Süper Akıcı & Bol Farm Alanı)
export const MAP = {
  WIDTH: 6000,
  HEIGHT: 6000,
  GRID_SIZE: 100,
  CENTER_ZONE_RADIUS: 750,
  BORDER_PUSH_FORCE: 4.0,
};

export const PLAYER_CONFIG = {
  RADIUS: 24,
  MAX_LEVEL: 45,
  XP_FORMULA_MULTIPLIER: 15,
  XP_FORMULA_EXPONENT: 1.65,
  KILL_XP_REWARD_PERCENT: 0.5,
  REGEN_DELAY_MS: 2800,
  BARREL_COLOR: '#334155',
  BARREL_STROKE: '#0f172a',
  DEFAULT_NAME: 'Survivor',
};

export const STATS: StatAttribute[] = [
  {
    id: 'movement_speed',
    name: 'Hareket Hızı',
    key: '1',
    base: 4.5,
    per_point: 0.38,
    description: 'Karakterin haritada hareket etme hızı',
    color: '#06b6d4', // cyan
  },
  {
    id: 'bullet_speed',
    name: 'Mermi Hızı',
    key: '2',
    base: 7.2,
    per_point: 0.8,
    description: 'Silahtan çıkan merminin kat ettiği hız',
    color: '#3b82f6', // blue
  },
  {
    id: 'bullet_damage',
    name: 'Mermi Hasarı',
    key: '3',
    base: 15,
    per_point: 5.5,
    description: 'Merminin temas ettiği nesneye verdiği zarar',
    color: '#ef4444', // red
  },
  {
    id: 'bullet_penetration',
    name: 'Mermi Deliciliği',
    key: '4',
    base: 12,
    per_point: 4.5,
    description: 'Merminin birden fazla hedefe çarpabilme dayanıklılığı',
    color: '#f97316', // orange
  },
  {
    id: 'fire_rate',
    name: 'Atış Sıklığı',
    key: '5',
    base: 360,
    per_point: -22,
    description: 'İki atış arasındaki bekleme süresini azaltır',
    color: '#eab308', // yellow
  },
  {
    id: 'max_health',
    name: 'Maksimum Can',
    key: '6',
    base: 100,
    per_point: 30,
    description: 'Karakterin toplam can kapasitesi',
    color: '#10b981', // emerald
  },
  {
    id: 'health_regen',
    name: 'Can Yenilemesi',
    key: '7',
    base: 0.8,
    per_point: 1.0,
    description: 'Saniyede yenilenen can (hasarsızlık sonrası)',
    color: '#84cc16', // lime
  },
  {
    id: 'body_damage',
    name: 'Gövde Hasarı',
    key: '8',
    base: 20,
    per_point: 7.0,
    description: 'Düşmanlara çarptığında verilen gövde hasarı',
    color: '#a855f7', // purple
  },
];

export const COLOR_PALETTE = [
  '#0284c7', // Okyanus Mavisi
  '#dc2626', // Ateş Kırmızısı
  '#059669', // Zümrüt Yeşili
  '#d97706', // Kehribar Sarısı
  '#7c3aed', // Kraliyet Moru
  '#0891b2', // Derin Camgöbeği
  '#ea580c', // Canlı Turuncu
  '#db2777', // Neon Pembe
];

export const BOT_CONFIG = {
  COUNT: 10,
  VISION_RANGE: 340, // Oyuncuyu uzaktan rahatsız etmez
  FARM_RANGE: 360,
  FLEE_HP_RATIO: 0.45, // Canı azalınca hemen kaçar
  RESPAWN_DELAY_MIN_MS: 5000,
  RESPAWN_DELAY_MAX_MS: 10000,
  BOT_NAMES: [
    'Savaşçı', 'Avcı', 'Gölge', 'Fırtına', 'Yıldırım',
    'Kurtadam', 'Kartal', 'Ejder', 'Viking', 'Samuray',
    'Ninja', 'Titan', 'Şimşek', 'Canavar', 'Yıkıcı'
  ],
};

export const SHAPE_CONFIG = {
  MAX_ENTITIES: 220, // İdeal farm yoğunluğu & sıfır gecikme
  RESPAWN_BATCH: 8,
  RESPAWN_INTERVAL_MS: 400,
};

export const BULLET_CONFIG = {
  DEFAULT_LIFETIME_SEC: 3.0,
  DEFAULT_SIZE: 8,
  POOL_SIZE: 250,
};

export const CAMERA_CONFIG = {
  LERP_FACTOR: 0.12,
  ZOOM_LERP_FACTOR: 0.08,
  VIRTUAL_WIDTH: 1920,
  VIRTUAL_HEIGHT: 1080,
};
