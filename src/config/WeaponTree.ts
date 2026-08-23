export interface BarrelConfig {
  angle: number;              // Derece cinsinden (0 = ileri, 180 = geri)
  offset_x?: number;          // Merkezden ileri/geri kayma
  offset_y?: number;          // Merkezden sağa/sola kayma
  width: number;              // Namlu genişliği
  length: number;             // Namlu uzunluğu
  recoil?: number;            // Geri tepme katsayısı (1.0 = normal)
  spread?: number;            // Mermi saçılma açısı (radyan)
  bullet_speed_bonus?: number;// Mermi hız çarpanı
  damage_bonus?: number;      // Hasar çarpanı
  damage_penalty?: number;    // Hasar düşüş çarpanı
  fire_rate_bonus?: number;   // Ateş hızı çarpanı (daha hızlı)
  fire_rate_penalty?: number; // Ateş hızı düşüş çarpanı (daha yavaş)
  bullet_size?: number;       // Özel mermi çapı
  fire_delay?: number;        // Çevrim içi ateş gecikmesi (0-1 arası)
  is_propulsion?: number | boolean; // İtici namlu mu (mermi görünürlüğü/hasarı düşük, geri itme yüksek)
}

export interface WeaponClass {
  id: string;
  name: string;
  tier: number;
  requiredLevel: number;
  description: string;
  iconText: string;
  zoomMultiplier?: number;
  barrels: BarrelConfig[];
  allowedEvolutions?: string[]; // Sonraki seçilebilir sınıf id'leri
}

