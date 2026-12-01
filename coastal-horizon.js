/* Coastal mountain-and-sea lyric experience with live Day/Sunset/Night/Dawn cycle,
 * giant cut-out hero words (zero duplication, Sóng Gió-inspired depth scale),
 * left-right-center wave-riding choreography, wind ribbons & reed seeds (gió thổi),
 * rolling ocean waves (sóng xô), and real-time rippling ocean reflection (bóng dưới mặt biển). */
window.CoastalHorizon = (() => {
  'use strict';

  const clamp = v => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * clamp(t);
  const ease = v => {
    const p = clamp(v);
    return p * p * (3 - 2 * p);
  };
  const easeOutCubic = v => 1 - (1 - clamp(v)) ** 3;
  const easeOutBack = v => {
    const p = clamp(v);
    const c1 = 1.4, c3 = c1 + 1;
    return 1 + c3 * (p - 1) ** 3 + c1 * (p - 1) ** 2;
  };

  const FONT_MAIN = '"Studio Oswald","Oswald","Be Vietnam Pro","Segoe UI",sans-serif';
  const FONT_SUB = '"Be Vietnam Pro","Segoe UI",sans-serif';

  function unitHash(n) {
    let x = Math.imul((n | 0) ^ ((n | 0) >>> 16), 0x45d9f3b);
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }

  function cleanWord(w) {
    return String(w || '').replace(/^[([{"'“”‘’]+|[)\]}"'“”‘’,.;:!?…]+$/gu, '').trim();
  }

  // Meaningful 2-word HEAD phrases: cut out as GIANT skyline hero words while remaining words jump in!
  const HEAD_HERO_PAIRS = new Set([
    'BĂNG QUA', 'HÀNH TRANG', 'TÌNH YÊU', 'DỪNG CHÂN', 'ĐÊM ĐẾN',
    'TUỔI TRẺ', 'KHOẢNH KHẮC', 'PHÍA TRƯỚC'
  ]);

  // Meaningful 2-word TAIL phrases: leading words jump in first, then final 2 words explode GIANT (zero duplicate!)
  const TAIL_HERO_PAIRS = new Set([
    'XE MÁY', 'ĐẰNG SAU', 'NƯƠNG RAU', 'NƯƠNG DÂU', 'THƯƠNG NHAU', 'CỎ LAU',
    'SUỐI REO', 'XA GẦN', 'ĐÔI CHIM', 'BÌNH YÊN', 'MỖI ĐÊM', 'CHÔNG CHÊNH', 'NHÂN LÊN', 'SẼ ĐẾN'
  ]);

  // Offscreen buffer holding the sky lyric composition (giant hero + jumping small words)
  // so BOTH sky AND rippling ocean reflection stay 100% position-locked (left, right, or center!)
  const lyricBuf = document.createElement('canvas');
  lyricBuf.width = 1600;
  lyricBuf.height = 540;
  const lyricCtx = lyricBuf.getContext('2d');

  // Precomputed star field for Night phase
  const STARS = Array.from({ length: 88 }, (_, i) => ({
    x: unitHash(i * 17 + 3),
    y: unitHash(i * 29 + 11) * 0.48,
    r: 0.7 + unitHash(i * 41 + 5) * 1.9,
    speed: 1.4 + unitHash(i * 53 + 7) * 2.6,
    phase: unitHash(i * 67 + 19) * Math.PI * 2,
    tint: i % 5 === 0 ? '#bae6fd' : i % 7 === 0 ? '#fef3c7' : '#ffffff'
  }));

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
        : bass * 0.75;
      return { bass: clamp(bass), mid: clamp(mid) };
    }
    const lv = typeof SongPulse !== 'undefined' ? SongPulse.level(data, t) : 0;
    return { bass: clamp(lv), mid: clamp(lv * 0.75) };
  }

  // 2026-11-29: Khách hàng yêu cầu hiệu ứng ngày và đêm tự nhiên theo mạch bài hát (ban ngày → hoàng hôn → đêm sao trăng → bình minh); nội suy mượt 4 trọng số (day, sunset, night, dawn) theo các mốc thời gian bài hát để bầu trời, ánh sáng mặt nước, sao/trăng và màu lời hát chuyển cảnh liền mạch không giật.
  function skyMood(t, data) {
    const dur = Math.max(60, Number(data?.duration) || 180.88);
    const phases = data?.coastalScene?.phases || [
      { t: 0, day: 1, sunset: 0, night: 0, dawn: 0 },
      { t: dur * 0.26, day: 1, sunset: 0, night: 0, dawn: 0 },
      { t: dur * 0.30, day: 0.08, sunset: 0.92, night: 0, dawn: 0 },
      { t: dur * 0.36, day: 0, sunset: 0, night: 1, dawn: 0 },
      { t: dur * 0.56, day: 0, sunset: 0, night: 1, dawn: 0 },
      { t: dur * 0.62, day: 0.90, sunset: 0, night: 0, dawn: 0.10 },
      { t: dur * 0.74, day: 0.05, sunset: 0.95, night: 0, dawn: 0 },
      { t: dur * 0.80, day: 0, sunset: 0, night: 1, dawn: 0 },
      { t: dur * 0.90, day: 0.15, sunset: 0, night: 0, dawn: 0.85 },
      { t: dur * 1.00, day: 0.25, sunset: 0, night: 0, dawn: 0.75 }
    ];
    if (t <= phases[0].t) return { ...phases[0] };
    const last = phases[phases.length - 1];
    if (t >= last.t) return { ...last };
    for (let i = 0; i < phases.length - 1; i++) {
      const a = phases[i], b = phases[i + 1];
      if (t >= a.t && t <= b.t) {
        const u = ease((t - a.t) / Math.max(0.01, b.t - a.t));
        return {
          day: lerp(a.day, b.day, u),
          sunset: lerp(a.sunset, b.sunset, u),
          night: lerp(a.night, b.night, u),
          dawn: lerp(a.dawn, b.dawn, u)
        };
      }
    }
    return { day: 1, sunset: 0, night: 0, dawn: 0 };
  }

  function buildMarks(cue) {
    const tokens = cue.text.trim().split(/\s+/u);
    const exact = Array.isArray(cue.words) && cue.words.length === tokens.length;
    const span = Math.max(0.25, cue.end - cue.start);
    return tokens.map((word, i) => {
      const raw = exact ? cue.words[i] : cue.words?.[i];
      const start = Number.isFinite(raw?.start) ? raw.start : cue.start + span * (i / tokens.length);
      const nextS = exact && i + 1 < cue.words.length && Number.isFinite(cue.words[i + 1]?.start)
        ? cue.words[i + 1].start : cue.end;
      const end = Number.isFinite(raw?.end)
        ? Math.max(start + 0.06, raw.end)
        : Math.max(start + 0.06, exact ? nextS : cue.start + span * ((i + 1) / tokens.length));
      return { word: word.toLocaleUpperCase('vi-VN'), clean: cleanWord(word).toLocaleUpperCase('vi-VN'), start, end };
    });
  }

  // 2026-11-29: Khách hàng góp ý hiệu ứng lời còn đều/nhàm và luôn nằm giữa, muốn phóng to vài chữ đắt giá như bài Sóng Gió (không lặp chữ) và cho chữ di chuyển qua lại, lượn sóng linh hoạt; phân tích từng câu để cắt 2 chữ đầu/cuối có nghĩa làm hero phóng to, các chữ còn lại nhảy vào theo nhịp và tự đổi vị trí trái/phải/giữa.
  function analyzeCueHero(cue, marks) {
    const n = marks.length;
    if (n < 3) return null;
    const cleaned = marks.map(m => m.clean);

    // Special finale: "CỨ ĐI RỒI SẼ ĐẾN." -> "CỨ ĐI RỒI" small lead + GIANT "SẼ ĐẾN" centerpiece!
    if (cue.section === 'finale' || /CỨ ĐI RỒI SẼ ĐẾN/u.test(cue.text.toLocaleUpperCase('vi-VN'))) {
      return {
        mode: 'tail',
        finale: true,
        cutStart: n - 2,
        cutEnd: n,
        heroText: `${cleaned[n - 2]} ${cleaned[n - 1]}`,
        heroStart: marks[n - 2].start,
        heroEnd: marks[n - 1].end
      };
    }

    // Special sunset line: "NGẮM HOÀNG HÔN TRONG CHIỀU" -> keep natural reading order with giant "HOÀNG HÔN"
    if (cleaned[1] === 'HOÀNG' && cleaned[2] === 'HÔN') {
      return {
        mode: 'mid',
        cutStart: 1,
        cutEnd: 3,
        heroText: 'HOÀNG HÔN',
        heroStart: marks[1].start,
        heroEnd: marks[2].end
      };
    }

    const headPair = `${cleaned[0]} ${cleaned[1]}`;
    if (n >= 4 && HEAD_HERO_PAIRS.has(headPair)) {
      return {
        mode: 'head',
        cutStart: 0,
        cutEnd: 2,
        heroText: headPair,
        heroStart: marks[0].start,
        heroSecondStart: marks[1].start,
        heroEnd: marks[1].end
      };
    }

    const tailPair = `${cleaned[n - 2]} ${cleaned[n - 1]}`;
    if (n >= 4 && TAIL_HERO_PAIRS.has(tailPair)) {
      return {
        mode: 'tail',
        cutStart: n - 2,
        cutEnd: n,
        heroText: tailPair,
        heroStart: marks[n - 2].start,
        heroSecondStart: marks[n - 1].start,
        heroEnd: marks[n - 1].end
      };
    }

    return null;
  }

  // Pre-rendered crisp Vietnam flag (2:3 official proportion, #da251d crimson red + exact 5-pointed #ffcd00 gold star)
  // Sliced horizontally in real time with fabric-fold shading so it waves naturally in the ocean breeze!
  const vnFlagSprite = document.createElement('canvas');
  vnFlagSprite.width = 240;
  vnFlagSprite.height = 160;
  (() => {
    const fg = vnFlagSprite.getContext('2d');
    fg.fillStyle = '#da251d';
    fg.fillRect(0, 0, 240, 160);
    // Exact centered 5-pointed golden star
    fg.save();
    fg.translate(120, 80);
    fg.fillStyle = '#ffcd00';
    fg.beginPath();
    const outerR = 46;
    const innerR = outerR * 0.381966;
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? outerR : innerR;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) fg.moveTo(px, py);
      else fg.lineTo(px, py);
    }
    fg.closePath();
    fg.fill();
    fg.restore();
  })();

  // 2026-11-29: Khách hàng yêu cầu thêm lá cờ Việt Nam bay phấp phới bên cạnh chữ "SẼ ĐẾN" tượng trưng về đích; vẽ cán cờ mạ vàng và lá cờ đỏ sao vàng uốn lượn theo từng dải dọc kèm đổ bóng nếp vải gió biển, tự động soi bóng luôn xuống mặt nước.
  function drawWavingVietnamFlag(g, poleX, poleBottomY, flagW, flagH, t, enter, opacity) {
    if (opacity < 0.01 || enter < 0.01) return;
    const poleH = flagH * 1.92;
    const plant = easeOutBack(clamp(enter));
    const tilt = 0.08 + Math.sin(t * 2.2) * 0.014;

    g.save();
    g.translate(poleX, poleBottomY + (1 - plant) * 42);
    g.rotate(tilt);
    g.globalAlpha = opacity * clamp(enter * 1.4);

    // Metallic gold flagpole with finial ball at top
    const poleGrad = g.createLinearGradient(-3, -poleH, 3, -poleH);
    poleGrad.addColorStop(0, '#92400e');
    poleGrad.addColorStop(0.45, '#fef08a');
    poleGrad.addColorStop(1, '#d97706');
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.fillRect(-2, -poleH + 2, 7, poleH);
    g.fillStyle = poleGrad;
    g.beginPath();
    g.roundRect(-3, -poleH, 6, poleH, 3);
    g.fill();

    // Golden finial sphere at top of pole
    g.fillStyle = '#fde047';
    g.beginPath();
    g.arc(0, -poleH - 4, 6.5, 0, Math.PI * 2);
    g.fill();

    // Waving flag cloth sliced into 28 strips with traveling sine wave & realistic cloth fold light/shadow
    const slices = 28;
    const flagTopY = -poleH + 6;
    const unfurl = easeOutCubic(clamp(enter * 1.15));
    const curW = flagW * unfurl;
    const sw = vnFlagSprite.width / slices;
    const dw = curW / slices;

    for (let i = 0; i < slices; i++) {
      const u = i / slices; // 0 at flagpole -> 1 at flying tip
      const phase = u * 4.8 - t * 6.8;
      // Amplitude grows from 0 at flagpole to full flutter at free flying edge
      const waveY = Math.sin(phase) * (flagH * 0.14) * (u ** 0.85) +
        Math.cos(phase * 1.7 + 0.8) * (flagH * 0.035) * u;
      const slope = Math.cos(phase) * (u ** 0.75); // Used for fabric fold lighting!
      const dx = 3 + i * dw;
      const dy = flagTopY + waveY;

      g.drawImage(vnFlagSprite, i * sw, 0, sw + 0.5, vnFlagSprite.height, dx, dy, dw + 0.8, flagH);

      // Subtle fabric fold highlight on crest / shadow in trough
      if (slope > 0.05) {
        g.fillStyle = `rgba(255, 250, 220, ${slope * 0.22})`;
        g.fillRect(dx, dy, dw + 0.6, flagH);
      } else if (slope < -0.05) {
        g.fillStyle = `rgba(40, 0, 0, ${-slope * 0.26})`;
        g.fillRect(dx, dy, dw + 0.6, flagH);
      }
    }
    g.restore();
  }

  // Offscreen reusable crescent-moon sprite (crisp glowing moon with transparent cutout, never muddy!)
  const moonSprite = document.createElement('canvas');
  moonSprite.width = 120;
  moonSprite.height = 120;
  (() => {
    const mg = moonSprite.getContext('2d');
    mg.translate(60, 60);
    mg.rotate(-0.32); // Graceful tilted crescent
    mg.fillStyle = '#ecfeff';
    mg.beginPath();
    mg.arc(0, 0, 32, 0, Math.PI * 2);
    mg.fill();
    mg.globalCompositeOperation = 'destination-out';
    mg.beginPath();
    mg.arc(14, -7, 27, 0, Math.PI * 2);
    mg.fill();
    mg.globalCompositeOperation = 'source-over';
  })();

  // Compute exact left-to-right celestial arc for Sun (day/sunset/dawn) and Crescent Moon (night).
  // When Sun sets on the right horizon, Crescent Moon rises from the left horizon!
  function celestialArc(t) {
    // Sun intervals: [0..55.8], [107.5..135.8], [159.0..186.0 (sunrise)]
    // Moon intervals: [55.2..108.0], [135.2..159.5]
    const arcPoint = (u, W, horizonY, peakH) => {
      const p = clamp(u);
      const x = W * (0.11 + p * 0.78); // Left (11%) -> Right (89%)
      const elev = Math.sin(p * Math.PI); // 0 at rise/set horizon -> 1 at zenith
      const y = horizonY + 26 - elev * (horizonY - peakH);
      return { x, y, elev, p };
    };

    let sun = null;
    if (t >= 0 && t <= 56.0) {
      const u = 0.14 + (t / 55.8) * 0.86;
      sun = { u, rise: false };
    } else if (t >= 107.2 && t <= 136.0) {
      const u = (t - 107.2) / (136.0 - 107.2);
      sun = { u, rise: false };
    } else if (t >= 161.2) {
      // Final sunrise peeks smoothly from BEHIND the left green mountains right as "CỨ ĐI RỒI SẼ ĐẾN" begins!
      const u = 0.08 + clamp((t - 161.2) / 22.0) * 0.36;
      sun = { u, rise: true };
    }

    let moon = null;
    if (t >= 55.0 && t <= 108.2) {
      const u = (t - 55.0) / (108.2 - 55.0);
      moon = { u };
    } else if (t >= 135.0 && t <= 162.4) {
      const u = (t - 135.0) / (162.4 - 135.0);
      moon = { u };
    }

    return { sun, moon, arcPoint };
  }

  // 2026-11-29: Khách hàng phản hồi mặt trời và mặt trăng bị đè lên lớp núi; dùng đường viền đỉnh núi chính xác (coastalScene.ridge) khớp cùng hệ số zoom của drawBackground(t) để clip mặt trời, mặt trăng khuyết, sao và sao băng hoàn toàn phía SAU dãy núi đồi.
  function clipSkyAboveMountains(g, W, H, horizonY, t, data, bass) {
    const ridge = data?.coastalScene?.ridge;
    g.beginPath();
    if (Array.isArray(ridge) && ridge.length >= 4) {
      const bgZoom = data?.backgroundPulse?.enabled
        ? 1.02 + 0.004 * Math.sin(t * 0.14) + bass * (Number(data.backgroundPulse?.zoom) || 0)
        : 1.02 + 0.004 * Math.sin(t * 0.14);
      const mapX = nx => W / 2 + (nx * W - W / 2) * bgZoom;
      const mapY = ny => H / 2 + (ny * H - H / 2) * bgZoom;
      g.moveTo(0, 0);
      g.lineTo(W, 0);
      g.lineTo(W, Math.min(horizonY + 2, mapY(ridge[ridge.length - 1])));
      for (let i = ridge.length - 1; i >= 0; i--) {
        const nx = i / (ridge.length - 1);
        g.lineTo(mapX(nx), Math.min(horizonY + 2, mapY(ridge[i])));
      }
      g.lineTo(0, Math.min(horizonY + 2, mapY(ridge[0])));
      g.closePath();
    } else {
      g.rect(0, 0, W, horizonY + 2);
    }
    g.clip();
  }

  // 1. Atmospheric Day / Sunset / Starry Night / Dawn lighting & Left-to-Right Sun / Crescent Moon arcs
  // 2026-11-29: Khách hàng yêu cầu mặt trời chạy vòng cung từ trái qua phải rồi lặn xuống đường chân trời, sau đó mặt trăng khuyết mọc lên chạy từ trái qua phải và lặn đón bình minh; cắt clip trên đường đỉnh núi để mặt trời và trăng khuyết mọc/lặn phía sau dãy núi và mặt biển.
  function drawDayNightSky(g, W, H, horizonY, t, mood, audio, data) {
    const bass = audio.bass;
    const { sun, moon, arcPoint } = celestialArc(t);
    g.save();

    if (mood.night > 0.01) {
      const nGrad = g.createLinearGradient(0, 0, 0, H);
      nGrad.addColorStop(0, `rgba(5, 14, 34, ${0.85 * mood.night})`);
      nGrad.addColorStop(0.56, `rgba(9, 26, 52, ${0.75 * mood.night})`);
      nGrad.addColorStop(0.63, `rgba(6, 22, 46, ${0.78 * mood.night})`);
      nGrad.addColorStop(1, `rgba(3, 12, 28, ${0.86 * mood.night})`);
      g.fillStyle = nGrad;
      g.fillRect(0, 0, W, H);
    }

    if (mood.sunset > 0.01) {
      const sGrad = g.createLinearGradient(0, 0, 0, H);
      sGrad.addColorStop(0, `rgba(54, 22, 68, ${0.34 * mood.sunset})`);
      sGrad.addColorStop(0.45, `rgba(244, 110, 62, ${0.34 * mood.sunset})`);
      sGrad.addColorStop(0.62, `rgba(255, 168, 72, ${0.44 * mood.sunset})`);
      sGrad.addColorStop(1, `rgba(46, 22, 48, ${0.38 * mood.sunset})`);
      g.fillStyle = sGrad;
      g.fillRect(0, 0, W, H);
    }

    if (mood.dawn > 0.01) {
      const dGrad = g.createLinearGradient(0, 0, 0, H);
      dGrad.addColorStop(0, `rgba(28, 56, 104, ${0.22 * mood.dawn})`);
      dGrad.addColorStop(0.48, `rgba(251, 152, 108, ${0.30 * mood.dawn})`);
      dGrad.addColorStop(0.62, `rgba(254, 214, 128, ${0.38 * mood.dawn})`);
      dGrad.addColorStop(1, `rgba(16, 42, 68, ${0.22 * mood.dawn})`);
      g.fillStyle = dGrad;
      g.fillRect(0, 0, W, H);
    }

    // Traveling Sun (Left -> Peak -> Right -> Sets behind mountain ridge / into sea horizon!)
    if (sun) {
      const pt = arcPoint(sun.u, W, horizonY, H * 0.13);
      const sunAlpha = clamp(pt.elev * 4.5) * clamp(1 - mood.night * 0.92);
      if (sunAlpha > 0.01) {
        const warmness = clamp(1 - pt.elev * 1.15 + mood.sunset * 0.6 + mood.dawn * 0.45);
        // Clip sun strictly behind the exact mountain ridge silhouette!
        g.save();
        clipSkyAboveMountains(g, W, H, horizonY, t, data, bass);

        const halo = g.createRadialGradient(pt.x, pt.y, 12, pt.x, pt.y, 340 + bass * 45);
        halo.addColorStop(0, `rgba(255, 248, 214, ${0.72 * sunAlpha})`);
        halo.addColorStop(0.24, warmness > 0.45 ? `rgba(255, 156, 72, ${0.46 * sunAlpha})` : `rgba(255, 216, 134, ${0.34 * sunAlpha})`);
        halo.addColorStop(0.58, warmness > 0.45 ? `rgba(249, 115, 22, ${0.18 * sunAlpha})` : `rgba(255, 226, 166, ${0.10 * sunAlpha})`);
        halo.addColorStop(1, 'rgba(255, 160, 90, 0)');
        g.fillStyle = halo;
        g.fillRect(0, 0, W, horizonY + 4);

        // Glowing solar disc behind mountain peaks
        const discR = 26 + warmness * 12;
        const discGrad = g.createRadialGradient(pt.x, pt.y, 4, pt.x, pt.y, discR);
        discGrad.addColorStop(0, '#fffef5');
        discGrad.addColorStop(0.68, warmness > 0.45 ? '#ffb347' : '#ffe8a3');
        discGrad.addColorStop(1, warmness > 0.45 ? 'rgba(249, 115, 22, 0.7)' : 'rgba(255, 224, 140, 0.4)');
        g.fillStyle = discGrad;
        g.globalAlpha = sunAlpha * 0.94;
        g.beginPath();
        g.arc(pt.x, pt.y, discR, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // Subtle atmospheric rim-light bleed over horizon haze
        const rimGlow = g.createRadialGradient(pt.x, pt.y, 10, pt.x, pt.y, 240);
        rimGlow.addColorStop(0, `rgba(255, 210, 130, ${0.18 * sunAlpha * warmness})`);
        rimGlow.addColorStop(1, 'rgba(255, 160, 90, 0)');
        g.fillStyle = rimGlow;
        g.globalAlpha = 1;
        g.fillRect(0, 0, W, horizonY + 40);

        // Sunlight shimmer path gliding across ocean surface right underneath pt.x!
        const shimmerStrength = sunAlpha * (0.45 + 0.55 * warmness);
        for (let i = 0; i < 28; i++) {
          const u = i / 28;
          const h1 = unitHash(i * 31 + 11);
          const ry = horizonY + 8 + (u * u) * (H - horizonY - 22);
          const rw = (30 + u * 195) * (0.55 + 0.45 * h1) * (0.82 + 0.18 * Math.sin(t * 2.6 + i * 1.4));
          const rx = pt.x + (h1 - 0.5) * (18 + u * 95) + Math.sin(t * 2.0 + i * 0.9) * (8 + u * 18);
          const gBar = g.createLinearGradient(rx - rw / 2, ry, rx + rw / 2, ry);
          const col = warmness > 0.45 ? '255, 186, 102' : '255, 240, 178';
          const a = shimmerStrength * (1 - u * 0.65) * (0.28 + bass * 0.14) * (0.65 + 0.35 * Math.sin(t * 3.4 + i));
          gBar.addColorStop(0, `rgba(${col}, 0)`);
          gBar.addColorStop(0.5, `rgba(${col}, ${a})`);
          gBar.addColorStop(1, `rgba(${col}, 0)`);
          g.fillStyle = gBar;
          g.fillRect(rx - rw / 2, ry, rw, 1.8 + u * 3.4);
        }
      }
    }

    // Night Starry Sky + Shooting Star (clipped strictly above mountain ridge!)
    if (mood.night > 0.04) {
      const na = mood.night;
      g.save();
      clipSkyAboveMountains(g, W, H, horizonY, t, data, bass);
      for (const s of STARS) {
        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
        g.fillStyle = s.tint;
        g.globalAlpha = na * twinkle * 0.88;
        g.beginPath();
        g.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
        g.fill();
      }

      const cycle = (t * 0.14) % 1;
      if (cycle < 0.16) {
        const p = cycle / 0.16;
        const mx = W * (0.76 - p * 0.22);
        const my = H * (0.09 + p * 0.11);
        const tailGrad = g.createLinearGradient(mx, my, mx + 120, my - 56);
        tailGrad.addColorStop(0, `rgba(204, 251, 241, ${na * Math.sin(p * Math.PI) * 0.92})`);
        tailGrad.addColorStop(1, 'rgba(45, 212, 191, 0)');
        g.strokeStyle = tailGrad;
        g.lineWidth = 2.0;
        g.globalAlpha = 1;
        g.beginPath();
        g.moveTo(mx, my);
        g.lineTo(mx + 120, my - 56);
        g.stroke();
      }
      g.restore();
    }

    if (moon) {
      const mpt = arcPoint(moon.u, W, horizonY, H * 0.14);
      const mAlpha = clamp(mpt.elev * 4.5) * clamp(mood.night * 1.15 + 0.12);
      if (mAlpha > 0.01) {
        g.save();
        clipSkyAboveMountains(g, W, H, horizonY, t, data, bass);

        // Luminous jade-cyan moonlight halo around crescent moon (behind mountains!)
        const moonGlow = g.createRadialGradient(mpt.x, mpt.y, 12, mpt.x, mpt.y, 215 + bass * 30);
        moonGlow.addColorStop(0, `rgba(153, 246, 228, ${0.46 * mAlpha})`);
        moonGlow.addColorStop(0.35, `rgba(45, 212, 191, ${0.18 * mAlpha})`);
        moonGlow.addColorStop(1, 'rgba(20, 184, 166, 0)');
        g.fillStyle = moonGlow;
        g.globalAlpha = 1;
        g.fillRect(mpt.x - 240, mpt.y - 240, 480, 480);

        // Crisp glowing Crescent Moon sprite behind mountain ridge!
        g.globalAlpha = mAlpha * 0.96;
        g.drawImage(moonSprite, mpt.x - 60, mpt.y - 60);
        g.restore();

        // Jade-silver moonbeam shimmering across the ocean waves directly beneath mpt.x!
        for (let i = 0; i < 24; i++) {
          const u = i / 24;
          const h1 = unitHash(i * 43 + 17);
          const ry = horizonY + 10 + (u * u) * (H - horizonY - 26);
          const rw = (26 + u * 165) * (0.52 + 0.48 * h1) * (0.8 + 0.2 * Math.sin(t * 2.3 + i * 1.3));
          const rx = mpt.x + (h1 - 0.5) * (16 + u * 78) + Math.sin(t * 1.7 + i * 0.85) * (8 + u * 16);
          const a = mAlpha * (1 - u * 0.65) * (0.30 + bass * 0.14) * (0.65 + 0.35 * Math.sin(t * 3.1 + i));
          const gBar = g.createLinearGradient(rx - rw / 2, ry, rx + rw / 2, ry);
          gBar.addColorStop(0, 'rgba(45, 212, 191, 0)');
          gBar.addColorStop(0.5, `rgba(153, 246, 228, ${a})`);
          gBar.addColorStop(1, 'rgba(45, 212, 191, 0)');
          g.fillStyle = gBar;
          g.globalAlpha = 1;
          g.fillRect(rx - rw / 2, ry, rw, 1.8 + u * 3.0);
        }
      }
    }

    // Gentle readability gradient across mid-sky so warm orange daytime & jade nighttime text stay ultra-crisp
    const readGrad = g.createLinearGradient(0, 60, 0, horizonY);
    readGrad.addColorStop(0, `rgba(8, 22, 46, ${0.18 * mood.day + 0.12 * mood.dawn})`);
    readGrad.addColorStop(0.55, `rgba(8, 22, 46, ${0.22 * mood.day + 0.14 * mood.sunset + 0.16 * mood.dawn})`);
    readGrad.addColorStop(1, 'rgba(8, 22, 46, 0)');
    g.fillStyle = readGrad;
    g.globalAlpha = 1;
    g.fillRect(0, 0, W, horizonY);

    g.restore();
  }

  // 2. Beat-synced horizon soundwave ribbon + organic ocean waves (sóng xô)
  function drawHorizonAudioWave(g, W, horizonY, t, mood, audio, intensity) {
    const bass = audio.bass;
    const mid = audio.mid;
    const rgb = mood.night > 0.45 ? '125, 211, 252'
      : mood.sunset > 0.35 ? '255, 198, 128'
        : mood.dawn > 0.35 ? '254, 226, 138'
          : '236, 252, 255';

    g.save();
    for (let layer = 0; layer < 2; layer++) {
      const grad = g.createLinearGradient(120, horizonY, W - 120, horizonY);
      grad.addColorStop(0, `rgba(${rgb}, 0)`);
      grad.addColorStop(0.25, `rgba(${rgb}, ${(0.24 + bass * 0.32) * intensity})`);
      grad.addColorStop(0.50, `rgba(255, 255, 255, ${(0.34 + bass * 0.38) * intensity})`);
      grad.addColorStop(0.75, `rgba(${rgb}, ${(0.24 + bass * 0.32) * intensity})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);

      g.strokeStyle = grad;
      g.lineWidth = layer === 0 ? 2.2 : 1.2;
      g.beginPath();
      for (let x = 100; x <= W - 100; x += 18) {
        const u = (x - 100) / (W - 200);
        const env = Math.sin(u * Math.PI);
        const amp = (4 + bass * 22 + mid * 10) * env * (layer === 0 ? 1 : 0.65);
        const y = horizonY - 2 + Math.sin(u * Math.PI * (7 + layer * 4) - t * (4.4 + layer * 1.4)) * amp *
          Math.cos(u * Math.PI * 3 + t * 1.8);
        if (x === 100) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
    g.restore();
  }

  function drawOceanWaves(g, W, H, horizonY, t, mood, audio, layer) {
    const bass = audio.bass;
    const seaH = H - horizonY;
    const rgb = mood.night > 0.5 ? '186, 230, 253' : mood.sunset > 0.4 ? '255, 224, 178' : '240, 252, 255';

    g.save();
    g.beginPath();
    g.rect(0, horizonY, W, seaH);
    g.clip();

    if (layer === 'back') {
      const seam = g.createLinearGradient(0, horizonY - 3, 0, horizonY + 22);
      seam.addColorStop(0, mood.night > 0.5 ? 'rgba(186,230,253,0.26)' : 'rgba(255,244,214,0.34)');
      seam.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = seam;
      g.fillRect(0, horizonY, W, 22);

      const glints = 56;
      for (let i = 0; i < glints; i++) {
        const h1 = unitHash(i * 19 + 5);
        const h2 = unitHash(i * 37 + 13);
        const depth = (h1 + t * (0.024 + h2 * 0.014)) % 1;
        const persp = depth * depth;
        const y = horizonY + 8 + persp * (seaH - 22);
        const segW = (75 + persp * 260) * (0.55 + 0.45 * h2);
        const cx = ((h2 * 1.16 - 0.08) + Math.sin(t * 0.35 + i) * 0.015) * W;
        const alpha = Math.sin(depth * Math.PI) * (0.12 + 0.22 * persp + bass * 0.10) *
          (0.65 + 0.35 * Math.sin(t * 2.8 + i * 1.9));
        const gLine = g.createLinearGradient(cx - segW / 2, y, cx + segW / 2, y);
        gLine.addColorStop(0, `rgba(${rgb}, 0)`);
        gLine.addColorStop(0.5, `rgba(${rgb}, ${alpha})`);
        gLine.addColorStop(1, `rgba(${rgb}, 0)`);
        g.strokeStyle = gLine;
        g.lineWidth = 1.0 + persp * 2.0;
        g.beginPath();
        g.moveTo(cx - segW / 2, y);
        g.quadraticCurveTo(cx, y - (1.5 + persp * 4.5), cx + segW / 2, y);
        g.stroke();
      }
    } else {
      const waveCount = 5;
      for (let w = 0; w < waveCount; w++) {
        const life = ((t * 0.145 + w / waveCount) % 1);
        const persp = 0.20 + 0.80 * (life ** 1.55);
        const baseY = horizonY + seaH * (0.26 + 0.74 * (life ** 1.48));
        const swell = 5 + persp * (11 + bass * 8);
        const alpha = Math.sin(life * Math.PI) * (0.24 + 0.30 * persp + bass * 0.14);
        const spanStart = (unitHash(w * 29 + 7) * 0.18 - 0.04) * W;
        const spanEnd = W - (unitHash(w * 41 + 3) * 0.18 - 0.04) * W;

        const crestGrad = g.createLinearGradient(spanStart, baseY, spanEnd, baseY);
        crestGrad.addColorStop(0, `rgba(${rgb}, 0)`);
        crestGrad.addColorStop(0.22, `rgba(${rgb}, ${alpha * 0.85})`);
        crestGrad.addColorStop(0.50, `rgba(${rgb}, ${alpha})`);
        crestGrad.addColorStop(0.78, `rgba(${rgb}, ${alpha * 0.82})`);
        crestGrad.addColorStop(1, `rgba(${rgb}, 0)`);

        g.beginPath();
        for (let x = spanStart; x <= spanEnd; x += 26) {
          const wy = baseY + Math.sin(x * 0.0055 - t * 1.55 + w * 2.1) * swell +
            Math.cos(x * 0.012 + t * 1.15 + w) * (swell * 0.35);
          if (x === spanStart) g.moveTo(x, wy);
          else g.lineTo(x, wy);
        }
        g.strokeStyle = crestGrad;
        g.lineWidth = 1.4 + persp * 2.6;
        g.lineCap = 'round';
        g.stroke();

        g.lineTo(spanEnd, baseY + 34 * persp);
        g.lineTo(spanStart, baseY + 34 * persp);
        g.closePath();
        const foamGrad = g.createLinearGradient(0, baseY - swell, 0, baseY + 32 * persp);
        foamGrad.addColorStop(0, `rgba(${rgb}, ${alpha * 0.36})`);
        foamGrad.addColorStop(0.55, `rgba(${rgb}, ${alpha * 0.10})`);
        foamGrad.addColorStop(1, `rgba(${rgb}, 0)`);
        g.fillStyle = foamGrad;
        g.fill();
      }
    }
    g.restore();
  }

  // 3. Wind currents (gió thổi) + floating cỏ lau seeds & night fireflies
  function drawWindAndSeeds(g, W, H, horizonY, t, mood, audio) {
    const bass = audio.bass;
    g.save();
    const ribbonCount = 5;
    g.lineCap = 'round';
    for (let r = 0; r < ribbonCount; r++) {
      const cycle = (t * (0.15 + r * 0.025) + r * 0.23) % 1;
      const startX = -320 + cycle * (W + 640);
      const len = 360 + (r % 3) * 140;
      const baseY = horizonY * (0.18 + r * 0.16) + Math.sin(t * 0.75 + r * 1.9) * 26;
      const alpha = Math.sin(cycle * Math.PI) * (0.15 + bass * 0.10);

      const grad = g.createLinearGradient(startX, baseY, startX + len, baseY);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.5, mood.sunset > 0.4 ? '#ffe4ba' : mood.night > 0.5 ? '#bae6fd' : '#ffffff');
      grad.addColorStop(1, 'rgba(255,255,255,0)');

      g.strokeStyle = grad;
      g.globalAlpha = alpha;
      g.lineWidth = 1.2 + (r % 2) * 0.9;
      g.beginPath();
      for (let s = 0; s <= 12; s++) {
        const u = s / 12;
        const px = startX + u * len;
        const py = baseY + Math.sin(u * Math.PI * 2 - t * 2.3 + r) * (15 + bass * 8) - u * 18;
        if (s === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.stroke();
    }

    const count = 30;
    for (let i = 0; i < count; i++) {
      const h1 = unitHash(i * 23 + 9);
      const h2 = unitHash(i * 47 + 15);
      const speed = 0.048 + h1 * 0.058;
      const p = (t * speed + h2) % 1;
      const x = (-0.06 + p * 1.12) * W;
      const y = (0.12 + h1 * 0.62) * H + Math.sin(t * (1.5 + h2 * 1.6) + i) * 24 - p * 42;
      const alpha = Math.sin(p * Math.PI) * (0.38 + 0.34 * h2 + bass * 0.16);
      const rad = 1.4 + h2 * 2.1;

      if (mood.night > 0.45 && i % 2 === 0) {
        const pulse = 0.5 + 0.5 * Math.sin(t * (3.2 + h1 * 2.4) + i);
        g.fillStyle = '#fde047';
        g.globalAlpha = alpha * mood.night * pulse * 0.36;
        g.beginPath();
        g.arc(x, y, rad * 3.5, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#fef9c3';
        g.globalAlpha = alpha * mood.night * (0.55 + 0.45 * pulse);
        g.beginPath();
        g.arc(x, y, rad * 1.1, 0, Math.PI * 2);
        g.fill();
      } else {
        g.strokeStyle = mood.sunset > 0.4 ? '#ffedd5' : '#ffffff';
        g.fillStyle = mood.sunset > 0.4 ? '#fff7ed' : '#ffffff';
        g.globalAlpha = alpha * 0.74;
        g.lineWidth = 1.0;
        g.beginPath();
        g.moveTo(x - 5, y + 1);
        g.lineTo(x + 4, y - 2);
        g.stroke();
        g.beginPath();
        g.arc(x + 4, y - 2, rad * 0.85, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();
  }

  // 4. Mirror lyricBuf directly onto the ocean surface with wave ripples (mirrors left, right, or center accurately!)
  function drawWaterReflection(g, sourceCanvas, srcYTop, srcHeight, horizonY, H, t, mood, bass, opacity) {
    if (opacity < 0.01) return;
    const W = sourceCanvas.width;
    const reflTop = horizonY + 10;
    const scaleY = 0.70;
    const destHeight = Math.min(H - reflTop - 6, Math.round(srcHeight * scaleY));
    if (destHeight <= 6) return;

    g.save();
    g.beginPath();
    g.rect(0, horizonY + 2, W, H - horizonY - 2);
    g.clip();

    const sliceH = 3;
    const baseReflAlpha = (mood.night > 0.45 ? 0.60 : mood.sunset > 0.35 ? 0.56 : 0.48) * (0.9 + bass * 0.24);

    for (let dy = 0; dy < destHeight; dy += sliceH) {
      const u = dy / destHeight;
      const sy = Math.max(0, Math.min(sourceCanvas.height - sliceH, srcYTop + srcHeight - (dy / scaleY) - sliceH));
      const sh = Math.min(sliceH / scaleY, sourceCanvas.height - sy);
      if (sh <= 0.2) continue;

      const waveAmp = (2.8 + u * 18.0) * (1 + bass * 0.34);
      const shiftX = Math.sin(dy * 0.135 - t * 4.5) * waveAmp +
        Math.cos(dy * 0.068 + t * 2.6) * (waveAmp * 0.50);
      const stretchX = 1 + u * 0.05;
      const drawW = W * stretchX;
      const drawX = (W - drawW) / 2 + shiftX;

      const shimmer = 0.72 + 0.28 * Math.sin(dy * 0.24 - t * 5.8);
      const fade = (1 - u * 0.80) * (u < 0.04 ? u / 0.04 : 1);
      g.globalAlpha = opacity * baseReflAlpha * fade * shimmer;
      g.drawImage(sourceCanvas, 0, sy, W, sh, drawX, reflTop + dy, drawW, sliceH + 0.6);
    }
    g.restore();
  }

  // 2026-11-29: Khách hàng yêu cầu đảo màu chữ (ban ngày cam ấm, ban đêm xanh ngọc), hiệu ứng riêng cho "NHÂN LÊN" (nhỏ → to dần + nhân bản), "XA GẦN" (chữ X   A tách xa nhau, khi GẦN xuất hiện sẽ đẩy chữ XA khít lại về đúng chỗ) và "PHÍA TRƯỚC" (mũi tên phát sáng chạy ngang giữa chữ).
  function paintGiantHero(g, text, cx, cy, maxW, maxFont, mood, bass, progress, opacity, align = 'center', special = null, extra = null) {
    if (opacity < 0.01) return;
    const isMultiply = special === 'multiply';
    const isXaGan = special === 'xa-gan';
    const isForwardArrow = special === 'forward-arrow';
    const isVietnamFlag = special === 'vietnam-flag';

    let scale;
    if (isMultiply) {
      const grow = easeOutCubic(clamp(progress / 0.72));
      scale = (0.28 + 0.88 * (grow ** 0.85)) * (1 + bass * 0.04);
    } else {
      const punch = easeOutBack(clamp(progress / 0.28));
      scale = (0.86 + 0.14 * punch) * (1 + bass * 0.028);
    }

    // Day / Sunset / Dawn => Vivid Warm Orange-Amber (pops on blue sky!)
    // Night => Radiant Jade / Emerald-Turquoise (pops on dark indigo sky!)
    const isNight = mood.night > 0.45;
    const colorA = isNight ? '#a7f3d0' : '#ffcf70';
    const colorB = isNight ? '#14b8a6' : '#f97316';
    const strokeCol = isNight ? '#5eead4' : '#ff9838';

    g.save();
    g.font = `700 ${maxFont}px ${FONT_MAIN}`;
    const rawW = Math.max(1, g.measureText(text).width);
    const fontSize = Math.max(115, Math.round(maxFont * Math.min(1, maxW / rawW)));

    g.font = `700 ${fontSize}px ${FONT_MAIN}`;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.lineJoin = 'round';

    const drawRichGlyph = (str, gx, gy, a = opacity, textAlignMode = align) => {
      g.save();
      g.textAlign = textAlignMode;
      // Deep contrast shadow
      g.fillStyle = isNight ? 'rgba(4, 24, 34, 0.72)' : 'rgba(38, 16, 6, 0.68)';
      g.globalAlpha = a * 0.78;
      g.fillText(str, gx, gy + 8);
      // Rich luminous gradient fill
      const grad = g.createLinearGradient(0, gy - fontSize * 0.52, 0, gy + fontSize * 0.52);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.32, colorA);
      grad.addColorStop(0.92, colorB);
      grad.addColorStop(1, isNight ? 'rgba(6, 182, 212, 0.55)' : 'rgba(234, 88, 12, 0.62)');
      g.fillStyle = grad;
      g.globalAlpha = a * (isNight ? 0.68 : 0.76) * (0.92 + bass * 0.16);
      g.fillText(str, gx, gy);
      // Crisp bright editorial contour
      g.lineWidth = 3.2;
      g.strokeStyle = strokeCol;
      g.globalAlpha = a * 0.94;
      g.strokeText(str, gx, gy);
      // Inner bright highlight rim
      g.lineWidth = 1.2;
      g.strokeStyle = '#ffffff';
      g.globalAlpha = a * 0.58;
      g.strokeText(str, gx, gy - 1);
      g.restore();
    };

    // Special 1: "XA GẦN" — X and A start far apart ("X   A"); when GẦN enters from right, it pushes X & A back together!
    if (isXaGan) {
      const tNow = extra?.t ?? 0;
      const ganStart = extra?.secondStart ?? 0;
      const ganElapsed = tNow - (ganStart - 0.08);
      const ganIn = easeOutCubic(clamp(ganElapsed / 0.24));
      // Push compression snaps smoothly with slight elastic recoil when GẦN collides with A!
      const pushDone = easeOutBack(clamp((ganElapsed - 0.04) / 0.30));
      const openFactor = 1 - clamp(pushDone); // 1 = far apart ("X    A"), 0 = pushed together ("XA GẦN")

      const wX = g.measureText('X').width;
      const wA = g.measureText('A').width;
      const wSp = g.measureText(' ').width;
      const wGan = g.measureText('GẦN').width;
      const finalTotal = wX + wA + wSp + wGan;

      // Final resting center positions relative to 0 (centered on cx)
      const finalX = -finalTotal / 2 + wX / 2;
      const finalA = -finalTotal / 2 + wX + wA / 2;
      const finalGan = -finalTotal / 2 + wX + wA + wSp + wGan / 2;

      // While open (before GẦN pushes): X sits way left, A sits far right of X ("X     A")
      const spreadDist = fontSize * 0.68;
      const posX = finalX - openFactor * (spreadDist * 0.85);
      const posA = finalA + openFactor * (spreadDist * 0.55);
      const posGan = finalGan + (1 - ganIn) * (fontSize * 1.15);

      g.translate(cx, cy);
      g.scale(scale, scale);

      // Subtle connecting distance dash between X and A while they are far apart, collapsing as GẦN pushes!
      if (openFactor > 0.08) {
        const dashLeft = posX + wX * 0.55;
        const dashRight = posA - wA * 0.55;
        if (dashRight > dashLeft + 10) {
          g.save();
          g.strokeStyle = strokeCol;
          g.lineWidth = 2.4;
          g.setLineDash([8, 8]);
          g.globalAlpha = opacity * openFactor * 0.65;
          g.beginPath();
          g.moveTo(dashLeft, 0);
          g.lineTo(dashRight, 0);
          g.stroke();
          g.restore();
        }
      }

      drawRichGlyph('X', posX, 0, opacity, 'center');
      drawRichGlyph('A', posA, 0, opacity, 'center');
      if (ganIn > 0.01) {
        drawRichGlyph('GẦN', posGan, 0, opacity * ganIn, 'center');
      }
      g.restore();
      return;
    }

    // Expanding multiplication ghost echoes ("NHÂN LÊN" x2, x3!)
    if (isMultiply && progress > 0.12) {
      for (let m = 1; m <= 2; m++) {
        const echoScale = scale * (1 + m * 0.16 * clamp(progress * 1.4));
        const echoAlpha = opacity * (0.24 / m) * (1 - clamp(progress * 0.55));
        if (echoAlpha < 0.01) continue;
        g.save();
        g.translate(cx, cy - m * 12 * progress);
        g.scale(echoScale, echoScale);
        g.strokeStyle = strokeCol;
        g.lineWidth = 2.4;
        g.globalAlpha = echoAlpha;
        g.strokeText(text, 0, 0);
        g.restore();
      }
    }

    g.translate(cx, cy);
    g.scale(scale, scale);
    drawRichGlyph(text, 0, 0, opacity, align);

    // Special 3: "SẼ ĐẾN" — waving Vietnam flag planted proudly at the right finish line!
    if (isVietnamFlag) {
      const measuredW = g.measureText(text).width;
      const flagEnter = clamp(progress / 0.34);
      const poleX = measuredW * 0.50 + 26;
      const poleBottomY = fontSize * 0.42;
      const flagW = Math.min(188, fontSize * 0.78);
      const flagH = Math.round(flagW * 2 / 3);
      drawWavingVietnamFlag(g, poleX, poleBottomY, flagW, flagH, extra?.t ?? 0, flagEnter, opacity);
    }

    // Special 2: "PHÍA TRƯỚC" — sleek luminous vector arrow shooting horizontally straight across the word!
    if (isForwardArrow) {
      const measuredW = g.measureText(text).width;
      const arrowProg = easeOutCubic(clamp((progress - 0.06) / 0.42));
      if (arrowProg > 0.02) {
        const startX = -measuredW * 0.54;
        const endX = measuredW * 0.58;
        const curTipX = lerp(startX, endX, arrowProg);
        const ay = 2; // Right across horizontal midline of PHÍA TRƯỚC!
        const headLen = Math.max(24, fontSize * 0.16);
        const headHalfH = Math.max(15, fontSize * 0.105);

        g.save();
        g.lineCap = 'round';
        g.lineJoin = 'round';

        // Dark contrast backing under arrow so it cuts crisply across the bright letter strokes
        g.strokeStyle = isNight ? 'rgba(4, 20, 32, 0.78)' : 'rgba(36, 14, 4, 0.72)';
        g.lineWidth = 10.5;
        g.globalAlpha = opacity * 0.78;
        g.beginPath();
        g.moveTo(startX, ay);
        g.lineTo(curTipX - 4, ay);
        g.stroke();

        // Luminous gradient arrow shaft shooting left -> right
        const shaftGrad = g.createLinearGradient(startX, ay, curTipX, ay);
        shaftGrad.addColorStop(0, 'rgba(255, 255, 255, 0.15)');
        shaftGrad.addColorStop(0.45, strokeCol);
        shaftGrad.addColorStop(1, '#ffffff');
        g.strokeStyle = shaftGrad;
        g.lineWidth = 5.2;
        g.globalAlpha = opacity * 0.96;
        g.beginPath();
        g.moveTo(startX, ay);
        g.lineTo(curTipX - 4, ay);
        g.stroke();

        // Crisp glowing dart arrowhead pointing right!
        g.fillStyle = '#ffffff';
        g.strokeStyle = strokeCol;
        g.lineWidth = 2.6;
        g.globalAlpha = opacity * clamp(arrowProg * 2.2);
        g.beginPath();
        g.moveTo(curTipX + headLen * 0.45, ay);
        g.lineTo(curTipX - headLen * 0.65, ay - headHalfH);
        g.lineTo(curTipX - headLen * 0.25, ay);
        g.lineTo(curTipX - headLen * 0.65, ay + headHalfH);
        g.closePath();
        g.fill();
        g.stroke();

        // Subtle forward speed-chevron echo right in front of arrowhead
        if (arrowProg > 0.55) {
          const chevronX = curTipX + headLen * 0.85 + Math.sin(progress * 10) * 4;
          g.strokeStyle = strokeCol;
          g.lineWidth = 3.0;
          g.globalAlpha = opacity * (arrowProg - 0.55) * 1.4;
          g.beginPath();
          g.moveTo(chevronX - 12, ay - headHalfH * 0.68);
          g.lineTo(chevronX, ay);
          g.lineTo(chevronX - 12, ay + headHalfH * 0.68);
          g.stroke();
        }
        g.restore();
      }
    }

    g.restore();
  }

  // Opening title (0 - firstStart) & Interlude gentle title card (84.5 - 110.5)
  function drawIntro(g, W, H, horizonY, t, firstStart, data, mood, audio) {
    const enter = easeOutCubic(clamp((t - 0.6) / 1.4));
    const exit = 1 - ease(clamp((t - (firstStart - 1.6)) / 1.3));
    const alpha = enter * exit;
    if (alpha < 0.008) return;

    const title = String(data.songTitle || 'CỨ ĐI RỒI SẼ ĐẾN').toLocaleUpperCase('vi-VN');
    const artist = String(data.artist || 'TD MUSIC R&B · VER HOT TIKTOK').toLocaleUpperCase('vi-VN');
    const floatY = Math.sin(t * 1.35) * 6;

    lyricCtx.clearRect(0, 0, lyricBuf.width, lyricBuf.height);
    lyricCtx.save();
    lyricCtx.textAlign = 'center';
    lyricCtx.textBaseline = 'middle';

    lyricCtx.font = `600 18px ${FONT_SUB}`;
    const tag = `✦   ${artist.split('').join(' ')}   ✦`;
    lyricCtx.fillStyle = mood.night > 0.5 ? '#bae6fd' : '#fff4d6';
    lyricCtx.globalAlpha = 0.88;
    lyricCtx.fillText(tag, W / 2, 152);

    paintGiantHero(lyricCtx, title, W / 2, 315, W * 0.82, 168, mood, audio.bass, clamp((t - 0.5) / 1.8), 1, 'center');

    lyricCtx.font = `500 22px ${FONT_SUB}`;
    lyricCtx.fillStyle = 'rgba(7, 18, 38, 0.55)';
    lyricCtx.globalAlpha = 0.75;
    lyricCtx.fillText('Trên một chiếc xe máy, có em ngồi đằng sau...', W / 2, 434);
    lyricCtx.fillStyle = mood.night > 0.5 ? '#e0f2fe' : '#fff8e1';
    lyricCtx.globalAlpha = 0.94;
    lyricCtx.fillText('Trên một chiếc xe máy, có em ngồi đằng sau...', W / 2, 432);
    lyricCtx.restore();

    const skyTopY = horizonY - 495 + floatY;
    g.save();
    g.globalAlpha = alpha;
    g.drawImage(lyricBuf, 0, skyTopY);
    g.restore();

    drawWaterReflection(g, lyricBuf, 155, 315, horizonY, H, t, mood, audio.bass, alpha * 0.94);
  }

  // 2026-11-29: Khách hàng phản hồi 1 số đoạn chưa chạy hết chữ đã biến mất; trước đó exitStart bắt đầu quá sớm (tới 0.42s trước cue.end) làm chữ cuối đang nhảy vào đã bị dissolve mất, nay khóa exitStart luôn sau khi từ cuối cùng đã hiện trọn vẹn (ít nhất lastWord.start + 0.16s và sát cue.end) để 100% chữ chạy đủ rồi mới tan gió.
  function drawLyricCue(g, W, H, horizonY, cue, next, idx, t, data, mood, audio) {
    const marks = buildMarks(cue);
    const span = Math.max(0.3, cue.end - cue.start);
    const gapNext = next ? Math.max(0, next.start - cue.end) : 1.4;
    const tailPad = Math.min(0.38, Math.max(0.14, gapNext * 0.72));
    const exitEnd = Math.min(cue.end + tailPad, next ? next.start - 0.01 : Infinity);
    if (t >= exitEnd) return;

    const lastWord = marks[marks.length - 1];
    const minExitAfterLast = (lastWord ? lastWord.start + Math.min(0.18, (cue.end - lastWord.start) * 0.55) : cue.end - 0.14);
    const exitStart = Math.min(exitEnd - 0.12, Math.max(minExitAfterLast, exitEnd - 0.24));
    const wind = clamp((t - exitStart) / Math.max(0.10, exitEnd - exitStart));
    const enter = easeOutCubic(clamp((t - cue.start) / Math.min(0.18, span * 0.16)));
    if (enter < 0.008) return;

    const hero = analyzeCueHero(cue, marks);
    const isChorus = cue.section === 'chorus' || cue.section === 'finale';
    const isFinale = Boolean(hero?.finale);
    const bass = audio.bass;

    // Dynamic stage alignment: swing left <-> right <-> center across cues; ALWAYS center FINALE and "NHÂN LÊN"!
    let stageSide = 0; // -1 = left, 1 = right, 0 = center
    if (isFinale || hero?.heroText === 'NHÂN LÊN') {
      stageSide = 0;
    } else if (cue.section === 'chorus') {
      const pattern = [-1, 1, 0, -1, 1, -1, 1, 0];
      stageSide = pattern[idx % pattern.length];
    } else {
      stageSide = idx % 2 === 0 ? -1 : 1;
    }

    // Day => Warm Sunset Orange glow; Night => Radiant Jade Turquoise glow!
    const activeGlow = mood.night > 0.45 ? '#5eead4' : '#ff9f43';
    const settledColor = mood.night > 0.45 ? '#ccfbf1' : '#fff7ed';

    // Strip the giant hero words from small foreground marks so words are NEVER duplicated!
    let smallMarks = marks;
    if (hero) {
      if (hero.mode === 'head') smallMarks = marks.slice(hero.cutEnd);
      else if (hero.mode === 'tail') smallMarks = marks.slice(0, hero.cutStart);
      else if (hero.mode === 'mid') smallMarks = [...marks.slice(0, hero.cutStart), ...marks.slice(hero.cutEnd)];
    }

    lyricCtx.clearRect(0, 0, lyricBuf.width, lyricBuf.height);

    // Compute lateral X anchor & gentle wave-ride motion across the sky!
    const sweepDir = stageSide === 0 ? 1 : stageSide;
    const enterSlideX = stageSide * 48 * (1 - enter);
    const exitDriftX = sweepDir * (wind ** 1.45) * 145;
    const waveFloatY = Math.sin(t * 2.1 + idx * 1.3) * 7;

    // Anchor X zones: left ~ 500, right ~ 1100, center = 800
    const heroAnchorX = (stageSide < 0 ? 500 : stageSide > 0 ? 1100 : W / 2) + enterSlideX * 0.6 + exitDriftX * 0.7;
    const smallAnchorX = (stageSide < 0 ? 540 : stageSide > 0 ? 1060 : W / 2) + enterSlideX + exitDriftX;

    // 1. Draw GIANT hero phrase (natural top-to-bottom reading order: HEAD hero on top, TAIL hero below lead!)
    let heroShown = false;
    if (hero) {
      const heroSpecial = hero.heroText === 'NHÂN LÊN' ? 'multiply'
        : hero.heroText === 'XA GẦN' ? 'xa-gan'
          : hero.heroText === 'PHÍA TRƯỚC' ? 'forward-arrow'
            : (isFinale || hero.heroText === 'SẼ ĐẾN') ? 'vietnam-flag'
              : null;
      const heroLead = heroSpecial === 'xa-gan' ? 0.30 : hero.mode === 'head' ? 0.04 : 0.14;
      const hElapsed = t - (hero.heroStart - heroLead);
      if (hElapsed > 0) {
        heroShown = true;
        const hDur = Math.max(0.32, exitEnd - (hero.heroStart - heroLead));
        const hProg = clamp(hElapsed / hDur);
        const hEnter = easeOutCubic(clamp(hElapsed / (heroSpecial === 'multiply' ? 0.16 : 0.22)));
        const hExit = 1 - ease(clamp((wind - 0.12) / 0.88));
        const heroMaxW = isFinale ? 1120 : stageSide === 0 ? 1040 : 860;
        const heroMaxFont = isFinale ? 260 : isChorus ? 232 : 206;
        // HEAD hero sits high (264), TAIL hero sits cleanly below small lead words (384) with generous clearance for tall Vietnamese diacritics!
        const heroY = isFinale ? 380 : hero.mode === 'head' ? 264 : hero.mode === 'mid' ? 302 : 384;
        // Keep forward-arrow arrowhead cleanly inside right screen margin!
        const safeHeroX = heroSpecial === 'forward-arrow' ? Math.min(heroAnchorX, W - 560) : heroAnchorX;
        paintGiantHero(lyricCtx, hero.heroText, safeHeroX, heroY + waveFloatY * 0.5, heroMaxW, heroMaxFont, mood, bass, hProg, hEnter * hExit, 'center', heroSpecial, { t, secondStart: hero.heroSecondStart });
      }
    }

    // 2. Draw remaining small words JUMPING IN kinetically & riding an organic ocean sine wave!
    if (smallMarks.length) {
      const baseSize = Number(data.fontSize) || 64;
      const reqSize = isFinale ? 60 : hero ? Math.min(64, baseSize * 0.98) : Math.min(76, baseSize * 1.15);
      const maxW = stageSide === 0 ? W * 0.76 : 740;

      // For MID hero ("NGẮM" / GIANT "HOÀNG HÔN" / "TRONG CHIỀU"), split cleanly into top lead + bottom tail so reading order is 100% natural!
      const smallGroups = hero?.mode === 'mid'
        ? [
          { items: marks.slice(0, hero.cutStart), y: 158 },
          { items: marks.slice(hero.cutEnd), y: 446 }
        ].filter(grp => grp.items.length)
        : [{
          items: smallMarks,
          y: isFinale
            ? 150
            : hero
              ? (hero.mode === 'head' ? 430 : 168)
              : (stageSide < 0 ? 355 : stageSide > 0 ? 375 : 345)
        }];

      for (const grp of smallGroups) {
        const gMarks = grp.items;
        const smallY = grp.y;
        lyricCtx.save();
        lyricCtx.font = `700 ${reqSize}px ${FONT_MAIN}`;
        const spW = lyricCtx.measureText(' ').width * 1.06;
        const rawW = gMarks.reduce((s, m) => s + lyricCtx.measureText(m.word).width, 0) +
          Math.max(0, gMarks.length - 1) * spW;
        const size = rawW > maxW ? Math.round(reqSize * (maxW / rawW)) : reqSize;
        lyricCtx.font = `700 ${size}px ${FONT_MAIN}`;
        const fSp = lyricCtx.measureText(' ').width * 1.06;

        let curX = 0;
        const laid = gMarks.map(m => {
          const w = lyricCtx.measureText(m.word).width;
          const item = { ...m, x: curX, width: w };
          curX += w + fSp;
          return item;
        });
        const totalW = Math.max(1, curX - fSp);
        const clampedCenter = clamp((smallAnchorX - totalW / 2 - 72) / Math.max(1, W - totalW - 144)) * (W - totalW - 144) + 72 + totalW / 2;

        // Subtle glowing wave-progress accent line beneath small phrase
        if (wind < 0.75) {
          const prog = clamp((t - gMarks[0].start) / Math.max(0.2, gMarks[gMarks.length - 1].end - gMarks[0].start));
          const uW = totalW * Math.max(0.14, prog);
          const uY = smallY + size * 0.62 + waveFloatY;
          const uGrad = lyricCtx.createLinearGradient(clampedCenter - uW / 2, uY, clampedCenter + uW / 2, uY);
          uGrad.addColorStop(0, 'rgba(255,255,255,0)');
          uGrad.addColorStop(0.5, activeGlow);
          uGrad.addColorStop(1, 'rgba(255,255,255,0)');
          lyricCtx.strokeStyle = uGrad;
          lyricCtx.lineWidth = isChorus ? 2.6 : 2.0;
          lyricCtx.globalAlpha = enter * (1 - wind * 1.3) * 0.76;
          lyricCtx.beginPath();
          lyricCtx.moveTo(clampedCenter - uW / 2, uY);
          lyricCtx.lineTo(clampedCenter + uW / 2, uY);
          lyricCtx.stroke();
        }

        lyricCtx.textAlign = 'center';
        lyricCtx.textBaseline = 'middle';

        for (let i = 0; i < laid.length; i++) {
          const w = laid[i];
          const u = laid.length > 1 ? i / (laid.length - 1) : 0.5;
          const dissolveOrder = sweepDir > 0 ? u : (1 - u);
          const dissolve = wind > 0 ? ease((wind - (0.04 + dissolveOrder * 0.48)) / 0.36) : 0;
          if (dissolve >= 0.995) continue;

          const wDur = Math.max(0.08, w.end - w.start);
          const isActive = t >= w.start && t <= w.end + 0.08;
          const activeBell = isActive ? Math.sin(clamp((t - w.start) / (wDur + 0.08)) * Math.PI) : 0;

          const lead = 0.14;
          const jump = easeOutBack(clamp((t - (w.start - lead)) / 0.20));
          const vis = hero
            ? easeOutCubic(clamp((t - (w.start - lead)) / 0.11))
            : (t < w.start ? 0.36 + 0.50 * ease(clamp((t - (w.start - 0.26)) / 0.26)) : 1.0);
          const wAlpha = enter * vis * (1 - dissolve);
          if (wAlpha < 0.01) continue;

          const waveSwayY = Math.sin(t * 3.4 - i * 0.75 + idx) * (hero ? 4.5 : 9.5);
          const jumpLiftY = (hero ? (1 - jump) * 28 : (1 - clamp(jump)) * 14) - activeBell * (isChorus ? 7 : 5);
          const exitLiftY = -dissolve * 24;
          const wx = clampedCenter + w.x - totalW / 2 + w.width / 2 + sweepDir * dissolve * dissolve * 70;
          const wy = smallY + waveFloatY + waveSwayY + jumpLiftY + exitLiftY;
          const scale = (hero ? 0.85 + 0.15 * jump : 1.0) + activeBell * (isChorus ? 0.085 : 0.06) + bass * 0.018;

          lyricCtx.save();
          lyricCtx.translate(wx, wy);
          lyricCtx.scale(scale, scale);

          lyricCtx.fillStyle = 'rgba(6, 16, 36, 0.84)';
          lyricCtx.globalAlpha = wAlpha * 0.88;
          lyricCtx.fillText(w.word, 0, 4);

          if (activeBell > 0.04) {
            lyricCtx.strokeStyle = activeGlow;
            lyricCtx.lineWidth = isChorus ? 7 : 5;
            lyricCtx.lineJoin = 'round';
            lyricCtx.globalAlpha = wAlpha * activeBell * 0.30;
            lyricCtx.strokeText(w.word, 0, 0);
          }

          lyricCtx.fillStyle = isActive ? '#ffffff' : settledColor;
          lyricCtx.globalAlpha = wAlpha;
          lyricCtx.fillText(w.word, 0, 0);
          lyricCtx.restore();
        }
        lyricCtx.restore();
      }
    }

    // Paint sky lyric composition above horizon
    const skyTopY = horizonY - 506;
    g.save();
    g.drawImage(lyricBuf, 0, skyTopY);
    g.restore();

    // Mirror BOTH giant hero words AND jumping small words onto the shimmering ocean surface right below!
    const srcTop = heroShown || isFinale ? 140 : 250;
    const srcH = Math.min(lyricBuf.height - srcTop, 365);
    drawWaterReflection(g, lyricBuf, srcTop, srcH, horizonY, H, t, mood, bass, 1);
  }

  // 2026-11-29: Khách hàng yêu cầu các đoạn dạo nhạc không lời (Intro, Giang tấu, Outro) có những chiếc thuyền buồm bơi qua và cá heo nhảy lên khỏi mặt biển; vẽ dáng thuyền buồm uyển chuyển (có đèn lồng vàng soi bóng nước ban đêm, vệt sóng rẽ nước) và cá heo nhảy theo quỹ đạo parabol xoay theo tiếp tuyến kèm tia nước bắn và vòng sóng loang.
  function drawSailboat(g, x, waterY, scale, dir, t, mood, alpha, seed) {
    if (alpha < 0.01) return;
    const isNight = mood.night > 0.45;
    const rock = Math.sin(t * (1.7 + seed * 0.4) + seed * 5) * 0.045;
    const bob = Math.cos(t * (1.5 + seed * 0.3) + seed * 3) * 2.2 * scale;
    const hullColor = isNight ? '#0a1c30' : mood.sunset > 0.4 ? '#3b2030' : '#1b354b';
    const sailLight = isNight ? '#82d7d0' : mood.sunset > 0.35 ? '#ffd6a5' : mood.dawn > 0.35 ? '#fff1c1' : '#f8fafc';
    const sailShade = isNight ? '#2a5f6b' : mood.sunset > 0.35 ? '#d47c6a' : '#a9cce3';

    g.save();
    g.translate(x, waterY + bob);

    // 1. Soft rippling reflection of boat & sail on the water beneath
    g.save();
    g.scale(dir * scale, -scale * 0.58);
    g.rotate(rock * 0.7);
    g.globalAlpha = alpha * (isNight ? 0.34 : 0.28);
    g.fillStyle = sailShade;
    g.beginPath();
    g.moveTo(2, -10);
    g.quadraticCurveTo(22, -40, 2, -74);
    g.lineTo(-2, -10);
    g.closePath();
    g.fill();
    g.fillStyle = hullColor;
    g.beginPath();
    g.moveTo(-34, -9);
    g.lineTo(36, -9);
    g.quadraticCurveTo(28, 3, -24, 3);
    g.closePath();
    g.fill();
    g.restore();

    // 2. Trailing foaming water wake behind the boat
    const wakeLen = 85 * scale;
    const wakeGrad = g.createLinearGradient(0, 0, -dir * wakeLen, 0);
    wakeGrad.addColorStop(0, isNight ? `rgba(153, 246, 228, ${alpha * 0.45})` : `rgba(255, 255, 255, ${alpha * 0.52})`);
    wakeGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    g.strokeStyle = wakeGrad;
    g.lineWidth = 2.0 * scale;
    g.beginPath();
    g.moveTo(-dir * 16 * scale, 1);
    g.quadraticCurveTo(-dir * wakeLen * 0.5, 4 * scale, -dir * wakeLen, 2 * scale);
    g.stroke();

    // 3. Actual boat hull, mast, jib & billowing mainsail
    g.save();
    g.scale(dir * scale, scale);
    g.rotate(rock);
    g.globalAlpha = alpha;

    // Mast
    g.strokeStyle = hullColor;
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(0, -8);
    g.lineTo(0, -78);
    g.stroke();

    // Mainsail (billowing softly with wind)
    const billow = 4 * Math.sin(t * 2.4 + seed);
    const sailGrad = g.createLinearGradient(-16, -74, 24, -12);
    sailGrad.addColorStop(0, sailLight);
    sailGrad.addColorStop(1, sailShade);
    g.fillStyle = sailGrad;
    g.beginPath();
    g.moveTo(2, -74);
    g.quadraticCurveTo(28 + billow, -42, 24, -12);
    g.quadraticCurveTo(10, -15, 2, -12);
    g.closePath();
    g.fill();

    // Front jib sail
    g.fillStyle = sailLight;
    g.globalAlpha = alpha * 0.92;
    g.beginPath();
    g.moveTo(-2, -68);
    g.quadraticCurveTo(-18 - billow * 0.6, -38, -28, -13);
    g.lineTo(-2, -13);
    g.closePath();
    g.fill();

    // Graceful curved wooden hull
    g.globalAlpha = alpha;
    g.fillStyle = hullColor;
    g.beginPath();
    g.moveTo(-36, -10);
    g.quadraticCurveTo(0, -7, 38, -11);
    g.quadraticCurveTo(30, 2, 16, 2);
    g.lineTo(-22, 2);
    g.quadraticCurveTo(-32, 0, -36, -10);
    g.closePath();
    g.fill();

    // Warm golden boat lantern at night / sunset!
    const lanternVis = clamp(mood.night * 1.1 + mood.sunset * 0.55);
    if (lanternVis > 0.05) {
      const lg = g.createRadialGradient(8, -16, 1, 8, -16, 24);
      lg.addColorStop(0, `rgba(254, 240, 138, ${alpha * lanternVis * 0.95})`);
      lg.addColorStop(0.45, `rgba(251, 146, 60, ${alpha * lanternVis * 0.35})`);
      lg.addColorStop(1, 'rgba(251, 146, 60, 0)');
      g.fillStyle = lg;
      g.beginPath();
      g.arc(8, -16, 24, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fef9c3';
      g.beginPath();
      g.arc(8, -16, 2.6, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    g.restore();
  }

  function drawLeapingDolphin(g, startX, waterY, jumpSpan, jumpH, dir, phase, scale, mood, alpha) {
    if (alpha < 0.01) return;
    const isNight = mood.night > 0.45;
    const splashColor = isNight ? '#99f6e4' : mood.sunset > 0.4 ? '#ffe4ba' : '#ffffff';
    const bodyDark = isNight ? '#0e344c' : '#1b4965';
    const bodyLight = isNight ? '#5eead4' : mood.sunset > 0.4 ? '#ffbe76' : '#a8e6ff';

    // Takeoff splash (phase 0.00..0.34) & Splashdown ripples (phase 0.72..1.00)
    const drawSplash = (sx, age) => {
      if (age <= 0 || age >= 1) return;
      const a = alpha * Math.sin(age * Math.PI);
      g.save();
      // Expanding concentric ocean rings
      g.strokeStyle = splashColor;
      g.lineWidth = 1.6 * scale;
      g.globalAlpha = a * 0.65;
      g.beginPath();
      g.ellipse(sx, waterY + 2, (14 + age * 46) * scale, (3 + age * 10) * scale, 0, 0, Math.PI * 2);
      g.stroke();
      // Sparkling upward water droplets
      for (let d = 0; d < 7; d++) {
        const ang = -Math.PI * (0.18 + (d / 6) * 0.64);
        const dist = (10 + age * (34 + (d % 3) * 14)) * scale;
        const dx = sx + Math.cos(ang) * dist;
        const dy = waterY + Math.sin(ang) * dist + age * age * 26 * scale;
        if (dy > waterY + 4) continue;
        g.fillStyle = splashColor;
        g.globalAlpha = a * (0.55 + (d % 2) * 0.35);
        g.beginPath();
        g.arc(dx, dy, (1.4 + (d % 2) * 1.1) * scale, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    };

    if (phase >= 0.0 && phase <= 0.38) drawSplash(startX, phase / 0.38);
    if (phase >= 0.68 && phase <= 1.0) drawSplash(startX + dir * jumpSpan, (phase - 0.68) / 0.32);

    // Active airborne leap from phase 0.02..0.76
    if (phase < 0.02 || phase > 0.78) return;
    const u = (phase - 0.02) / 0.76; // 0..1 across full jump
    const x = startX + dir * jumpSpan * u;
    const y = waterY + 24 * scale - Math.sin(u * Math.PI) * (jumpH + 24 * scale);
    // Exact parabolic tangent angle so the dolphin dives head-first naturally!
    const dx = dir * jumpSpan;
    const dy = -Math.cos(u * Math.PI) * Math.PI * (jumpH + 24 * scale);
    const angle = Math.atan2(dy, dx);

    g.save();
    // Clip cleanly above waterY so dolphin emerges from & dives cleanly back under the ocean!
    g.beginPath();
    g.rect(0, 0, 1600, waterY + 3);
    g.clip();

    g.translate(x, y);
    g.rotate(angle);
    // Flip vertically when leaping right-to-left so dorsal fin stays on top!
    g.scale(scale, (dir < 0 ? -1 : 1) * scale);
    g.globalAlpha = alpha * Math.min(1, Math.sin(u * Math.PI) * 4.5);

    const bodyGrad = g.createLinearGradient(0, -18, 0, 14);
    bodyGrad.addColorStop(0, bodyLight);
    bodyGrad.addColorStop(0.45, bodyDark);
    bodyGrad.addColorStop(1, '#091f30');
    g.fillStyle = bodyGrad;

    // Sleek arched dolphin silhouette (rostrum -> forehead -> dorsal fin -> arched tail fluke -> belly -> pectoral fin)
    g.beginPath();
    g.moveTo(42, 3); // Rostrum tip (snout)
    g.quadraticCurveTo(34, -2, 26, -6); // Melon/forehead
    g.quadraticCurveTo(10, -13, -4, -12); // Upper back
    g.quadraticCurveTo(-8, -24, -16, -24); // Dorsal fin leading edge
    g.quadraticCurveTo(-13, -15, -18, -9); // Dorsal fin trailing edge
    g.quadraticCurveTo(-32, -5, -42, 4); // Peduncle to tail
    g.quadraticCurveTo(-52, -4, -56, -2); // Upper tail fluke
    g.quadraticCurveTo(-48, 6, -46, 8); // Tail notch
    g.quadraticCurveTo(-54, 15, -50, 18); // Lower tail fluke
    g.quadraticCurveTo(-39, 13, -34, 8);
    g.quadraticCurveTo(-18, 8, -2, 10); // Belly
    g.quadraticCurveTo(4, 20, -4, 21); // Pectoral flipper
    g.quadraticCurveTo(10, 14, 16, 9);
    g.quadraticCurveTo(30, 8, 42, 3);
    g.closePath();
    g.fill();

    // Bright sunlit / moonlit rim highlight along the arched back
    g.strokeStyle = bodyLight;
    g.lineWidth = 1.6;
    g.globalAlpha = alpha * 0.72;
    g.beginPath();
    g.moveTo(32, -2);
    g.quadraticCurveTo(10, -12, -6, -11);
    g.stroke();
    g.restore();
  }

  function drawInstrumentalOceanLife(g, W, H, horizonY, t, mood, audio, alpha) {
    if (alpha < 0.01) return;
    // 1. Sailing boats gliding peacefully at 3 depth planes across the coastal sea
    const boats = [
      { y: horizonY + 18, scale: 0.56, dir: 1,  speed: 0.018, offset: 0.14, seed: 1 },
      { y: horizonY + 56, scale: 0.86, dir: -1, speed: 0.024, offset: 0.78, seed: 2 },
      { y: horizonY + 98, scale: 1.08, dir: 1,  speed: 0.030, offset: 0.42, seed: 3 }
    ];
    for (const b of boats) {
      const p = (t * b.speed + b.offset) % 1;
      const x = b.dir > 0 ? (-120 + p * (W + 240)) : (W + 120 - p * (W + 240));
      const edgeFade = Math.min(1, Math.min(p, 1 - p) * 10);
      drawSailboat(g, x, b.y, b.scale, b.dir, t, mood, alpha * edgeFade, b.seed);
    }

    // 2. Playful dolphins leaping cleanly out of the ocean swells (staggered pair!)
    const cycleDur = 4.6;
    const cycleIndex = Math.floor(t / cycleDur);
    const localPhase = (t % cycleDur) / cycleDur;
    const dir = cycleIndex % 2 === 0 ? 1 : -1;
    const baseX = dir > 0
      ? W * (0.24 + unitHash(cycleIndex * 31 + 5) * 0.34)
      : W * (0.46 + unitHash(cycleIndex * 31 + 5) * 0.34);
    const baseY = horizonY + 122 + unitHash(cycleIndex * 17 + 9) * 68;

    // Lead dolphin
    drawLeapingDolphin(g, baseX, baseY, 210, 108, dir, localPhase, 1.05, mood, alpha);
    // Companion smaller dolphin leaping 0.13 phase behind & slightly ahead!
    const matePhase = localPhase - 0.12;
    if (matePhase >= 0) {
      drawLeapingDolphin(g, baseX + dir * 72, baseY + 26, 185, 92, dir, matePhase, 0.82, mood, alpha * 0.94);
    }
  }

  // Lazy-loaded animated sprite sheet for centered interlude DJ GIF (deterministic per song clock t!)
  const spriteCache = new Map();
  function getSpriteSheet(src) {
    if (!src) return null;
    let entry = spriteCache.get(src);
    if (!entry) {
      const img = new Image();
      entry = { img, loaded: false };
      img.onload = () => { entry.loaded = true; };
      img.src = src;
      spriteCache.set(src, entry);
    }
    return entry.loaded ? entry.img : null;
  }

  // 2026-11-29: Khách hàng yêu cầu đoạn nhạc giữa giữ dải sóng nhạc phản chiếu mặt biển và đặt 1 ảnh GIF "DJ cute.gif" ngay chính giữa; dùng sprite sheet 5 frame (~7.7fps) chạy mượt theo đồng hồ bài hát t kèm bóng phản chiếu xuống mặt nước.
  function drawInterludeStage(g, W, H, horizonY, t, mood, audio, alpha, cfg) {
    if (alpha < 0.01) return;
    const bass = audio.bass;
    const mid = audio.mid;
    const isNight = mood.night > 0.45;

    // 1. Vibrant symmetric equalizer music wave right along the horizon + shimmering ocean reflection!
    const bars = 56;
    const spanW = 1160;
    const startX = (W - spanW) / 2;
    const step = spanW / (bars - 1);
    const colTop = isNight ? '#ccfbf1' : '#fff7ed';
    const colMid = isNight ? '#5eead4' : '#ffcf70';
    const colLow = isNight ? '#0d9488' : '#f97316';

    g.save();
    for (let i = 0; i < bars; i++) {
      const u = i / (bars - 1);
      const env = Math.sin(u * Math.PI);
      const sym = Math.abs(u - 0.5) * 2;
      const w1 = 0.5 + 0.5 * Math.sin(t * 7.8 + sym * 11.5);
      const w2 = 0.5 + 0.5 * Math.cos(t * 4.6 - sym * 16.0);
      const barH = (14 + (bass * 104 + mid * 52) * (0.35 + 0.65 * w1 * w2)) * (0.32 + 0.68 * env);
      const bx = startX + i * step;

      // Skyward glowing spectrum bar
      const bGrad = g.createLinearGradient(bx, horizonY - barH, bx, horizonY);
      bGrad.addColorStop(0, colTop);
      bGrad.addColorStop(0.45, colMid);
      bGrad.addColorStop(1, colLow);
      g.fillStyle = bGrad;
      g.globalAlpha = alpha * (0.50 + 0.44 * env);
      g.beginPath();
      g.roundRect(bx - 4, horizonY - barH, 8, barH, 4);
      g.fill();

      // Mirror spectrum bar rippling into ocean below horizon!
      const reflH = barH * 0.66;
      const rGrad = g.createLinearGradient(bx, horizonY + 3, bx, horizonY + 3 + reflH);
      rGrad.addColorStop(0, colMid);
      rGrad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = rGrad;
      g.globalAlpha = alpha * (0.30 + 0.26 * env);
      const shift = Math.sin(t * 4.5 + i * 0.7) * 3.5;
      g.beginPath();
      g.roundRect(bx - 4 + shift, horizonY + 4, 8, reflH, 4);
      g.fill();
    }
    g.restore();

    // 2. Single centered Cute DJ Seal animated GIF right above the music wave + water reflection!
    const sheet = getSpriteSheet(cfg?.sheet || '/exports/cu-di-roi-se-den/dj-cute-sheet.png');
    if (!sheet) return;
    const frames = Math.max(1, Number(cfg?.frames) || 5);
    const fps = Number(cfg?.fps) || 7.7;
    const fw = sheet.width / frames;
    const fh = sheet.height;
    const fIdx = Math.floor((t * fps) % frames + frames) % frames;
    const sx = fIdx * fw;

    const cx = W / 2;
    const pop = easeOutBack(clamp(alpha * 1.25));
    const bounce = Math.abs(Math.sin(t * Math.PI * 2)) * (4 + bass * 10);
    const drawSize = 248 * (0.80 + 0.20 * pop) * (1 + bass * 0.04);
    const footY = horizonY - 12 - bounce;

    // Soft glowing DJ stage halo behind/under turntables
    g.save();
    const glow = g.createRadialGradient(cx, horizonY - drawSize * 0.35, 16, cx, horizonY - drawSize * 0.35, drawSize * 0.72);
    glow.addColorStop(0, isNight ? `rgba(94, 234, 212, ${alpha * 0.34})` : `rgba(255, 207, 112, ${alpha * 0.34})`);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glow;
    g.fillRect(cx - drawSize, horizonY - drawSize * 1.15, drawSize * 2, drawSize * 1.2);
    g.restore();

    // Subtle rippling ocean reflection of the DJ Seal below horizon!
    g.save();
    g.beginPath();
    g.rect(0, horizonY + 2, W, H - horizonY - 2);
    g.clip();
    const reflShift = Math.sin(t * 4.2) * 5.5;
    g.translate(cx + reflShift, horizonY + 12 + bounce * 0.5);
    g.scale(1, -0.52);
    g.globalAlpha = alpha * (isNight ? 0.32 : 0.25);
    g.drawImage(sheet, sx, 0, fw, fh, -drawSize / 2, -drawSize * 0.94, drawSize, drawSize);
    g.restore();

    // Main crisp centered DJ Seal sprite!
    g.save();
    g.translate(cx, footY);
    g.globalAlpha = alpha;
    g.drawImage(sheet, sx, 0, fw, fh, -drawSize / 2, -drawSize * 0.94, drawSize, drawSize);
    g.restore();
  }

  function draw(g, data, t, W, H) {
    const horizonY = Math.round(H * (Number(data?.coastalScene?.horizonRatio) || 0.6306));
    const audio = audioPulseAt(data, t);
    const mood = skyMood(t, data);
    const cues = Array.isArray(data?.lyrics) ? [...data.lyrics].sort((a, b) => a.start - b.start) : [];
    const firstStart = cues[0]?.start ?? 32.6;

    // 1. Day / Sunset / Starry Night / Dawn sky, moon/sun (clipped behind mountain ridge!), stars & sea shimmer path
    drawDayNightSky(g, W, H, horizonY, t, mood, audio, data);

    // 2. Distant sparkling ocean glints + beat-synced horizon audio wave
    drawOceanWaves(g, W, H, horizonY, t, mood, audio, 'back');
    const idx = cues.findLastIndex(c => c.start <= t);
    const isInterlude = t >= 84.5 && t < 111.5;
    const waveInt = (t < firstStart || isInterlude) ? 0.95 : (cues[idx]?.section === 'chorus' || cues[idx]?.section === 'finale' ? 0.90 : 0.45);
    drawHorizonAudioWave(g, W, horizonY, t, mood, audio, waveInt);

    // 3. Sweeping wind currents & floating cỏ lau seeds / fireflies
    drawWindAndSeeds(g, W, H, horizonY, t, mood, audio);

    // 3.5 Instrumental ocean life: sailboats gliding + dolphins leaping during Intro, Interlude, and Outro!
    const lastCue = cues[cues.length - 1];
    const introAlpha = t < firstStart ? ease(clamp((firstStart - t) / 1.8)) : 0;
    const interludeAlpha = (t >= 83.8 && t < 112.5)
      ? ease(clamp((t - 83.8) / 1.4)) * ease(clamp((112.5 - t) / 1.6))
      : 0;
    const outroAlpha = (lastCue && t > lastCue.end) ? ease(clamp((t - lastCue.end) / 1.2)) : 0;
    const oceanLifeAlpha = Math.max(introAlpha, interludeAlpha, outroAlpha);
    if (oceanLifeAlpha > 0.01) {
      drawInstrumentalOceanLife(g, W, H, horizonY, t, mood, audio, oceanLifeAlpha);
    }
    // 3.6 Mid-song Interlude Music Wave + Centered Cute DJ GIF (83.9s - 112.3s)!
    if (interludeAlpha > 0.01) {
      drawInterludeStage(g, W, H, horizonY, t, mood, audio, interludeAlpha, data?.coastalScene?.interludeDj);
    }

    // 4. Intro Title OR Active Lyric Cue (giant hero + jumping words + exact matched ocean reflection!)
    if (t < firstStart) {
      drawIntro(g, W, H, horizonY, t, firstStart, data, mood, audio);
    } else if (idx >= 0) {
      drawLyricCue(g, W, H, horizonY, cues[idx], cues[idx + 1], idx, t, data, mood, audio);
    }

    // 5. Foreground rolling seafoam wave crests (sóng xô) washing across the reflected light!
    drawOceanWaves(g, W, H, horizonY, t, mood, audio, 'front');
  }

  return { draw, skyMood, _analyzeCueHero: analyzeCueHero };
})();
