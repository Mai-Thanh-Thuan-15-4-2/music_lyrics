/* Bạc Phận — "60FPS Kinetic Word-Painting & Editorial Twilight"
 * Performance-engineered for locked 60fps live preview (ZERO per-frame shadowBlur on huge PNGs or word loops;
 * pre-baked offscreen glow/bokeh/moon sprites).
 * Creative visual metaphors synced to lyrics: seamless Intro petal-dissolve handoff into Verse 1,
 * falling teardrop glints on "lệ/mi cay", blooming petals on "hoa", drifting separation on "rời xa/xa cách",
 * undulating river-wave calligraphy on Bridge, rotating "luân hồi" ring, shattering "vỡ tan" shards,
 * and fluid continuous left↔right choreography with zero cue overlap. */
window.AutumnPorch = (() => {
  'use strict';

  const clamp = v => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * clamp(t);
  const smooth = v => {
    const p = clamp(v);
    return p * p * (3 - 2 * p);
  };
  const easeOutCubic = v => 1 - (1 - clamp(v)) ** 3;
  const easeOutQuint = v => 1 - (1 - clamp(v)) ** 5;
  const easeOutExpo = v => (clamp(v) >= 1 ? 1 : 1 - 2 ** (-9 * clamp(v)));
  const easeOutBack = v => {
    const p = clamp(v);
    const c1 = 1.25;
    const c3 = c1 + 1;
    return 1 + c3 * (p - 1) ** 3 + c1 * (p - 1) ** 2;
  };
  const TAU = Math.PI * 2;

  const FONT_MAIN = '"Studio Oswald","Oswald","Be Vietnam Pro","Segoe UI",sans-serif';
  const FONT_SERIF = '"Playfair Display","Lora",Georgia,serif';
  const FONT_SUB = '"Be Vietnam Pro","Segoe UI",sans-serif';

  // Singer portrait cache + pre-tinted offscreen astral clone silhouettes ("phân thân bóng mờ" — 60fps zero lag!)
  let singerImg = null;
  let singerGhostViolet = null;
  let singerGhostGold = null;
  let singerUrl = '';
  let singerPromise = null;

  function buildGhostTint(img, tintColor) {
    const c = document.createElement('canvas');
    // Half-res offscreen ghost looks naturally softer & renders 4x faster!
    c.width = Math.max(1, Math.round(img.naturalWidth * 0.5));
    c.height = Math.max(1, Math.round(img.naturalHeight * 0.5));
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, c.width, c.height);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = tintColor;
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }

  function loadSingerImage(url) {
    const target = url || '/exports/bac-phan/singer.png';
    if (singerImg && singerUrl === target && singerImg.complete && singerImg.naturalWidth > 0) {
      return Promise.resolve(singerImg);
    }
    if (singerPromise && singerUrl === target) return singerPromise;
    singerUrl = target;
    singerPromise = new Promise(resolve => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        singerImg = img;
        singerGhostViolet = buildGhostTint(img, 'rgba(196, 132, 252, 0.72)');
        singerGhostGold = buildGhostTint(img, 'rgba(253, 214, 152, 0.70)');
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = target;
    });
    return singerPromise;
  }

  const outroWaves = {
    instrumentalWaves: {
      enabled: true,
      audioDataUrl: '/exports/bac-phan/instrumental-waves-audio.json',
      colors: ['#ae7dff', '#fa6bc8', '#ff9277', '#ffe884', '#63e5c3', '#62d5ff', '#6c91ff'],
      startDelaySeconds: 0,
      fadeInSeconds: 0.28,
      beatAccents: { enabled: true, flowers: true, perBeat: 2 }
    },
    lyrics: [],
    accentColor: '#e7c6dc'
  };

  const OUTRO_FRAME_WIDTH = 324;
  const OUTRO_FRAME_HEIGHT = 256;
  let outroSpritePromise;
  let outroSprite;

  function loadOutroSprite() {
    if (!outroSpritePromise) {
      outroSpritePromise = new Promise(resolve => {
        const img = new Image();
        img.onload = () => {
          outroSprite = {
            main: img,
            left: buildGhostTint(img, 'rgba(198, 146, 255, 0.72)'),
            right: buildGhostTint(img, 'rgba(255, 166, 186, 0.72)')
          };
          resolve();
        };
        img.onerror = () => {
          outroSpritePromise = null;
          resolve();
        };
        img.src = '/exports/bac-phan/outro-listening-sprite.png?v=2';
      });
    }
    return outroSpritePromise;
  }

  async function loadMedia(obj) {
    const url = obj?.autumnScene?.portrait || obj?.singerPortrait || '/exports/bac-phan/singer.png';
    await Promise.all([loadSingerImage(url), HorizonWaves.loadMedia(outroWaves), loadOutroSprite()]);
  }

  // Pre-baked tiny offscreen glow sprites (replaces 50+ radial gradients per frame -> huge 60fps speedup!)
  function makeRadialSprite(size, innerRgba, midRgba, outerRgba) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    const r = size / 2;
    const grad = g.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0.0, innerRgba);
    grad.addColorStop(0.45, midRgba);
    grad.addColorStop(1.0, outerRgba);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function makeMoonSprite() {
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = '#fff6e0';
    g.beginPath();
    g.arc(48, 48, 26, 0, TAU);
    g.fill();
    g.globalCompositeOperation = 'destination-out';
    g.beginPath();
    g.arc(37, 40, 23, 0, TAU);
    g.fill();
    return c;
  }

  const SPRITES = {
    emberGold: makeRadialSprite(48, 'rgba(255,244,210,1)', 'rgba(255,198,128,0.45)', 'rgba(255,180,110,0)'),
    emberRose: makeRadialSprite(48, 'rgba(255,220,226,1)', 'rgba(248,113,133,0.48)', 'rgba(248,113,133,0)'),
    bokehWarm: makeRadialSprite(96, 'rgba(255,208,148,0.22)', 'rgba(255,186,120,0.08)', 'rgba(255,186,120,0)'),
    bokehViolet: makeRadialSprite(96, 'rgba(216,174,252,0.20)', 'rgba(186,136,246,0.07)', 'rgba(186,136,246,0)'),
    mistPuff: makeRadialSprite(160, 'rgba(246,232,252,0.16)', 'rgba(232,212,248,0.06)', 'rgba(232,212,248,0)'),
    cloudViolet: makeRadialSprite(180, 'rgba(124,72,158,0.20)', 'rgba(92,50,128,0.08)', 'rgba(92,50,128,0)'),
    cloudRose: makeRadialSprite(180, 'rgba(168,78,108,0.18)', 'rgba(128,48,82,0.07)', 'rgba(128,48,82,0)'),
    moon: makeMoonSprite()
  };

  function unitHash(n) {
    let x = Math.imul((n | 0) ^ ((n | 0) >>> 16), 0x45d9f3b);
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }

  function blendColors(weights, map) {
    let r = 0, g = 0, b = 0, total = 0;
    for (const [k, w] of Object.entries(weights)) {
      if (w <= 0 || !map[k]) continue;
      r += map[k][0] * w;
      g += map[k][1] * w;
      b += map[k][2] * w;
      total += w;
    }
    if (total <= 0) return [18, 12, 30];
    return [Math.round(r / total), Math.round(g / total), Math.round(b / total)];
  }

  function rgbStr(c, a = 1) {
    return a >= 0.999
      ? `rgb(${c[0]},${c[1]},${c[2]})`
      : `rgba(${c[0]},${c[1]},${c[2]},${clamp(a).toFixed(3)})`;
  }

  function cleanWord(w) {
    return String(w || '').replace(/^[([{"'“”‘’]+|[)\]}"'“”‘’,.;:!?…]+$/gu, '').trim();
  }

  // 2026-11-30: Khách hàng góp ý phông chữ mảnh đầu tiên (Playfair nghiêng) không đẹp và câu "ÔI PHÚT GIÂY TƯƠNG PHÙNG ANH NHỚ VÀ MONG" bị cắt hai chữ giữa câu làm mất hứng; giữ phông Oswald/Be Vietnam Pro đậm rõ cho toàn bộ lời, chỉ tách 2 chữ cuối làm hero lớn khi cụm nằm đúng cuối câu, còn các câu có cụm nhấn ở giữa ("tương phùng", "xa cách", "xác xơ", "yên bình", "một lần") giữ nguyên cả câu liền mạch và phóng sáng trực tiếp tại chỗ.
  const TAIL_HERO_PAIRS = new Set([
    'TÌNH NÀY', 'MI CAY', 'VỀ NHÀ', 'NGỌC NGÀ', 'QUÊ NGHÈO', 'MÁI ĐẦU', 'BẼ BÀNG', 'NĂM THÁNG',
    'ĐẬM SÂU', 'MỆT NHOÀI', 'TÌM HOÀI', 'MÃI THƯƠNG', 'CHIỀU THU', 'BIỆT LY', 'THỀM NHÀ', 'KIẾP SAU',
    'MIÊN MAN', 'THÊNH THANG', 'KHÔNG THƯƠNG', 'VƯƠNG VƯƠNG',
    'CỎ DẠI', 'BỎ LẠI', 'HAI VAI', 'THIÊN THAI', 'LỜI KHUYÊN', 'TÌNH DUYÊN', 'VÌ TIỀN', 'CHÍ TUYẾN',
    'KHUÊ PHÒNG', 'THEO CHỒNG', 'THÊM HỒNG', 'ĐI RỒI', 'LUÂN HỒI', 'LƯNG ĐỒI',
    'THÔN LÀNG', 'VỠ ÒA', 'SANG ĐÒ', 'SÓNG GIÓ'
  ]);

  // Mid-sentence emotional phrases kept 100% intact inline (enlarged & gilded in place — never cut out!)
  const INLINE_ACCENT_PAIRS = new Set([
    'TƯƠNG PHÙNG', 'XA CÁCH', 'XÁC XƠ', 'YÊN BÌNH', 'MỘT LẦN', 'ĐAU LÒNG', 'VỠ TAN'
  ]);

  const STARS = Array.from({ length: 54 }, (_, i) => ({
    x: 0.04 + unitHash(i * 19 + 3) * 0.92,
    y: 0.03 + unitHash(i * 31 + 7) * 0.42,
    r: 0.7 + unitHash(i * 43 + 11) * 1.4,
    speed: 1.1 + unitHash(i * 53 + 17) * 2.0,
    phase: unitHash(i * 67 + 23) * TAU,
    tint: i % 5 === 0 ? '#fde68a' : i % 7 === 0 ? '#e9d5ff' : '#ffffff'
  }));

  const PETALS = Array.from({ length: 30 }, (_, i) => ({
    x0: unitHash(i * 17 + 5),
    y0: unitHash(i * 29 + 13),
    speedX: 0.018 + unitHash(i * 41 + 19) * 0.028,
    speedY: 0.018 + unitHash(i * 59 + 29) * 0.028,
    size: 5.2 + unitHash(i * 71 + 31) * 7.5,
    spin: (unitHash(i * 83 + 37) - 0.5) * 2.4,
    phase: unitHash(i * 97 + 43) * TAU,
    isEmber: i % 3 === 0,
    front: i % 3 === 1,
    depth: 0.48 + unitHash(i * 109 + 47) * 0.58
  }));

  const BOKEH = Array.from({ length: 14 }, (_, i) => ({
    x0: 0.06 + unitHash(i * 23 + 7) * 0.88,
    y0: 0.14 + unitHash(i * 37 + 13) * 0.70,
    s: 36 + unitHash(i * 47 + 19) * 72,
    vx: 0.10 + unitHash(i * 61 + 29) * 0.18,
    vy: 0.12 + unitHash(i * 73 + 37) * 0.20,
    phase: unitHash(i * 89 + 41) * TAU,
    warm: i % 2 === 0
  }));

  const CLOUDS = Array.from({ length: 6 }, (_, i) => ({
    x0: unitHash(i * 31 + 5),
    y: 0.11 + unitHash(i * 47 + 11) * 0.24,
    w: 520 + unitHash(i * 59 + 17) * 320,
    h: 110 + unitHash(i * 71 + 23) * 70,
    speed: 0.0025 + unitHash(i * 83 + 29) * 0.0032
  }));

  // Precomputed smooth hill contours (avoids Math.sin/cos 120 times per frame)
  const HILL_POINTS = [0, 1].map(layer => {
    const pts = [];
    for (let i = 0; i <= 48; i++) {
      const u = i / 48;
      const dy = layer === 0
        ? Math.sin(u * 4.2 + 0.6) * 34 + Math.cos(u * 8.6 - 0.5) * 14
        : Math.sin(u * 3.4 + 2.4) * 26 + Math.cos(u * 7.2 + 1.1) * 10;
      pts.push([u, dy]);
    }
    return pts;
  });

  function audioPulseAt(data, t) {
    const a = data?.audioPulse;
    if (a?.values?.length) {
      const f = Math.max(0, t * a.fps);
      const i = Math.min(a.values.length - 1, Math.floor(f));
      const j = Math.min(a.values.length - 1, i + 1);
      const frac = f - Math.floor(f);
      const bass = (a.values[i] + (a.values[j] - a.values[i]) * frac) / 255;
      const mid = a.mid?.length
        ? (a.mid[i] + (a.mid[Math.min(a.mid.length - 1, j)] - a.mid[i]) * frac) / 255
        : bass * 0.72;
      return { bass: clamp(bass), mid: clamp(mid) };
    }
    const lv = typeof SongPulse !== 'undefined' ? SongPulse.level(data, t) : 0;
    return { bass: clamp(lv), mid: clamp(lv * 0.72) };
  }

  function sceneMood(t, data) {
    const phases = data?.autumnScene?.phases || [
      { t: 0,     dusk: 0.85, sunset: 0.15, crimson: 0.00, moon: 0.00 },
      { t: 45.0,  dusk: 0.40, sunset: 0.60, crimson: 0.00, moon: 0.00 },
      { t: 54.0,  dusk: 0.05, sunset: 0.95, crimson: 0.00, moon: 0.00 },
      { t: 80.0,  dusk: 0.10, sunset: 0.30, crimson: 0.00, moon: 0.60 },
      { t: 97.0,  dusk: 0.00, sunset: 0.05, crimson: 0.95, moon: 0.00 },
      { t: 129.0, dusk: 0.00, sunset: 0.05, crimson: 0.90, moon: 0.05 },
      { t: 135.0, dusk: 0.00, sunset: 0.10, crimson: 0.15, moon: 0.75 },
      { t: 152.0, dusk: 0.00, sunset: 0.72, crimson: 0.08, moon: 0.20 },
      { t: 179.5, dusk: 0.00, sunset: 0.08, crimson: 0.82, moon: 0.10 },
      { t: 196.0, dusk: 0.00, sunset: 0.30, crimson: 0.10, moon: 0.60 },
      { t: 222.0, dusk: 0.00, sunset: 0.05, crimson: 0.05, moon: 0.90 },
      { t: 250.0, dusk: 0.00, sunset: 0.00, crimson: 0.05, moon: 0.95 }
    ];
    if (t <= phases[0].t) return { ...phases[0] };
    const last = phases[phases.length - 1];
    if (t >= last.t) return { ...last };
    for (let i = 0; i < phases.length - 1; i++) {
      const a = phases[i], b = phases[i + 1];
      if (t >= a.t && t <= b.t) {
        const u = smooth((t - a.t) / Math.max(0.01, b.t - a.t));
        return {
          dusk: lerp(a.dusk, b.dusk, u),
          sunset: lerp(a.sunset, b.sunset, u),
          crimson: lerp(a.crimson, b.crimson, u),
          moon: lerp(a.moon, b.moon, u)
        };
      }
    }
    return { dusk: 0.7, sunset: 0.3, crimson: 0, moon: 0 };
  }

  // 2026-11-30: Khách hàng đề xuất nửa đầu bài ca sĩ đứng bên phải (chữ bên trái), sang nửa sau (sau "Ôi vỡ tan rồi" → mở "Một ngày buồn mây tím" lúc 129.25s–130.55s) chạy hiệu ứng chuyển cảnh 3D flip lật gương đưa ca sĩ sang bên trái nhìn sang phải và toàn bộ chữ chuyển sang bên phải; tính toán thống nhất flipP, scaleX và vùng an toàn stageLeft/stageRight trên pose để mọi chế độ chữ tự thích ứng 2 nửa không che mặt ca sĩ.
  const FLIP_START = 129.10;
  const FLIP_END = 130.10;

  function singerPose(t, W, H, cues, audio) {
    const firstStart = cues[0]?.start ?? 16.08;
    const lastEnd = cues[cues.length - 1]?.end ?? 211.5;
    const flipP = smooth((t - FLIP_START) / (FLIP_END - FLIP_START)); // 0 (Half 1: right) -> 1 (Half 2: left)
    const isFlipped = flipP >= 0.5;
    // True 3D card-flip horizontal scale (+1 -> 0 -> -1 mirrored facing right!)
    const rawCos = Math.cos(flipP * Math.PI);
    const scaleX = Math.abs(rawCos) < 0.04 ? (rawCos >= 0 ? 0.04 : -0.04) : rawCos;

    let half1X = W * 0.788;
    if (t < firstStart) {
      half1X = lerp(W * 0.805, W * 0.788, smooth(t / firstStart));
    }
    let half2X = W * 0.212;
    if (t > lastEnd + 1.0) {
      half2X = lerp(W * 0.212, W * 0.255, smooth((t - lastEnd - 1.0) / 5.0));
    }
    const targetX = lerp(half1X, half2X, flipP);

    const driftX = Math.sin(t * 0.38) * 4.0;
    const driftY = Math.cos(t * 0.30) * 2.8;
    const drawH = H * 0.905;
    const drawW = singerImg && singerImg.naturalHeight ? drawH * (singerImg.naturalWidth / singerImg.naturalHeight) : 458;
    const cx = targetX + driftX;

    // Safe sky stage strictly clear of Jack's head/face in BOTH Half 1 (left stage) and Half 2 (right stage!)
    const stageLeft = isFlipped ? Math.max(540, cx + drawW * 0.30 + 28) : 92;
    const stageRight = isFlipped ? W - 92 : Math.min(1060, cx - drawW * 0.30 - 28);

    return {
      cx,
      topY: H - drawH + 14 + driftY,
      w: drawW,
      h: drawH,
      flipP,
      isFlipped,
      scaleX,
      stageLeft,
      stageRight,
      glowPulse: audio.bass
    };
  }

  // 2026-11-30: Khách hàng yêu cầu bỏ viền chữ màu đen thô trên toàn bộ lời hát cho chữ thanh thoát, sang và mượt hơn; loại bỏ toàn bộ nét stroke tối (rgba(8..20,...)) trong drawGlowText, chỉ giữ hào quang sáng nhẹ và viền kim loại sáng cho các chữ tiêu đề lớn dạng rỗng (BẠC PHẬN, CHIỀU THU...).
  function drawGlowText(g, text, x, y, fillStyle, glowRgba, strokeStyle, strokeW, glowSpread = 9) {
    const isDarkOutline = typeof strokeStyle === 'string' && /^rgba\(\s*\d{1,2}\s*,/i.test(strokeStyle);
    g.lineJoin = 'round';
    if (glowRgba) {
      g.lineWidth = (isDarkOutline ? 0 : strokeW) + glowSpread;
      g.strokeStyle = glowRgba;
      g.strokeText(text, x, y);
    }
    if (strokeStyle && strokeW > 0 && !isDarkOutline) {
      g.lineWidth = strokeW;
      g.strokeStyle = strokeStyle;
      g.strokeText(text, x, y);
    }
    g.fillStyle = fillStyle;
    g.fillText(text, x, y);
  }

  // Exclusive non-overlapping active cue slot (guarantees zero double-printed overlapping lines!)
  function activeCueSlot(cues, t) {
    for (let i = 0; i < cues.length; i++) {
      const c = cues[i];
      const prev = cues[i - 1];
      const next = cues[i + 1];
      const slotStart = prev
        ? Math.max(c.start - 0.14, (prev.end + c.start) / 2)
        : c.start - 0.36;
      const slotEnd = next
        ? Math.min(c.end + 0.42, (c.end + next.start) / 2)
        : c.end + 0.95;
      if (t >= slotStart && t < slotEnd) {
        return { cue: c, nextCue: next, index: i, slotStart, slotEnd };
      }
    }
    return null;
  }

  // =========================================================================
  // LAYER 1: 60FPS LUXURY TWILIGHT BACKDROP (SPRITE-CACHED, ZERO LAG!)
  // =========================================================================
  function drawLuxuryBackdrop(g, W, H, t, mood, audio, pose, isOutro) {
    const topCol = blendColors(mood, {
      dusk: [14, 11, 28], sunset: [18, 10, 30], crimson: [16, 7, 16], moon: [10, 10, 26]
    });
    const midCol = blendColors(mood, {
      dusk: [42, 24, 58], sunset: [58, 26, 62], crimson: [54, 16, 28], moon: [32, 22, 60]
    });
    const lowCol = blendColors(mood, {
      dusk: [88, 44, 64], sunset: [122, 54, 62], crimson: [96, 28, 36], moon: [62, 38, 76]
    });
    const floorCol = blendColors(mood, {
      dusk: [11, 8, 18], sunset: [14, 8, 20], crimson: [12, 6, 12], moon: [8, 8, 18]
    });

    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0.00, rgbStr(topCol));
    bg.addColorStop(0.45, rgbStr(midCol));
    bg.addColorStop(0.76, rgbStr(lowCol));
    bg.addColorStop(1.00, rgbStr(floorCol));
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // Subtle volumetric diagonal shafts (single clean polygon pass)
    const beamCol = blendColors(mood, {
      dusk: [248, 188, 134], sunset: [255, 174, 112], crimson: [244, 88, 92], moon: [192, 164, 245]
    });
    g.fillStyle = rgbStr(beamCol, 0.036 + audio.bass * 0.022);
    for (let i = 0; i < 3; i++) {
      const bx = W * (0.26 + i * 0.26) + Math.sin(t * 0.16 + i * 2) * 28;
      const bw = 150 + i * 48;
      g.beginPath();
      g.moveTo(bx - bw * 0.4, 0);
      g.lineTo(bx + bw * 0.5, 0);
      g.lineTo(bx + bw * 1.15, H);
      g.lineTo(bx + bw * 0.15, H);
      g.closePath();
      g.fill();
    }

    // Sprite-stamped soft clouds (0 radialGradient creation per frame!)
    const cloudSpr = mood.crimson > 0.45 || mood.sunset > 0.55 ? SPRITES.cloudRose : SPRITES.cloudViolet;
    g.save();
    g.globalAlpha = 0.85;
    for (let i = 0; i < CLOUDS.length; i++) {
      const c = CLOUDS[i];
      const cx = (((c.x0 + t * c.speed) % 1.46) - 0.23) * W;
      const cy = c.y * H + Math.sin(t * 0.2 + i) * 6;
      g.drawImage(cloudSpr, cx - c.w / 2, cy - c.h / 2, c.w, c.h);
    }
    g.restore();

    // Twinkling stars
    const starVis = clamp(mood.moon * 0.95 + mood.crimson * 0.45 + mood.dusk * 0.25);
    if (starVis > 0.02) {
      g.save();
      for (const s of STARS) {
        const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
        g.globalAlpha = starVis * tw * 0.58;
        g.fillStyle = s.tint;
        g.fillRect(s.x * W - s.r * 0.5, s.y * H - s.r * 0.5, s.r * 1.6, s.r * 1.6);
      }
      g.restore();
    }

    // Crisp cached crescent moon (sits gently on the far side away from Jack's head!)
    const moonVis = clamp(mood.moon * 1.15);
    if (moonVis > 0.03) {
      const mx = lerp(W * 0.88, W * 0.12, pose.flipP);
      const my = H * 0.16;
      g.save();
      g.globalAlpha = moonVis * 0.9;
      g.drawImage(SPRITES.bokehViolet, mx - 120, my - 120, 240, 240);
      g.drawImage(SPRITES.moon, mx - 48, my - 48);
      g.restore();
    }

    // Distant twilight hills (precomputed vertices!)
    const ridgeY = H * 0.72;
    for (let layer = 0; layer < 2; layer++) {
      const yBase = ridgeY + layer * 48;
      const hCol = layer === 0
        ? blendColors(mood, { dusk: [34, 20, 44], sunset: [44, 20, 46], crimson: [36, 12, 22], moon: [24, 18, 42] })
        : blendColors(mood, { dusk: [16, 10, 24], sunset: [20, 10, 24], crimson: [18, 7, 14], moon: [12, 10, 22] });
      g.fillStyle = rgbStr(hCol, 0.94);
      g.beginPath();
      g.moveTo(0, H);
      for (const [u, dy] of HILL_POINTS[layer]) {
        g.lineTo(u * W, yBase - dy);
      }
      g.lineTo(W, H);
      g.closePath();
      g.fill();
    }

    // Sprite-stamped valley mist puffs
    const mistY = ridgeY + 22;
    g.save();
    g.globalAlpha = 0.85;
    for (let i = 0; i < 4; i++) {
      const mx = (((i * 0.33 + t * 0.0065) % 1.56) - 0.28) * W;
      g.drawImage(SPRITES.mistPuff, mx - 380, mistY - 76 + Math.sin(t * 0.35 + i) * 8, 760, 152);
    }
    g.restore();

    // Warm rim-backlight behind Jack (single radial gradient!)
    const haloX = pose.cx - 16;
    const haloY = pose.topY + pose.h * 0.30;
    const haloR = 360 + audio.bass * 65;
    const haloCol = blendColors(mood, {
      dusk: [248, 178, 118], sunset: [255, 168, 108], crimson: [242, 76, 86], moon: [198, 166, 250]
    });
    const halo = g.createRadialGradient(haloX, haloY, 20, haloX, haloY, haloR);
    halo.addColorStop(0.0, rgbStr(haloCol, 0.32 + audio.bass * 0.14));
    halo.addColorStop(0.4, rgbStr(haloCol, 0.12));
    halo.addColorStop(1.0, rgbStr(haloCol, 0));
    g.fillStyle = halo;
    g.fillRect(haloX - haloR, haloY - haloR, haloR * 2, haloR * 2);

    // Pre-baked bokeh orbs (ultra-fast drawImage!)
    g.save();
    for (const b of BOKEH) {
      const bx = b.x0 * W + Math.sin(t * b.vx + b.phase) * 38;
      const by = b.y0 * H + Math.cos(t * b.vy + b.phase) * 22;
      g.globalAlpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.3 + b.phase));
      g.drawImage(b.warm ? SPRITES.bokehWarm : SPRITES.bokehViolet, bx - b.s / 2, by - b.s / 2, b.s, b.s);
    }
    g.restore();

    if (isOutro) return;

    // Subtle flowing golden-lavender silk audio ribbon along lower horizon
    const eqCol = blendColors(mood, {
      dusk: [252, 212, 162], sunset: [255, 196, 140], crimson: [252, 134, 134], moon: [222, 198, 255]
    });
    g.save();
    const tickCount = 48;
    const tickY = H - 64;
    for (let i = 0; i < tickCount; i++) {
      const u = i / (tickCount - 1);
      const tx = lerp(96, W - 96, u);
      const env = Math.sin(u * Math.PI);
      const wave = 0.35 + 0.65 * Math.abs(Math.sin(t * 5.0 + i * 0.45) * Math.cos(t * 2.5 - i * 0.25));
      const h = (4 + (audio.bass * 32 + audio.mid * 18) * wave) * (0.28 + 0.72 * env);
      g.fillStyle = rgbStr(eqCol, 0.16 + 0.24 * env);
      g.fillRect(tx - 1.5, tickY - h / 2, 3, h);
    }
    g.restore();
  }

  // =========================================================================
  // LAYER 2: 60FPS SINGER CUTOUT + PERIODIC ASTRAL GHOST CLONES ("PHÂN THÂN BÓNG MỜ") + 3D FLIP
  // 2026-11-30: Khách hàng yêu cầu ca sĩ lâu lâu tách bóng mờ phía sau như phân thân; dựng 2 lớp bóng mờ cache sẵn (vàng ấm & tím khói) tự tách nhẹ theo chu kỳ ~7.5s, bùng theo nhịp drop Outro và kéo vệt phân thân khi flip 3D sang nửa sau bài (60fps tuyệt đối không lag).
  // =========================================================================
  function drawSingerCutout(g, W, H, t, mood, audio, pose, opacity = 1, activeSection = 'verse') {
    if (!singerImg || !singerImg.complete || singerImg.naturalWidth <= 0 || opacity <= 0.01) return;

    const flipEnergy = Math.sin(pose.flipP * Math.PI);
    const y = pose.topY;
    const faceDir = pose.isFlipped ? 1 : -1; // -1 facing left (Half 1), +1 facing right (Half 2)

    // Cinematic 3D Flip light-curtain & golden spark burst during the flip (129.10s -> 130.10s)
    if (flipEnergy > 0.02) {
      g.save();
      const beamW = 240 * flipEnergy;
      const beam = g.createLinearGradient(pose.cx - beamW, 0, pose.cx + beamW, 0);
      beam.addColorStop(0, 'rgba(253, 230, 138, 0)');
      beam.addColorStop(0.5, `rgba(232, 188, 255, ${(flipEnergy * 0.42).toFixed(3)})`);
      beam.addColorStop(1, 'rgba(253, 230, 138, 0)');
      g.fillStyle = beam;
      g.fillRect(pose.cx - beamW, 0, beamW * 2, H);

      g.globalAlpha = flipEnergy * 0.85;
      g.fillStyle = '#fde68a';
      g.fillRect(pose.cx - 2, 60, 4, H - 120);

      for (let i = 0; i < 16; i++) {
        const u = i / 16;
        const sx = pose.cx + (unitHash(i * 19 + 5) - 0.5) * 340 * flipEnergy;
        const sy = 110 + u * (H - 220) + Math.sin(i * 3.1 + pose.flipP * 8) * 28;
        const s = 18 + (i % 3) * 10;
        g.globalAlpha = flipEnergy * 0.82;
        g.drawImage(i % 2 === 0 ? SPRITES.emberGold : SPRITES.emberRose, sx - s / 2, sy - s / 2, s, s);
      }

      // 3 trailing afterimage clones sweeping across behind Jack during the 3D Flip!
      if (singerGhostViolet && singerGhostGold) {
        for (let tr = 1; tr <= 3; tr++) {
          const lagP = clamp(pose.flipP - tr * 0.085);
          const lagX = lerp(W * 0.788, W * 0.212, lagP);
          const lagCos = Math.cos(lagP * Math.PI);
          const lagSx = Math.abs(lagCos) < 0.06 ? (lagCos >= 0 ? 0.06 : -0.06) : lagCos;
          g.save();
          g.globalAlpha = opacity * flipEnergy * (0.34 - tr * 0.08);
          g.translate(lagX, y + pose.h / 2);
          g.scale(lagSx * (1 + tr * 0.025), 1 + tr * 0.025);
          g.drawImage(tr % 2 === 1 ? singerGhostGold : singerGhostViolet, -pose.w / 2, -pose.h / 2, pose.w, pose.h);
          g.restore();
        }
      }
      g.restore();
    }

    if (activeSection !== 'outro' && singerGhostViolet && singerGhostGold && flipEnergy < 0.15 && t > 16.5) {
      const cycle = 7.6;
      const activeDur = 2.15;
      const localT = ((t - 16.5) % cycle + cycle) % cycle;
      if (localT < activeDur) {
        const u = localT / activeDur; // 0 -> 1
        // Double layered trailing clones drifting softly out behind Jack's shoulder (1 inner gold + 1 outer violet)
        const clones = [
          { img: singerGhostViolet, dist: 102, scAdd: 0.068, alphaMax: 0.24, delay: 0.10 },
          { img: singerGhostGold,   dist: 52,  scAdd: 0.034, alphaMax: 0.34, delay: 0.00 }
        ];
        for (const cl of clones) {
          const cu = clamp((u - cl.delay) / Math.max(0.2, 1 - cl.delay));
          if (cu <= 0 || cu >= 1) continue;
          const cBell = Math.sin(cu * Math.PI);
          const cSpread = easeOutCubic(cu);
          // Drift gently in direction he's stepping/gazing + slight backward echo
          const dx = faceDir * cSpread * cl.dist;
          const dy = -cSpread * 10;
          const sc = 1 + cSpread * cl.scAdd;
          g.save();
          g.globalAlpha = opacity * cBell * cl.alphaMax;
          g.translate(pose.cx + dx, y + pose.h / 2 + dy);
          g.scale(pose.scaleX * sc, sc);
          g.drawImage(cl.img, -pose.w / 2, -pose.h / 2, pose.w, pose.h);
          g.restore();
        }
      }
    }

    // Main sharp foreground singer cutout
    g.save();
    g.globalAlpha = opacity;
    g.translate(pose.cx, y + pose.h / 2);
    g.scale(pose.scaleX, 1);
    g.drawImage(singerImg, -pose.w / 2, -pose.h / 2, pose.w, pose.h);
    g.restore();

    // Soft atmospheric floor fade over lower trousers
    const fadeH = H * 0.22;
    const mistFoot = g.createLinearGradient(0, H - fadeH, 0, H);
    mistFoot.addColorStop(0, 'rgba(12, 8, 22, 0)');
    mistFoot.addColorStop(0.65, 'rgba(12, 8, 22, 0.56)');
    mistFoot.addColorStop(1, 'rgba(10, 6, 18, 0.94)');
    g.fillStyle = mistFoot;
    g.fillRect(pose.cx - pose.w * 0.72, H - fadeH, pose.w * 1.44, fadeH);
  }

  // Sprite-stamped drifting petals & glowing embers (60fps!)
  function drawPetalsLayer(g, W, H, t, mood, audio, isFront, intensity = 1) {
    const emberSpr = mood.crimson > 0.5 ? SPRITES.emberRose : SPRITES.emberGold;
    const petalFill = mood.crimson > 0.5 ? '#fecdd3' : mood.moon > 0.5 ? '#f5d0fe' : '#ffe4e6';
    g.save();
    for (const p of PETALS) {
      if (p.front !== isFront) continue;
      const life = ((t * p.speedY + p.y0) % 1 + 1) % 1;
      const driftX = (p.x0 + t * p.speedX + Math.sin(t * 0.85 + p.phase) * 0.04) % 1.12;
      const x = (driftX - 0.06) * W;
      const y = (life * 1.14 - 0.07) * H;
      const fade = smooth(life / 0.1) * smooth((1 - life) / 0.12);
      g.globalAlpha = fade * p.depth * (isFront ? 0.78 : 0.50) * intensity;

      if (p.isEmber) {
        const s = p.size * (2.4 + audio.bass * 0.8);
        g.drawImage(emberSpr, x - s / 2, y - s / 2, s, s);
      } else {
        const tumble = 0.35 + 0.65 * Math.abs(Math.cos(t * 1.6 + p.phase));
        g.save();
        g.translate(x, y);
        g.rotate(t * p.spin + p.phase);
        g.scale(1, tumble);
        g.fillStyle = petalFill;
        g.beginPath();
        g.ellipse(0, 0, p.size * 0.75, p.size * 0.42, 0, 0, TAU);
        g.fill();
        g.restore();
      }
    }
    g.restore();
  }

  function drawEditorialChrome(g, W) {
    g.save();
    g.font = '600 14px ' + FONT_SUB;
    g.textBaseline = 'middle';
    g.textAlign = 'right';
    g.fillStyle = 'rgba(255, 244, 236, 0.42)';
    g.fillText('BẠC PHẬN · JACK · K-ICM', W - 64, 68);
    g.restore();
  }

  // =========================================================================
  // SEAMLESS INTRO COVER -> PETAL-DISSOLVE HANDOFF DIRECTLY INTO VERSE 1!
  // =========================================================================
  function drawSilkIntroWave(g, W, H, t, firstStart, audio) {
    const fadeOut = smooth((firstStart + 0.8 - t) / 1.8);
    const fadeIn = smooth(t / 1.4);
    const alpha = fadeIn * fadeOut;
    if (alpha <= 0.01) return;

    g.save();
    g.globalAlpha = alpha * 0.65;
    const baseY = 342;
    for (let l = 0; l < 2; l++) {
      g.strokeStyle = l === 0 ? 'rgba(253, 230, 138, 0.42)' : 'rgba(232, 180, 248, 0.30)';
      g.lineWidth = l === 0 ? 2.0 : 1.3;
      g.beginPath();
      const amp = (14 + audio.bass * 26 + audio.mid * 16) * (l === 0 ? 1 : 0.72);
      for (let i = 0; i <= 64; i++) {
        const u = i / 64;
        const x = lerp(92, W - 92, u);
        const env = Math.sin(u * Math.PI);
        const y = baseY + Math.sin(u * 10 + t * (1.8 + l * 0.6)) * amp * env;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
    g.restore();
  }

  function drawIntroSeamless(g, W, H, t, firstStart, audio) {
    // Intro stays alive through firstStart + 0.35s, gracefully dissolving into wind petals RIGHT AS Verse 1 enters!
    if (t > firstStart + 0.45) return;
    const fadeIn = easeOutCubic(clamp(t / 1.6));
    const handoff = clamp((t - (firstStart - 2.0)) / 2.25); // 0 -> 1 smoothly over final 2.25s before & during vocal onset!
    const alpha = fadeIn * (1 - smooth(handoff));

    // 1. Dissolving golden wind-petals & shimmer ribbon bridging Intro -> Verse 1 smoothly!
    if (handoff > 0.02 && handoff < 0.99) {
      const burstA = Math.sin(handoff * Math.PI);
      g.save();
      for (let i = 0; i < 18; i++) {
        const px0 = 150 + unitHash(i * 13 + 3) * 680;
        const py0 = 200 + unitHash(i * 29 + 7) * 280;
        const dx = -handoff * (120 + unitHash(i * 41) * 260);
        const dy = -handoff * (40 + unitHash(i * 53) * 90) + Math.sin(handoff * 5 + i) * 24;
        const s = 14 + unitHash(i * 67) * 18;
        g.globalAlpha = burstA * 0.75;
        g.drawImage(SPRITES.emberGold, px0 + dx - s / 2, py0 + dy - s / 2, s, s);
      }
      // Sweeping golden silk thread linking Intro right into Verse 1 anchor
      const lineP = easeOutExpo(handoff);
      const sx = lerp(960, 108, lineP);
      const ex = lerp(960, 108, clamp(lineP * 1.35));
      g.globalAlpha = burstA * 0.7;
      g.strokeStyle = '#fde68a';
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(sx, 496);
      g.lineTo(ex, 496);
      g.stroke();
      g.restore();
    }

    if (alpha <= 0.01) return;

    g.save();
    g.globalAlpha = alpha;
    g.textBaseline = 'middle';
    g.lineJoin = 'round';

    const grad = g.createLinearGradient(0, 130, 0, 520);
    grad.addColorStop(0, 'rgba(255, 246, 220, 0.96)');
    grad.addColorStop(0.55, 'rgba(253, 214, 152, 0.80)');
    grad.addColorStop(1, 'rgba(232, 148, 128, 0.66)');

    const enterDrift = (1 - fadeIn) * 32;
    const exitLift = smooth(handoff) * 44;
    const exitSpread = smooth(handoff) * 36;
    g.font = `700 222px ${FONT_MAIN}`;
    g.textAlign = 'left';

    drawGlowText(g, 'BẠC', 112 - enterDrift - exitSpread, 226 - exitLift, grad, 'rgba(253,230,138,0.22)', '#fde68a', 3.0, 10);
    drawGlowText(g, 'PHẬN', 540 + enterDrift + exitSpread, 462 - exitLift * 0.7, grad, 'rgba(253,230,138,0.22)', '#fde68a', 3.2, 10);

    // Balanced lower-left credit block
    const creditA = smooth((t - 0.35) / 1.1) * (1 - smooth(handoff * 1.25));
    if (creditA > 0.01) {
      g.globalAlpha = creditA;
      const x = 114;
      const y = 638 + exitLift * 0.4;
      const barH = 116 * easeOutExpo(clamp((t - 0.35) / 1.0));
      g.fillStyle = '#fde68a';
      g.fillRect(x, y - 48, 4.5, barH);

      g.font = `600 18px ${FONT_SUB}`;
      g.fillStyle = 'rgba(253, 230, 138, 0.90)';
      g.fillText('OFFICIAL AUDIO  ·  2019', x + 22, y - 30);

      g.font = `700 50px ${FONT_MAIN}`;
      drawGlowText(g, 'JACK · K-ICM', x + 22, y + 14, '#fff9f0', 'rgba(253,230,138,0.16)', 'rgba(10,6,20,0.75)', 2.5, 6);

      g.font = `500 22px ${FONT_SUB}`;
      g.fillStyle = 'rgba(246, 228, 234, 0.82)';
      g.fillText('“Ai gieo tình này, ai mang tình này...”', x + 22, y + 58);
    }

    // Subtle right-margin vertical stamp
    g.save();
    g.globalAlpha = alpha * 0.55;
    g.translate(W - 56, 515);
    g.rotate(-Math.PI / 2);
    g.textAlign = 'center';
    g.font = `600 14px ${FONT_SUB}`;
    g.fillStyle = '#fde68a';
    g.fillText('BẠC PHẬN  //  04:09  //  STEREO', 0, 0);
    g.restore();

    g.restore();
  }

  // =========================================================================
  // LYRIC HELPERS + SEMANTIC WORD-PAINTING METAPHORS
  // =========================================================================
  function buildMarks(cue) {
    const tokens = String(cue.text || '').trim().split(/\s+/u).filter(Boolean);
    const exact = Array.isArray(cue.words) && cue.words.length === tokens.length;
    const span = Math.max(0.25, cue.end - cue.start);
    return tokens.map((word, i) => {
      const raw = exact ? cue.words[i] : cue.words?.[i];
      const start = Number.isFinite(raw?.start) ? raw.start : cue.start + span * (i / tokens.length);
      const nextS = exact && i + 1 < cue.words.length && Number.isFinite(cue.words[i + 1]?.start)
        ? cue.words[i + 1].start
        : cue.end;
      const end = Number.isFinite(raw?.end)
        ? Math.max(start + 0.05, raw.end)
        : Math.max(start + 0.05, exact ? nextS : cue.start + span * ((i + 1) / tokens.length));
      return {
        word: word.toLocaleUpperCase('vi-VN'),
        clean: cleanWord(word).toLocaleUpperCase('vi-VN'),
        start,
        end
      };
    });
  }

  function analyzeHeroCut(cue, marks) {
    if (marks.length < 3) return null;
    const upper = cue.text.toLocaleUpperCase('vi-VN');
    // Preserve giant dramatic backdrop for Twin-Echo cries ("ÔI ĐỚN ĐAU LÒNG" / "ÔI VỠ TAN RỒI")
    if (/ÔI ĐỚN ĐAU LÒNG/u.test(upper)) {
      const idx = marks.findIndex((m, k) => k < marks.length - 1 && m.clean === 'ĐAU' && marks[k + 1].clean === 'LÒNG');
      if (idx >= 0) {
        return {
          cutStart: idx, cutEnd: idx + 2,
          heroWords: [marks[idx], marks[idx + 1]],
          heroText: 'ĐAU LÒNG',
          heroStart: marks[idx].start, heroEnd: marks[idx + 1].end
        };
      }
    }
    if (/ÔI VỠ TAN RỒI/u.test(upper)) {
      const idx = marks.findIndex((m, k) => k < marks.length - 1 && m.clean === 'VỠ' && marks[k + 1].clean === 'TAN');
      if (idx >= 0) {
        return {
          cutStart: idx, cutEnd: idx + 2,
          heroWords: [marks[idx], marks[idx + 1]],
          heroText: 'VỠ TAN',
          heroStart: marks[idx].start, heroEnd: marks[idx + 1].end
        };
      }
    }
    // ONLY extract a hero pair when it sits strictly at the VERY END of the sentence (never punch a hole mid-sentence!)
    const i = marks.length - 2;
    const tailPair = `${marks[i].clean} ${marks[i + 1].clean}`;
    if (TAIL_HERO_PAIRS.has(tailPair)) {
      return {
        cutStart: i,
        cutEnd: i + 2,
        heroWords: [marks[i], marks[i + 1]],
        heroText: tailPair,
        heroStart: marks[i].start,
        heroEnd: marks[i + 1].end
      };
    }
    return null;
  }

  function findInlineAccentSet(marks) {
    const accented = new Set();
    for (let i = 0; i < marks.length - 1; i++) {
      const pair = `${marks[i].clean} ${marks[i + 1].clean}`;
      if (INLINE_ACCENT_PAIRS.has(pair)) {
        accented.add(i);
        accented.add(i + 1);
      }
    }
    return accented;
  }

  // Creative poetic micro-effects triggered by specific meaningful lyrics in Bạc Phận!
  function drawPoeticMetaphorFX(g, cueTextUpper, heroCenterX, heroY, t, heroStart, alpha, accent) {
    const dt = t - heroStart;
    if (dt < 0 || alpha <= 0.02) return;

    // 1. "LỆ / MI CAY / NƯỚC MẮT" -> luminous shimmering teardrops drifting gently downward
    if (/MI CAY|NƯỚC MẮT|GIỌT LỆ/u.test(cueTextUpper)) {
      g.save();
      for (let i = 0; i < 6; i++) {
        const life = clamp((dt - i * 0.14) / 1.45);
        if (life <= 0 || life >= 1) continue;
        const tx = heroCenterX - 180 + i * 74 + Math.sin(i * 3.1) * 18;
        const ty = heroY + 42 + life * life * 175;
        g.globalAlpha = alpha * Math.sin(life * Math.PI) * 0.85;
        g.fillStyle = '#e0f2fe';
        g.beginPath();
        g.moveTo(tx, ty - 11);
        g.quadraticCurveTo(tx + 5.5, ty + 2, tx, ty + 8);
        g.quadraticCurveTo(tx - 5.5, ty + 2, tx, ty - 11);
        g.fill();
      }
      g.restore();
    }

    // 2. "HOA / THỀM NHÀ / LÁ XÁC XƠ" -> blossom petals & leaves detaching and tumbling smoothly
    if (/HOA|THỀM NHÀ|LÁ XÁC XƠ/u.test(cueTextUpper)) {
      g.save();
      for (let i = 0; i < 9; i++) {
        const life = clamp((dt - i * 0.09) / 1.65);
        if (life <= 0 || life >= 1) continue;
        const px = heroCenterX - 210 + i * 54 + life * 95 + Math.sin(life * 6 + i) * 22;
        const py = heroY + 20 + life * 165;
        g.save();
        g.translate(px, py);
        g.rotate(life * 4.2 + i);
        g.globalAlpha = alpha * Math.sin(life * Math.PI) * 0.88;
        g.fillStyle = i % 3 === 0 ? '#fde68a' : '#ffe4e6';
        g.beginPath();
        g.ellipse(0, 0, 7.5, 4.0, 0, 0, TAU);
        g.fill();
        g.restore();
      }
      g.restore();
    }

    // 3. "LUÂN HỒI / VÒNG XOAY" -> rotating translucent golden halo wheel behind the words!
    if (/LUÂN HỒI|VÒNG XOAY/u.test(cueTextUpper)) {
      g.save();
      g.translate(heroCenterX, heroY);
      g.rotate(t * 0.85);
      g.globalAlpha = alpha * 0.42;
      g.strokeStyle = accent;
      g.lineWidth = 2.0;
      g.setLineDash([28, 16]);
      g.beginPath();
      g.arc(0, 0, 128, 0, TAU);
      g.stroke();
      g.rotate(-t * 1.45);
      g.setLineDash([12, 20]);
      g.beginPath();
      g.arc(0, 0, 96, 0, TAU);
      g.stroke();
      g.restore();
    }

    // 4. "VỠ TAN" -> dramatic flying crimson-gold shards radiating outward on impact!
    if (/VỠ TAN/u.test(cueTextUpper)) {
      const p = clamp(dt / 1.1);
      g.save();
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * TAU + 0.3;
        const dist = (36 + (i % 3) * 32) + easeOutExpo(p) * 195;
        const sx = heroCenterX + Math.cos(ang) * dist;
        const sy = heroY + Math.sin(ang) * dist * 0.55;
        g.save();
        g.translate(sx, sy);
        g.rotate(ang + p * 3.0);
        g.globalAlpha = alpha * (1 - p) * 0.85;
        g.fillStyle = i % 2 === 0 ? '#fda4af' : '#fde68a';
        g.beginPath();
        g.moveTo(0, -7);
        g.lineTo(11, 2);
        g.lineTo(-5, 6);
        g.closePath();
        g.fill();
        g.restore();
      }
      g.restore();
    }
  }

  // 2026-11-30: Khách hàng góp ý chữ hero to đã đẹp nhưng hiệu ứng thoát (out) còn đơn điệu, chưa tượng trưng cho ý nghĩa từng từ; ánh xạ 10 kiểu hiệu ứng out theo nghĩa tiếng Việt (rơi lệ, gió thổi hoa bay, tách đôi biệt ly, nứt vỡ tan, xoay luân hồi, khuất sau lưng đồi, gợn sóng nước, bay lên kiếp sau/thiên thai, khép rèm khuê phòng, vệt cắt nhịp rap) trong đúng khung [slotStart, slotEnd) không gây chồng câu.
  // 2026-11-30: Khách hàng góp ý chữ to không nhất thiết lúc nào cũng ở trên, nên để tự nhiên theo thứ tự đọc (ví dụ "Ai đưa" ở trên → "VỀ NHÀ" chữ to ở dưới, "Ai cho" ở trên → "NGỌC NGÀ" ở dưới) và luân phiên trên/dưới cho sinh động; hàm dùng chung cho cả drawGiantHeroBackdrop và drawForegroundLyric để không bao giờ va chạm dọc.
  const HERO_BELOW_PHRASES = new Set([
    'TÌNH NÀY', 'VỀ NHÀ', 'NGỌC NGÀ', 'MÁI ĐẦU', 'MÃI THƯƠNG', 'THỀM NHÀ', 'KIẾP SAU',
    'KHUÊ PHÒNG', 'THEO CHỒNG', 'THÊM HỒNG', 'ĐI RỒI', 'LƯNG ĐỒI', 'VỠ ÒA'
  ]);

  function isHeroBelow(cue, hero, idx) {
    if (!hero) return false;
    const upper = String(cue?.text || '').toLocaleUpperCase('vi-VN');
    if (/HỒNG NHAN BẠC PHẬN|ÔI ĐỚN ĐAU LÒNG|ÔI VỠ TAN RỒI/u.test(upper)) return false;
    if (cue?.section === 'bridge') return false;
    if (HERO_BELOW_PHRASES.has(hero.heroText)) return true;
    return idx % 2 === 1;
  }

  function heroExitType(heroText) {
    if (/^(MI CAY|VỠ ÒA)$/u.test(heroText)) return 'tear';
    if (/^(BIỆT LY|SANG ĐÒ|ĐI RỒI|THEO CHỒNG|BỎ LẠI|VỀ NHÀ)$/u.test(heroText)) return 'split';
    if (/^(VỠ TAN|ĐAU LÒNG|SÓNG GIÓ|BẼ BÀNG)$/u.test(heroText)) return 'shatter';
    if (/^LUÂN HỒI$/u.test(heroText)) return 'wheel';
    if (/^(LƯNG ĐỒI|QUÊ NGHÈO|THÔN LÀNG)$/u.test(heroText)) return 'sink';
    if (/^(THÊNH THANG|MIÊN MAN|ĐẬM SÂU)$/u.test(heroText)) return 'ripple';
    if (/^(KIẾP SAU|THIÊN THAI|NGỌC NGÀ|MÃI THƯƠNG)$/u.test(heroText)) return 'ascend';
    if (/^(KHUÊ PHÒNG|THÊM HỒNG)$/u.test(heroText)) return 'curtain';
    if (/^(TÌNH NÀY|CHIỀU THU|THỀM NHÀ|NĂM THÁNG|MÁI ĐẦU|VƯƠNG VƯƠNG|CỎ DẠI)$/u.test(heroText)) return 'wind';
    return 'slash';
  }

  // =========================================================================
  // UPPER GIANT ARCHITECTURAL HERO TYPOGRAPHY (60FPS + 10 SEMANTIC EXIT ANIMATIONS!)
  // =========================================================================
  function drawGiantHeroBackdrop(g, W, H, slot, t, mood, audio, pose) {
    const { cue, slotStart, slotEnd } = slot;
    const section = cue.section || 'verse';
    const isRap = section === 'rap' || section === 'rap-hook';
    const isChorus = section === 'chorus' || section === 'finale';
    const upperText = cue.text.toLocaleUpperCase('vi-VN');
    const isTwinEcho = /ÔI ĐỚN ĐAU LÒNG|ÔI VỠ TAN RỒI/u.test(upperText);
    const isDistanceLine = /XA CÁCH|RỜI XA/u.test(upperText);

    const marks = buildMarks(cue);
    const hero = analyzeHeroCut(cue, marks);
    if (!hero) return;

    // 2026-11-30: Khách hàng báo chữ "MÃI THƯƠNG" (thương chỉ còn 0.05s cuối slot) quá nhanh chưa kịp xem, nhưng trước đó đặt ngưỡng tightTail quá rộng (<0.48s) làm các từ cuối đoạn Rap như "CỎ DẠI" bị hiện sớm hơn giọng rap ~1.2s. Thu hẹp tightTail chỉ áp dụng cho câu hát thường bị nén cực ngắn ở từ cuối (slotEnd - w2.start < 0.16 && !isRap, đúng riêng trường hợp "MÃI THƯƠNG"), còn toàn bộ Rap như "CỎ DẠI" giữ nguyên đúng mốc Whisper w1.start/w2.start.
    const w1 = hero.heroWords[0];
    const w2 = hero.heroWords[1];
    const tightTail = !isRap && (slotEnd - w2.start) < 0.16;
    const effHeroStart = tightTail ? Math.max(slotStart, cue.start + 0.06) : hero.heroStart;
    const effW1Start = tightTail ? effHeroStart : w1.start;
    const effW2Start = tightTail ? Math.min(w2.start, effHeroStart + 0.22) : w2.start;

    const exitWindow = tightTail
      ? Math.min(0.24, Math.max(0.16, (slotEnd - effW2Start) * 0.32))
      : isRap
        ? Math.min(0.22, Math.max(0.14, (slotEnd - w2.start) * 0.45))
        : Math.min(0.50, Math.max(0.28, (slotEnd - hero.heroEnd) + 0.22));
    const exitStart = Math.max(effW2Start + (isRap ? 0.12 : 0.24), slotEnd - exitWindow);
    const exitU = clamp((t - exitStart) / Math.max(0.12, slotEnd - exitStart));
    const exitEase = exitU * exitU * (3 - 2 * exitU);
    const exitFade = 1 - smooth(clamp((exitU - 0.14) / 0.86));

    const preLead = isRap ? 0.05 : (tightTail ? 0.10 : (isChorus ? 0.14 : 0.10));
    const enterStart = Math.max(slotStart, effHeroStart - preLead);
    const enterP = easeOutQuint(clamp((t - enterStart) / (isRap ? 0.18 : 0.34)));
    const alpha = enterP * exitFade;
    if (alpha <= 0.01) return;

    const p1 = easeOutCubic(clamp((t - Math.max(slotStart, effW1Start - (isRap ? 0.04 : 0.08))) / (isRap ? 0.16 : 0.28)));
    const p2 = easeOutCubic(clamp((t - Math.max(slotStart, effW2Start - (isRap ? 0.04 : 0.08))) / (isRap ? 0.16 : 0.28)));

    const safeLeft = pose.stageLeft;
    const safeRight = pose.stageRight;
    const maxSpan = Math.max(700, safeRight - safeLeft);
    const baseHeroSize = isChorus ? 216 : isTwinEcho ? 210 : isRap ? 196 : 188;

    g.save();
    g.font = `700 ${baseHeroSize}px ${FONT_MAIN}`;
    const totalRaw = g.measureText(hero.heroText).width;
    const sz = totalRaw > maxSpan ? Math.round(baseHeroSize * (maxSpan / totalRaw)) : baseHeroSize;
    g.font = `700 ${sz}px ${FONT_MAIN}`;

    const heroBelow = isHeroBelow(cue, hero, slot.index);
    const yBase = heroBelow
      ? (isChorus ? H * 0.605 : isRap ? H * 0.595 : H * 0.60)
      : (isChorus ? H * 0.275 : isRap ? H * 0.265 : H * 0.27);
    const isCoDai = hero.heroText === 'CỎ DẠI';
    const isMayTim = hero.heroText === 'MÂY TÍM';
    const strokeCol = isCoDai
      ? '#4ade80'
      : isMayTim
        ? '#c084fc'
        : mood.crimson > 0.45 ? '#fda4af' : mood.moon > 0.55 ? '#e9d5ff' : '#fde68a';
    const glowCol = isCoDai
      ? 'rgba(74,222,128,0.28)'
      : isMayTim
        ? 'rgba(192,132,252,0.26)'
        : mood.crimson > 0.45 ? 'rgba(253,164,175,0.22)' : mood.moon > 0.55 ? 'rgba(233,213,255,0.22)' : 'rgba(253,230,138,0.22)';
    const fillTop = isCoDai
      ? 'rgba(134,239,172,0.48)'
      : isMayTim
        ? 'rgba(216,180,254,0.44)'
        : mood.crimson > 0.45 ? 'rgba(255,206,198,0.38)' : mood.moon > 0.55 ? 'rgba(232,214,255,0.36)' : 'rgba(255,224,174,0.38)';
    const fillBot = isCoDai
      ? 'rgba(22,163,74,0.18)'
      : isMayTim
        ? 'rgba(126,34,206,0.16)'
        : mood.crimson > 0.45 ? 'rgba(186,46,72,0.12)' : mood.moon > 0.55 ? 'rgba(126,78,186,0.10)' : 'rgba(196,102,86,0.10)';

    const grad = g.createLinearGradient(0, yBase - sz * 0.55, 0, yBase + sz * 0.55);
    grad.addColorStop(0, fillTop);
    grad.addColorStop(1, fillBot);

    g.textBaseline = 'middle';
    g.lineJoin = 'round';

    const w1W = g.measureText(w1.clean).width;
    const spW = g.measureText(' ').width;
    const w2W = g.measureText(w2.clean).width;
    const combinedW = w1W + spW + w2W;

    const swingRatio = 0.5 + 0.36 * Math.sin(slot.index * 1.45);
    const startX = safeLeft + Math.max(0, (maxSpan - combinedW) * swingRatio);
    const heroCenterX = startX + combinedW / 2;
    const exitKind = heroExitType(hero.heroText);

    // Ongoing poetic metaphor FX while hero is active
    drawPoeticMetaphorFX(g, upperText, heroCenterX, yBase, t, hero.heroStart, alpha, strokeCol);

    const distDrift = isDistanceLine ? clamp((t - hero.heroStart) / 1.4) * 28 : 0;
    const floatY = Math.sin(t * 1.5 + slot.index) * 3.5;

    // Optional group-level clip for 'sink' (sinking behind ridge), 'curtain' (bridal curtain closing), 'slash' (rap swipe wipe)
    g.save();
    if (exitKind === 'sink' && exitU > 0.01) {
      const ridgeClipY = yBase + sz * 0.48;
      g.beginPath();
      g.rect(0, 0, W, ridgeClipY);
      g.clip();
    } else if (exitKind === 'curtain' && exitU > 0.01) {
      const halfOpen = Math.max(0, (combinedW * 0.58) * (1 - exitEase));
      g.beginPath();
      g.rect(heroCenterX - halfOpen, yBase - sz, halfOpen * 2, sz * 2);
      g.clip();
    } else if (exitKind === 'slash' && exitU > 0.01) {
      const cutX = lerp(startX - 40, startX + combinedW + 80, exitEase);
      g.beginPath();
      g.rect(cutX, yBase - sz, W - cutX, sz * 2);
      g.clip();
    }

    const pairs = [
      [w1.clean, startX + w1W / 2 - distDrift, p1, -1],
      [w2.clean, startX + w1W + spW + w2W / 2 + distDrift, p2, 1]
    ];

    for (const [txt, tx, pr, dir] of pairs) {
      if (pr <= 0.01) continue;
      const slideIn = (1 - pr) * (dir < 0 ? -24 : 24);
      let dx = slideIn;
      let dy = floatY + (1 - pr) * 18;
      let rot = 0;
      let sx = lerp(0.92, 1.0, pr) + audio.bass * 0.016;
      let sy = sx;
      let skewX = 0;

      // Apply exact meaning-driven semantic EXIT transform!
      if (exitU > 0.005) {
        if (exitKind === 'tear') {
          // Melts & drips softly downward like tears
          dy += exitEase * 92;
          sy *= 1 + exitEase * 0.36;
          sx *= 1 - exitEase * 0.10;
        } else if (exitKind === 'wind') {
          // Gust of autumn wind shears & carries letters diagonally away
          dx += exitEase * (145 + (dir > 0 ? 35 : 0));
          dy -= exitEase * 44;
          skewX = -exitEase * 0.28;
        } else if (exitKind === 'split') {
          // Biệt ly / Sang đò / Đi rồi: 2 words drift painfully apart in opposite directions!
          dx += dir * exitEase * 155;
          dy += exitEase * 12;
          rot = dir * exitEase * 0.05;
        } else if (exitKind === 'shatter') {
          // Vỡ tan / Đau lòng / Sóng gió: kicks & tilts violently apart!
          dx += dir * exitEase * 118;
          dy += (dir < 0 ? -1 : 1) * exitEase * 56;
          rot = dir * exitEase * 0.20;
          sx *= 1 + exitEase * 0.08;
          sy *= 1 + exitEase * 0.08;
        } else if (exitKind === 'wheel') {
          // Luân hồi: rotates & orbits along the samsara wheel!
          const ang = exitEase * 0.72;
          const relX = tx - heroCenterX;
          dx += (relX * Math.cos(ang) - relX);
          dy += relX * Math.sin(ang);
          rot = ang * 0.55;
        } else if (exitKind === 'sink') {
          // Khuất sau lưng đồi: sinks straight behind the hill horizon line!
          dy += exitEase * (sz * 1.15);
        } else if (exitKind === 'ripple') {
          // Thênh thang / Miên man / Đậm sâu: stretches & ripples like water reflection!
          dx += Math.sin(exitU * 14 + dir) * 18 * exitU;
          dy += exitEase * 32;
          sx *= 1 + exitEase * 0.26;
          sy *= 1 - exitEase * 0.28;
        } else if (exitKind === 'ascend') {
          // Kiếp sau / Thiên thai / Ngọc ngà: floats weightlessly upward into luminous mist!
          dy -= exitEase * 108;
          sx *= 1 + exitEase * 0.12;
          sy *= 1 + exitEase * 0.12;
        }
      }

      g.save();
      g.translate(tx + dx, yBase + dy);
      if (skewX) g.transform(1, 0, skewX, 1, 0, 0);
      if (rot) g.rotate(rot);
      g.scale(sx, sy);
      g.textAlign = 'center';
      g.globalAlpha = alpha * clamp(pr * 1.35);

      if (isTwinEcho) {
        g.save();
        g.globalAlpha *= 0.34;
        g.lineWidth = 2;
        g.strokeStyle = strokeCol;
        g.strokeText(txt, dir * 10, -10);
        g.restore();
      }

      drawGlowText(g, txt, 0, 0, grad, glowCol, strokeCol, 3.0, 10);
      g.restore();
    }
    g.restore(); // end group clip

    // Companion exit visual cues (unclipped!) that reinforce each semantic exit!
    if (exitU > 0.02 && exitU < 0.99) {
      const fxA = Math.sin(exitU * Math.PI);
      g.save();
      if (exitKind === 'sink') {
        // Warm sunset ridge hairline glowing as the words sink behind the hill!
        const ridgeClipY = yBase + sz * 0.48;
        g.globalAlpha = fxA * 0.78;
        g.fillStyle = strokeCol;
        g.fillRect(startX - 24, ridgeClipY - 1.5, combinedW + 48, 3);
      } else if (exitKind === 'curtain') {
        // Vertical glowing seam where the khuê phòng curtains meet!
        const halfOpen = Math.max(0, (combinedW * 0.58) * (1 - exitEase));
        g.globalAlpha = fxA * 0.72;
        g.fillStyle = strokeCol;
        g.fillRect(heroCenterX - halfOpen - 1.5, yBase - sz * 0.52, 3, sz * 1.04);
        g.fillRect(heroCenterX + halfOpen - 1.5, yBase - sz * 0.52, 3, sz * 1.04);
      } else if (exitKind === 'slash') {
        // Razor luminous slash beam wiping the word cleanly away!
        const cutX = lerp(startX - 40, startX + combinedW + 80, exitEase);
        g.globalAlpha = fxA * 0.9;
        g.strokeStyle = strokeCol;
        g.lineWidth = 3.5;
        g.beginPath();
        g.moveTo(cutX + 26, yBase - sz * 0.62);
        g.lineTo(cutX - 26, yBase + sz * 0.62);
        g.stroke();
      } else if (exitKind === 'wind') {
        // Petals / green grass blades / golden dust peeling right off the letters on the wind gust!
        for (let k = 0; k < 10; k++) {
          const px = startX + (k / 10) * combinedW + exitEase * (110 + (k % 3) * 55);
          const py = yBase + (unitHash(k * 19 + slot.index) - 0.5) * sz * 0.7 - exitEase * (30 + k * 4);
          g.globalAlpha = fxA * 0.88;
          if (isCoDai) {
            g.save();
            g.translate(px, py);
            g.rotate(exitEase * 3.2 + k);
            g.fillStyle = k % 2 === 0 ? '#4ade80' : '#86efac';
            g.beginPath();
            g.ellipse(0, 0, 10, 3.8, 0, 0, TAU);
            g.fill();
            g.restore();
          } else {
            g.drawImage(SPRITES.emberGold, px - 10, py - 10, 20, 20);
          }
        }
      } else if (exitKind === 'ascend') {
        // Ascending luminous star sparks floating upward with KIẾP SAU / THIÊN THAI!
        for (let k = 0; k < 9; k++) {
          const px = startX + ((k + 0.5) / 9) * combinedW;
          const py = yBase - exitEase * (90 + (k % 3) * 40);
          g.globalAlpha = fxA * 0.82;
          g.drawImage(SPRITES.emberGold, px - 12, py - 12, 24, 24);
        }
      } else if (exitKind === 'shatter') {
        // Crimson-gold fracture shards exploding from the center seam!
        for (let k = 0; k < 12; k++) {
          const ang = (k / 12) * TAU + 0.25;
          const dist = 28 + exitEase * (150 + (k % 3) * 45);
          const sx = heroCenterX + Math.cos(ang) * dist;
          const sy = yBase + Math.sin(ang) * dist * 0.6;
          g.save();
          g.translate(sx, sy);
          g.rotate(ang + exitEase * 3.5);
          g.globalAlpha = fxA * 0.9;
          g.fillStyle = k % 2 === 0 ? '#fda4af' : '#fde68a';
          g.beginPath();
          g.moveTo(0, -8);
          g.lineTo(13, 2);
          g.lineTo(-6, 7);
          g.closePath();
          g.fill();
          g.restore();
        }
      } else if (exitKind === 'tear') {
        // Shimmering tear streaks dripping directly off the melting letters!
        for (let k = 0; k < 8; k++) {
          const tx = startX + ((k + 0.5) / 8) * combinedW;
          const ty = yBase + sz * 0.28 + exitEase * (110 + (k % 3) * 35);
          g.globalAlpha = fxA * 0.85;
          g.fillStyle = '#e0f2fe';
          g.beginPath();
          g.moveTo(tx, ty - 14);
          g.quadraticCurveTo(tx + 5, ty + 2, tx, ty + 9);
          g.quadraticCurveTo(tx - 5, ty + 2, tx, ty - 14);
          g.fill();
        }
      }
      g.restore();
    }

    g.restore();
  }

  // =========================================================================
  // FOREGROUND CREATIVE 6-MODE KINETIC LYRICS (ZERO LAG, FLUID CONTINUOUS MOTION!)
  // =========================================================================
  function drawForegroundLyric(g, W, H, slot, t, mood, audio, pose) {
    const { cue, index: idx, slotStart, slotEnd } = slot;
    const flipped = !!pose?.isFlipped; // Half 2: singer on LEFT (facing right) -> lyrics on RIGHT!
    const section = cue.section || 'verse';
    const isRap = section === 'rap' || section === 'rap-hook';
    const isChorus = section === 'chorus' || section === 'finale';
    const isBridge = section === 'bridge';
    const upperText = cue.text.toLocaleUpperCase('vi-VN');
    const isTriptych = /HỒNG NHAN BẠC PHẬN/u.test(upperText);
    const isTwinEcho = /ÔI ĐỚN ĐAU LÒNG|ÔI VỠ TAN RỒI/u.test(upperText);
    const isKeepStay = /MUỐN GIỮ EM Ở LẠI MỘT LẦN NÀY/u.test(upperText);

    // Smooth generous ease-in & ease-out (no harsh chop!)
    const enterDur = idx === 0 ? 0.55 : isRap ? 0.18 : 0.32;
    const exitDur = Math.min(0.24, Math.max(0.09, (slotEnd - cue.end) * 0.95));
    const enterP = easeOutQuint(clamp((t - slotStart) / Math.max(0.08, enterDur)));
    const exitP = smooth((slotEnd - t) / Math.max(0.08, exitDur));
    const cueAlpha = enterP * exitP;
    if (cueAlpha <= 0.01) return;

    const marks = buildMarks(cue);
    const hero = analyzeHeroCut(cue, marks);
    const leadMarks = (!isTriptych && !isTwinEcho && hero)
      ? marks.filter((_, i) => i < hero.cutStart || i >= hero.cutEnd)
      : marks;

    const accent = mood.crimson > 0.45 ? '#fda4af' : mood.moon > 0.55 ? '#d8b4fe' : '#fde68a';
    const glowSoft = mood.crimson > 0.45 ? 'rgba(253,164,175,0.26)' : mood.moon > 0.55 ? 'rgba(216,180,254,0.26)' : 'rgba(253,230,138,0.26)';
    const fullRight = W - 88;
    const rightStageLeft = 560; // Clean right-stage anchor when Jack is flipped on the left!

    // -----------------------------------------------------------------------
    // SPECIAL MODE 0: "MUỐN GIỮ EM Ở LẠI" (CHỮ TO Ở TRÊN) -> "MỘT LẦN" -> "NÀY" (BÊN DƯỚI THEO NHỊP)
    // 2026-11-30: Khách hàng yêu cầu riêng câu "Muốn giữ em ở lại một lần này" hiển thị "MUỐN GIỮ EM Ở LẠI" bằng chữ to phía trên, sau đó "MỘT LẦN" rồi "NÀY" nối tiếp phía dưới; tự động đổi sang bên phải ở Điệp khúc 2 khi ca sĩ đã flip qua trái.
    // -----------------------------------------------------------------------
    if (isKeepStay && marks.length >= 8) {
      const topWords = marks.slice(0, 5);   // MUỐN GIỮ EM Ở LẠI
      const midWords = marks.slice(5, 7);   // MỘT LẦN
      const endWord = marks[7];             // NÀY

      g.save();
      const topSz = 104;
      g.font = `700 ${topSz}px ${FONT_MAIN}`;
      const topSpace = 22;
      const topRawW = topWords.reduce((s, m) => s + g.measureText(m.word).width, 0) + (topWords.length - 1) * topSpace;
      const topMaxW = 920;
      const topSc = topRawW > topMaxW ? topMaxW / topRawW : 1;
      const drawTopSz = Math.round(topSz * topSc);
      g.font = `700 ${drawTopSz}px ${FONT_MAIN}`;

      const baseTopX = flipped ? rightStageLeft : 102;
      let cx = baseTopX + (1 - enterP) * (flipped ? 42 : -42);
      const topY = 332;
      topWords.forEach((m, wi) => {
        const w = g.measureText(m.word).width;
        const hasSung = t >= m.start - 0.05;
        const isCur = t >= m.start - 0.05 && t <= m.end + 0.14;
        const wordIn = easeOutCubic(clamp((t - (slotStart + wi * 0.04)) / 0.24));
        const lift = hasSung ? easeOutBack(clamp((t - (m.start - 0.05)) / 0.20)) * 6 : 0;

        g.save();
        g.translate(cx + w / 2, topY + (1 - wordIn) * 18 - lift);
        g.scale(isCur ? 1.05 : 1.0, isCur ? 1.05 : 1.0);
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.globalAlpha = cueAlpha * wordIn * (hasSung ? 1.0 : 0.44);
        drawGlowText(
          g,
          m.word,
          0,
          0,
          isCur ? '#fff7d4' : '#fffaf4',
          isCur ? glowSoft : 'rgba(253,230,138,0.16)',
          'rgba(8,4,16,0.88)',
          4.5,
          isCur ? 11 : 6
        );
        g.restore();
        cx += w + topSpace * topSc;
      });

      const divP = clamp((t - topWords[0].start) / Math.max(0.25, topWords[4].end - topWords[0].start));
      g.globalAlpha = cueAlpha * 0.78;
      g.fillStyle = accent;
      g.fillRect(baseTopX, topY + drawTopSz * 0.64, 520 * easeOutCubic(divP), 3.0);

      const midStart = midWords[0].start;
      const botY = 528;
      let botCursorX = flipped ? rightStageLeft + 110 : 240;
      if (t >= midStart - 0.06) {
        const mp = easeOutBack(clamp((t - (midStart - 0.06)) / 0.24));
        const midLabel = midWords.map(m => m.clean).join(' ');
        g.save();
        g.font = `700 84px ${FONT_MAIN}`;
        const mw = g.measureText(midLabel).width;
        g.translate(botCursorX + mw / 2, botY + (1 - clamp(mp)) * 24);
        g.scale(lerp(0.86, 1.0, clamp(mp)), lerp(0.86, 1.0, clamp(mp)));
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.globalAlpha = cueAlpha * clamp(mp * 1.4);
        drawGlowText(g, midLabel, 0, 0, '#fde68a', glowSoft, 'rgba(10,5,18,0.88)', 4.2, 10);
        g.restore();
        botCursorX += mw + 34;
      }

      if (endWord && t >= endWord.start - 0.06) {
        const ep = easeOutBack(clamp((t - (endWord.start - 0.06)) / 0.22));
        g.save();
        g.font = `700 92px ${FONT_MAIN}`;
        const ew = g.measureText(endWord.clean).width;
        g.translate(botCursorX + ew / 2 + 12, botY + (1 - clamp(ep)) * 20);
        g.scale(lerp(0.76, 1.0, clamp(ep)), lerp(0.76, 1.0, clamp(ep)));
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.globalAlpha = cueAlpha * clamp(ep * 1.4);
        g.fillStyle = '#fde68a';
        g.fillRect(-ew / 2 - 22, -54, ew + 44, 108);
        g.fillStyle = '#140b1e';
        g.fillText(endWord.clean, 0, 3);
        g.restore();
      }
      g.restore();
      return;
    }

    // -----------------------------------------------------------------------
    // MODE 1: MONUMENTAL TRIPTYCH ("HỒNG NHAN" + Gold Badge "BẠC PHẬN" + Giant "SÓNG GIÓ")
    // -----------------------------------------------------------------------
    if (isTriptych) {
      const groups = [marks.slice(0, 2), marks.slice(2, 4)].filter(gr => gr.length);
      g.save();
      for (let gi = 0; gi < groups.length; gi++) {
        const gr = groups[gi];
        const gStart = gr[0].start;
        if (t < gStart - 0.06) continue;
        const p = easeOutBack(clamp((t - (gStart - 0.06)) / 0.26));
        const gx = flipped ? (gi === 0 ? 600 : 900) : (gi === 0 ? 120 : 570);
        const gy = 516 + gi * 116;
        const label = gr.map(m => m.clean).join(' ');
        g.save();
        g.translate(gx + (1 - clamp(p)) * (gi === 0 ? -24 : 24), gy);
        g.scale(lerp(0.88, 1, clamp(p)), lerp(0.88, 1, clamp(p)));
        g.globalAlpha = cueAlpha;
        g.font = `700 ${gi === 1 ? 84 : 74}px ${FONT_MAIN}`;
        const tw = g.measureText(label).width;
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        if (gi === 1) {
          g.fillStyle = '#fde68a';
          g.fillRect(-18, -50, tw + 36, 100);
          g.fillStyle = '#140b1e';
          g.fillText(label, 0, 2);
        } else {
          drawGlowText(g, label, 0, 0, '#fff9f2', glowSoft, 'rgba(12,6,20,0.84)', 4.2, 8);
        }
        g.restore();
      }
      g.restore();
      return;
    }

    // -----------------------------------------------------------------------
    // MODE 2: TWIN-ECHO SHATTER ("ÔI ĐỚN ĐAU LÒNG" / "ÔI VỠ TAN RỒI")
    // -----------------------------------------------------------------------
    if (isTwinEcho) {
      const half = Math.ceil(marks.length / 2);
      const rows = [marks.slice(0, half), marks.slice(half)];
      const yRows = [518, 622];
      g.save();
      rows.forEach((rowMarks, ri) => {
        if (!rowMarks.length || t < rowMarks[0].start - 0.06) return;
        const p = easeOutQuint(clamp((t - (rowMarks[0].start - 0.06)) / 0.24));
        const txt = rowMarks.map(m => m.clean).join(' ');
        const baseRowX = flipped ? (ri === 0 ? 590 : 760) : (ri === 0 ? 116 : 510);
        const x = baseRowX + (1 - p) * (ri === 0 ? -36 : 36);
        const y = yRows[ri];
        g.save();
        g.globalAlpha = cueAlpha * clamp(p * 1.4);
        const rawSz = ri === 1 ? 74 : 62;
        g.font = `700 ${rawSz}px ${FONT_MAIN}`;
        const maxRowW = fullRight - x - 24;
        const twRaw = g.measureText(txt).width;
        const drawSz = twRaw > maxRowW ? Math.round(rawSz * (maxRowW / twRaw)) : rawSz;
        g.font = `700 ${drawSz}px ${FONT_MAIN}`;
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        if (ri === 1) {
          const tw = g.measureText(txt).width;
          g.fillStyle = 'rgba(244, 63, 94, 0.94)';
          g.fillRect(x - 16, y - drawSz * 0.58, tw + 32, drawSz * 1.16);
          g.fillStyle = '#fff7ed';
          g.fillText(txt, x, y + 2);
        } else {
          drawGlowText(g, txt, x, y, '#ffe4e6', 'rgba(244,63,94,0.24)', 'rgba(12,6,20,0.85)', 4.0, 8);
        }
        g.restore();
      });
      g.restore();
      return;
    }

    // -----------------------------------------------------------------------
    // MODE 3: RIVER-WAVE CALLIGRAPHY + WATER REFLECTION (BRIDGE!)
    // Words literally ride a glowing undulating silver river wave with shimmering mirror reflection!
    // -----------------------------------------------------------------------
    if (isBridge) {
      const waveY = 568;
      g.save();
      // Draw translucent glowing river wave curve beneath words
      g.globalAlpha = cueAlpha * 0.45;
      g.strokeStyle = '#e9d5ff';
      g.lineWidth = 2.0;
      g.beginPath();
      for (let i = 0; i <= 52; i++) {
        const u = i / 52;
        const rx = lerp(96, 1180, u);
        const ry = waveY + 34 + Math.sin(u * 7.5 - t * 2.2) * 11;
        if (i === 0) g.moveTo(rx, ry);
        else g.lineTo(rx, ry);
      }
      g.stroke();

      // Measure and place words gliding smoothly along the wave (bold Oswald, crisp & clean!)
      const sz = 60;
      g.font = `700 ${sz}px ${FONT_MAIN}`;
      const sp = 22;
      const totalW = leadMarks.reduce((s, m) => s + g.measureText(m.word).width, 0) + Math.max(0, leadMarks.length - 1) * sp;
      const maxW = 1040;
      const sc = totalW > maxW ? maxW / totalW : 1;
      const drawSz = Math.round(sz * sc);
      g.font = `700 ${drawSz}px ${FONT_MAIN}`;

      const startX = (idx % 2 === 0 ? 120 : 320) + (1 - enterP) * 32;
      let cx = startX;
      leadMarks.forEach((m, wi) => {
        const w = g.measureText(m.word).width;
        const hit = t >= m.start - 0.06;
        const u = clamp((cx - 96) / 1084);
        const bobY = Math.sin(u * 7.5 - t * 2.2) * 11;
        const wy = waveY + bobY;

        // Rippling mirror reflection below river line!
        if (hit) {
          g.save();
          g.translate(cx + w / 2 + Math.sin(t * 3 + wi) * 4, waveY + 68 - bobY * 0.45);
          g.scale(1, -0.55);
          g.globalAlpha = cueAlpha * 0.20;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillStyle = '#d8b4fe';
          g.fillText(m.word, 0, 0);
          g.restore();
        }

        // Main poetic italic serif word riding the wave
        g.save();
        g.translate(cx + w / 2, wy);
        g.globalAlpha = cueAlpha * (hit ? 1.0 : 0.36);
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        drawGlowText(g, m.word, 0, 0, hit ? '#fff9f2' : '#d8c8e8', hit ? glowSoft : null, 'rgba(12,6,22,0.82)', 3.2, 8);
        g.restore();

        cx += w + sp * sc;
      });
      g.restore();
      return;
    }

    // -----------------------------------------------------------------------
    // MODE 4: RAP KINETIC ANGLED STAMP RIBBON (FLUID LEFT↔RIGHT GLIDE + KNOCKOUT BADGES!)
    // -----------------------------------------------------------------------
    if (isRap) {
      const splitAt = leadMarks.length > 4 ? Math.ceil(leadMarks.length / 2) : leadMarks.length;
      const rows = splitAt < leadMarks.length
        ? [leadMarks.slice(0, splitAt), leadMarks.slice(splitAt)]
        : [leadMarks];

      // Fluid alternating left↔right glide (mirrors cleanly into right-half when singer is flipped on left!)
      const heroBelow = isHeroBelow(cue, hero, idx);
      const onRight = idx % 2 === 1;
      const glideIn = (1 - enterP) * (onRight ? 54 : -54);
      const glideOut = (1 - exitP) * (onRight ? 28 : -28);
      const baseAnchor = flipped ? (onRight ? 740 : 480) : (onRight ? 470 : 118);
      const baseX = baseAnchor + glideIn + glideOut;
      const baseY = heroBelow
        ? (rows.length === 2 ? 250 : 300)
        : (rows.length === 2 ? 520 : 570);
      const rowGap = 88;
      const sz = 58;

      g.save();
      // Subtle dynamic editorial slant (-2deg / +2deg) giving Rap unmistakable kinetic energy!
      g.translate(baseX + 260, baseY + 40);
      g.rotate((onRight ? -1 : 1) * 0.026);
      g.translate(-(baseX + 260), -(baseY + 40));

      rows.forEach((rowMarks, ri) => {
        const rowStartX = baseX + ri * 26;
        const maxW = Math.max(540, fullRight - rowStartX - 18);
        g.font = `700 ${sz}px ${FONT_MAIN}`;
        const space = 18;
        const rawW = rowMarks.reduce((s, m) => s + g.measureText(m.word).width, 0) + Math.max(0, rowMarks.length - 1) * space;
        const sc = rawW > maxW ? maxW / rawW : 1;
        const drawSz = Math.round(sz * sc);
        g.font = `700 ${drawSz}px ${FONT_MAIN}`;

        let cx = rowStartX;
        const cy = baseY + ri * rowGap;

        rowMarks.forEach(m => {
          const w = g.measureText(m.word).width;
          const hasHit = t >= m.start - 0.04;
          const isCurrent = t >= m.start - 0.04 && t <= m.end + 0.06;
          if (!hasHit) {
            cx += w + space * sc;
            return;
          }
          const pop = easeOutBack(clamp((t - (m.start - 0.04)) / 0.14));

          g.save();
          g.translate(cx + w / 2, cy);
          g.scale(lerp(0.82, 1.0, clamp(pop)), lerp(0.82, 1.0, clamp(pop)));
          g.globalAlpha = cueAlpha;
          g.textAlign = 'center';
          g.textBaseline = 'middle';

          if (isCurrent) {
            g.fillStyle = mood.crimson > 0.45 ? '#ffe4e6' : '#fde68a';
            g.fillRect(-w / 2 - 11, -drawSz * 0.56, w + 22, drawSz * 1.12);
            g.fillStyle = '#140812';
            g.fillText(m.word, 0, 2);
          } else {
            drawGlowText(g, m.word, 0, 0, '#fff5ee', null, 'rgba(10,5,16,0.88)', 4.0, 0);
          }
          g.restore();

          cx += w + space * sc;
        });
      });

      const cueP = clamp((t - cue.start) / Math.max(0.15, cue.end - cue.start));
      g.globalAlpha = cueAlpha * 0.85;
      g.fillStyle = 'rgba(255, 255, 255, 0.16)';
      g.fillRect(baseX, baseY + rows.length * rowGap - 18, 390, 3);
      g.fillStyle = accent;
      g.fillRect(baseX, baseY + rows.length * rowGap - 18, 390 * cueP, 3);
      g.restore();
      return;
    }

    // -----------------------------------------------------------------------
    // MODE 5 & 6: VERSE & CHORUS — BOLD OSWALD + INTACT INLINE HERO SPOTLIGHT (ZERO BROKEN SENTENCES!)
    // When a line has NO tail-cut (e.g. "ÔI PHÚT GIÂY TƯƠNG PHÙNG ANH NHỚ VÀ MONG"), render it grandly
    // centered-vertically in natural reading order with the key phrase ("TƯƠNG PHÙNG") blooming large & gold IN PLACE!
    // -----------------------------------------------------------------------
    if (!leadMarks.length) return;

    const isIntactHero = !hero;
    const inlineAccents = isIntactHero ? findInlineAccentSet(leadMarks) : new Set();

    const baseSz = isIntactHero ? (isChorus ? 78 : 66) : (isChorus ? 66 : 60);
    // Natural phrase break for intact Chorus lines like "ÔI PHÚT GIÂY TƯƠNG PHÙNG / ANH NHỚ VÀ MONG"
    let lineSplit = leadMarks.length >= 6 ? Math.ceil(leadMarks.length / 2) : leadMarks.length;
    if (isIntactHero && inlineAccents.size) {
      const maxAccentIdx = Math.max(...inlineAccents);
      if (maxAccentIdx >= 2 && maxAccentIdx < leadMarks.length - 2) {
        lineSplit = maxAccentIdx + 1;
      }
    }
    const lines = lineSplit < leadMarks.length
      ? [leadMarks.slice(0, lineSplit), leadMarks.slice(lineSplit)]
      : [leadMarks];

    // Smooth continuous pendulum stage X (automatically mirrors to RIGHT stage in Half 2 when Jack flips to LEFT!)
    const lane = isIntactHero ? (idx % 2 === 0 ? 0 : 2) : (idx % 3);
    const baseAnchorX = flipped
      ? (isIntactHero ? (lane === 0 ? 570 : 640) : (lane === 0 ? 640 : lane === 1 ? 450 : 740))
      : (isIntactHero ? (lane === 0 ? 108 : 196) : (lane === 0 ? 114 : lane === 1 ? 520 : 280));
    const glideIn = (1 - enterP) * (lane === 1 ? 68 : (flipped ? 54 : -54));
    const glideOut = (1 - exitP) * (lane === 1 ? -24 : (flipped ? -24 : 24));
    const anchorX = baseAnchorX + glideIn + glideOut;
    const maxW = Math.max(540, Math.min(isIntactHero ? 940 : 920, fullRight - baseAnchorX - 12));
    const heroBelow = isHeroBelow(cue, hero, idx);
    // Intact Hero lines claim center vertical stage; when Giant Hero sits BELOW (e.g. "Ai đưa" -> "VỀ NHÀ"), Lead sits cleanly ABOVE!
    const anchorY = isIntactHero
      ? (lines.length === 2 ? 360 : 415)
      : heroBelow
        ? (lines.length === 2 ? 246 : 318)
        : isChorus
          ? (lines.length === 2 ? 524 : 580)
          : (lane === 0 ? 526 : lane === 1 ? 566 : 542);
    const lineGap = Math.round(baseSz * 1.32);

    g.save();
    // 2026-11-30: Khách hàng muốn thử hiệu ứng lời số 2 (Làn sóng nhịp thở + đốm đom đóm sáng kéo vệt cong lướt dưới chân chữ — Breath Wave & Firefly), giữ nguyên chữ không viền đen thô và chuyển động liên tục theo tọa độ âm tiết (không giật nhảy từng chữ).
    if (isIntactHero) {
      drawPoeticMetaphorFX(g, upperText, anchorX + 340, anchorY, t, cue.start, cueAlpha, accent);
    }

    let absIdx = 0;

    lines.forEach((lineMarks, li) => {
      const space = 18;
      const items = lineMarks.map((m, k) => {
        const isAcc = inlineAccents.has(absIdx + k);
        const targetSz = Math.round(baseSz * (isAcc ? 1.24 : 1.0));
        g.font = `700 ${targetSz}px ${FONT_MAIN}`;
        return { m, isAcc, targetSz, rawW: g.measureText(m.word).width };
      });
      absIdx += lineMarks.length;

      const rawTotal = items.reduce((s, it) => s + it.rawW, 0) + Math.max(0, items.length - 1) * space;
      const sc = rawTotal > maxW ? maxW / rawTotal : 1;

      const rowStartX = anchorX + li * (isIntactHero ? 42 : 22);
      const cy = anchorY + li * lineGap;
      const rowSlideY = (1 - enterP) * 14 - (1 - exitP) * 10;

      let cursor = rowStartX;
      const placed = items.map(it => {
        const w = it.rawW * sc;
        const x0 = cursor;
        const x1 = cursor + w;
        cursor += w + space * sc;
        return { ...it, w, x0, x1, cx: x0 + w / 2 };
      });
      const rowEndX = placed.length ? placed[placed.length - 1].x1 : rowStartX + 1;

      // Exact continuous pixel position `waveX` gliding smoothly across this row with the singer's voice!
      let waveX = rowStartX - 160;
      let rowActive = false;
      if (placed.length) {
        const firstM = placed[0].m;
        const lastM = placed[placed.length - 1].m;
        if (t >= lastM.end + 0.14) {
          waveX = rowEndX + 160;
        } else if (t > firstM.start - 0.12) {
          rowActive = t <= lastM.end + 0.08;
          for (let k = 0; k < placed.length; k++) {
            const p = placed[k];
            const nextP = placed[k + 1];
            if (t < p.m.start) {
              waveX = lerp(rowStartX - 36, p.x0, clamp((t - (firstM.start - 0.12)) / 0.12));
              break;
            }
            if (t <= p.m.end) {
              const frac = clamp((t - p.m.start) / Math.max(0.06, p.m.end - p.m.start));
              waveX = lerp(p.x0, p.x1, frac);
              break;
            }
            if (nextP && t < nextP.m.start) {
              const gapFrac = clamp((t - p.m.end) / Math.max(0.04, nextP.m.start - p.m.end));
              waveX = lerp(p.x1, nextP.x0, gapFrac);
              break;
            }
            waveX = rowEndX + lerp(0, 60, clamp((t - lastM.end) / 0.14));
          }
        }
      }

      placed.forEach(p => {
        const drawSz = Math.round(p.targetSz * sc);
        g.font = `700 ${drawSz}px ${FONT_MAIN}`;

        // Continuous Gaussian breath crest passing smoothly over each word (0% abrupt snap!)
        const dist = p.cx - waveX;
        const breath = Math.exp(-(dist * dist) / (2 * 96 * 96));
        // Smooth progress from unsung (0) -> fully sung (1) over a soft 110px spatial ramp
        const litP = smooth(clamp((waveX - p.x0 + 55) / (p.w + 90)));

        const liftY = -breath * (p.isAcc ? 14 : 10.5) - litP * (p.isAcc ? 2.5 : 1.0);
        const wordSc = 1.0 + breath * (p.isAcc ? 0.065 : 0.045);

        // Smooth borderless color transition: misty twilight pearl -> luminous ivory / champagne gold
        const fillRgb = p.isAcc
          ? [Math.round(lerp(228, 253, litP)), Math.round(lerp(214, 232 + breath * 18, litP)), Math.round(lerp(236, 138 + breath * 48, litP))]
          : [Math.round(lerp(226, 255, litP)), Math.round(lerp(214, 251, litP)), Math.round(lerp(236, 244 - breath * 28, litP))];
        const fill = rgbStr(fillRgb);
        const glowA = breath * 0.34 + (p.isAcc ? litP * 0.14 : 0);
        const glowRgba = glowA > 0.025 ? `rgba(253,230,138,${glowA.toFixed(3)})` : null;

        g.save();
        g.translate(p.cx, cy + rowSlideY + liftY);
        g.scale(wordSc, wordSc);
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.globalAlpha = cueAlpha * lerp(0.38, 1.0, litP);
        drawGlowText(g, p.m.word, 0, 0, fill, glowRgba, null, 0, glowA > 0.025 ? 11 : 0);
        g.restore();
      });

      // Sleek straight horizontal lens-flare light streak gliding cleanly under the active word (zero awkward arch/bend!)
      if (rowActive && waveX >= rowStartX - 18 && waveX <= rowEndX + 18) {
        const cometX = waveX;
        const cometY = cy + rowSlideY + baseSz * 0.56 * sc;

        g.save();
        // Tapered horizontal starlight streak (wide soft aura + sharp bright core, 100% level & straight)
        const tailLen = 128;
        const headLead = 26;
        const streakGrad = g.createLinearGradient(cometX - tailLen, cometY, cometX + headLead, cometY);
        streakGrad.addColorStop(0.00, 'rgba(253, 230, 138, 0)');
        streakGrad.addColorStop(0.58, 'rgba(253, 214, 152, 0.42)');
        streakGrad.addColorStop(0.84, 'rgba(255, 250, 232, 0.96)');
        streakGrad.addColorStop(1.00, 'rgba(255, 250, 232, 0)');

        g.globalAlpha = cueAlpha * 0.36;
        g.fillStyle = streakGrad;
        g.fillRect(cometX - tailLen, cometY - 3.5, tailLen + headLead, 7);

        g.globalAlpha = cueAlpha * 0.95;
        g.fillStyle = streakGrad;
        g.fillRect(cometX - tailLen, cometY - 1.1, tailLen + headLead, 2.2);

        // Crisp subtle starlight glint orb right on the active vocal head
        g.globalAlpha = cueAlpha * 0.92;
        g.drawImage(SPRITES.emberGold, cometX - 16, cometY - 16, 32, 32);
        g.restore();
      }
    });

    g.restore();
  }

  // =========================================================================
  function drawOutroSprite(g, H, t, centerX, start, duration) {
    if (!outroSprite) return;

    // Use the song clock for the original 20 GIF frames, including when seeking or exporting.
    const elapsed = t - start;
    const frame = Math.floor(elapsed * 10) % 20;
    const sx = (frame % 5) * OUTRO_FRAME_WIDTH;
    const sy = Math.floor(frame / 5) * OUTRO_FRAME_HEIGHT;
    const height = H * 0.264;
    const width = height * OUTRO_FRAME_WIDTH / OUTRO_FRAME_HEIGHT;
    const x = centerX - width / 2;
    const baseY = H * 0.506;
    const y = baseY - height;
    const opacity = smooth(elapsed / 0.38) * smooth((duration - t) / 0.88);

    const wave = HorizonWaves.sample(outroWaves, t);
    const lastBeat = wave?.beatTimes?.findLast(beat => beat <= t);
    const age = t - (lastBeat ?? -Infinity);
    g.save();
    g.translate(centerX, baseY - 3);
    g.scale(width * 0.32, H * 0.014);
    const shadow = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    shadow.addColorStop(0, 'rgba(6, 3, 14, 0.72)');
    shadow.addColorStop(0.45, 'rgba(12, 6, 22, 0.45)');
    shadow.addColorStop(1, 'rgba(12, 6, 22, 0)');
    g.globalAlpha = opacity;
    g.fillStyle = shadow;
    g.fillRect(-1, -1, 2, 2);
    g.restore();

    g.save();
    if (age < 0.35) {
      const spread = width * 0.58 * easeOutCubic(age / 0.35);
      g.globalAlpha = opacity * 0.45 * smooth(age / 0.045) * (1 - smooth((age - 0.06) / 0.29));
      const sw = OUTRO_FRAME_WIDTH / 2;
      const sh = OUTRO_FRAME_HEIGHT / 2;
      g.drawImage(outroSprite.left, sx / 2, sy / 2, sw, sh, x - spread, y, width, height);
      g.drawImage(outroSprite.right, sx / 2, sy / 2, sw, sh, x + spread, y, width, height);
    }
    g.globalAlpha = opacity;
    g.drawImage(outroSprite.main, sx, sy, OUTRO_FRAME_WIDTH, OUTRO_FRAME_HEIGHT, x, y, width, height);
    g.restore();
  }

  function drawOutro(g, H, t, pose, start, duration) {
    const width = pose.stageRight - pose.stageLeft;
    const scale = Math.min(0.86, width * 0.93 / 1030);
    const centerX = (pose.stageLeft + pose.stageRight) / 2;
    drawOutroSprite(g, H, t, centerX, start, duration);

    g.save();
    g.translate(centerX, H * 0.58);
    g.scale(scale, scale);
    g.translate(-800, -515);
    HorizonWaves.draw(g, outroWaves, t);
    g.restore();
  }

  // =========================================================================
  // MAIN 60FPS COMPOSITE DRAW LOOP
  // =========================================================================
  function draw(g, data, t, W = 1600, H = 900) {
    const portraitUrl = data?.autumnScene?.portrait || data?.singerPortrait || '/exports/bac-phan/singer.png';
    if (!singerImg && !singerPromise) loadSingerImage(portraitUrl);

    const audio = audioPulseAt(data, t);
    const mood = sceneMood(t, data);
    const cues = Array.isArray(data?.lyrics) ? [...data.lyrics].sort((a, b) => a.start - b.start) : [];
    const firstStart = cues[0]?.start ?? 16.08;
    const lastCue = cues[cues.length - 1];
    const duration = Number(data?.duration) || 249.05;
    const pose = singerPose(t, W, H, cues, audio);
    const slot = activeCueSlot(cues, t);
    const isOutro = lastCue && t > lastCue.end + 0.35;
    const activeSection = t < firstStart - 0.36
      ? 'intro'
      : isOutro
        ? 'outro'
        : (slot ? (slot.cue.section || 'verse') : 'verse');

    drawLuxuryBackdrop(g, W, H, t, mood, audio, pose, isOutro);
    drawSilkIntroWave(g, W, H, t, firstStart, audio);
    if (!isOutro) drawPetalsLayer(g, W, H, t, mood, audio, false, activeSection === 'chorus' ? 1.25 : 0.85);

    // 2. UPPER GIANT HERO TYPOGRAPHY (ONLY WHEN ACTIVE SLOT EXISTS!)
    if (slot && !isOutro) {
      drawGiantHeroBackdrop(g, W, H, slot, t, mood, audio, pose);
    }

    // 3. MIDDLE LAYER: PHOTOREALISTIC SINGER CUTOUT + PERIODIC ASTRAL CLONES (ZERO shadowBlur -> 60FPS!)
    const singerOpacity = lastCue && t > duration - 2.6
      ? smooth((duration - 0.6 - t) / 2.0)
      : smooth(t / 1.1);
    drawSingerCutout(g, W, H, t, mood, audio, pose, singerOpacity, activeSection);

    // 4. FRONT LAYER: SEAMLESS INTRO HANDOFF + CREATIVE FOREGROUND LYRICS + OUTRO
    if (t <= firstStart + 0.45) {
      drawIntroSeamless(g, W, H, t, firstStart, audio);
    }
    if (isOutro) {
      drawOutro(g, H, t, pose, lastCue.end + 0.35, duration);
      return;
    } else if (slot) {
      drawForegroundLyric(g, W, H, slot, t, mood, audio, pose);
    }

    drawPetalsLayer(g, W, H, t, mood, audio, true, activeSection === 'chorus' || activeSection === 'rap' ? 1.1 : 0.78);
    drawEditorialChrome(g, W);
  }

  return { draw, loadMedia, sceneMood };
})();