export const WEAPON_CLASSES: Record<string, WeaponClass> = {
  // --- TIER 1 (Seviye 1) ---
  basic: {
    id: 'basic',
    name: 'Tabanca (Basic)',
    tier: 1,
    requiredLevel: 1,
    description: 'Dengeli temel tek namlulu tank.',
    iconText: '🔫',
    zoomMultiplier: 1.0,
    barrels: [
      { angle: 0, offset_x: 0, offset_y: 0, width: 12, length: 32, recoil: 1.0, spread: 0 }
    ],
    allowedEvolutions: ['twin', 'sniper', 'machine_gun', 'flank_guard']
  },

  // --- TIER 2 (Seviye 10) ---
  twin: {
    id: 'twin',
    name: 'Çift Namlu (Twin)',
    tier: 2,
    requiredLevel: 10,
    description: 'Alternatif ateş eden 2 paralel namlu. Yoğun ateş gücü.',
    iconText: '♊',
    zoomMultiplier: 1.05,
    barrels: [
      { angle: 0, offset_x: 0, offset_y: -7, width: 10, length: 30, recoil: 0.7, fire_delay: 0 },
      { angle: 0, offset_x: 0, offset_y: 7, width: 10, length: 30, recoil: 0.7, fire_delay: 0.5 }
    ],
    allowedEvolutions: ['triple_shot', 'tri_angle']
  },
  sniper: {
    id: 'sniper',
    name: 'Keskin Nişancı (Sniper)',
    tier: 2,
    requiredLevel: 10,
    description: 'Geniş görüş alanı, yüksek mermi hızı ve hasarı.',
    iconText: '🎯',
    zoomMultiplier: 1.35,
    barrels: [
      {
        angle: 0,
        offset_x: 0,
        offset_y: 0,
        width: 13,
        length: 45,
        bullet_speed_bonus: 1.5,
        damage_bonus: 1.7,
        fire_rate_penalty: 1.6,
        recoil: 1.5
      }
    ],
    allowedEvolutions: ['assassin', 'destroyer']
  },
  machine_gun: {
    id: 'machine_gun',
    name: 'Makineli (Machine Gun)',
    tier: 2,
    requiredLevel: 10,
    description: 'Yüksek ateş frekansı ve hafif mermi saçılması.',
    iconText: '🔥',
    zoomMultiplier: 1.0,
    barrels: [
      {
        angle: 0,
        offset_x: 0,
        offset_y: 0,
        width: 16,
        length: 28,
        spread: 0.25,
        fire_rate_bonus: 1.8,
        damage_penalty: 0.75,
        recoil: 0.8
      }
    ],
    allowedEvolutions: ['destroyer', 'tri_angle']
  },
  flank_guard: {
    id: 'flank_guard',
    name: 'Çift Taraflı (Flank Guard)',
    tier: 2,
    requiredLevel: 10,
    description: 'Hem ön hem arkaya eş zamanlı ateş eden iki namlu.',
    iconText: '↔️',
    zoomMultiplier: 1.0,
    barrels: [
      { angle: 0, offset_x: 0, offset_y: 0, width: 12, length: 32, recoil: 0.8 },
      { angle: 180, offset_x: 0, offset_y: 0, width: 12, length: 25, recoil: 0.8 }
    ],
    allowedEvolutions: ['tri_angle', 'triple_shot']
  },

  // --- TIER 3 (Seviye 25) ---
  triple_shot: {
    id: 'triple_shot',
    name: 'Üçlü Atıcı (Triple Shot)',
    tier: 3,
    requiredLevel: 25,
    description: '3 farklı açıya geniş mermi salvosu fırlatır.',
    iconText: '🔱',
    zoomMultiplier: 1.1,
    barrels: [
      { angle: -45, offset_x: 0, offset_y: 0, width: 10, length: 30, recoil: 0.8 },
      { angle: 0, offset_x: 0, offset_y: 0, width: 10, length: 33, recoil: 1.0 },
      { angle: 45, offset_x: 0, offset_y: 0, width: 10, length: 30, recoil: 0.8 }
    ]
  },
  assassin: {
    id: 'assassin',
    name: 'Suikastçı (Assassin)',
    tier: 3,
    requiredLevel: 25,
    description: 'Devasa görüş alanı ve tek vuruşta ölümcül mermiler.',
    iconText: '🔭',
    zoomMultiplier: 1.6,
    barrels: [
      {
        angle: 0,
        offset_x: 0,
        offset_y: 0,
        width: 14,
        length: 56,
        bullet_speed_bonus: 2.1,
        damage_bonus: 2.3,
        fire_rate_penalty: 1.9,
        recoil: 2.0
      }
    ]
  },
  destroyer: {
    id: 'destroyer',
    name: 'Yıkıcı (Destroyer)',
    tier: 3,
    requiredLevel: 25,
    description: 'Yavaş ama temas ettiği her şeyi yok eden dev top mermisi.',
    iconText: '💥',
    zoomMultiplier: 1.1,
    barrels: [
      {
        angle: 0,
        offset_x: 0,
        offset_y: 0,
        width: 26,
        length: 34,
        bullet_size: 22,
        damage_bonus: 3.5,
        fire_rate_penalty: 2.4,
        recoil: 3.2
      }
    ]
  },
  tri_angle: {
    id: 'tri_angle',
    name: 'Hız Canavarı (Tri-Angle)',
    tier: 3,
    requiredLevel: 25,
    description: 'Arka iticiler sayesinde roket hızında hareket eder.',
    iconText: '🚀',
    zoomMultiplier: 1.1,
    barrels: [
      { angle: 0, offset_x: 0, offset_y: 0, width: 12, length: 32, recoil: 1.0 },
      { angle: 150, offset_x: 0, offset_y: 0, width: 9, length: 22, is_propulsion: true, recoil: 1.6 },
      { angle: 210, offset_x: 0, offset_y: 0, width: 9, length: 22, is_propulsion: true, recoil: 1.6 }
    ]
  }
};

export function getAvailableEvolutions(currentClassId: string, playerLevel: number): WeaponClass[] {
  const current = WEAPON_CLASSES[currentClassId];
  if (!current || !current.allowedEvolutions) return [];

  // Seviye 10 için Tier 2, Seviye 25 için Tier 3
  const targetTier = playerLevel >= 25 ? 3 : (playerLevel >= 10 ? 2 : 1);
  if (current.tier >= targetTier) return [];

  return current.allowedEvolutions
    .map(id => WEAPON_CLASSES[id])
    .filter((wc): wc is WeaponClass => Boolean(wc && playerLevel >= wc.requiredLevel));
}
