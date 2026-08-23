# 🛡️ SurvIO — 2D Top-Down Hayatta Kalma & Evrim IO Oyunu

**SurvIO**, `diep.io` ve `survev.io` dinamiklerinden esinlenerek geliştirilmiş, saf TypeScript ve HTML5 Canvas 2D API ile inşa edilmiş, mobil ve masaüstü tarayıcı uyumlu 2D hayatta kalma ve tank evrim oyunudur.

---

## 🚀 Özellikler

- **🎮 Çapraz Platform Desteği**: Masaüstünde Klavye + Fare, Mobilde Çift Dokunmatik Joystick (`Dual Virtual Joystick`).
- **📱 Zorunlu Yatay Mod (Strict Landscape)**: Dikey modda animasyonlu döndürme katmanı ve otomatik Fullscreen & Orientation API desteği.
- **⚡ Yüksek Performans**:
  - **QuadTree Uzamsal Bölümleme**: $O(N \log N)$ çarpışma tespiti.
  - **Object Pooling**: 300 mermi ve 600 parçacık havuzuyla sabit 60 FPS.
  - **Viewport Culling**: Sadece görüş alanındaki nesneleri çizerek maksimum pil ve işlemci tasarrufu.
- **🔊 Prosedürel Ses Efektleri**: Harici dosya indirmeden Web Audio API ile dinamik ton ve frekans sentezi.
- **🧬 3 Kademeli Evrim Ağacı (Tier 1-3)**:
  - *Tier 1 (Lv 1)*: Basic
  - *Tier 2 (Lv 10)*: Twin, Sniper, Machine Gun, Flank Guard
  - *Tier 3 (Lv 25)*: Triple Shot, Assassin, Destroyer, Tri-Angle
- **📊 8 Kademeli Stat Geliştirme**: Hareket Hızı, Mermi Hızı, Mermi Hasarı, Mermi Dayanıklılığı, Ateş Hızı, Maksimum Can, Can Yenilemesi, Gövde Hasarı.
- **🤖 15 Akıllı AI Bot**: `Wander`, `Farming`, `Combat` (lead prediction ile nişan alma), `Flee` durum makineleri ve otomatik sınıf evrimi.
- **🔷 4000x4000 Harita & Geometrik XP Şekilleri**: Üçgen, Kare, Beşgen ve merkezde Alfa Beşgen boss alanı.

---

## 🛠️ Kurulum ve Geliştirme

```bash
# Bağımlılıkları yükleyin
npm install

# Geliştirme sunucusunu başlatın
npm run dev

# Üretim için derleyin
npm run build
```

---

## 🌐 Vercel Deploy

Bu repo, `vercel.json` konfigürasyonu içerir ve Vercel'e doğrudan bağlanarak tek tıkla dağıtılabilir:

- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Framework Preset**: `Vite`
