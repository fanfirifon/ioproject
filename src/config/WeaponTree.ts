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

  // --- TIER 2 (Seviye 15) ---
  twin: {
    id: 'twin',
    name: 'Çift Namlu (Twin)',
    tier: 2,
    requiredLevel: 15,
    description: 'Alternatif ateş eden 2 paralel namlu. Yoğun ateş gücü.',
    iconText: '♊',
    zoomMultiplier: 1.05,
    barrels: [
      { angle: 0, offset_x: 0, offset_y: -7, width: 10, length: 30, recoil: 0.7, fire_delay: 0 },
      { angle: 0, offset_x: 0, offset_y: 7, width: 10, length: 30, recoil: 0.7, fire_delay: 0.5 }
    ],
    allowedEvolutions: ['triple_shot', 'quad_tank']
  },
  sniper: {
    id: 'sniper',
    name: 'Keskin Nişancı (Sniper)',
    tier: 2,
    requiredLevel: 15,
    description: 'Geniş görüş alanı, yüksek mermi hızı ve hasarı.',
    iconText: '🎯',
    zoomMultiplier: 1.35,
    barrels: [
      {
        angle: 0, offset_x: 0, offset_y: 0, width: 13, length: 45,
        bullet_speed_bonus: 1.5, damage_bonus: 1.7, fire_rate_penalty: 1.6, recoil: 1.5
      }
    ],
    allowedEvolutions: ['assassin', 'hunter']
  },
  machine_gun: {
    id: 'machine_gun',
    name: 'Makineli (Machine Gun)',
    tier: 2,
    requiredLevel: 15,
    description: 'Yüksek ateş frekansı ve hafif mermi saçılması.',
    iconText: '🔥',
    zoomMultiplier: 1.0,
    barrels: [
      {
        angle: 0, offset_x: 0, offset_y: 0, width: 16, length: 28,
        spread: 0.25, fire_rate_bonus: 1.8, damage_penalty: 0.75, recoil: 0.8
      }
    ],
    allowedEvolutions: ['destroyer', 'gunner']
  },
  flank_guard: {
    id: 'flank_guard',
    name: 'Çift Taraflı (Flank Guard)',
    tier: 2,
    requiredLevel: 15,
    description: 'Hem ön hem arkaya eş zamanlı ateş eden iki namlu.',
    iconText: '↔️',
    zoomMultiplier: 1.0,
    barrels: [
      { angle: 0, offset_x: 0, offset_y: 0, width: 12, length: 32, recoil: 0.8 },
      { angle: 180, offset_x: 0, offset_y: 0, width: 12, length: 25, recoil: 0.8 }
    ],
    allowedEvolutions: ['tri_angle', 'quad_tank']
  },

  // --- TIER 3 (Seviye 30) ---
  triple_shot: {
    id: 'triple_shot',
    name: 'Üçlü Atıcı (Triple Shot)',
    tier: 3,
    requiredLevel: 30,
    description: '3 farklı açıya geniş mermi salvosu fırlatır.',
    iconText: '🔱',
    zoomMultiplier: 1.1,
    barrels: [
      { angle: -45, offset_x: 0, offset_y: 0, width: 10, length: 30, recoil: 0.8 },
      { angle: 0, offset_x: 0, offset_y: 0, width: 10, length: 33, recoil: 1.0 },
      { angle: 45, offset_x: 0, offset_y: 0, width: 10, length: 30, recoil: 0.8 }
    ],
    allowedEvolutions: ['penta_shot', 'triplet']
  },
  quad_tank: {
    id: 'quad_tank',
    name: 'Dörtlü (Quad Tank)',
    tier: 3,
    requiredLevel: 30,
    description: '4 yöne ateş eder. Etrafı temizler.',
    iconText: '➕',
    zoomMultiplier: 1.0,
    barrels: [
      { angle: 0, offset_x: 0, offset_y: 0, width: 12, length: 30 },
      { angle: 90, offset_x: 0, offset_y: 0, width: 12, length: 30 },
      { angle: 180, offset_x: 0, offset_y: 0, width: 12, length: 30 },
      { angle: -90, offset_x: 0, offset_y: 0, width: 12, length: 30 }
    ],
    allowedEvolutions: ['octo_tank']
  },
  assassin: {
    id: 'assassin',
    name: 'Suikastçı (Assassin)',
    tier: 3,
    requiredLevel: 30,
    description: 'Çok geniş görüş, ultra hızlı delici mermi.',
    iconText: '🦅',
    zoomMultiplier: 1.6,
    barrels: [
      {
        angle: 0, offset_x: 0, offset_y: 0, width: 14, length: 55,
        bullet_speed_bonus: 2.0, damage_bonus: 2.2, fire_rate_penalty: 2.5, recoil: 2.0
      }
    ],
    allowedEvolutions: ['ranger']
  },
  hunter: {
    id: 'hunter',
    name: 'Avcı (Hunter)',
    tier: 3,
    requiredLevel: 30,
    description: 'İki farklı boyutta ardışık mermi atar.',
    iconText: '🏹',
    zoomMultiplier: 1.4,
    barrels: [
      { angle: 0, offset_x: 0, offset_y: 0, width: 13, length: 42, damage_bonus: 1.2, fire_delay: 0, bullet_speed_bonus: 1.4 },
      { angle: 0, offset_x: 0, offset_y: 0, width: 16, length: 38, damage_bonus: 1.5, fire_delay: 0.15, bullet_speed_bonus: 1.3 }
    ],
    allowedEvolutions: ['predator']
  },
  destroyer: {
    id: 'destroyer',
    name: 'Yok Edici (Destroyer)',
    tier: 3,
    requiredLevel: 30,
    description: 'Devasa tekli mermi, ağır geri tepme.',
    iconText: '💥',
    zoomMultiplier: 1.1,
    barrels: [
      {
        angle: 0, offset_x: 0, offset_y: 0, width: 28, length: 35,
        damage_bonus: 4.5, fire_rate_penalty: 3.5, bullet_speed_bonus: 0.8, recoil: 4.5, bullet_size: 18
      }
    ],
    allowedEvolutions: ['annihilator', 'hybrid']
  },
  gunner: {
    id: 'gunner',
    name: 'Topçu (Gunner)',
    tier: 3,
    requiredLevel: 30,
    description: '4 küçük namludan mermi yağmuru.',
    iconText: '🎇',
    zoomMultiplier: 1.0,
    barrels: [
      { angle: 0, offset_x: 0, offset_y: -10, width: 7, length: 25, fire_rate_bonus: 2.0, damage_penalty: 0.4, fire_delay: 0 },
      { angle: 0, offset_x: 0, offset_y: 10, width: 7, length: 25, fire_rate_bonus: 2.0, damage_penalty: 0.4, fire_delay: 0.5 },
      { angle: 0, offset_x: -6, offset_y: -4, width: 7, length: 22, fire_rate_bonus: 2.0, damage_penalty: 0.4, fire_delay: 0.25 },
      { angle: 0, offset_x: -6, offset_y: 4, width: 7, length: 22, fire_rate_bonus: 2.0, damage_penalty: 0.4, fire_delay: 0.75 }
    ],
    allowedEvolutions: ['streamliner']
  },
  tri_angle: {
    id: 'tri_angle',
    name: 'Üçgen (Tri-Angle)',
    tier: 3,
    requiredLevel: 30,
    description: 'Arkaya bakan namlular itiş gücü ve yüksek hız sağlar.',
    iconText: '🚀',
    zoomMultiplier: 1.0,
    barrels: [
      { angle: 0, offset_x: 0, offset_y: 0, width: 12, length: 35, damage_bonus: 1.2 },
      { angle: 150, offset_x: 0, offset_y: 0, width: 12, length: 25, is_propulsion: true, recoil: 1.5, fire_rate_bonus: 1.5 },
      { angle: -150, offset_x: 0, offset_y: 0, width: 12, length: 25, is_propulsion: true, recoil: 1.5, fire_rate_bonus: 1.5 }
    ],
    allowedEvolutions: ['booster', 'fighter']
  },

  // --- TIER 4 (Seviye 45) ---
  penta_shot: {
    id: 'penta_shot',
    name: 'Beşli Atıcı (Penta Shot)',
    tier: 4,
    requiredLevel: 45,
    description: '5 yöne geniş mermi barajı. Etkili alan kontrolü.',
    iconText: '🖐️',
    zoomMultiplier: 1.15,
    barrels: [
      { angle: -45, offset_x: 0, offset_y: 0, width: 9, length: 24, fire_delay: 0.66 },
      { angle: -22.5, offset_x: 0, offset_y: 0, width: 9, length: 28, fire_delay: 0.33 },
      { angle: 0, offset_x: 0, offset_y: 0, width: 9, length: 32, fire_delay: 0 },
      { angle: 22.5, offset_x: 0, offset_y: 0, width: 9, length: 28, fire_delay: 0.33 },
      { angle: 45, offset_x: 0, offset_y: 0, width: 9, length: 24, fire_delay: 0.66 }
    ],
    allowedEvolutions: ['octo_tank']
  },
  triplet: {
    id: 'triplet',
    name: 'Üçüz (Triplet)',
    tier: 4,
    requiredLevel: 45,
    description: 'İleriye doğru yoğun ve seri 3 mermi atışı.',
    iconText: '☄️',
    zoomMultiplier: 1.05,
    barrels: [
      { angle: 0, offset_x: 0, offset_y: -8, width: 10, length: 28, fire_delay: 0.5 },
      { angle: 0, offset_x: 0, offset_y: 8, width: 10, length: 28, fire_delay: 0.5 },
      { angle: 0, offset_x: 0, offset_y: 0, width: 10, length: 33, fire_delay: 0 }
    ],
    allowedEvolutions: ['streamliner']
  },
  octo_tank: {
    id: 'octo_tank',
    name: 'Sekizli (Octo Tank)',
    tier: 4,
    requiredLevel: 45,
    description: '8 farklı yöne mermi saçar, ortalığı temizler.',
    iconText: '🕸️',
    zoomMultiplier: 1.1,
    barrels: [
      { angle: 0, width: 10, length: 30, fire_delay: 0 },
      { angle: 45, width: 10, length: 30, fire_delay: 0.5 },
      { angle: 90, width: 10, length: 30, fire_delay: 0 },
      { angle: 135, width: 10, length: 30, fire_delay: 0.5 },
      { angle: 180, width: 10, length: 30, fire_delay: 0 },
      { angle: -135, width: 10, length: 30, fire_delay: 0.5 },
      { angle: -90, width: 10, length: 30, fire_delay: 0 },
      { angle: -45, width: 10, length: 30, fire_delay: 0.5 }
    ]
  },
  ranger: {
    id: 'ranger',
    name: 'Kolcu (Ranger)',
    tier: 4,
    requiredLevel: 45,
    description: 'Maksimum görüş alanı ve en uzun menzilli ölümcül atış.',
    iconText: '👁️',
    zoomMultiplier: 1.85,
    barrels: [
      {
        angle: 0, offset_x: 0, offset_y: 0, width: 14, length: 65,
        bullet_speed_bonus: 2.5, damage_bonus: 3.0, fire_rate_penalty: 3.0, recoil: 2.5
      }
    ]
  },
  predator: {
    id: 'predator',
    name: 'Yırtıcı (Predator)',
    tier: 4,
    requiredLevel: 45,
    description: '3 farklı boyutta ardışık mermi ile savunmaları kırar.',
    iconText: '🦖',
    zoomMultiplier: 1.5,
    barrels: [
      { angle: 0, offset_x: 0, offset_y: 0, width: 11, length: 45, damage_bonus: 1.1, fire_delay: 0, bullet_speed_bonus: 1.5 },
      { angle: 0, offset_x: 0, offset_y: 0, width: 14, length: 41, damage_bonus: 1.4, fire_delay: 0.15, bullet_speed_bonus: 1.4 },
      { angle: 0, offset_x: 0, offset_y: 0, width: 17, length: 37, damage_bonus: 1.8, fire_delay: 0.30, bullet_speed_bonus: 1.3 }
    ]
  },
  annihilator: {
    id: 'annihilator',
    name: 'Yok Edici+ (Annihilator)',
    tier: 4,
    requiredLevel: 45,
    description: 'Akıl almaz büyüklükte bir mermi. Tek atış, tek leş.',
    iconText: '💣',
    zoomMultiplier: 1.15,
    barrels: [
      {
        angle: 0, offset_x: 0, offset_y: 0, width: 40, length: 35,
        damage_bonus: 6.0, fire_rate_penalty: 4.0, bullet_speed_bonus: 0.75, recoil: 6.0, bullet_size: 26
      }
    ]
  },
  hybrid: {
    id: 'hybrid',
    name: 'Melez (Hybrid)',
    tier: 4,
    requiredLevel: 45,
    description: 'Büyük mermi ve arkadan itiş desteği.',
    iconText: '🧬',
    zoomMultiplier: 1.1,
    barrels: [
      {
        angle: 0, offset_x: 0, offset_y: 0, width: 28, length: 35,
        damage_bonus: 4.5, fire_rate_penalty: 3.5, bullet_speed_bonus: 0.8, recoil: 4.5, bullet_size: 18
      },
      { angle: 180, offset_x: 0, offset_y: 0, width: 12, length: 25, is_propulsion: true, fire_rate_bonus: 1.5, recoil: 1.5 }
    ]
  },
  streamliner: {
    id: 'streamliner',
    name: 'Torpidosu (Streamliner)',
    tier: 4,
    requiredLevel: 45,
    description: '5 namlu üst üste binerek kesintisiz bir lazer gibi ateşler.',
    iconText: '☄️',
    zoomMultiplier: 1.3,
    barrels: [
      { angle: 0, width: 9, length: 23, damage_penalty: 0.35, fire_rate_bonus: 2.0, fire_delay: 0.0 },
      { angle: 0, width: 9, length: 26, damage_penalty: 0.35, fire_rate_bonus: 2.0, fire_delay: 0.2 },
      { angle: 0, width: 9, length: 29, damage_penalty: 0.35, fire_rate_bonus: 2.0, fire_delay: 0.4 },
      { angle: 0, width: 9, length: 32, damage_penalty: 0.35, fire_rate_bonus: 2.0, fire_delay: 0.6 },
      { angle: 0, width: 9, length: 35, damage_penalty: 0.35, fire_rate_bonus: 2.0, fire_delay: 0.8 }
    ]
  },
  booster: {
    id: 'booster',
    name: 'Roket (Booster)',
    tier: 4,
    requiredLevel: 45,
    description: '4 arka itici namlu ile inanılmaz hız ve ani baskın.',
    iconText: '🚀',
    zoomMultiplier: 1.0,
    barrels: [
      { angle: 0, width: 12, length: 35, damage_bonus: 1.2 },
      { angle: 135, width: 12, length: 25, is_propulsion: true, recoil: 1.5, fire_rate_bonus: 1.5 },
      { angle: -135, width: 12, length: 25, is_propulsion: true, recoil: 1.5, fire_rate_bonus: 1.5 },
      { angle: 155, width: 12, length: 27, is_propulsion: true, recoil: 2.0, fire_rate_bonus: 1.8 },
      { angle: -155, width: 12, length: 27, is_propulsion: true, recoil: 2.0, fire_rate_bonus: 1.8 }
    ]
  },
  fighter: {
    id: 'fighter',
    name: 'Savaş Uçağı (Fighter)',
    tier: 4,
    requiredLevel: 45,
    description: 'Yan namlularla yanal atış ve arka iticilerle hız.',
    iconText: '✈️',
    zoomMultiplier: 1.0,
    barrels: [
      { angle: 0, width: 12, length: 35, damage_bonus: 1.2 },
      { angle: 90, width: 12, length: 25, damage_penalty: 0.7 },
      { angle: -90, width: 12, length: 25, damage_penalty: 0.7 },
      { angle: 150, width: 12, length: 25, is_propulsion: true, recoil: 1.5, fire_rate_bonus: 1.5 },
      { angle: -150, width: 12, length: 25, is_propulsion: true, recoil: 1.5, fire_rate_bonus: 1.5 }
    ]
  }
};

export const getAvailableEvolutions = (currentClassId: string, level: number): WeaponClass[] => {
  const currentClass = WEAPON_CLASSES[currentClassId];
  if (!currentClass || !currentClass.allowedEvolutions) {
    return [];
  }

  const result: WeaponClass[] = [];
  for (const evoId of currentClass.allowedEvolutions) {
    const evoClass = WEAPON_CLASSES[evoId];
    if (evoClass && level >= evoClass.requiredLevel) {
      result.push(evoClass);
    }
  }

  return result;
};
