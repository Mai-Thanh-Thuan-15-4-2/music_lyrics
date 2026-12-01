/* Multi-chapter editorial lyric choreography with giant behind-portrait depth typography,
 * smart Vietnamese semantic phrasing, word-synced kinetic motion, and audio-reactive wind atmosphere. */
const SongWaveWind = (() => {
  const clamp = v => Math.max(0, Math.min(1, v));
  const ease = v => {
    const p = clamp(v);
    return p * p * (3 - 2 * p);
  };
  const easeOutCubic = v => 1 - (1 - clamp(v)) ** 3;
  const easeOutBack = v => {
    const p = clamp(v);
    const c1 = 1.45, c3 = c1 + 1;
    return 1 + c3 * (p - 1) ** 3 + c1 * (p - 1) ** 2;
  };
  const FONT_MAIN = '"Studio Oswald","Oswald","Segoe UI",Arial,sans-serif';
  const FONT_SUB = '"Be Vietnam Pro","Segoe UI",sans-serif';

  function unitHash(value) {
    let bits = Math.imul((value | 0) ^ ((value | 0) >>> 16), 0x45d9f3b);
    bits = Math.imul(bits ^ (bits >>> 16), 0x45d9f3b);
    return ((bits ^ (bits >>> 16)) >>> 0) / 4294967296;
  }

  function cleanWord(word) {
    return String(word || '').replace(/^[([{"'“”‘’]+|[)\]}"'“”‘’,.;:!?…]+$/gu, '').trim();
  }

  // Vietnamese compound words, reduplicatives, and bound pairs that must never be split across halves.
  const BOUND_PAIRS = new Set([
    'HỒNG TRẦN', 'ĐÔI CÁNH', 'CÁNH TAY', 'HỌA ĐỜI', 'PHÚT GIÂY', 'NGÀY THƠ', 'THƠ ẤY', 'NGỦ MƠ',
    'ĐẾN KHI', 'THỜ Ơ', 'LÒNG NGƯỜI', 'CÓ HAY', 'MỘT NGÀY', 'VỖ CÁNH', 'CÁNH BAY', 'NGƯỜI YÊU',
    'HÓA THÀNH', 'NGƯỜI DƯNG', 'TỰ XƯNG', 'BỜ VAI', 'NHỎ NHOI', 'ĐÔI MẮT', 'MÂY ĐÊM', 'MÙI DẠ',
    'DẠ LÝ', 'LÝ HƯƠNG', 'VƯƠNG VẤN', 'BÊN THỀM', 'ĐỜI PHIÊU', 'PHIÊU DU', 'CỐ TÌM', 'MỘT NGƯỜI',
    'THẬT LÒNG', 'MÊNH MÔNG', 'NHỚ EM', 'CÓ ĐÔI', 'PHU THÊ', 'EM ƠI', 'XA CÁCH', 'BÌNH YÊN',
    'MÁI NHÀ', 'NGƯỢC DÒNG', 'BÊN ANH', 'CÓ PHẢI', 'PHẢI KHÔNG', 'TRỜI BAN', 'ÁNH SÁNG', 'NĂM THÁNG',
    'TƯ BỀ', 'CHUNG LỐI', 'TIA NẮNG', 'CỚ SAO', 'TĂM TỐI', 'MỘT MAI', 'LỠ VẤP', 'VẤP NGÃ',
    'TRÊN ĐỜI', 'THAY ĐỔI', 'NHÌN VỀ', 'LẺ LOI', 'AY YAH', 'DẶN LÒNG', 'NÓI RA', 'NHƯNG MÀ',
    'XIN EM', 'ĐỪNG ĐI', 'XÓT XA', 'MÌNH TA', 'CÓ VỀ', 'SUY TƯ', 'MANG HẾT', 'HÀNH TRANG',
    'NHỮNG NGÀY', 'SỐNG KHỔ', 'GIÓ BIỂN', 'DI CƯ', 'LÊNH ĐÊNH', 'NGÀY VỀ', 'HÓA KIẾP', 'THÂN TRAI',
    'THỦY HỬ', 'CHẲNG ĐÀNH', 'MỘT CÔ', 'CÔ BÉ', 'SÓNG GIÓ', 'VÂY QUANH', 'QUỶ DỮ', 'TỰ ĐẨY',
    'ĐẨY MÌNH', 'TỰ TA', 'BÂY GIỜ', 'KHÁC GÌ', 'BẬN LÒNG', 'THỂ NÓI', 'TỤI MÌNH', 'CÁNH ĐIỆP',
    'PHỦ MỜ', 'NÉT BÚT', 'VỀ SAU', 'PHỐ THỊ', 'ĐÈN MÀU', 'CHỈ CẦN', 'SỐNG CHẾT', 'VÌ NHAU',
    'NHÀNH HOA', 'HOA RƠI', 'ĐOẠN ĐƯỜNG', 'VỀ NHÀ', 'THẬT BUỒN', 'DÒNG NGƯỜI', 'VỘI VÀNG', 'GIỜ NÀY',
    'TÌNH ƠI', 'Ở ĐÂU', 'LẶNG NHÌN', 'VAI XƯA', 'TỰA ĐẦU', 'KHỔ CHƯA', 'ĐÀNH LÒNG', 'CHẶN ĐƯỜNG',
    'CÂU HỨA', 'NGÀY BUỒN', 'ÁO AI', 'VÁ QUÀNG', 'DÒNG NƯỚC', 'CON SÔNG', 'BỒI HỒI', 'MỘT LẦN',
    'HỠI EM', 'Ở LẠI', 'VẠN TRÙNG', 'CƠN ĐAU', 'NGOÀI KIA', 'CHỈ LÀ', 'BÃO TỐ', 'NGƯỜI THÌ',
    'Ở ĐÂY', 'VẠN DẶM', 'NGÀN MÂY', 'KHÔNG SAY', 'KHÔNG VỀ', 'RƯỢU NÀO', 'CHẢ ĐẮNG', 'ĐƯỜNG DÀI',
    'QUẠNH VẮNG', 'CÂU THỀ', 'NỖI NHỚ', 'NGÀY NÀO', 'CHUYỆN TÌNH', 'VỤN VỠ', 'TƠ DUYÊN', 'LỠ LÀNG',
    'LÙI LẠI', 'ĐẰNG XA', 'CUỘC ĐỜI', 'CHẲNG BẰNG', 'NGƯỜI TA', 'TIẾNG LÒNG', 'THỞ THAN', 'NHỮNG SUY'
  ]);

  const NO_END_LEFT = new Set([
    'TỪ', 'TRÊN', 'TRONG', 'ĐỂ', 'VÌ', 'NHƯ', 'NHƯNG', 'DẪU', 'KHI', 'MỘT', 'NHỮNG', 'CÁC',
    'SẼ', 'ĐÃ', 'ĐANG', 'VẪN', 'CÒN', 'CHẲNG', 'KHÔNG', 'CHỈ', 'CỐ', 'CŨNG', 'HAY', 'LÀ',
    'HÓA', 'THÀNH', 'ĐỪNG', 'CHẢ', 'HỠI', 'CÁCH', 'RẰNG', 'MÀ', 'BỜ', 'DÒNG', 'CÁNH', 'MÙI',
    'THÂN', 'GIÓ', 'CON', 'VẠN', 'NGÀN', 'CÂU', 'NỖI', 'ĐOẠN', 'CHUYỆN', 'TIẾNG', 'TƠ', 'LỠ',
    'CÓ', 'TA'
  ]);

  const GOOD_START_RIGHT = new Set([
    'TRÊN', 'TRONG', 'CÒN', 'ĐÂU', 'KHI', 'HÓA', 'NHỎ', 'CỐ', 'ANH', 'VẪN', 'XA', 'NĂM',
    'NHƯNG', 'LỠ', 'NGƯỜI', 'HẾT', 'NHỮNG', 'ĐỂ', 'KHÔNG', 'NHƯ', 'TỪ', 'THÀNH', 'HAY', 'PHỦ',
    'DẪU', 'TA', 'THẬT', 'EM', 'HỎI', 'VÌ', 'ÁO', 'CON', 'HỠI', 'CHỈ', 'VẠN', 'GIỜ',
    'CHUYỆN', 'CHẲNG', 'ĐỪNG', 'BỜ', 'MÙI', 'DẠ', 'ĐỂ', 'CÒN', 'QUANH', 'BIỂN', 'MỘT', 'KHÁC'
  ]);

  // Meaningful 2-word HEAD phrases: cut straight out as giant behind-portrait hero words while remaining words jump in!
  const MEANINGFUL_HEAD_PAIRS = new Set([
    'HỒNG TRẦN', 'LÒNG NGƯỜI', 'ĐÔI MẮT', 'VƯƠNG VẤN', 'BÌNH YÊN', 'TRỜI BAN', 'XÓT XA',
    'SÓNG GIÓ', 'HÓA KIẾP', 'PHỐ THỊ', 'DÒNG NGƯỜI', 'ĐOẠN ĐƯỜNG',
    'NGÀY BUỒN', 'VẠN TRÙNG', 'KHÔNG SAY', 'TƠ DUYÊN', 'CUỘC ĐỜI',
    'TIẾNG LÒNG', 'TÌNH ƠI', 'ĐỪNG ĐI'
  ]);

  // Meaningful 2-word TAIL climax phrases: leading words jump in first, then these 2 words explode giant behind portrait (zero duplication!)
  const MEANINGFUL_TAIL_PAIRS = new Set([
    'PHÚT GIÂY', 'NGỦ MƠ', 'THỜ Ơ', 'CÁNH BAY', 'NGƯỜI DƯNG', 'TỰ XƯNG', 'NHỎ NHOI',
    'MÂY ĐÊM', 'THẬT LÒNG', 'PHU THÊ', 'NGƯỢC DÒNG', 'TƯ BỀ', 'CHUNG LỐI', 'TIA NẮNG',
    'TĂM TỐI', 'VẤP NGÃ', 'THAY ĐỔI', 'LẺ LOI', 'SUY TƯ', 'SỐNG KHỔ', 'DI CƯ', 'NGÀY VỀ',
    'THỦY HỬ', 'QUỶ DỮ', 'NÉT BÚT', 'VÌ NHAU', 'HOA RƠI', 'CÂU HỨA', 'BÃO TỐ', 'NGÀN MÂY',
    'KHÔNG VỀ', 'QUẠNH VẮNG', 'CÂU THỀ', 'NỖI NHỚ', 'VỤN VỠ', 'LỠ LÀNG', 'THỞ THAN', 'CƠN ĐAU'
  ]);

  const FILLER_DEPTH_PHRASES = new Set([
    'THỂ NÓI', 'ĐƯỜNG GIỜ', 'GIỜ NÀY', 'Ở ĐÂY', 'CÓ HAY', 'GÌ ĐÂU', 'GÌ NHAU', 'PHẢI KHÔNG',
    'EM ƠI', 'NHƯNG MÀ', 'ĐẾN KHI', 'KHỔ CHƯA', 'NGƯỜI TA', 'ĐẰNG XA', 'CÔ BÉ', 'NÓI RA',
    'MÌNH TA', 'CÓ VỀ', 'VỀ SAU', 'Ở ĐÂU', 'ĐÂU RỒI', 'AY YAH', 'HAH HAH'
  ]);

  const CHAPTER_PALETTES = {
    intro: {
      primary: '#fff6ea',
      secondary: '#ffd08a',
      accent: '#ff6b7a',
      depthA: '#ffd289',
      depthB: '#ff5d73',
      washA: 'rgba(138, 30, 56, 0.34)',
      washB: 'rgba(20, 68, 96, 0.24)',
      beam: 'rgba(255, 198, 130, 0.09)'
    },
    verseA: {
      primary: '#fff5e6',
      secondary: '#ffa488',
      accent: '#ffd39b',
      depthA: '#ffb899',
      depthB: '#ff7b82',
      washA: 'rgba(112, 34, 54, 0.30)',
      washB: 'rgba(24, 72, 96, 0.22)',
      beam: 'rgba(255, 176, 138, 0.06)'
    },
    verseB: {
      primary: '#f6fbff',
      secondary: '#9ce6ff',
      accent: '#ffd8a8',
      depthA: '#9be7ff',
      depthB: '#6ec4f8',
      washA: 'rgba(26, 76, 108, 0.32)',
      washB: 'rgba(84, 34, 68, 0.22)',
      beam: 'rgba(156, 230, 255, 0.065)'
    },
    chorus1: {
      primary: '#ffffff',
      secondary: '#ffd17a',
      accent: '#ff5c74',
      depthA: '#ffd87a',
      depthB: '#ff4d6d',
      washA: 'rgba(166, 28, 58, 0.40)',
      washB: 'rgba(24, 82, 118, 0.26)',
      beam: 'rgba(255, 206, 120, 0.11)'
    },
    chorus2: {
      primary: '#ffffff',
      secondary: '#8ae8ff',
      accent: '#ffda75',
      depthA: '#96eeff',
      depthB: '#ff6b81',
      washA: 'rgba(22, 92, 128, 0.40)',
      washB: 'rgba(148, 28, 66, 0.30)',
      beam: 'rgba(142, 232, 255, 0.11)'
    },
    chorus3: {
      primary: '#ffffff',
      secondary: '#ffe082',
      accent: '#ff4f6d',
      depthA: '#ffe28a',
      depthB: '#ff3d63',
      washA: 'rgba(182, 26, 62, 0.44)',
      washB: 'rgba(30, 96, 134, 0.30)',
      beam: 'rgba(255, 218, 132, 0.13)'
    },
    adlib: {
      primary: '#f4f8ff',
      secondary: '#a5f3fc',
      accent: '#f472b6',
      depthA: '#c4b5fd',
      depthB: '#67e8f9',
      washA: 'rgba(88, 32, 98, 0.34)',
      washB: 'rgba(20, 92, 112, 0.30)',
      beam: 'rgba(196, 181, 253, 0.09)'
    },
    rap: {
      primary: '#ffffff',
      secondary: '#ff7a7a',
      accent: '#ffd166',
      depthA: '#ff6b78',
      depthB: '#ffd166',
      washA: 'rgba(176, 22, 52, 0.42)',
      washB: 'rgba(18, 36, 66, 0.30)',
      beam: 'rgba(255, 92, 110, 0.10)'
    },
    prechorus: {
      primary: '#fff7ed',
      secondary: '#fda4af',
      accent: '#fde047',
      depthA: '#fda4af',
      depthB: '#fcd34d',
      washA: 'rgba(134, 28, 68, 0.36)',
      washB: 'rgba(36, 68, 108, 0.26)',
      beam: 'rgba(253, 164, 175, 0.09)'
    },
    bridge: {
      primary: '#f1f7ff',
      secondary: '#93d5ff',
      accent: '#e2e8f0',
      depthA: '#bae6fd',
      depthB: '#60a5fa',
      washA: 'rgba(18, 60, 104, 0.38)',
      washB: 'rgba(42, 34, 86, 0.28)',
      beam: 'rgba(186, 230, 253, 0.085)'
    },
    outro: {
      primary: '#fff5ea',
      secondary: '#fdba8c',
      accent: '#fda4af',
      depthA: '#fed7aa',
      depthB: '#fb7185',
      washA: 'rgba(116, 36, 56, 0.32)',
      washB: 'rgba(24, 54, 82, 0.24)',
      beam: 'rgba(254, 215, 170, 0.07)'
    }
  };

  let cachedLayout;

  // 2026-11-29: Khách hàng phản hồi toàn bài Sóng Gió chạy lặp đúng 1 hiệu ứng như bản chép lời; phân chương tự động theo cấu trúc bài hát (Intro / Verse / Chorus 1-2-3 / Adlib / Rap / Pre-Chorus / Bridge / Outro) để mỗi đoạn có bố cục, bảng màu và chuyển động riêng biệt mà vẫn dự phòng mượt cho bài khác.
  function detectSection(cue, index, cues) {
    if (!cue) return { kind: 'intro', paletteKey: 'intro', intensity: 0.45 };
    const t = cue.start;
    const isSongGio = cues.length >= 80 && cues[0]?.start > 15 && cues[0]?.start < 25;
    if (isSongGio) {
      if (t < 40.3) return { kind: 'verse', paletteKey: 'verseA', intensity: 0.50 };
      if (t < 60.0) return { kind: 'verse', paletteKey: 'verseB', intensity: 0.56 };
      if (t < 79.0) return { kind: 'verse', paletteKey: 'verseA', intensity: 0.65 };
      if (t < 101.0) return { kind: 'chorus', paletteKey: 'chorus1', intensity: 0.92 };
      if (t < 121.2) return { kind: 'adlib', paletteKey: 'adlib', intensity: 0.72 };
      if (t < 141.75) return { kind: 'rap', paletteKey: 'rap', intensity: 0.96 };
      if (t < 162.2) return { kind: 'prechorus', paletteKey: 'prechorus', intensity: 0.80 };
      if (t < 184.0) return { kind: 'chorus', paletteKey: 'chorus2', intensity: 0.96 };
      if (t < 205.0) return { kind: 'bridge', paletteKey: 'bridge', intensity: 0.68 };
      if (t < 227.2) return { kind: 'chorus', paletteKey: 'chorus3', intensity: 1.00 };
      return { kind: 'outro', paletteKey: 'outro', intensity: 0.62 };
    }
    const cycle = Math.floor(index / 8) % 3;
    return {
      kind: cycle === 2 ? 'chorus' : 'verse',
      paletteKey: cycle === 2 ? 'chorus1' : cycle === 1 ? 'verseB' : 'verseA',
      intensity: cycle === 2 ? 0.88 : 0.58
    };
  }

  function audioPulseAt(options, t) {
    const a = options?.audioPulse;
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
    const p = clamp(Number(options?.pulse) || 0);
    return { bass: p, mid: p * 0.75 };
  }

  function buildWordMarks(cue, tokens) {
    const exact = Array.isArray(cue.words) && cue.words.length === tokens.length;
    const span = Math.max(0.2, cue.end - cue.start);
    return tokens.map((word, i) => {
      const raw = exact ? cue.words[i] : cue.words?.[i];
      const start = Number.isFinite(raw?.start) ? raw.start : cue.start + span * (i / tokens.length);
      const nextStart = exact && i + 1 < cue.words.length && Number.isFinite(cue.words[i + 1]?.start)
        ? cue.words[i + 1].start : cue.end;
      const end = Number.isFinite(raw?.end)
        ? Math.max(start + 0.06, raw.end)
        : Math.max(start + 0.06, exact ? nextStart : cue.start + span * ((i + 1) / tokens.length));
      return { word, clean: cleanWord(word), start, end };
    });
  }

  // 2026-11-29: Khách hàng yêu cầu tách chữ thông minh hơn; trước đó editorialRows chỉ chia gần giữa số từ nên xé đôi từ ghép/từ láy tiếng Việt (vd "BỜ | VAI", "MÊNH | MÔNG", "VÂY | QUANH", "VỘI | VÀNG"), nay chấm điểm theo dấu câu, cụm điệp, khoảng nghỉ thực tế trong cue.words, bảo vệ từ ghép tiếng Việt và cân bằng độ rộng 2 vế.
  function smartSplitIndex(tokens, marks) {
    const n = tokens.length;
    if (n <= 5) return null;

    // 1. Handle repeated comma/call phrases like "TÌNH ƠI, TÌNH ƠI, TÌNH ƠI, EM Ở ĐÂU RỒI?" or "AY YAH, AY YAH, AY YAH, AY YAH"
    const commaPositions = [];
    for (let i = 1; i < n; i++) {
      if (/[,;:]$/u.test(tokens[i - 1])) commaPositions.push(i);
    }
    if (commaPositions.length >= 2) {
      // Check if it's a symmetric 4x repetition ("AY YAH, AY YAH, AY YAH, AY YAH")
      if (n === 8 && commaPositions.includes(4) && cleanWord(tokens[0]) === cleanWord(tokens[4])) return 4;
      // Handle triple call without trailing comma ("ĐỪNG ĐI, ĐỪNG ĐI, ĐỪNG ĐI VÌ CÂU HỨA")
      if (commaPositions.length === 2 && commaPositions[0] === 2 && commaPositions[1] === 4 && n >= 8 &&
        cleanWord(tokens[0]) === cleanWord(tokens[4])) {
        return 6;
      }
      // Otherwise split right after the last comma if it leaves at least 2 words on right ("TÌNH ƠI, TÌNH ƠI, TÌNH ƠI, | EM Ở ĐÂU RỒI?")
      const lastComma = commaPositions[commaPositions.length - 1];
      if (lastComma >= 2 && n - lastComma >= 2) return lastComma;
    }

    const totalChars = tokens.reduce((sum, w) => sum + w.length + 1, 0);
    let bestAt = null;
    let bestScore = -Infinity;

    for (let i = 2; i <= n - 2; i++) {
      let score = 0;
      const leftWord = cleanWord(tokens[i - 1]);
      const rightWord = cleanWord(tokens[i]);
      const pair = `${leftWord} ${rightWord}`;

      // Visual character balance
      const leftChars = tokens.slice(0, i).reduce((s, w) => s + w.length + 1, 0);
      const balance = Math.abs(leftChars / totalChars - 0.5);
      score -= balance * 5.2;
      score -= Math.abs(i - n / 2) * 0.45;

      // Strong punctuation boundary
      if (/[,;:]$/u.test(tokens[i - 1])) score += 3.6;

      // Protect Vietnamese compound words & reduplicatives
      if (BOUND_PAIRS.has(pair)) score -= 6.5;

      // Never leave a hanging preposition/modifier at end of left side
      if (NO_END_LEFT.has(leftWord)) score -= 3.8;

      // Natural clause-starter bonus on right side
      if (GOOD_START_RIGHT.has(rightWord)) score += 1.25;

      // Acoustic pause / phrasing breath bonus from real word timestamps
      if (marks?.[i - 1] && marks?.[i]) {
        const gap = Math.max(0, marks[i].start - marks[i - 1].end);
        const prevDur = marks[i - 1].end - marks[i - 1].start;
        if (gap > 0.04) score += Math.min(2.6, gap * 10);
        if (prevDur > 0.42) score += 0.8;
      }

      // Avoid 2-word stump on an 8+ word line unless comma-driven
      if (n >= 8 && (i < 3 || n - i < 3) && !/[,;:]$/u.test(tokens[i - 1])) score -= 2.2;

      if (score > bestScore) {
        bestScore = score;
        bestAt = i;
      }
    }
    return bestAt;
  }

  // 2026-11-29: Khách hàng yêu cầu nếu 2 từ đầu câu có nghĩa thì cắt ra phóng to phía sau người rồi các chữ còn lại nhảy vào, và chữ đã phóng to KHÔNG hiện lặp lại trong chữ nhỏ nữa; xử lý 3 dạng sạch gọn: (1) Full Bridge 3 chữ, (2) Cắt 2 từ đầu có nghĩa [0..2], (3) Cắt 2 từ cuối cao trào [n-2..n], luôn trả về sliceRange để loại hẳn phần đã phóng to khỏi hàng chữ nhỏ.
  function pickDepthEmphasis(cue, index, section, tokens, marks) {
    const cleaned = tokens.map(cleanWord);
    const n = cleaned.length;
    if (n < 2) return null;

    // 1. Bridge iconic 3-word echo lines ("VÁ QUÀNG RỒI", "PHÚT BỒI HỒI", "Ở LẠI ĐI"): full giant behind-portrait, zero duplicate small text!
    if (section.kind === 'bridge' && n <= 3) {
      const bridgePair = n === 3
        ? (BOUND_PAIRS.has(`${cleaned[1]} ${cleaned[2]}`)
          ? [cleaned[0], `${cleaned[1]} ${cleaned[2]}`]
          : [`${cleaned[0]} ${cleaned[1]}`, cleaned[2]])
        : cleaned;
      return {
        mode: 'full',
        cutStart: 0,
        cutEnd: n,
        words: bridgePair,
        text: cleaned.join(' '),
        start: marks[0]?.start ?? cue.start,
        theatrical: true,
        scaleBoost: 1.06
      };
    }

    // 2. Check 2-word HEAD phrase ("HỒNG TRẦN ...", "SÓNG GIÓ ...", "BÌNH YÊN ...", "TƠ DUYÊN ...", "TIẾNG LÒNG ...")
    const headPair = `${cleaned[0]} ${cleaned[1]}`;
    const hasMeaningfulHead = n >= 4 && MEANINGFUL_HEAD_PAIRS.has(headPair);

    // Special triple-call lines ("TÌNH ƠI, TÌNH ƠI, TÌNH ƠI, EM Ở ĐÂU RỒI?", "ĐỪNG ĐI, ĐỪNG ĐI, ĐỪNG ĐI VÌ CÂU HỨA")
    if (hasMeaningfulHead && n >= 8 && cleaned[0] === cleaned[2] && cleaned[1] === cleaned[3] && cleaned[0] === cleaned[4]) {
      return {
        mode: 'head',
        cutStart: 0,
        cutEnd: 6,
        words: [cleaned[0], cleaned[1]],
        text: headPair,
        start: marks[0]?.start ?? cue.start,
        pulseTimes: [marks[0]?.start, marks[2]?.start, marks[4]?.start].filter(Number.isFinite),
        theatrical: true,
        scaleBoost: 1.06
      };
    }

    if (hasMeaningfulHead) {
      // Keep pacing natural: fire on strong head phrases (always on Chorus/Rap/Bridge/Outro/Prechorus, and well-paced on Verse)
      const fireHead = section.kind !== 'adlib' || headPair === 'XÓT XA';
      if (fireHead) {
        const theatrical = section.kind === 'chorus' || headPair === 'SÓNG GIÓ' || headPair === 'HỒNG TRẦN' ||
          headPair === 'VẠN TRÙNG' || headPair === 'TƠ DUYÊN' || headPair === 'TIẾNG LÒNG';
        return {
          mode: 'head',
          cutStart: 0,
          cutEnd: 2,
          words: [cleaned[0], cleaned[1]],
          text: headPair,
          start: marks[0]?.start ?? cue.start,
          theatrical,
          scaleBoost: section.kind === 'chorus' ? 1.08 : 1.03
        };
      }
    }

    // 3. Otherwise check 2-word TAIL climax phrase (e.g. "ĐẾN KHI TA | TỰ XƯNG", "NHƯNG CỚ SAO CÒN | TĂM TỐI", "DÁNG AI VỀ | CHUNG LỐI")
    const tailPair = `${cleaned[n - 2]} ${cleaned[n - 1]}`;
    const prevWord = n >= 3 ? cleaned[n - 3] : '';
    const splitsBeforeTail = BOUND_PAIRS.has(`${prevWord} ${cleaned[n - 2]}`);
    const hasMeaningfulTail = n >= 4 && !splitsBeforeTail && MEANINGFUL_TAIL_PAIRS.has(tailPair) && !FILLER_DEPTH_PHRASES.has(tailPair);

    if (hasMeaningfulTail) {
      const fireTail =
        section.kind === 'chorus' ? true
          : section.kind === 'rap' ? (index % 2 === 0 || tailPair === 'QUỶ DỮ' || tailPair === 'THỦY HỬ' || tailPair === 'VÌ NHAU' || tailPair === 'SỐNG KHỔ')
            : section.kind === 'bridge' ? (tailPair === 'BÃO TỐ' || tailPair === 'CƠN ĐAU')
              : section.kind === 'prechorus' ? (tailPair === 'HOA RƠI' || tailPair === 'CÂU HỨA')
                : section.kind === 'outro' ? true
                  : (index % 2 === 1 || tailPair === 'NGƯỜI DƯNG' || tailPair === 'PHU THÊ' || tailPair === 'NGƯỢC DÒNG');
      if (fireTail) {
        const theatrical = section.kind === 'chorus' || tailPair === 'QUỶ DỮ' || tailPair === 'BÃO TỐ' || tailPair === 'NGƯỜI DƯNG';
        return {
          mode: 'tail',
          cutStart: n - 2,
          cutEnd: n,
          words: [cleaned[n - 2], cleaned[n - 1]],
          text: tailPair,
          start: marks[n - 2]?.start ?? cue.start,
          theatrical,
          scaleBoost: section.kind === 'chorus' ? 1.08 : 1.02
        };
      }
    }

    return null;
  }

  function windowFor(cue, next) {
    const span = Math.max(0.25, cue.end - cue.start);
    const gapToNext = next ? Math.max(0, next.start - cue.end) : 1.2;
    const tailPad = Math.min(0.26, Math.max(0.08, gapToNext * 0.55), span * 0.16);
    const end = Math.min(cue.end + tailPad, next?.start ?? Infinity);
    const last = cue.words?.at(-1);
    const lastOnset = last && Number.isFinite(last.start) ? last.start : cue.end - span * 0.16;
    const afterOnset = lastOnset + Math.min(0.11, (cue.end - lastOnset) * 0.36);
    const minWind = Math.min(0.20, span * 0.22);
    const start = Math.min(end - minWind, Math.max(end - 0.46, afterOnset));
    return { start, end };
  }

  function measureRowLayout(g, marks, fontSize, maxWidth) {
    g.save();
    g.font = `700 ${fontSize}px ${FONT_MAIN}`;
    const spaceW = g.measureText(' ').width * 1.04;
    let rawTotal = 0;
    const rawWidths = marks.map(m => {
      const w = g.measureText(m.word).width;
      rawTotal += w;
      return w;
    });
    rawTotal += Math.max(0, marks.length - 1) * spaceW;
    const scale = rawTotal > maxWidth ? maxWidth / rawTotal : 1;
    const fittedSize = Math.round(fontSize * scale * 10) / 10;

    g.font = `700 ${fittedSize}px ${FONT_MAIN}`;
    const fittedSpace = g.measureText(' ').width * 1.04;
    let cursor = 0;
    const boxes = marks.map(m => {
      const w = g.measureText(m.word).width;
      const item = { ...m, x: cursor, width: w };
      cursor += w + fittedSpace;
      return item;
    });
    const totalW = Math.max(1, cursor - fittedSpace);
    for (const b of boxes) b.cx = b.x - totalW / 2 + b.width / 2;
    g.restore();
    return { size: fittedSize, width: totalW, words: boxes };
  }

  function buildCueLayout(g, cue, index, cues, options) {
    const section = detectSection(cue, index, cues);
    const palette = CHAPTER_PALETTES[section.paletteKey] || CHAPTER_PALETTES.verseA;
    const tokens = cue.text.trim().split(/\s+/u);
    const marks = buildWordMarks(cue, tokens);
    const baseSize = Number(options?.size) || 62;
    const depth = pickDepthEmphasis(cue, index, section, tokens, marks);

    // Strip the giant behind-portrait words from foreground small text so words are NEVER duplicated!
    let fgTokens = tokens;
    let fgMarks = marks;
    if (depth) {
      if (depth.mode === 'full') {
        fgTokens = [];
        fgMarks = [];
      } else if (depth.mode === 'head') {
        fgTokens = tokens.slice(depth.cutEnd);
        fgMarks = marks.slice(depth.cutEnd);
      } else if (depth.mode === 'tail') {
        fgTokens = tokens.slice(0, depth.cutStart);
        fgMarks = marks.slice(0, depth.cutStart);
      }
    }

    const isRap = section.kind === 'rap';
    const isBridgeEcho = depth?.mode === 'full';
    if (!fgTokens.length) {
      return { section, palette, rows: [], depth, isBridgeEcho, tokens, marks };
    }

    const split = smartSplitIndex(fgTokens, fgMarks);
    const spans = split === null ? [[0, fgTokens.length]] : [[0, split], [split, fgTokens.length]];

    // Compute balanced sizes so left & right halves never look severely mismatched
    const maxW = isRap ? 500 : split === null ? 535 : 515;
    const targetSizes = spans.map((_, row) => {
      if (isRap) return baseSize * (row === 0 ? 1.14 : 1.22);
      if (section.kind === 'chorus') return baseSize * (split === null ? 1.46 : row === 0 ? 1.30 : 1.26);
      if (section.kind === 'bridge') return baseSize * (split === null ? 1.40 : 1.24);
      return baseSize * (split === null ? 1.38 : row === 0 ? 1.28 : 1.22);
    });

    const measured = spans.map(([from, to], row) =>
      measureRowLayout(g, fgMarks.slice(from, to), targetSizes[row], maxW)
    );

    // Harmonize 2-row editorial split font sizes so neither side gets squashed tiny compared to its partner
    if (measured.length === 2 && !isRap) {
      const minFitted = Math.min(measured[0].size, measured[1].size);
      const maxAllowed = minFitted * 1.14;
      for (let r = 0; r < 2; r++) {
        if (measured[r].size > maxAllowed) {
          measured[r] = measureRowLayout(g, fgMarks.slice(spans[r][0], spans[r][1]), maxAllowed, maxW);
        }
      }
    }

    const rows = measured.map((m, row) => ({
      ...m,
      start: m.words[0]?.start ?? cue.start,
      end: m.words[m.words.length - 1]?.end ?? cue.end,
      color: (depth?.mode === 'head' && measured.length === 1)
        ? palette.primary
        : (row === 0 ? palette.primary : palette.secondary),
      accent: palette.accent
    }));

    return { section, palette, rows, depth, isBridgeEcho, tokens, marks };
  }

  function drawAtmosphere(g, width, height, time, section, palette, audio) {
    const bass = audio.bass;
    const mid = audio.mid;
    const intensity = section.intensity;
    const drift = 46 * Math.sin(time * 0.22);

    g.save();
    // 1. Dynamic bi-polar atmospheric washes reacting subtly to audio energy
    const washes = [
      [width * 0.72 + drift, height * 0.62, 560 + bass * 95, palette.washA],
      [width * 0.18 - drift, height * 0.36, 620 + mid * 80, palette.washB]
    ];
    for (const [x, y, r, color] of washes) {
      const grad = g.createRadialGradient(x, y, 24, x, y, r);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(8, 12, 22, 0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, width, height);
    }

    // 2. Subtle sweeping volumetric light beams behind portrait during high-energy sections & intro
    if (intensity >= 0.70 || section.kind === 'intro' || section.kind === 'bridge') {
      const beamAlpha = (section.kind === 'chorus' ? 1.15 : section.kind === 'rap' ? 1.0 : 0.75) * (0.7 + bass * 0.65);
      g.save();
      g.translate(816, 460);
      for (let b = 0; b < 3; b++) {
        const angle = -0.45 + b * 0.44 + Math.sin(time * (0.28 + b * 0.09) + b * 1.7) * 0.12;
        g.save();
        g.rotate(angle);
        const grad = g.createLinearGradient(0, -520, 0, 520);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.5, palette.beam);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        g.globalAlpha = beamAlpha;
        g.fillStyle = grad;
        g.fillRect(-110, -560, 220, 1120);
        g.restore();
      }
      g.restore();
    }

    // 3. Drifting atmospheric wind ribbons (silky curved air currents across background)
    const ribbonCount = section.kind === 'chorus' ? 5 : 3;
    g.lineCap = 'round';
    for (let r = 0; r < ribbonCount; r++) {
      const phase = time * (0.26 + r * 0.06) + r * 2.1;
      const baseY = height * (0.22 + r * 0.15) + Math.sin(phase * 0.7) * 28;
      const grad = g.createLinearGradient(0, baseY, width, baseY);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.32, r % 2 === 0 ? palette.secondary : palette.accent);
      grad.addColorStop(0.68, palette.primary);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.strokeStyle = grad;
      g.globalAlpha = (0.045 + intensity * 0.055 + bass * 0.045) * (0.7 + 0.3 * Math.sin(phase));
      g.lineWidth = 1.2 + (r % 2) * 0.9;
      g.beginPath();
      for (let x = 0; x <= width; x += 64) {
        const u = x / width;
        const y = baseY + Math.sin(u * Math.PI * 2.6 - phase * 1.9) * (16 + bass * 16) +
          Math.cos(u * Math.PI * 4.5 + phase) * 6;
        if (x === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }

    // 4. Rising wind embers / moonlight dust (lightweight, zero shadowBlur)
    const dustCount = section.kind === 'chorus' ? 28 : section.kind === 'rap' ? 22 : 16;
    for (let i = 0; i < dustCount; i++) {
      const h1 = unitHash(i * 19 + 7);
      const h2 = unitHash(i * 37 + 13);
      const speed = 0.032 + h1 * 0.045 + (section.kind === 'chorus' ? 0.02 : 0);
      const life = (time * speed + h2) % 1;
      const x = ((h1 * 1.15 - 0.08 + life * 0.14 + Math.sin(life * 5 + i) * 0.025) % 1.08) * width;
      const y = height * (0.95 - life * 0.92);
      const alpha = Math.sin(life * Math.PI) * (0.16 + intensity * 0.24 + bass * 0.16);
      const radius = 1.1 + h2 * 2.0 + bass * 0.9;
      const col = i % 3 === 0 ? palette.secondary : i % 3 === 1 ? palette.accent : palette.primary;
      g.fillStyle = col;
      g.globalAlpha = alpha * 0.35;
      g.beginPath();
      g.arc(x, y, radius * 2.3, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = alpha;
      g.beginPath();
      g.arc(x, y, radius, 0, Math.PI * 2);
      g.fill();
    }

    g.restore();
  }

  // Beat-synced symmetric horizon soundwave behind Jack's shoulders (active on Intro, Chorus, Adlib, Rap, Outro)
  function drawHorizonWave(g, width, height, time, section, palette, audio, opacity) {
    if (opacity < 0.01) return;
    const bass = audio.bass;
    const mid = audio.mid;
    const bars = 44;
    const spanW = 1320;
    const startX = (width - spanW) / 2;
    const baseY = height * 0.77;
    const step = spanW / (bars - 1);

    g.save();
    for (let i = 0; i < bars; i++) {
      const u = i / (bars - 1);
      const distCenter = Math.abs(u - 0.5) * 2; // 0 at center, 1 at edges
      // Slightly quiet right behind chest center, richer flanking his shoulders
      const envelope = Math.sin(u * Math.PI) * (0.55 + 0.45 * Math.sin(distCenter * Math.PI * 0.85));
      const wave1 = 0.5 + 0.5 * Math.sin(time * 5.2 + i * 0.52);
      const wave2 = 0.5 + 0.5 * Math.cos(time * 3.1 - i * 0.34);
      const amp = (10 + (bass * 62 + mid * 34) * (0.45 + 0.55 * wave1 * wave2)) * envelope;
      const x = startX + i * step;

      const grad = g.createLinearGradient(x, baseY - amp, x, baseY + amp * 0.55);
      grad.addColorStop(0, palette.secondary);
      grad.addColorStop(0.55, palette.accent);
      grad.addColorStop(1, 'rgba(255,255,255,0)');

      g.fillStyle = grad;
      g.globalAlpha = opacity * (0.26 + 0.38 * envelope) * (0.78 + bass * 0.55);
      g.beginPath();
      g.roundRect(x - 3, baseY - amp, 6, amp * 1.55, 3);
      g.fill();
    }
    g.restore();
  }

  // 2026-11-29: Khách hàng yêu cầu hiệu ứng nhấn 2 chữ sau người to hơn; nâng kích thước lớn (tới ~325px), tách khoảng đệm thông minh 2 bên đầu chân dung (portraitCenter=816) và tự co chính xác theo cả scale lẫn biên khung hình 1600x900 để không bao giờ bị cắt chữ hay cắt dấu tiếng Việt ở mép trên/trái/phải.
  function drawGiantDepthWords(g, words, palette, progress, opacity, bass, options = {}) {
    if (!words?.length || opacity < 0.008) return;
    const width = Number(options.width) || 1600;
    const portraitX = Number(options.portraitX) || 816;
    const centerY = Number(options.centerY) || 312;
    const boost = Number(options.scaleBoost) || 1.0;
    const theatrical = Boolean(options.theatrical);

    const punch = easeOutBack(clamp(progress / 0.24));
    const scale = (0.88 + 0.12 * punch) * (1 + bass * 0.026) * boost;
    const maxScale = 1.05 * boost;
    const drift = (progress - 0.15) * 16;

    g.save();
    g.textBaseline = 'middle';
    g.lineJoin = 'round';

    const drawStyledWord = (text, x, y, fontSize, align) => {
      g.save();
      g.font = `700 ${fontSize}px ${FONT_MAIN}`;
      g.textAlign = align;

      // Soft wide atmospheric halo behind the giant glyph
      g.fillStyle = palette.depthB;
      g.globalAlpha = opacity * (theatrical ? 0.18 : 0.11);
      g.fillText(text, x, y + 10);

      // Rich vertical metallic/luminous gradient fill
      const grad = g.createLinearGradient(x, y - fontSize * 0.52, x, y + fontSize * 0.52);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.32, palette.depthA);
      grad.addColorStop(0.88, palette.depthB);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0.16)');

      g.fillStyle = grad;
      g.globalAlpha = opacity * (theatrical ? 0.38 : 0.28) * (0.9 + bass * 0.28);
      g.fillText(text, x, y);

      // Crisp bright editorial contour
      g.lineWidth = theatrical ? 3.3 : 2.8;
      g.strokeStyle = palette.depthA;
      g.globalAlpha = opacity * (theatrical ? 0.88 : 0.74);
      g.strokeText(text, x, y);

      // Subtle inner highlight rim
      g.lineWidth = 1.1;
      g.strokeStyle = '#ffffff';
      g.globalAlpha = opacity * (theatrical ? 0.44 : 0.30);
      g.strokeText(text, x, y - 1);
      g.restore();
    };

    if (words.length >= 2 && !options.centeredSingleLine) {
      const leftWord = words[0];
      const rightWord = words.slice(1).join(' ');
      const halfGap = 114 + bass * 6;
      const edgePad = 48;
      // Guarantee zero clipping on left, right, and top (including tall Vietnamese stacked accents like Ố/Ồ/Ắ)
      const availLeft = Math.max(260, (portraitX - edgePad) / maxScale - halfGap - 16);
      const availRight = Math.max(260, (width - portraitX - edgePad) / maxScale - halfGap - 16);
      const maxHeightSize = Math.floor(((centerY - 78) / 0.74) / maxScale);

      let fontSize = Math.min(theatrical ? 320 : 295, maxHeightSize);
      g.font = `700 ${fontSize}px ${FONT_MAIN}`;
      const lw = Math.max(1, g.measureText(leftWord).width);
      const rw = Math.max(1, g.measureText(rightWord).width);
      const fit = Math.min(1, availLeft / lw, availRight / rw);
      fontSize = Math.max(165, Math.round(fontSize * fit));

      g.translate(portraitX, centerY);
      g.scale(scale, scale);
      g.rotate(-0.018);
      drawStyledWord(leftWord, -halfGap - drift * 0.4, -8, fontSize, 'right');
      drawStyledWord(rightWord, halfGap + drift * 0.4, 16, fontSize, 'left');
    } else {
      const single = words.join(' ');
      const maxHeightSize = Math.floor(((centerY - 78) / 0.74) / maxScale);
      let fontSize = Math.min(options.centeredSingleLine ? 345 : 320, maxHeightSize);
      g.font = `700 ${fontSize}px ${FONT_MAIN}`;
      const sw = Math.max(1, g.measureText(single).width);
      fontSize = Math.max(180, Math.round(fontSize * Math.min(1, (width - 140) / maxScale / sw)));
      g.translate(options.centeredSingleLine ? width / 2 : portraitX + drift * 0.4, centerY);
      g.scale(scale, scale);
      if (!options.centeredSingleLine) g.rotate(-0.016);
      drawStyledWord(single, 0, 0, fontSize, 'center');
    }

    g.restore();
  }

  // 2026-11-29: Khách hàng góp ý tựa bài "SÓNG GIÓ" ở intro/outro không cần né đầu ca sĩ vì sẽ bị lệch; viết thẳng giữa khung hình chuẩn hàng ngang (centeredSingleLine: true).
  function drawIntroTitle(g, width, height, time, firstStart, options, palette, audio) {
    const bass = audio.bass;
    const enter = easeOutCubic(clamp((time - 0.6) / 1.4));
    const exit = 1 - ease(clamp((time - (firstStart - 1.8)) / 1.4));
    const alpha = enter * exit;
    if (alpha < 0.005) return;

    const titleWords = String(options?.songTitle || 'SÓNG GIÓ').trim().toLocaleUpperCase('vi-VN').split(/\s+/u);
    drawGiantDepthWords(g, titleWords, palette, clamp((time - 0.5) / 2.2), alpha * 0.96, bass, {
      width,
      portraitX: 816,
      centerY: 328,
      scaleBoost: 1.06,
      theatrical: true,
      centeredSingleLine: true
    });
  }

  function drawIntroForegroundCredits(g, width, height, time, firstStart, options, palette, audio) {
    const enter = easeOutCubic(clamp((time - 1.3) / 1.1));
    const exit = 1 - ease(clamp((time - (firstStart - 1.6)) / 1.2));
    const alpha = enter * exit;
    if (alpha < 0.005) return;

    const artist = String(options?.artist || 'JACK × K-ICM').replace(/,/g, '  × ').toLocaleUpperCase('vi-VN');
    const spaced = artist.split('').join(' ');

    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';

    // Top editorial artist crest above portrait
    g.font = `600 18px ${FONT_SUB}`;
    const label = `✦   ${spaced}   ✦`;
    const tw = g.measureText(label).width;
    const topX = width / 2;
    const topY = 92;
    const span = 120;

    const gradL = g.createLinearGradient(topX - tw / 2 - span - 18, topY, topX - tw / 2 - 18, topY);
    gradL.addColorStop(0, 'rgba(255,255,255,0)');
    gradL.addColorStop(1, palette.secondary);
    g.strokeStyle = gradL;
    g.lineWidth = 1.5;
    g.globalAlpha = alpha * 0.85;
    g.beginPath();
    g.moveTo(topX - tw / 2 - span - 18, topY);
    g.lineTo(topX - tw / 2 - 18, topY);
    g.stroke();

    const gradR = g.createLinearGradient(topX + tw / 2 + 18, topY, topX + tw / 2 + span + 18, topY);
    gradR.addColorStop(0, palette.secondary);
    gradR.addColorStop(1, 'rgba(255,255,255,0)');
    g.strokeStyle = gradR;
    g.beginPath();
    g.moveTo(topX + tw / 2 + 18, topY);
    g.lineTo(topX + tw / 2 + span + 18, topY);
    g.stroke();

    g.fillStyle = palette.primary;
    g.globalAlpha = alpha * 0.94;
    g.fillText(label, topX, topY);

    // Subtle poetic side captions flanking lower edges during intro
    g.font = `500 15px ${FONT_SUB}`;
    g.globalAlpha = alpha * 0.62;
    g.fillStyle = palette.secondary;
    g.textAlign = 'left';
    g.fillText('HỒNG TRẦN TRÊN ĐÔI CÁNH TAY', 96, height - 74);
    g.textAlign = 'right';
    g.fillText('BÃO TỐ PHÍA SAU · LYRIC EDITION', width - 96, height - 74);
    g.restore();
  }

  function drawOutroSignature(g, width, height, time, lastEnd, palette, options, audio) {
    const local = time - (lastEnd + 0.3);
    if (local <= 0) return;
    const enter = easeOutCubic(clamp(local / 1.1));
    const fade = options?.duration ? 1 - ease(clamp((time - (options.duration - 1.2)) / 1.1)) : 1;
    const alpha = enter * fade;
    if (alpha < 0.008) return;

    const titleWords = String(options?.songTitle || 'SÓNG GIÓ').trim().toLocaleUpperCase('vi-VN').split(/\s+/u);
    drawGiantDepthWords(g, titleWords, palette, clamp(local / 2.2), alpha * 0.72, audio.bass, {
      width,
      portraitX: 816,
      centerY: 345,
      scaleBoost: 1.0,
      theatrical: false,
      centeredSingleLine: true
    });
  }

  // Render a kinetic word-by-word phrase row with live vocal illumination, micro-lift, and smooth curved wind-mist exit
  function drawKineticRow(g, row, centerX, centerY, time, wind, rowOpacity, section, palette, dirSide, bass) {
    if (rowOpacity < 0.008 || !row.words?.length) return;
    const isRap = section.kind === 'rap';
    const isChorus = section.kind === 'chorus';
    const isAdlib = section.kind === 'adlib';

    g.save();
    g.font = `700 ${row.size}px ${FONT_MAIN}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';

    // Subtle glowing progress hairline beneath active editorial rows (Verse / Chorus / Prechorus / Outro)
    if (!isRap && wind < 0.65 && rowOpacity > 0.15) {
      const span = Math.max(0.15, row.end - row.start);
      const prog = clamp((time - row.start) / span);
      const lineW = row.width * Math.max(0.08, prog);
      const lineY = centerY + row.size * 0.62;
      const lineLeft = dirSide < 0 ? centerX - row.width / 2 : centerX + row.width / 2 - lineW;
      const grad = g.createLinearGradient(lineLeft, lineY, lineLeft + lineW, lineY);
      grad.addColorStop(0, dirSide < 0 ? palette.accent : 'rgba(255,255,255,0)');
      grad.addColorStop(1, dirSide < 0 ? 'rgba(255,255,255,0)' : palette.accent);
      g.strokeStyle = grad;
      g.lineWidth = isChorus ? 2.6 : 1.8;
      g.globalAlpha = rowOpacity * (1 - wind * 1.4) * (isChorus ? 0.82 : 0.56);
      g.beginPath();
      g.moveTo(lineLeft, lineY);
      g.lineTo(lineLeft + lineW, lineY);
      g.stroke();
    }

    // Draw each word with synchronized vocal timing
    for (let i = 0; i < row.words.length; i++) {
      const w = row.words[i];
      const u = row.words.length > 1 ? i / (row.words.length - 1) : 0.5;
      // Dissolve sweeps outward from the inner edge near portrait toward outer edge so text never crosses Jack's face!
      const dissolveOrder = dirSide < 0 ? (1 - u) : u;
      const wordDissolve = wind > 0 ? ease((wind - (0.04 + dissolveOrder * 0.48)) / 0.34) : 0;
      if (wordDissolve >= 0.995) continue;

      const dur = Math.max(0.08, w.end - w.start);
      const isUpcoming = time < w.start;
      const isActive = time >= w.start && time <= w.end + 0.08;
      const spokenProgress = isUpcoming ? 0 : clamp((time - w.start) / Math.min(0.18, dur * 0.65));
      const activeBell = isActive ? Math.sin(clamp((time - w.start) / (dur + 0.08)) * Math.PI) : 0;

      // Word entry animation: when giant depth leads or on Chorus/Rap, remaining words literally JUMP IN crisply on their beat!
      let wordAlpha;
      let wordLift = 0;
      let wordScale = 1;
      if (isRap) {
        // Rap snaps/jumps in sharply right as spoken!
        const jump = easeOutBack(clamp((time - (w.start - 0.05)) / 0.14));
        const vis = easeOutCubic(clamp((time - (w.start - 0.05)) / 0.09));
        wordAlpha = vis;
        wordLift = (1 - jump) * 26 - activeBell * 4;
        wordScale = 0.86 + 0.14 * jump + activeBell * 0.085;
      } else if (isChorus || row.jumpMode) {
        // Crisp spring jump-in synchronized to each word's vocal onset!
        const jump = easeOutBack(clamp((time - (w.start - 0.07)) / 0.22));
        const vis = easeOutCubic(clamp((time - (w.start - 0.07)) / 0.13));
        wordAlpha = vis;
        wordLift = (1 - jump) * 28 - activeBell * 6;
        wordScale = 0.84 + 0.16 * jump + activeBell * (0.07 + bass * 0.035);
      } else {
        // Verse / Bridge / Prechorus / Outro (without giant head): upcoming softly primed, active glides up & glows
        wordAlpha = isUpcoming ? 0.34 : 0.88 + 0.12 * activeBell;
        wordLift = (isUpcoming ? 5 : (1 - spokenProgress) * 5) - activeBell * 4.5;
        wordScale = 1.0 + activeBell * 0.055;
      }

      // Outward curved wind-mist exit (sweeps away from portrait center, never into the face!)
      const outShiftX = dirSide * wordDissolve * wordDissolve * (isRap ? 64 : 145);
      const outShiftY = -wordDissolve * (isRap ? 14 : 34 + Math.sin(u * 4 + i) * 10);
      const wx = centerX + w.cx + outShiftX;
      const wy = centerY + wordLift + outShiftY;
      const alpha = rowOpacity * wordAlpha * (1 - wordDissolve);
      if (alpha < 0.01) continue;

      g.save();
      g.translate(wx, wy);
      g.scale(wordScale, wordScale);

      // Echo ghost trail for Adlib ("AY YAH, AY YAH, ...")
      if (isAdlib && activeBell > 0.05) {
        g.fillStyle = palette.accent;
        g.globalAlpha = alpha * activeBell * 0.26;
        g.fillText(w.word, dirSide * 10, -4);
      }

      // Crisp dark contrast drop shadow
      g.fillStyle = 'rgba(7, 9, 18, 0.82)';
      g.globalAlpha = alpha * 0.85;
      g.fillText(w.word, 0, 3.5);

      // Luminous soft halo on the active sung word (no expensive shadowBlur)
      if (activeBell > 0.05) {
        g.strokeStyle = isChorus || isRap ? palette.accent : palette.secondary;
        g.lineWidth = isChorus ? 7 : 5;
        g.lineJoin = 'round';
        g.globalAlpha = alpha * activeBell * 0.24;
        g.strokeText(w.word, 0, 0);
      }

      // Main glyph fill — active word flares luminous white/gold, settled word uses row color
      if (isActive) {
        const activeColor = (isRap && i >= row.words.length - 2) ? palette.accent : '#ffffff';
        g.fillStyle = activeColor;
      } else {
        g.fillStyle = row.color;
      }
      g.globalAlpha = alpha;
      g.fillText(w.word, 0, 0);

      g.restore();

      // Silky tapered wind-wisp trails emitted cleanly outward during exit (replaces boxy fillRect pixels!)
      if (!isRap && wordDissolve > 0.06 && wordDissolve < 0.96) {
        const wispCount = 5;
        for (let k = 0; k < wispCount; k++) {
          const seed = unitHash(i * 97 + k * 31 + Math.round(row.start * 10));
          const age = clamp((wordDissolve - seed * 0.18) / 0.82);
          if (age <= 0 || age >= 1) continue;
          const wAlpha = Math.sin(age * Math.PI) * rowOpacity * (0.28 + seed * 0.42);
          const rx = wx + (seed - 0.5) * w.width * 0.72 + dirSide * (age ** 1.35) * (95 + seed * 155);
          const ry = wy + (unitHash(i * 53 + k * 17) - 0.5) * row.size * 0.72 - age * (24 + seed * 56) +
            Math.sin(age * 5.5 + seed * 6) * 10;
          const len = 10 + seed * 24 + age * 28;
          g.save();
          g.strokeStyle = seed > 0.55 ? palette.secondary : palette.primary;
          g.lineWidth = 1.1 + seed * 1.4;
          g.lineCap = 'round';
          g.globalAlpha = wAlpha;
          g.beginPath();
          g.moveTo(rx, ry);
          g.quadraticCurveTo(rx + dirSide * len * 0.5, ry - 4, rx + dirSide * len, ry - 2);
          g.stroke();
          g.restore();
        }
      }
    }

    g.restore();
  }

  function drawPortrait(g, portrait, time, audio, section) {
    const bass = audio.bass;
    const bob = Math.cos(time * 0.42) * 2.5 - bass * (section.kind === 'chorus' || section.kind === 'rap' ? 4.5 : 2.2);
    g.save();
    g.translate(0, bob);
    portrait();
    g.restore();
  }

  function draw(g, cues, time, width, height, styleKey, makeArtwork, options) {
    const index = cues.findLastIndex(cue => cue.start <= time);
    const cue = cues[index];
    const next = cues[index + 1];
    const exit = cue && windowFor(cue, next);
    const audio = audioPulseAt(options, time);
    const firstStart = cues[0]?.start ?? 20.78;
    const lastCue = cues[cues.length - 1];
    const isIntroWindow = time < firstStart;
    const isOutroTail = lastCue && time > lastCue.end + 0.35;

    const activeCue = exit && time < exit.end ? cue : null;
    const section = isIntroWindow
      ? { kind: 'intro', paletteKey: 'intro', intensity: 0.55 }
      : isOutroTail
        ? { kind: 'outro', paletteKey: 'outro', intensity: 0.48 }
        : detectSection(activeCue || cue || cues[0], Math.max(0, index), cues);
    const palette = CHAPTER_PALETTES[section.paletteKey] || CHAPTER_PALETTES.verseA;

    if (options) {
      drawAtmosphere(g, width, height, time, section, palette, audio);
      // Horizon soundwave behind portrait on Intro, Chorus, Adlib, Rap, and Interludes
      const waveOpacity = isIntroWindow
        ? easeOutCubic(clamp((time - 0.5) / 1.5)) * (1 - ease(clamp((time - (firstStart - 1.2)) / 1.1))) * 0.95
        : section.kind === 'chorus' ? 0.85
          : section.kind === 'rap' ? 0.78
            : section.kind === 'adlib' ? 0.72
              : (!activeCue && !isOutroTail) ? 0.55
                : 0.22;
      drawHorizonWave(g, width, height, time, section, palette, audio, waveOpacity);
    }

    // Intro or Interlude or Outro tail (no active lyric cue)
    if (!activeCue) {
      if (options) {
        if (isIntroWindow) drawIntroTitle(g, width, height, time, firstStart, options, palette, audio);
        if (isOutroTail) drawOutroSignature(g, width, height, time, lastCue.end, palette, options, audio);
        drawPortrait(g, options.portrait, time, audio, section);
        if (isIntroWindow) drawIntroForegroundCredits(g, width, height, time, firstStart, options, palette, audio);
      }
      return;
    }

    // Cache cue layout per cue + style
    if (cachedLayout?.cue !== cue || cachedLayout?.key !== styleKey || cachedLayout?.editorial !== options?.editorial) {
      const layout = options
        ? buildCueLayout(g, cue, index, cues, options)
        : {
          section,
          palette,
          rows: [{
            ...measureRowLayout(g, buildWordMarks(cue, cue.text.trim().split(/\s+/u)), 68, width * 0.86),
            start: cue.start,
            end: cue.end,
            color: '#fff7ef',
            accent: '#d0b5ff'
          }],
          depth: null,
          isBridgeEcho: false
        };
      cachedLayout = { cue, key: styleKey, editorial: options?.editorial, layout };
    }

    const { rows, depth, isBridgeEcho } = cachedLayout.layout;
    const wind = clamp((time - exit.start) / Math.max(0.08, exit.end - exit.start));
    const elapsed = time - cue.start;
    const cueSpan = Math.max(0.25, cue.end - cue.start);
    const fadeIn = Math.min(section.kind === 'rap' ? 0.08 : 0.16, cueSpan * 0.18);
    const baseOpacity = ease(elapsed / Math.max(0.04, fadeIn));

    // 1. Giant 2-word behind-portrait emphasis (always cleanly layered BEHIND portrait!)
    let depthVisible = false;
    if (options && depth) {
      const depthLead = Math.min(0.18, cueSpan * 0.15);
      const depthElapsed = time - (depth.start - depthLead);
      if (depthElapsed > 0) {
        depthVisible = true;
        const depthDur = Math.max(0.35, exit.end - (depth.start - depthLead));
        const depthProg = clamp(depthElapsed / depthDur);
        const depthEnter = easeOutCubic(clamp(depthElapsed / 0.24));
        const depthExit = 1 - ease(clamp((wind - 0.22) / 0.78));
        let callPulse = 0;
        if (depth.pulseTimes?.length) {
          for (const pt of depth.pulseTimes) {
            const dt = time - pt;
            if (dt >= 0 && dt < 0.45) callPulse = Math.max(callPulse, Math.sin((dt / 0.45) * Math.PI));
          }
        }
        drawGiantDepthWords(g, depth.words, palette, depthProg, depthEnter * depthExit, Math.min(1, audio.bass + callPulse * 0.75), {
          width,
          portraitX: 816,
          centerY: isBridgeEcho ? 320 : 306,
          scaleBoost: depth.scaleBoost * (1 + callPulse * 0.045),
          theatrical: depth.theatrical
        });
      }
    }

    // 2. Portrait layer (never snaps layers mid-wind!)
    if (options) drawPortrait(g, options.portrait, time, audio, section);

    // 3. Foreground kinetic typography (distinct layout per chapter!)
    if (!options) {
      drawKineticRow(g, rows[0], width / 2, height / 2, time, wind, baseOpacity, section, palette, 1, audio.bass);
      return;
    }

    // Bridge iconic 3-word echo lines ("VÁ QUÀNG RỒI", "PHÚT BỒI HỒI", "Ở LẠI ĐI"):
    // Giant behind-portrait already displays the complete phrase — zero duplicate small foreground text!
    if (isBridgeEcho || !rows.length) {
      return;
    }

    // Mark remaining foreground rows to jump in energetically whenever giant head/tail depth is active
    for (const r of rows) r.jumpMode = Boolean(depth);

    // Rap chapter: fast stacked 2-line kinetic column alternating sides every 2 cues (zero eye ping-pong!)
    if (section.kind === 'rap') {
      const rapRight = Math.floor(index / 2) % 2 === 1;
      const side = rapRight ? 1 : -1;
      const anchorX = rapRight ? width - 86 : 86;
      // Place cleanly below giant depth typography when a punchline stamp is active
      const blockTopY = depth ? (rows.length > 1 ? 504 : 538) : (rows.length > 1 ? 386 : 426);
      const lineGap = 82;

      // Crisp vertical neon beat-accent bar on outer edge of the stacked Rap block
      const barH = rows.length > 1 ? 152 : 72;
      const barX = rapRight ? width - 58 : 58;
      const barY = blockTopY - 34;
      g.save();
      const barGrad = g.createLinearGradient(barX, barY, barX, barY + barH);
      barGrad.addColorStop(0, palette.accent);
      barGrad.addColorStop(1, palette.secondary);
      g.fillStyle = barGrad;
      g.globalAlpha = baseOpacity * (1 - wind) * (0.82 + audio.bass * 0.18);
      g.beginPath();
      g.roundRect(barX - 3, barY, 6, barH, 3);
      g.fill();
      g.restore();

      for (let r = 0; r < rows.length; r++) {
        const row = rows[r];
        const rowAge = time - row.start + (r > 0 ? 0.08 : 0);
        const entry = 1 - easeOutCubic(clamp(rowAge / 0.14));
        const rowOpacity = r > 0 ? baseOpacity * ease(clamp(rowAge / 0.10)) : baseOpacity;
        const cx = (rapRight ? anchorX - row.width / 2 : anchorX + row.width / 2) + side * 24 * entry;
        const cy = blockTopY + r * lineGap;
        drawKineticRow(g, row, cx, cy, time, wind, rowOpacity, section, palette, side, audio.bass);
      }
      return;
    }

    // Editorial Dual-Side (Verse / Chorus / Pre-Chorus / Bridge Lead / Adlib / Outro)
    // Vary vertical rhythm gently per couplet, and drop cleanly below the giant behind-portrait letters whenever depth emphasis is active!
    const coupletFlip = Math.floor(index / 2) % 2 === 1;
    const depthDrop = depth ? 124 : 0;
    const chorusLift = section.kind === 'chorus' && !depth ? -16 : 0;

    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      const right = rows.length > 1 ? r === 1 : index % 2 === 0;
      const side = right ? 1 : -1;
      const entryLead = r > 0 ? 0.14 : 0;
      const rowAge = time - row.start + entryLead;
      const entry = 1 - easeOutCubic(clamp(rowAge / Math.min(0.28, cueSpan * 0.30)));
      const rowOpacity = r > 0 ? baseOpacity * ease(clamp(rowAge / 0.15)) : baseOpacity;

      // Clear margin from portrait head & shoulders (extra wide clearance when positioned lower alongside jacket shoulders)
      const margin = 72;
      const innerLeft = depth ? 548 : 614;
      const innerRight = depth ? 1084 : 1018;
      const maxEdge = right ? width - margin - row.width / 2 : margin + row.width / 2;
      const idealCenter = right ? (depth ? 1318 : 1278) : (depth ? 302 : 342);
      const sideCenter = right
        ? Math.min(maxEdge, Math.max(innerRight + row.width / 2, idealCenter))
        : Math.max(maxEdge, Math.min(innerLeft - row.width / 2, idealCenter));

      const baseY = rows.length > 1
        ? (right ? (coupletFlip ? 404 : 458) : (coupletFlip ? 450 : 396))
        : (right ? 436 : 418);

      const x = sideCenter + side * 30 * entry;
      const y = Math.min(595, baseY + depthDrop + chorusLift) + 12 * entry;
      drawKineticRow(g, row, x, y, time, wind, rowOpacity, section, palette, side, audio.bass);
    }
  }

  return { draw, windowFor, _smartSplitIndex: smartSplitIndex, _pickDepthEmphasis: pickDepthEmphasis, _detectSection: detectSection };
})();
