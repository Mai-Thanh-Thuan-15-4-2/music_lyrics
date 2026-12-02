(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const canvas = $('scene'),
    ctx = canvas.getContext('2d', { alpha: false });
  const mobileCanvas = $('mobileScene');
  const mobileCtx = mobileCanvas?.getContext('2d', { alpha: false });
  const W = 1600,
    H = 900,
    EXPORT_W = 1920,
    EXPORT_H = 1080;
  const audio = $('audio');
  const KEY = 'nebula_lyric_project_v3';
  const LOCAL_API_BASE =
    location.protocol === 'file:' ||
    ((location.hostname === 'localhost' || location.hostname === '127.0.0.1') && location.port !== '3456')
      ? 'http://127.0.0.1:3456'
      : '';
  const DEBUG_LOG_KEY = 'nebula_debug_log_v2';
  let debugEntries = JSON.parse(localStorage.getItem(DEBUG_LOG_KEY) || '[]');
  function debugLog(message, details) {
    const entry = `[${new Date().toLocaleTimeString()}] ${message}${details ? ` ${JSON.stringify(details)}` : ''}`;
    debugEntries = [...debugEntries.slice(-199), entry];
    localStorage.setItem(DEBUG_LOG_KEY, JSON.stringify(debugEntries));
    console.log('[Nebula]', entry);
    const output = $('debugLogText');
    if (output) output.textContent = debugEntries.join('\n');
  }

  const DEFAULT_LYRICS = [
    {
      id: 1,
      start: 0,
      end: 4.3,
      text: 'Giữa ngân hà vạn vì sao sáng',
      mode: 'queue',
      timingIn: 0.75,
      timingMid: 1.5,
      timingOut: 0.75
    },
    {
      id: 2,
      start: 4.5,
      end: 9.3,
      text: 'Giai điệu trôi qua những giấc mơ đêm',
      mode: 'queue',
      timingIn: 0.75,
      timingMid: 1.5,
      timingOut: 0.75
    },
    {
      id: 3,
      start: 9.6,
      end: 15.5,
      text: 'Và tim vẫn ngân nga lời hát\nChỉ dành cho riêng chúng ta',
      mode: 'queue',
      timingIn: 0.75,
      timingMid: 1.5,
      timingOut: 0.75
    }
  ];

  // 2026-11-07: Khách hàng muốn có tùy chọn 'none' (Không dùng hiệu ứng) và kiểu chạy chữ 'queue' (cuộn hàng đợi: từ dưới nhỏ lên giữa to rồi lên trên nhỏ lại biến mất); trước đó thiếu 'none' và 'queue' nên bắt buộc chọn hiệu ứng cũ, do đó cần bổ sung 'none' và 'queue' vào VALID_WEATHERS / VALID_MODES và đặt 'queue' làm mặc định.
  const VALID_WEATHERS = ['none', 'galaxy', 'sun', 'snow', 'rain', 'petal'];
  const VALID_MODES = ['queue', 'bounce', 'soft', 'slide', 'none', 'poem', 'percussion', 'fall-dust'];

  const DEFAULT = {
    weather: 'galaxy',
    density: 65,
    dim: 38,
    font: 'oswald',
    position: 'center',
    lyricMode: 'queue',
    lyricDirection: 'up',
    fontSize: 60,
    glow: 68,
    textColor: '#ffffff',
    accentColor: '#ffffff',
    lyrics: DEFAULT_LYRICS
  };

  let data = structuredClone(DEFAULT);

  // 2026-11-07: Khách hàng mong muốn giao diện mặc định mang phong cách Galaxy và giữ đúng cấu hình dự án đã lưu kèm timing riêng từng đoạn lời; trước đó bộ lọc chỉ nhận 4 thời tiết cũ và thiếu timingIn/timingMid/timingOut trên từng đoạn, nên cần kiểm tra hợp lệ VALID_WEATHERS và chuẩn hóa timingIn/timingMid/timingOut cho mỗi câu lời.
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && Array.isArray(saved.lyrics)) {
      const restoredFont = ['oswald', 'vietnam', 'elegant', 'modern', 'poetic'].includes(saved.font)
        ? saved.font
        : 'oswald';
      const restoredWeather = VALID_WEATHERS.includes(saved.weather) ? saved.weather : 'galaxy';
      const restoredMode = VALID_MODES.includes(saved.lyricMode)
        ? saved.lyricMode
        : VALID_MODES.includes(saved.lyrics[0]?.mode)
        ? saved.lyrics[0].mode
        : 'queue';
      data = {
        ...data,
        ...saved,
        weather: restoredWeather,
        font: restoredFont,
        lyricMode: restoredMode,
        fontSize: Number(saved.fontSize) || 60,
        lyrics: saved.lyrics
          .filter((x) => x && typeof x.text === 'string')
          .map((x) => ({
            ...x,
            id: x.id || Date.now() + Math.random(),
            text: x.text,
            icon: String(x.icon || ''),
            words: Array.isArray(x.words) ? x.words : undefined,
            start: Math.max(0, Number(x.start) || 0),
            end: Math.max(0, Number(x.end) || 0),
            mode: restoredMode,
            timingIn: Math.max(0.1, Number(x.timingIn) || 0.75),
            timingMid: Math.max(0, Number(x.timingMid ?? 1.5)),
            timingOut: Math.max(0.1, Number(x.timingOut) || 0.75)
          }))
      };
    }
  } catch (e) {
    /* ignore corrupted storage */
  }

  let background = null,
    imageURL = null,
    audioURL = null,
    activeAudioBlob = null,
    audioReady = false;
  let imageRequest = 0;
  let motionBackground = null;
  let motionBackgroundRequest = 0;
  let fixedNeonForeground = null;
  let fixedNeonRequest = 0;
  let pcmBuffer = null,
    pcmReady = false,
    pcmSource = null,
    pcmOffset = 0,
    pcmStartWall = 0;
  let playing = false,
    demoTime = 1.15,
    lastStamp = 0,
    activeId = null,
    selectedSegId = null,
    previewSegId = null,
    previewSegEnd = null,
    stickers = [],
    selectedStickerId = null,
    audioGeneration = 0,
    canvasStickerInteracted = false,
    exportRecorder = null,
    exportStream = null;
  let audioContext = null,
    audioSource = null,
    audioDestination = null,
    recordingChunks = [];
  let toastTimeout = 0,
    saveWorkspaceTimer = 0,
    saveStickersTimer = 0;

  // 2026-11-07: Khách hàng phản ánh bấm Phát thử bị lag và khi tắt mở lại bị mất tiến trình đang làm dở; bổ sung IndexedDB (nebula_studio_idb) để cache toàn bộ file nhạc/YouTube Blob, ảnh nền, ảnh/GIF tách nền cùng tiến trình, kết hợp giải mã nhạc sang AudioBuffer trong RAM để phát thử và tua 0ms không độ trễ.
  const IDB_NAME = 'nebula_studio_idb';
  const IDB_STORE = 'kv';
  let idbPromise = null;

  function openStudioIdb() {
    if (idbPromise) return idbPromise;
    idbPromise = new Promise((resolve) => {
      if (!('indexedDB' in window)) return resolve(null);
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });
    return idbPromise;
  }

  async function idbGet(key) {
    const db = await openStudioIdb();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
  }

  async function idbSet(key, val) {
    const db = await openStudioIdb();
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(val, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) {
        resolve(false);
      }
    });
  }

  function ensureAudioContextSync() {
    if (!audioContext) {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      audioDestination = audioContext.createMediaStreamDestination();
    }
    return audioContext;
  }

  function stopPcmSource() {
    if (pcmSource) {
      try {
        pcmSource.onended = null;
        pcmSource.stop();
        pcmSource.disconnect();
      } catch (e) {}
      pcmSource = null;
    }
  }

  function startPcmSourceAt(offsetSec) {
    if (!pcmReady || !pcmBuffer) return;
    ensureAudioContextSync();
    if (audioContext.state === 'suspended') {
      audioContext.resume().catch(() => {});
    }
    stopPcmSource();
    const clamped = clamp(offsetSec, 0, Math.max(0, pcmBuffer.duration - 0.01));
    pcmOffset = clamped;
    pcmStartWall = audioContext.currentTime;
    const src = audioContext.createBufferSource();
    src.buffer = pcmBuffer;
    src.connect(audioContext.destination);
    if (audioDestination) src.connect(audioDestination);
    src.start(0, clamped);
    pcmSource = src;
  }

  const seed = (n) => {
    const r = Math.sin(n * 127.1 + 15.7) * 43758.5453;
    return r - Math.floor(r);
  };

  const particles = Array.from({ length: 240 }, (_, i) => ({
    x: seed(i + 10),
    y: seed(i + 201),
    v: seed(i + 500),
    z: seed(i + 900),
    phase: seed(i + 1200) * Math.PI * 2,
    hue: i % 4
  }));

  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const smooth = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  };
  const outCubic = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const inOutCubic = (x) => {
    x = clamp(x);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };
  const outBack = (x) => {
    x = clamp(x);
    const c = 1.70158;
    return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
  };
  const mod = (a, b) => ((a % b) + b) % b;

  const secText = (t) => {
    t = Math.max(0, Number(t) || 0);
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    const cs = Math.floor((t - Math.floor(t)) * 100 + 0.0001);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  };

  const parseTime = (s) => {
    if (typeof s === 'number') return s;
    s = String(s).trim().replace(',', '.');
    if (/^\d+(\.\d+)?$/.test(s)) return Number(s);
    const a = s.split(':').map(Number);
    if (a.some((x) => !Number.isFinite(x)) || a.length > 3) return NaN;
    return a.reduce((v, n) => v * 60 + n, 0);
  };

  let historyReady = false, historyApplying = false, historyTimer = 0;
  let undoStack = [], redoStack = [], historyCurrent = null;
  const historySnapshot = () => ({data: structuredClone(data), stickers: stickers.map(st => ({...st})), selectedSegId, selectedStickerId});
  const historyKey = state => JSON.stringify([state.data, state.stickers.map(st => Object.fromEntries(Object.entries(st).filter(([k,v]) => v === null || ['string','number','boolean'].includes(typeof v))))]);
  function updateHistoryButtons() {
    $('undoBtn').disabled = !undoStack.length;
    $('redoBtn').disabled = !redoStack.length;
  }
  function commitHistory() {
    clearTimeout(historyTimer);
    if (!historyReady || historyApplying) return;
    const next = historySnapshot();
    if (historyKey(next) !== historyKey(historyCurrent)) {
      undoStack.push(historyCurrent);
      if (undoStack.length > 50) undoStack.shift();
      redoStack = []; historyCurrent = next;
    }
    updateHistoryButtons();
  }
  function scheduleHistory() {
    if (!historyReady || historyApplying) return;
    clearTimeout(historyTimer); historyTimer = setTimeout(commitHistory, 350);
  }
  function travelHistory(redo) {
    commitHistory();
    const source = redo ? redoStack : undoStack;
    if (!source.length || capturing()) return;
    (redo ? undoStack : redoStack).push(historyCurrent);
    const state = source.pop(); historyApplying = true;
    pause(); data = structuredClone(state.data); stickers = state.stickers.map(st => ({...st}));
    selectedSegId = state.selectedSegId; selectedStickerId = state.selectedStickerId;
    applyData(); buildStickerList(); persist(); persistStickers();
    historyCurrent = historySnapshot(); historyApplying = false; updateHistoryButtons();
  }
  $('undoBtn').addEventListener('click', () => travelHistory(false));
  $('redoBtn').addEventListener('click', () => travelHistory(true));
  document.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key !== 'z' && key !== 'y') return;
    if (e.target.matches('input, textarea, [contenteditable]')) return;
    e.preventDefault(); travelHistory(key === 'y' || e.shiftKey);
  });
  document.addEventListener('pointerdown', commitHistory, true);
  document.addEventListener('focusout', commitHistory);
  const persist = () => {
    scheduleHistory();
    try {
      const payload = {
        ...data,
        _selectedSegId: selectedSegId,
        _selectedStickerId: selectedStickerId,
        _updatedAt: Date.now()
      };
      const jsonStr = JSON.stringify(payload);
      localStorage.setItem(KEY, jsonStr);
      clearTimeout(saveWorkspaceTimer);
      saveWorkspaceTimer = setTimeout(() => {
        fetch(`${LOCAL_API_BASE}/api/workspace`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: jsonStr
        }).catch(() => {});
      }, 350);
    } catch (e) {}
  };

  function persistStickers() {
    scheduleHistory();
    clearTimeout(saveStickersTimer);
    saveStickersTimer = setTimeout(() => {
      const records = stickers
        .filter((s) => s && (s.type === 'text' || s.blob))
        .map((s) => ({
          id: s.id,
          type: s.type === 'text' ? 'text' : 'image',
          name: s.name,
          text: s.text || '',
          font: s.font || 'oswald',
          textColor: s.textColor || '#ffffff',
          glowColor: s.glowColor || '#a78bfa',
          effectIn: s.effectIn || 'fade',
          effectOut: s.effectOut || 'fade',
          effectDuration: s.effectDuration || 0.45,
          blob: s.blob || null,
          x: s.x,
          y: s.y,
          scale: s.scale,
          opacity: s.opacity,
          layer: s.layer,
          alwaysOn: s.alwaysOn,
          start: s.start,
          end: s.end,
          removeBg: s.removeBg,
          bgColor: s.bgColor,
          tolerance: s.tolerance,
          beatGlow: s.beatGlow || null
        }));
      idbSet('active_stickers', records);
    }, 220);
  }

  const toast = (s) => {
    const e = $('toast');
    if (!e) return;
    e.textContent = s;
    e.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => e.classList.remove('show'), 3600);
  };

  // 2026-11-07: Khách hàng dùng thanh timeline để tua và bấm Phát thử liên tục; ưu tiên đọc thời gian từ pcmBuffer (AudioBuffer trong RAM) để phản hồi tức thì 0ms, sau đó tới thẻ <audio>, ytPlayer và demoTime.
  const totalTime = () => {
    if (pcmReady && pcmBuffer && pcmBuffer.duration > 0) return pcmBuffer.duration;
    if (audioReady && isFinite(audio.duration) && audio.duration > 0) return audio.duration;
    return Math.max(20, ...data.lyrics.map((x) => x.end + 2));
  };

  const time = () => {
    if (pcmReady && pcmBuffer) {
      if (!playing) return pcmOffset;
      const cur = pcmOffset + (audioContext.currentTime - pcmStartWall);
      return clamp(cur, 0, pcmBuffer.duration);
    }
    if (audioReady) return audio.currentTime;
    return demoTime;
  };

  function setTime(t) {
    const v = clamp(t, 0, totalTime());
    if (pcmReady && pcmBuffer) {
      pcmOffset = v;
      if (playing) {
        startPcmSourceAt(v);
      }
    } else if (audioReady) {
      audio.currentTime = v;
    } else {
      demoTime = v;
    }
    draw(v);
    updateTransport(v);
  }

  // 2026-11-15: Khách hàng yêu cầu chuyển bộ chọn hiệu ứng hoạt ảnh xuống phần cài đặt chung ("Typography & ánh sáng chữ") để áp dụng đồng bộ cho toàn bài; trước đó chỉ nằm lẻ ở từng đoạn lời khiến khó chỉnh chung, nên đồng bộ #lyricModeSelect vào applyData() và dùng chung data.lyricMode.
  function applyData() {
    syncBeatControls();
    const setV = (id, val) => {
      const el = $(id);
      if (el) el.value = String(val);
    };
    setV('density', data.density);
    setV('dim', data.dim);
    setV('fontSelect', data.font);
    setV('positionSelect', data.position);
    setV('directionSelect',data.lyricDirection==='down'?'down':'up');
    setV('lyricModeSelect', VALID_MODES.includes(data.lyricMode) ? data.lyricMode : (data.lyrics[0]?.mode || 'queue'));
    setV('fontSize', data.fontSize);
    setV('glow', data.glow);
    setV('textColor', data.textColor);
    setV('accentColor', data.accentColor);
    ['density', 'dim', 'glow'].forEach((k) => {
      const el = $(k + 'Val');
      if (el) el.textContent = data[k] + '%';
    });
    if ($('fontSizeVal')) $('fontSizeVal').textContent = data.fontSize + ' px';
    document
      .querySelectorAll('.weather')
      .forEach((el) => el.classList.toggle('selected', el.dataset.weather === data.weather));
    clearAllTextArtworks();
    buildList();
    draw(time());
  }

  function validSegment(seg) {
    if (seg.end <= seg.start) seg.end = seg.start + 0.5;
    seg.start = Math.max(0, seg.start);
    seg.end = Math.max(0, seg.end);
    seg.timingIn = Math.max(0.1, Number(seg.timingIn) || 0.75);
    seg.timingMid = Math.max(0, Number(seg.timingMid ?? 1.5));
    seg.timingOut = Math.max(0.1, Number(seg.timingOut) || 0.75);
  }

  function sortedLyrics() {
    return [...data.lyrics].sort((a, b) => a.start - b.start);
  }

  function escapeHtml(s) {
    return String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;'
        })[c]
    );
  }

  // 2026-11-07: Khách hàng cần thanh thời gian tương tác ngay tại chỗ chỉnh thời điểm bắt đầu/kết thúc để kéo qua lại và bấm phát thử đoạn đó giúp chép lời nhanh; trước đó chỉ có ô nhập số thủ công gây khó căn mốc nhạc, nên cần bổ sung thanh kéo 2 đầu mốc (start/end) + con chạy tua trực tiếp và nút phát thử tự dừng đúng cuối câu.
  function getSegmentWindow(item, seg) {
    if (item && Number.isFinite(item._dragWinMin) && Number.isFinite(item._dragWinMax)) {
      return { winMin: item._dragWinMin, winMax: item._dragWinMax };
    }
    const total = Math.max(10, totalTime());
    const span = Math.max(1, seg.end - seg.start);
    const pad = Math.max(3.5, span * 0.65);
    const winMin = Math.max(0, seg.start - pad);
    const winMax = Math.min(total, Math.max(seg.end + pad, winMin + 10));
    return { winMin, winMax: Math.max(winMin + 2, winMax) };
  }

  function syncSegmentTrackUI(item, seg, curTime) {
    if (!item || !seg) return;
    const { winMin, winMax } = getSegmentWindow(item, seg);
    const range = Math.max(0.1, winMax - winMin);
    const sPct = clamp(((seg.start - winMin) / range) * 100, 0, 100);
    const ePct = clamp(((seg.end - winMin) / range) * 100, 0, 100);
    const pPct = clamp(((curTime - winMin) / range) * 100, 0, 100);

    const fill = item.querySelector('.seg-range-fill');
    const hStart = item.querySelector('.seg-handle-start');
    const hEnd = item.querySelector('.seg-handle-end');
    const playhead = item.querySelector('.seg-playhead');
    const lblMin = item.querySelector('.seg-win-min');
    const lblMax = item.querySelector('.seg-win-max');
    const lblDur = item.querySelector('.seg-win-dur');
    const previewBtn = item.querySelector('.seg-preview-btn');

    if (fill) {
      fill.style.left = `${sPct}%`;
      fill.style.width = `${Math.max(0.5, ePct - sPct)}%`;
    }
    if (hStart) hStart.style.left = `${sPct}%`;
    if (hEnd) hEnd.style.left = `${ePct}%`;
    if (playhead) {
      playhead.style.left = `${pPct}%`;
      playhead.style.opacity = curTime >= winMin && curTime <= winMax ? '1' : '0.25';
    }
    if (lblMin) lblMin.textContent = secText(winMin);
    if (lblMax) lblMax.textContent = secText(winMax);
    if (lblDur) {
      lblDur.textContent = `${secText(seg.start)} → ${secText(seg.end)} (${Math.max(0, seg.end - seg.start).toFixed(2)}s)`;
    }
    if (previewBtn) {
      const isPlayingThis = playing && previewSegId === String(seg.id);
      previewBtn.classList.toggle('playing-seg', isPlayingThis);
      previewBtn.textContent = isPlayingThis ? '❚❚ Dừng thử' : '▶ Phát thử';
    }
  }

  function renderScrubberSegments() {
    const wrap = $('scrubberSegments');
    if (!wrap) return;
    const total = Math.max(1, totalTime());
    wrap.innerHTML = sortedLyrics()
      .map((seg) => {
        const left = clamp((seg.start / total) * 100, 0, 100);
        const width = clamp(((seg.end - seg.start) / total) * 100, 0.4, 100 - left);
        return `<span class="scrubber-seg-mark" style="left:${left.toFixed(2)}%;width:${width.toFixed(2)}%"></span>`;
      })
      .join('');
  }

  function drawWaveform() {
    const canvasEl = $('waveform');
    if (!canvasEl || !pcmBuffer) return;
    const width = Math.max(320, Math.floor(canvasEl.clientWidth || 900));
    const height = 42;
    canvasEl.width = width;
    canvasEl.height = height;
    const waveCtx = canvasEl.getContext('2d');
    const samples = pcmBuffer.getChannelData(0);
    const bins = Math.min(width, 1400);
    waveCtx.clearRect(0, 0, width, height);
    waveCtx.fillStyle = 'rgba(15, 23, 42, .72)';
    waveCtx.fillRect(0, 0, width, height);
    waveCtx.fillStyle = data.accentColor || '#a78bfa';
    for (let i = 0; i < bins; i++) {
      const start = Math.floor((i / bins) * samples.length);
      const end = Math.max(start + 1, Math.floor(((i + 1) / bins) * samples.length));
      let peak = 0;
      for (let j = start; j < end; j += Math.max(1, Math.floor((end - start) / 12))) peak = Math.max(peak, Math.abs(samples[j] || 0));
      const bar = Math.max(1, peak * (height - 6));
      waveCtx.globalAlpha = 0.35 + Math.min(0.6, peak * 1.4);
      waveCtx.fillRect((i / bins) * width, (height - bar) / 2, Math.max(1, width / bins - 0.5), bar);
    }
    waveCtx.globalAlpha = 1;
  }

  // 2026-11-07: Khách hàng yêu cầu phân trang từng đoạn lời thành các nút 1, 2, 3 gọn gàng thay vì hiện tất cả cùng lúc, đồng thời đưa phần chỉnh Timing (Vào / Ở giữa / Ra) vào riêng từng đoạn lời ở cột bên phải; do đó chỉ render đoạn đang chọn (selectedSegId) kèm bộ thanh trượt timingIn, timingMid, timingOut của chính đoạn đó.
  function renderPagination(sorted) {
    const pag = $('lyricPagination');
    if (!pag) return;
    const playingSeg = findActive(time());
    const playingId = playingSeg ? String(playingSeg.id) : null;
    pag.innerHTML = sorted
      .map((seg, idx) => {
        const sid = String(seg.id);
        const isSel = sid === String(selectedSegId);
        const isPlay = sid === playingId;
        return `<button type="button" class="page-btn${isSel ? ' is-selected' : ''}${isPlay ? ' is-playing' : ''}" data-page-id="${sid}" title="Đoạn ${idx + 1}: ${secText(seg.start)} – ${secText(seg.end)}">${idx + 1}</button>`;
      })
      .join('');
  }

  function buildList() {
    const list = $('lyricList');
    if (!list) return;
    list.innerHTML = '';
    const sorted = sortedLyrics();
    $('lyricCount').textContent = `${sorted.length.toString().padStart(2, '0')} đoạn`;

    if (!sorted.length) {
      selectedSegId = null;
      renderPagination([]);
      renderScrubberSegments();
      return;
    }

    if (!selectedSegId || !sorted.some((s) => String(s.id) === String(selectedSegId))) {
      selectedSegId = String(sorted[0].id);
    }

    renderPagination(sorted);
    const selectedPage = $('lyricPagination').querySelector('.is-selected');
    if (selectedPage) $('lyricPagination').scrollTop = selectedPage.offsetTop - $('lyricPagination').offsetTop;
    const curTime = time();
    const idx = sorted.findIndex((s) => String(s.id) === String(selectedSegId));
    const seg = sorted[idx >= 0 ? idx : 0];
    if (seg.text === 'Nhập lời hát ở đây...') seg.text = '';
    const pageNum = (idx >= 0 ? idx : 0) + 1;

    const tIn = Math.max(0.1, Number(seg.timingIn) || 0.75);
    const tMid = Math.max(0, Number(seg.timingMid ?? 1.5));
    const tOut = Math.max(0.1, Number(seg.timingOut) || 0.75);

    const item = document.createElement('div');
    item.className = 'lyric-item';
    item.dataset.id = seg.id;
    item.innerHTML = `<div class="lyric-top"><span class="lyric-index">#${String(pageNum).padStart(2, '0')} / ${String(sorted.length).padStart(2, '0')}</span><span class="lyric-status">${secText(seg.start)} – ${secText(seg.end)}</span><button class="lyric-action" type="button" data-action="duplicate" title="Nhân bản câu này">⧉</button><button class="lyric-action" type="button" data-action="remove" title="Xóa câu này">×</button></div><textarea class="textarea lyric-words" data-field="text" placeholder="Nhập lời hát ở đây...">${escapeHtml(seg.text)}</textarea><div class="seg-timeline-box"><button class="seg-preview-btn" type="button" data-action="playSegment" title="Phát thử đoạn này">▶ Phát thử</button><div class="seg-track-area" tabindex="0"><div class="seg-track" data-role="segTrack"><div class="seg-track-bg"></div><div class="seg-range-fill"></div><div class="seg-playhead"></div><div class="seg-handle seg-handle-start" data-handle="start" title="Mốc bắt đầu"></div><div class="seg-handle seg-handle-end" data-handle="end" title="Mốc kết thúc"></div></div><div class="seg-window-labels"><span class="seg-win-min">00:00.00</span><span class="seg-win-dur"></span><span class="seg-win-max">00:20.00</span></div></div></div><div class="segment-time"><div class="timebox"><label>BẮT ĐẦU</label><div class="time-input-row"><input class="input" data-field="start" value="${secText(seg.start)}" aria-label="Thời gian bắt đầu"><button class="time-capture" type="button" data-action="setStart" title="Lấy mốc hiện tại">⊙</button></div></div><div class="timebox"><label>KẾT THÚC</label><div class="time-input-row"><input class="input" data-field="end" value="${secText(seg.end)}" aria-label="Thời gian kết thúc"><button class="time-capture" type="button" data-action="setEnd" title="Lấy mốc hiện tại">⊙</button></div></div></div><div class="seg-timing-panel"><div class="seg-timing-head"><strong>Nhịp chuyển động #${pageNum}</strong><button type="button" class="seg-sync-all-btn" data-action="syncTimingAll">Áp dụng mọi câu</button></div><div class="seg-timing-grid"><div class="seg-timing-item"><div class="seg-timing-label"><span>↗ Vào</span><b data-val="timingIn">${tIn.toFixed(2)}×</b></div><input class="range" type="range" min="0.1" max="2.5" step="0.05" data-field="timingIn" value="${tIn}" /></div><div class="seg-timing-item"><div class="seg-timing-label"><span>◇ Giữa</span><b data-val="timingMid">${tMid.toFixed(2)}×</b></div><input class="range" type="range" min="0" max="4.0" step="0.05" data-field="timingMid" value="${tMid}" /></div><div class="seg-timing-item"><div class="seg-timing-label"><span>↖ Ra</span><b data-val="timingOut">${tOut.toFixed(2)}×</b></div><input class="range" type="range" min="0.1" max="2.5" step="0.05" data-field="timingOut" value="${tOut}" /></div></div></div><div class="lyric-foot"><label class="lyric-icon-field">Emoji <input class="input" data-field="icon" aria-label="Emoji của câu" placeholder="✨" value="${escapeHtml(seg.icon || '')}" /></label></div>`;
    list.appendChild(item);
    syncSegmentTrackUI(item, seg, curTime);
    renderScrubberSegments();
    activeId = null;
    highlightCurrent();
  }

  function findActive(t) {
    const matching = sortedLyrics().filter((seg) => t >= seg.start && t < seg.end);
    return matching.length ? matching[matching.length - 1] : null;
  }

  function highlightCurrent() {
    const seg = findActive(time());
    const id = seg ? String(seg.id) : null;
    if (id === activeId) return;
    activeId = id;
    document.querySelectorAll('.page-btn').forEach((btn) => {
      btn.classList.toggle('is-playing', btn.dataset.pageId === id);
    });
    document.querySelectorAll('.lyric-item').forEach((e) => {
      const yes = e.dataset.id === id;
      e.classList.toggle('is-active', yes);
      const status = e.querySelector('.lyric-status');
      if (yes) {
        status.textContent = '● ĐANG HIỂN THỊ';
        status.classList.add('active');
      } else {
        const s = data.lyrics.find((z) => String(z.id) === e.dataset.id);
        if (s) {
          status.textContent = secText(s.start) + ' – ' + secText(s.end);
          status.classList.remove('active');
        }
      }
    });
  }

  function updateTransport(t) {
    const duration = totalTime();
    const clamped = clamp(t, 0, duration);
    $('seek').max = duration;
    $('seek').value = clamped;
    $('currentTimeLabel').textContent = secText(t);
    $('durationLabel').textContent = secText(duration);
    $('mobileSeek').max = duration;
    $('mobileSeek').value = clamped;
    $('mobileCurrentTime').textContent = secText(t);
    $('mobileDuration').textContent = secText(duration);
    if ($('sideSeek')) {
      $('sideSeek').max = duration;
      $('sideSeek').value = clamped;
    }
    if ($('sideCurrentTime')) $('sideCurrentTime').textContent = secText(t);
    if ($('sideDuration')) $('sideDuration').textContent = secText(duration);
    document.querySelectorAll('.lyric-item').forEach((item) => {
      const seg = data.lyrics.find((x) => String(x.id) === item.dataset.id);
      if (seg) syncSegmentTrackUI(item, seg, t);
    });
    highlightCurrent();
  }

  function setPlayingUI() {
    $('playBtn').textContent = playing ? '❚❚' : '▶';
    $('playBtn').setAttribute('aria-label', playing ? 'Tạm dừng' : 'Phát');
    $('mobilePlayBtn').textContent = playing ? '❚❚ Dừng' : '▶ Phát';
    $('mobilePlayBtn').setAttribute('aria-label', playing ? 'Tạm dừng' : 'Phát');
    $('overlayPlay').classList.toggle('hidden', playing);
    $('overlayPlay').textContent = playing ? '❚❚' : '▶';
    $('musicBars').classList.toggle('paused', !playing);
    $('previewStatus').textContent = playing ? '● ĐANG PHÁT' : 'LIVE PREVIEW';
    if ($('sidePlayBtn')) $('sidePlayBtn').textContent = playing ? '❚❚ Dừng' : '▶ Phát';
    document.querySelectorAll('.lyric-item').forEach((item) => {
      const seg = data.lyrics.find((x) => String(x.id) === item.dataset.id);
      if (seg) syncSegmentTrackUI(item, seg, time());
    });
  }

  async function play() {
    if (capturing()) return;
    if (time() >= totalTime() - 0.05) setTime(0);
    if (pcmReady && pcmBuffer) {
      startPcmSourceAt(pcmOffset);
      playing = true;
    } else if (audioReady) {
      try {
        await audio.play();
        playing = true;
      } catch (e) {
        toast('Trình duyệt không thể phát tệp nhạc này.');
      }
    } else {
      playing = true;
    }
    setPlayingUI();
  }

  function pause() {
    if (pcmReady && pcmBuffer) {
      if (playing) {
        pcmOffset = clamp(pcmOffset + (audioContext.currentTime - pcmStartWall), 0, pcmBuffer.duration);
      }
      stopPcmSource();
    }
    if (audioReady) audio.pause();
    playing = false;
    motionBackground?.video.pause();
    previewSegId = null;
    previewSegEnd = null;
    setPlayingUI();
  }

  function togglePlay() {
    playing ? pause() : play();
  }

  function recording() {
    return exportRecorder && exportRecorder.state === 'recording';
  }

  // True while any export (real-time recording or offline render) owns the canvas.
  const capturing = () => Boolean(recording() || offlineExport);


  async function loadAudioBlob(blobOrFile, displayTitle, subLabel, opts = {}) {
    pause();
    stopPcmSource();
    pcmReady = false;
    pcmBuffer = null;
    audioReady = false;
    activeAudioBlob = blobOrFile;
    if ($('removeAudioBtn')) $('removeAudioBtn').disabled = false;

    if (audioURL) URL.revokeObjectURL(audioURL);
    audioURL = URL.createObjectURL(blobOrFile);

    $('audioName').textContent = displayTitle;
    $('musicTitle').textContent = displayTitle.replace(/\.[^.]+$/, '');
    $('musicSub').textContent = (subLabel || 'Đã đồng bộ với timeline') + ' · Đang nạp RAM cache...';

    if (!opts.skipSave) {
      idbSet('active_audio', {
        blob: blobOrFile,
        displayTitle,
        subLabel: subLabel || 'Đã đồng bộ với timeline'
      });
    }

    try {
      const ctxAudio = ensureAudioContextSync();
      const arrBuf = await blobOrFile.arrayBuffer();
      const decoded = await ctxAudio.decodeAudioData(arrBuf.slice(0));
      pcmBuffer = decoded;
      pcmReady = true;
      drawWaveform();
      pcmOffset = 0;
      demoTime = 0;
      $('musicSub').textContent = (subLabel || 'Đã đồng bộ với timeline') + ' · RAM Cache 0ms';
      setTime(0);
      updateTransport(0);
      renderScrubberSegments();
      return;
    } catch (decodeErr) {
      // Fallback to HTML5 <audio> if decodeAudioData fails
    }

    audio.src = audioURL;
    audio.load();
    audio.addEventListener(
      'loadedmetadata',
      () => {
        audioReady = true;
        demoTime = 0;
        $('musicSub').textContent = subLabel || 'Đã đồng bộ với timeline';
        setTime(0);
        updateTransport(0);
        renderScrubberSegments();
      },
      { once: true }
    );
    audio.addEventListener(
      'error',
      () => toast('Không đọc được định dạng nhạc này. Hãy thử MP3, M4A hoặc WAV.'),
      { once: true }
    );
  }

  let loadedAudioPath = '';

  function setLoadedAudioPath(file) {
    loadedAudioPath = file?.path || file?.name || '';
    const button = $('copyAudioPathBtn');
    const removeButton = $('removeAudioBtn');
    const hint = $('audioPathHint');
    if (button) button.disabled = !loadedAudioPath;
    if (removeButton) removeButton.disabled = !activeAudioBlob && !audioURL;
    if (hint) hint.textContent = loadedAudioPath
      ? loadedAudioPath
      : 'Nạp file nhạc để lấy đường dẫn';
  }

  async function copyLoadedAudioPath() {
    if (!loadedAudioPath) {
      toast('Chưa có file âm thanh local để copy đường dẫn.');
      return;
    }
    try {
      await navigator.clipboard.writeText(loadedAudioPath);
      toast('Đã copy đường dẫn âm thanh.');
    } catch (e) {
      toast('Không thể copy tự động. Hãy dùng tên file: ' + loadedAudioPath);
    }
  }

  function useAudio(file) {
    if (!file) return;
    setLoadedAudioPath(file);
    loadAudioBlob(file, file.name, 'File âm thanh từ máy tính');
    toast('Đã nạp bài hát vào bộ nhớ đệm RAM (Phát thử 0ms).');
  }

  async function removeAudio() {
    debugLog('audio:remove:start');
    audioGeneration += 1;
    pause();
    stopPcmSource();
    activeAudioBlob = null;
    audioReady = false;
    pcmReady = false;
    pcmBuffer = null;
    if (audioURL) URL.revokeObjectURL(audioURL);
    audioURL = null;
    audio.removeAttribute('src');
    audio.load();
    const waveform = $('waveform');
    if (waveform) waveform.getContext('2d').clearRect(0, 0, waveform.width, waveform.height);
    await idbSet('active_audio', null);
    setLoadedAudioPath(null);
    $('audioName').textContent = 'MP3, WAV, M4A';
    $('musicTitle').textContent = 'Chưa có bài hát';
    $('musicSub').textContent = 'Đặt file nhạc vào thư mục input';
    persist();
    toast('Đã gỡ bài hát hiện tại.');
    debugLog('audio:remove:done');
  }

  async function createNewProject() {
    if (!window.confirm('Tạo dự án mới và xóa lời/lớp chữ hiện tại?')) return;
    data = structuredClone(DEFAULT);
    stickers = [];
    selectedSegId = null;
    selectedStickerId = null;
    activeId = null;
    applyData();
    buildStickerList();
    persist();
    persistStickers();
    toast('Đã tạo dự án mới.');
  }




  function useImage(file, opts = {}) {
    if (!file) return;
    const request = ++imageRequest;
    const name = opts.name || file.name || 'background.png';
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      if (request !== imageRequest) {
        URL.revokeObjectURL(url);
        return;
      }
      if (imageURL) URL.revokeObjectURL(imageURL);
      imageURL = url;
      background = img;
      if (!opts.keepMotion && data.media?.motionBackground) {
        clearMotionBackground();
        delete data.media.motionBackground;
        persist();
      }
      $('imageName').textContent = name;
      if (!opts.skipSave) {
        idbSet('active_bg', { blob: file, name });
      }
      draw(time());
      if (!opts.silent) toast('Đã cập nhật & lưu ảnh nền.');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      if (!opts.silent) toast('Không thể mở tệp ảnh này.');
    };
    img.src = url;
  }

  // --- Input folder pipeline: many mp3 + many images + one LRC become one timeline ---
  const SLIDE_FADE_SECONDS = 1.5;
  const WAV_HEADER_BYTES = 44;
  const WAV_BITS_PER_SAMPLE = 16;
  const WAV_CHANNELS = 2;
  let slides = [];

  async function fetchInputManifest() {
    const response = await fetch(`${LOCAL_API_BASE}/api/input`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`Không đọc được thư mục input (HTTP ${response.status})`);
    return response.json();
  }

  async function fetchInputBlob(entry) {
    const response = await fetch(`${LOCAL_API_BASE}${entry.url}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`Không tải được ${entry.name} (HTTP ${response.status})`);
    return response.blob();
  }

  // Decodes each file in order and appends it to one stereo buffer at the context sample rate.
  async function concatenateAudioBuffers(blobs) {
    const audioCtx = ensureAudioContextSync();
    const decoded = [];
    for (const blob of blobs) decoded.push(await audioCtx.decodeAudioData(await blob.arrayBuffer()));
    const totalLength = decoded.reduce((sum, buffer) => sum + buffer.length, 0);
    const channels = Array.from({ length: WAV_CHANNELS }, () => new Float32Array(totalLength));
    let offset = 0;
    for (const buffer of decoded) {
      for (let channel = 0; channel < WAV_CHANNELS; channel++) {
        // Mono sources are duplicated into both channels
        channels[channel].set(buffer.getChannelData(Math.min(channel, buffer.numberOfChannels - 1)), offset);
      }
      offset += buffer.length;
    }
    return { channels, sampleRate: audioCtx.sampleRate };
  }

  function encodeWav({ channels, sampleRate }) {
    const frameCount = channels[0].length;
    const bytesPerFrame = WAV_CHANNELS * (WAV_BITS_PER_SAMPLE / 8);
    const dataBytes = frameCount * bytesPerFrame;
    const view = new DataView(new ArrayBuffer(WAV_HEADER_BYTES + dataBytes));
    const writeText = (position, text) => [...text].forEach((ch, i) => view.setUint8(position + i, ch.charCodeAt(0)));
    writeText(0, 'RIFF');
    view.setUint32(4, 36 + dataBytes, true);
    writeText(8, 'WAVE');
    writeText(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, WAV_CHANNELS, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * bytesPerFrame, true);
    view.setUint16(32, bytesPerFrame, true);
    view.setUint16(34, WAV_BITS_PER_SAMPLE, true);
    writeText(36, 'data');
    view.setUint32(40, dataBytes, true);
    let position = WAV_HEADER_BYTES;
    for (let frame = 0; frame < frameCount; frame++) {
      for (let channel = 0; channel < WAV_CHANNELS; channel++) {
        const sample = Math.max(-1, Math.min(1, channels[channel][frame]));
        view.setInt16(position, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
        position += 2;
      }
    }
    return new Blob([view], { type: 'audio/wav' });
  }

  // Pre-scales every image to the export size so slide changes cost one drawImage per frame.
  async function loadSlides(entries) {
    const scaled = [];
    for (const entry of entries) {
      const bitmap = await createImageBitmap(await fetchInputBlob(entry));
      const canvas = document.createElement('canvas');
      canvas.width = EXPORT_W;
      canvas.height = EXPORT_H;
      const scale = Math.max(EXPORT_W / bitmap.width, EXPORT_H / bitmap.height);
      const width = bitmap.width * scale;
      const height = bitmap.height * scale;
      canvas.getContext('2d').drawImage(bitmap, (EXPORT_W - width) / 2, (EXPORT_H - height) / 2, width, height);
      bitmap.close();
      scaled.push(canvas);
    }
    return scaled;
  }

  // Images share the total duration evenly; each one cross-fades into the next near its end.
  function slideLayers(t) {
    const count = slides.length;
    if (!count) return null;
    if (count === 1) return [{ source: slides[0], alpha: 1 }];
    const slideLength = Math.max(0.01, totalTime()) / count;
    const index = clamp(Math.floor(t / slideLength), 0, count - 1);
    const remaining = (index + 1) * slideLength - t;
    const fade = Math.min(SLIDE_FADE_SECONDS, slideLength / 2);
    const layers = [{ source: slides[index], alpha: 1 }];
    if (index < count - 1 && remaining < fade) {
      layers.push({ source: slides[index + 1], alpha: smooth(1 - remaining / fade) });
    }
    return layers;
  }

  function describeInput(manifest) {
    const el = $('inputSummary');
    if (!el) return;
    const lines = [
      `Nhạc: ${manifest.audio.length} file${manifest.audio.length ? ' (' + manifest.audio.map((f) => f.name).join(', ') + ')' : ''}`,
      `Ảnh: ${manifest.images.length} file`,
      `Lời: ${manifest.lyrics.length ? manifest.lyrics[0].name : 'chưa có file .lrc'}`
    ];
    if (manifest.lyrics.length > 1) lines.push('Có nhiều file .lrc, chỉ dùng file đầu tiên theo thứ tự tên.');
    el.textContent = lines.join('\n');
  }

  // Loads everything found in input/. Missing kinds are skipped so partial input still works.
  async function loadInputFolder() {
    let manifest;
    try {
      manifest = await fetchInputManifest();
    } catch (err) {
      debugLog('input:manifest-error', { message: err.message });
      return false;
    }
    describeInput(manifest);
    if (!manifest.audio.length && !manifest.images.length && !manifest.lyrics.length) return false;
    try {
      if (manifest.audio.length) {
        const blobs = [];
        for (const entry of manifest.audio) blobs.push(await fetchInputBlob(entry));
        const wav = encodeWav(await concatenateAudioBuffers(blobs));
        await loadAudioBlob(wav, 'input.wav', `${manifest.audio.length} file nhạc nối tiếp`, { skipSave: true });
      }
      if (manifest.images.length) slides = await loadSlides(manifest.images);
      if (manifest.lyrics.length) {
        const text = await (await fetchInputBlob(manifest.lyrics[0])).text();
        const rows = parseLrcRows(text);
        if (rows.length) applyLrcRows(rows);
      }
      draw(time());
      toast('Đã nạp nhạc, ảnh và lời từ thư mục input.');
      return true;
    } catch (err) {
      debugLog('input:load-error', { message: err.message });
      toast(`Lỗi nạp thư mục input: ${err.message}`);
      return false;
    }
  }





  // --- Cosmic Galaxy Canvas Renderer ---
  let bgScaledCanvas = null, bgScaledSource = null;
  function getScaledBackground() {
    if (!background) return null;
    if (bgScaledCanvas && bgScaledSource === background) return bgScaledCanvas;
    bgScaledSource = background;
    const c = document.createElement('canvas');
    c.width = EXPORT_W;
    c.height = EXPORT_H;
    const g = c.getContext('2d');
    const s = Math.max(EXPORT_W / background.width, EXPORT_H / background.height);
    const w = background.width * s, h = background.height * s;
    g.drawImage(background, (EXPORT_W - w) / 2, (EXPORT_H - h) / 2, w, h);
    bgScaledCanvas = c;
    return bgScaledCanvas;
  }



  // 2026-11-15: Khách hàng phản hồi nền bị tĩnh quá chán nhưng trước đó nếu giật theo beat lại khó chịu; nên giữ chuyển động trôi chậm điện ảnh rất êm (zoom 1.02 + 0.004*sin) không bị giật cục theo trống mà khung hình vẫn có sức sống.
  function drawBackground(t) {
    const audioPulse = data.backgroundPulse?.enabled ? SongPulse.level(data, t) : 0;
    const video = motionBackgroundFrame(t);
    const layers = video ? [{ source: video, alpha: 1 }] : slideLayers(t);
    if (layers || background) {
      const drawLayers = layers || [{ source: getScaledBackground() || background, alpha: 1 }];
      const zoom = 1.02 + 0.004 * Math.sin(t * 0.14) + audioPulse * (Number(data.backgroundPulse?.zoom) || 0);
      const w = W * zoom,
        h = H * zoom;
      const x = (W - w) / 2 + Math.sin(t * 0.11) * 4;
      const y = (H - h) / 2 + Math.cos(t * 0.09) * 2.5;
      for (const layer of drawLayers) {
        ctx.globalAlpha = layer.alpha;
        ctx.drawImage(layer.source, x, y, w, h);
      }
      ctx.globalAlpha = 1;
    } else {
      // Deep Space Galaxy Nebula Default Scene
      const sky = ctx.createLinearGradient(0, 0, W * 0.35, H);
      sky.addColorStop(0, '#040510');
      sky.addColorStop(0.38, '#0c1029');
      sky.addColorStop(0.72, '#1c123c');
      sky.addColorStop(1, '#070919');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Nebula Cloud 1 (Violet-Magenta Core)
      const neb1X = W * 0.32 + Math.sin(t * 0.12) * 35;
      const neb1Y = H * 0.36 + Math.cos(t * 0.1) * 20;
      const neb1 = ctx.createRadialGradient(neb1X, neb1Y, 10, neb1X, neb1Y, W * 0.45);
      neb1.addColorStop(0, 'rgba(168, 85, 247, 0.32)');
      neb1.addColorStop(0.45, 'rgba(219, 39, 119, 0.14)');
      neb1.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = neb1;
      ctx.fillRect(0, 0, W, H);

      // Nebula Cloud 2 (Starlight Cyan-Indigo)
      const neb2X = W * 0.72 + Math.cos(t * 0.14) * 40;
      const neb2Y = H * 0.48 + Math.sin(t * 0.11) * 24;
      const neb2 = ctx.createRadialGradient(neb2X, neb2Y, 10, neb2X, neb2Y, W * 0.42);
      neb2.addColorStop(0, 'rgba(56, 189, 248, 0.25)');
      neb2.addColorStop(0.5, 'rgba(99, 102, 241, 0.14)');
      neb2.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = neb2;
      ctx.fillRect(0, 0, W, H);

      // Background Static Twinkling Stars
      for (let i = 0; i < 95; i++) {
        const sx = particles[i].x * W;
        const sy = particles[i].y * H * 0.85;
        const twinkle = 0.25 + 0.75 * Math.pow(Math.sin(t * (1.2 + particles[i].v) + particles[i].phase), 2);
        ctx.globalAlpha = twinkle * 0.75;
        ctx.fillStyle = i % 3 === 0 ? '#bae6fd' : i % 3 === 1 ? '#e9d5ff' : '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, sy, 0.8 + particles[i].z * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Distant Cosmic Horizon Silhouette
      let g = ctx.createLinearGradient(0, H * 0.72, 0, H);
      g.addColorStop(0, 'rgba(30, 27, 75, 0.65)');
      g.addColorStop(1, '#050714');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.82);
      ctx.bezierCurveTo(W * 0.18, H * 0.73, W * 0.36, H * 0.84, W * 0.55, H * 0.77);
      ctx.bezierCurveTo(W * 0.74, H * 0.71, W * 0.88, H * 0.81, W, H * 0.74);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.fill();
    }

    ctx.fillStyle = `rgba(4, 6, 18, ${Math.max(0, Number(data.dim) / 100 * (1 - audioPulse * (Number(data.backgroundPulse?.dimRelief) || 0)))})`;
    ctx.fillRect(0, 0, W, H);
    const vignette = ctx.createRadialGradient(W * 0.5, H * 0.45, H * 0.08, W * 0.5, H * 0.45, H * 0.85);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(4,5,16,' + (Number.isFinite(data.backgroundVignette) ? clamp(data.backgroundVignette,0,1) : data.backgroundStyle==='illustrated' ? .12 : .65) + ')');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);
    const focus = data.titleBackdrop;
    if (focus?.enabled && t >= focus.start && t < focus.end) {
      const fade = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
      const seconds = Math.max(.1, Number(focus.fadeDuration) || .55);
      const envelope = fade((t - focus.start) / seconds) * fade((focus.end - t) / seconds);
      const opacity = Math.min(.85, Math.max(0, Number(focus.opacity) || 0)) * envelope;
      if (focus.style === 'center-spotlight') {
        const center = Math.min(opacity, Math.max(0, Number(focus.centerOpacity) || 0) * envelope);
        const x = W * (Number(focus.centerX) || .5), y = H * (Number(focus.centerY) || .55);
        const shade = ctx.createRadialGradient(x, y, H * .10, x, y, W * .58);
        shade.addColorStop(0, 'rgba(0,0,0,' + center + ')');
        shade.addColorStop(.40, 'rgba(0,0,0,' + (center + (opacity - center) * .20) + ')');
        shade.addColorStop(1, 'rgba(0,0,0,' + opacity + ')');
        ctx.fillStyle = shade;
      } else ctx.fillStyle = 'rgba(0,0,0,' + opacity + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawWeather(t) {
    const weather = data.weather;
    if (weather === 'none') return;
    const count = Math.floor((particles.length * data.density) / 100);
    if (!count) return;

    // 2026-11-19: Khách hàng phản hồi hiệu ứng vẫn bị khựng chưa mượt; nguyên nhân do drawWeather('galaxy' và 'snow') gọi tới >150 lệnh ctx.shadowBlur mỗi khung hình gây rớt FPS nghiêm trọng, nên thay shadowBlur trong vòng lặp hạt bằng 2 vòng tròn trong suốt siêu nhẹ để giữ 60fps ổn định.
    if (weather === 'galaxy') {
      const palette = ['#ffffff', '#7dd3fc', '#c4b5fd', '#f5d0fe'];
      ctx.shadowBlur = 0;
      for (let i = 0; i < count; i++) {
        const p = particles[i];
        const px = mod(p.x * W + t * (8 + 22 * p.z) + Math.sin(t * 0.4 + p.phase) * 26, W);
        const py = mod(p.y * H - t * (4 + 14 * p.v) + Math.cos(t * 0.35 + p.phase) * 18, H);
        const pulse = 0.35 + 0.65 * Math.sin(t * (1.5 + p.v * 1.5) + p.phase);
        const r = 1.0 + 2.6 * p.z;
        const a = (0.18 + 0.65 * p.z) * Math.max(0.15, pulse);
        ctx.fillStyle = palette[p.hue];
        if (p.z > 0.45) {
          ctx.globalAlpha = a * 0.24;
          ctx.beginPath();
          ctx.arc(px, py, r * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Periodic Shooting Star across the Galaxy
      const cycle = (t * 0.38) % 1;
      if (cycle < 0.28) {
        const p = cycle / 0.28;
        const sx = W * 0.82 - p * W * 0.55;
        const sy = H * 0.12 + p * H * 0.42;
        const tailX = sx + 110;
        const tailY = sy - 75;
        const grad = ctx.createLinearGradient(sx, sy, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 255, 255, ${Math.sin(p * Math.PI)})`);
        grad.addColorStop(0.4, `rgba(125, 211, 252, ${0.5 * Math.sin(p * Math.PI)})`);
        grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (weather === 'sun') {
      const x = W * 0.8 + Math.sin(t * 0.1) * 28,
        y = H * 0.2;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, W * 0.55);
      rg.addColorStop(0, 'rgba(255,226,163,.19)');
      rg.addColorStop(0.14, 'rgba(255,208,150,.10)');
      rg.addColorStop(1, 'rgba(255,208,150,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < count; i++) {
        const p = particles[i];
        const px = mod(p.x * W + Math.sin(t * 0.21 + p.phase) * 28, W),
          py = mod(p.y * H + t * (5 + 10 * p.v), H);
        const r = 1.2 + 3.2 * p.z;
        ctx.globalAlpha = (0.12 + 0.45 * p.z) * (0.65 + 0.35 * Math.sin(t * 1.7 + p.phase));
        ctx.fillStyle = '#ffefcf';
        ctx.beginPath();
        ctx.arc(px, py, r, 0, 6.29);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (weather === 'snow') {
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#f4f9ff';
      for (let i = 0; i < count; i++) {
        const p = particles[i],
          v = 24 + 65 * p.z;
        const px = mod(p.x * W + Math.sin(t * (0.5 + p.v * 0.5) + p.phase) * (14 + 25 * p.z), W),
          py = mod(p.y * H + t * v, H);
        const r = 1.4 + 3.6 * p.z;
        const a = 0.3 + 0.7 * p.z;
        ctx.globalAlpha = a * 0.25;
        ctx.beginPath();
        ctx.arc(px, py, r * 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (weather === 'rain') {
      ctx.strokeStyle = '#d4e5ff';
      ctx.lineWidth = 1.3;
      for (let i = 0; i < count; i++) {
        const p = particles[i];
        const px = mod(p.x * W - t * (32 + 15 * p.z), W),
          py = mod(p.y * H + t * (260 + 290 * p.z), H);
        ctx.globalAlpha = 0.11 + 0.33 * p.z;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - 11 - 13 * p.z, py + 20 + 35 * p.z);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (weather === 'petal') {
      for (let i = 0; i < count; i++) {
        const p = particles[i];
        const px = mod(p.x * W + t * (12 + 35 * p.z) + Math.sin(t * 0.9 + p.phase) * 29, W + 100) - 50,
          py = mod(p.y * H + t * (22 + 65 * p.z), H + 60) - 30;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(t * (0.4 + p.v * 0.9) + p.phase);
        ctx.scale(0.8 + p.z * 0.55, 0.8 + p.z * 0.55);
        ctx.globalAlpha = 0.5 + 0.42 * p.z;
        ctx.fillStyle = i % 4 === 0 ? '#ffe9ed' : '#ffc9d5';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-11, -18, -23, -11, -15, 4);
        ctx.bezierCurveTo(-8, 13, -3, 12, 0, 0);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // 2026-11-16: Khách hàng phản hồi tựa bài "ĐẾN KHI NÀO" bị lỗi font (chữ Đ, N, KHI, NÀO rơi vào Arial Black còn chữ Ế rơi vào Times New Roman); trước đó dùng font-weight 800 với sans-serif/Arial Narrow khi Oswald chỉ hỗ trợ tối đa weight 700 và sunsetRemixArtwork không được xóa cache sau khi webFont tải xong, nên đổi fallback sang Be Vietnam Pro, dùng đúng weight 700 cho Oswald và chỉ khóa cache khi font tiếng Việt đã sẵn sàng.
  function fontFamily() {
    if(data.font==='poetic') return "'Lora',Georgia,serif";
    if (data.font === 'oswald') return `'Oswald','Be Vietnam Pro','Segoe UI',Arial,sans-serif`;
    if (data.font === 'elegant') return `'Playfair Display',Georgia,serif`;
    if (data.font === 'modern') return `'DM Sans','Be Vietnam Pro',sans-serif`;
    return `'Be Vietnam Pro','Segoe UI',Arial,sans-serif`;
  }

  function fontWeight() {
    if(data.font==='poetic') return '500';
    return data.font === 'elegant' || data.font === 'oswald' ? '700' : '800';
  }

  function isCanvasFontReady(fontSpec, sampleText) {
    if (!document.fonts || typeof document.fonts.check !== 'function') return true;
    try {
      const oswaldFaces = [...document.fonts].filter(
        (f) => f.family.replace(/["']/g, '').toLowerCase() === 'oswald' && String(f.weight) === '700'
      );
      if (!oswaldFaces.length) return false;
      const loadedCount = oswaldFaces.filter((f) => f.status === 'loaded').length;
      if (loadedCount < 2) return false;
      return document.fonts.check(fontSpec, sampleText || 'ĐẾN KHI NÀO');
    } catch (e) {
      return true;
    }
  }

  const lyricArtwork = new Map();
  // 2026-11-15: Khách hàng phản hồi cỡ chữ quá nhỏ, thanh kéo cỡ chữ không ăn trên 54px và gõ sửa lời ở cột phải không cập nhật lên màn hình; trước đó requestedSize bị khóa Math.min(..., 54) và wordLayout chỉ lấy chữ cũ trong seg.words mà bỏ qua seg.text mới gõ, nên bỏ giới hạn 54px để nhận đúng data.fontSize và luôn tách từ trực tiếp từ parts.text kết hợp nội suy thời gian tự động.
  function createLyricArtwork(seg, mode, style = {}) {
    const fallDust = mode === 'fall-dust';
    const family = fallDust && data.font === 'oswald'
        ? '"Oswald","Studio Oswald","Be Vietnam Pro","Segoe UI",Arial,sans-serif'
        : fontFamily();
    const rawIcon = seg.icon || seg.tag || '';
    const parts = NebulaMotion.textAndIcons(seg.text, rawIcon);
    const resolvedIcon = parts.icon || rawIcon;
    const leadingIcon = String(seg.leadingIcon || '').trim();
    const label = data.font === 'oswald' ? parts.text.toLocaleUpperCase('vi-VN') : parts.text;
    const requestedSize = clamp(Number(style.size ?? data.fontSize) || 76, 28, 130);
    const textColor = style.color ?? data.textColor;
    const accentColor = style.accent ?? data.accentColor;
    const widthLimit = style.maxWidth ?? data.lyricMaxWidth;
    const fontReady = fallDust || isCanvasFontReady(`${fontWeight()} ${requestedSize}px ${family}`, label || 'ĐẾN');
    const wordsSignature = Array.isArray(seg.words) && seg.words.length ? seg.words.map(w => `${w.word ?? w.w ?? ''}_${w.start ?? w.t ?? 0}_${w.end ?? 0}`).join('|') : '';
    const key = JSON.stringify([seg.text, label, leadingIcon, resolvedIcon, data.font, requestedSize, textColor, accentColor, data.glow, widthLimit, wordsSignature, fallDust, fontReady]);
    if (lyricArtwork.has(key)) return lyricArtwork.get(key);

    const maxWidth = Math.min(W * 0.92, Math.max(220, Number(widthLimit) || W * 0.92));
    const iconGap = label ? requestedSize * 0.26 : 0;
    ctx.font = `${fontWeight()} ${requestedSize}px ${family}`;
    const measured = ctx.measureText(label).width;
    ctx.font = `${requestedSize * 0.76}px "Segoe UI Emoji",sans-serif`;
    const leadingMeasured = leadingIcon ? ctx.measureText(leadingIcon).width : 0;
    const iconMeasured = resolvedIcon ? ctx.measureText(resolvedIcon).width : 0;
    const leadingSpan = leadingIcon ? leadingMeasured + iconGap : 0;
    const trailingSpan = resolvedIcon ? iconMeasured + iconGap : 0;
    const size = requestedSize * Math.min(1, maxWidth / Math.max(1, leadingSpan + measured + trailingSpan));
    const ratio = size / requestedSize;
    const textWidth = measured * ratio;
    const leadingWidth = leadingMeasured * ratio;
    const iconWidth = iconMeasured * ratio;
    const totalWidth = (leadingSpan + measured + trailingSpan) * ratio;
    const textCenterX = -totalWidth / 2 + leadingSpan * ratio + textWidth / 2;
    const pad = 40, height = Math.ceil(size * 2.1 + pad * 2);

    let wordLayout = null;
    const liveTokens = parts.text.trim() ? parts.text.trim().split(/\s+/) : [];
    if (liveTokens.length > 0) {
      ctx.font = `${fontWeight()} ${size}px ${family}`;
      const spaceW = ctx.measureText(' ').width;
      let curX = 0;
      const validEntries = [];
      const hasMatchingWords = Array.isArray(seg.words) && seg.words.length === liveTokens.length;
      const segDur = Math.max(0.2, (Number(seg.end) || 0) - (Number(seg.start) || 0));

      for (let i = 0; i < liveTokens.length; i++) {
        const raw = liveTokens[i];
        const wordText = data.font === 'oswald' ? String(raw).toLocaleUpperCase('vi-VN') : String(raw);
        if (!wordText.trim()) continue;
        const wWidth = ctx.measureText(wordText).width;
        let wStart, wEnd;
        if (hasMatchingWords) {
          const w = seg.words[i];
          wStart = Number(w.start ?? w.t ?? seg.start);
          wEnd = Number(w.end ?? (i + 1 < seg.words.length ? (seg.words[i + 1].start ?? seg.words[i + 1].t) : seg.end));
        } else if (Array.isArray(seg.words) && i < seg.words.length) {
          const w = seg.words[i];
          wStart = Number(w.start ?? w.t ?? (seg.start + (i / liveTokens.length) * segDur));
          wEnd = Number(w.end ?? (seg.start + ((i + 1) / liveTokens.length) * segDur));
        } else {
          wStart = Number(seg.start) + (i / liveTokens.length) * segDur;
          wEnd = Number(seg.start) + ((i + 1) / liveTokens.length) * segDur;
        }
        validEntries.push({
          text: wordText,
          start: wStart,
          end: Math.max(wStart + 0.08, wEnd),
          x: curX,
          width: wWidth
        });
        curX += wWidth + spaceW;
      }
      if (validEntries.length > 0) {
        wordLayout = validEntries;
        const totalWordsW = curX > 0 ? curX - spaceW : 0;
        for (const w of wordLayout) {
          w.x -= totalWordsW / 2;
        }
      }
    }

    function raster(text, width, icon) {
      if (!text) return null;
      const layer = document.createElement('canvas');
      // Cache a sharper source so gentle zoom does not blur the glyph edges.
      const resolution=1.5;
      layer.displayWidth=Math.ceil(width+pad*2); layer.displayHeight=height;
      layer.width=Math.ceil(layer.displayWidth*resolution); layer.height=Math.ceil(height*resolution);
      const g = layer.getContext('2d');
      g.scale(resolution,resolution);
      g.font = icon ? `${size * 0.76}px "Segoe UI Emoji",sans-serif` : `${fontWeight()} ${size}px ${family}`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = textColor || '#fff5fa';
      g.shadowColor = '#1d0e30'; g.shadowBlur = 5*resolution; g.shadowOffsetY = 2*resolution;
      g.fillText(text, layer.displayWidth/2, height/2);
      if (!icon) {
        g.shadowOffsetY = 0; g.shadowColor = accentColor || '#f2a6d5';
        g.shadowBlur = Number(data.glow) * 0.18*resolution;
        g.fillText(text, layer.displayWidth/2, height/2);
      }
      return layer;
    }
    const art = {
      label, icon: resolvedIcon, size, totalWidth, textWidth, textCenterX,
      text: raster(label, textWidth, false), wordLayout,
      leadingSymbol: raster(leadingIcon, leadingWidth, true),
      leadingX: -totalWidth / 2 + leadingWidth / 2,
      symbol: raster(resolvedIcon, iconWidth, true),
      trailingX: totalWidth / 2 - iconWidth / 2
    };
    if (fallDust && art.text) {
      const dustSource = document.createElement('canvas');
      dustSource.width = art.text.displayWidth;
      dustSource.height = art.text.displayHeight;
      dustSource.getContext('2d', { willReadFrequently: true }).drawImage(art.text, 0, 0, dustSource.width, dustSource.height);
      art.dust = TelegramDust.artFromCanvas(dustSource, Math.round(art.textWidth));
    }
    if (lyricArtwork.size > 24) lyricArtwork.clear();
    if (fallDust || isCanvasFontReady(`${fontWeight()} ${Math.round(size)}px ${family}`, label || 'ĐẾN')) {
      lyricArtwork.set(key, art);
    }
    return art;
  }

  const MIN_BACKING_DISPLAY = 0.7;
  const BACKING_DISSOLVE_DURATION = 0.24;

  function splitBackingVocals(seg) {
    const groups = [...seg.text.matchAll(/\(([^()]+)\)/g)];
    if (!groups.length) return { main: seg, backing: [] };

    const tokens = [...seg.text.matchAll(/\S+/g)];
    const words = seg.words?.length === tokens.length ? seg.words : null;
    const step = (seg.end - seg.start) / tokens.length;
    const backingIndexes = new Set();
    const backing = groups.map(group => {
      const first = tokens.findIndex(token => token.index + token[0].length > group.index);
      const after = group.index + group[0].length;
      let last = first;
      while (last + 1 < tokens.length && tokens[last + 1].index < after) last++;
      for (let i = first; i <= last; i++) backingIndexes.add(i);
      const start = clamp(Number(words?.[first]?.start ?? (seg.start + first * step)), seg.start, seg.end);
      const end = clamp(Number(words?.[last]?.end ?? (seg.start + (last + 1) * step)), start, seg.end);
      return { text: group[1].trim(), start, end: Math.max(start + MIN_BACKING_DISPLAY, end) };
    });
    const text = seg.text.replace(/\([^()]+\)/g, ' ').replace(/\s+/g, ' ').trim();
    const mainWords = words?.filter((_, index) => !backingIndexes.has(index));
    return { main: { ...seg, text, words: mainWords }, backing };
  }

  function renderLyricSegment(seg, t, centered = false, previous, next) {
    // Reject inactive cues before measuring or rasterizing any text.
    const activeMode = seg.songPart === 2 && VALID_MODES.includes(seg.mode)
      ? seg.mode
      : VALID_MODES.includes(data.lyricMode)
      ? data.lyricMode
      : (seg.mode || 'queue');
    const dir = seg.songPart === 2 ? 'down' : data.lyricDirection;
    const motion = centered
      ? centeredVocalMotion(seg, t)
      : NebulaMotion.state({ ...seg, mode: activeMode }, t, NebulaMotion.beatBreath(data.beatEffect,t), dir, previous, next);
    if (!motion) return null;
    const art = createLyricArtwork(seg, motion.mode);
    return {...motion, art, lines:[art.label], size:art.size, lineHeight:art.size*1.4, activeNow:true, priority:100};
  }

  function centeredVocalMotion(seg, t) {
    if (t < seg.start || t >= seg.end) return null;
    const fadeIn = smooth((t - seg.start) / 0.09);
    const fadeOut = smooth((seg.end - t) / 0.12);
    return { scale: 0.985 + 0.015 * fadeIn, opacity: (0.78 + 0.22 * fadeIn) * fadeOut };
  }

  // Beat envelopes use the audio timeline, so preview, seeking and export agree.
  function normalizeBeatEffect(value) {
    if (!value || typeof value !== 'object') return null;
    const raw = value.beats || value.beatTrack || value.events || [];
    if (!Array.isArray(raw)) return null;
    const beats=raw.slice(0,10000).filter(b=>b && typeof b==='object').map(b=>({
      time:Number(b.time ?? b.t ?? b.timestamp ?? b.at),
      strength:clamp(Number(b.strength ?? b.energy ?? b.amplitude) || 0.5,0,1)
    })).filter(b=>Number.isFinite(b.time) && b.time>=0).sort((a,b)=>a.time-b.time);
    if (!beats.length) return null;
    const rawSpectrum=value.spectrum;
    let spectrum=null;
    if (rawSpectrum && Number.isInteger(rawSpectrum.bands) && rawSpectrum.bands>0 && rawSpectrum.bands<=32 && Array.isArray(rawSpectrum.frames)) {
      const bands=rawSpectrum.bands, fps=Number(rawSpectrum.fps);
      const frames=rawSpectrum.frames.slice(0,20000);
      if (fps>0 && fps<=60 && frames.every(frame=>Array.isArray(frame) && frame.length===bands)) {
        spectrum={fps,bands,frames:frames.map(frame=>frame.map(v=>clamp(Number(v)||0,0,255)))};
      }
    }
    return {enabled:value.enabled!==false,amount:clamp(Number.isFinite(Number(value.amount))?Number(value.amount):.8,0,1),
      bpm:Number(value.bpm ?? value.tempo)||0,sourceVideoId:String(value.sourceVideoId||''),beats,spectrum};
  }

  function beatPulse(t) {
    const effect = data.beatEffect;
    if (!effect?.enabled || !effect.beats?.length) return 0;
    const beats = effect.beats;
    let lo = 0, hi = beats.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (beats[mid].time <= t) lo = mid + 1; else hi = mid;
    }
    if (!lo) return 0;
    const beat = beats[lo - 1];
    const elapsed = t - beat.time;
    if (elapsed < 0 || elapsed > 0.48) return 0;
    const attack = smooth(elapsed / 0.035) * smooth((0.48-elapsed)/0.08);
    return attack * Math.exp(-elapsed / 0.14) * beat.strength * effect.amount;
  }


  let percussionMortar;



  function drawBeatAccents(t) {
    const pulse = beatPulse(t);
    if (pulse < 0.002) return;
    const { r, g, b } = hexToRgb(data.accentColor);
    ctx.save();
    const glow = ctx.createRadialGradient(W / 2, H / 2, W * 0.24, W / 2, H / 2, W * 0.65);
    glow.addColorStop(0, `rgba(${r},${g},${b},0)`);
    glow.addColorStop(1, `rgba(${r},${g},${b},${0.16 * pulse})`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 0.2 * pulse;
    ctx.strokeStyle = data.accentColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W * (0.5 - 0.18 * pulse), H * 0.89);
    ctx.lineTo(W * (0.5 + 0.18 * pulse), H * 0.89);
    ctx.stroke();
    ctx.restore();
  }



  const musicGlyphs = new Map();

  let introArtwork=null, introArtworkKey='';
  let storybookArtwork=null, storybookKey='';

  let balladTitleArtwork=null, balladTitleKey='';


  let sunsetRemixArtwork = null, sunsetRemixKey = '';
  let homecomingArtwork = null, homecomingKey = '';
  let twilightEternalArtwork = null, twilightEternalKey = '';
  function clearAllTextArtworks() {
    lyricArtwork.clear();
    introArtwork = null;
    introArtworkKey = '';
    sunsetRemixArtwork = null;
    sunsetRemixKey = '';
    homecomingArtwork = null;
    homecomingKey = '';
    twilightEternalArtwork = null;
    twilightEternalKey = '';
    storybookArtwork = null;
    storybookKey = '';
    balladTitleArtwork = null;
    balladTitleKey = '';
  }




  const twilightBarSmooth = new Float32Array(65);



  let instrumentalDancerAtlases = new Map();




  function projectTextOverlays() {
    const keys = ['id', 'type', 'name', 'text', 'font', 'textColor', 'glowColor',
      'x', 'y', 'scale', 'opacity', 'layer', 'alwaysOn', 'start', 'end',
      'effectIn', 'effectOut', 'effectDuration'];
    return stickers.filter(st => st.type === 'text').map(st =>
      Object.fromEntries(keys.filter(k => st[k] !== undefined).map(k => [k, st[k]])));
  }

  function importTextOverlays(entries) {
    if (!Array.isArray(entries)) return;
    stickers = stickers.filter(st => st.type !== 'text');
    for (const entry of entries.slice(0, 50)) {
      if (!entry || typeof entry.text !== 'string') continue;
      const start = Math.max(0, Number(entry.start) || 0);
      addTextOverlay({
        id: String(entry.id || Date.now() + Math.random()).replace(/[^a-zA-Z0-9_-]/g, '') || String(Date.now()), text: entry.text.slice(0, 2000),
        font: entry.font,
        textColor: /^#[0-9a-f]{6}$/i.test(entry.textColor) ? entry.textColor : '#ffffff',
        glowColor: /^#[0-9a-f]{6}$/i.test(entry.glowColor) ? entry.glowColor : data.accentColor,
        x: clamp(Number.isFinite(Number(entry.x)) ? Number(entry.x) : W / 2, 0, W),
        y: clamp(Number.isFinite(Number(entry.y)) ? Number(entry.y) : H / 2, 0, H),
        scale: clamp(Number(entry.scale) || 1, 0.2, 3.2),
        opacity: clamp(Number(entry.opacity) || 100, 10, 100),
        layer: entry.layer, alwaysOn: Boolean(entry.alwaysOn), start,
        end: Math.max(start + 0.1, Number(entry.end) || start + 5),
        effectIn: ['none', 'fade', 'slide', 'zoom'].includes(entry.effectIn) ? entry.effectIn : 'fade',
        effectOut: ['none', 'fade', 'slide', 'zoom'].includes(entry.effectOut) ? entry.effectOut : 'fade',
        effectDuration: clamp(Number(entry.effectDuration) || 0.45, 0.1, 3)
      }, {skipSave: true, deferRender: true});
    }
    buildStickerList();
    persistStickers();
  }

  // 2026-11-19: Khách hàng yêu cầu hiệu ứng chữ kiểu nhỏ mờ từ trên rơi xuống to rõ ở giữa rồi rơi xuống thu nhỏ mờ biến mất; cập nhật drawWords để render đồng thời các câu đang chuyển tiếp (câu cũ rơi thu nhỏ phía dưới trong lúc câu mới rơi từ trên xuống to dần) kèm hiệu ứng làm mờ quang học nhẹ khi ở biên trên/dưới.
  const percussionTextStyles = new Set(['chant', 'fire', 'cradle', 'grain', 'moon', 'impact']);

  const PERCUSSION_EXIT_TAIL = 0.11;



  function drawWords(t) {
    const sorted = sortedLyrics();
    const visibleItems = [];
    const activeBacking = [];
    const tail = data.timedBackingVocals ? MIN_BACKING_DISPLAY + BACKING_DISSOLVE_DURATION : 0.45;

    for (let i = 0; i < sorted.length; i++) {
      const seg = sorted[i];
      if (t < seg.start - NebulaMotion.fallLead) break;
      const fallDust = (seg.songPart === 2 ? seg.mode : data.lyricMode) === 'fall-dust';
      if (t < seg.start - (fallDust ? NebulaMotion.fallLead : 0.35)) continue;
      if (t > seg.end + (fallDust ? NebulaMotion.dustTail : tail)) continue;
      const { main, backing } = data.timedBackingVocals
        ? splitBackingVocals(seg)
        : { main: seg, backing: [] };
      const intro = data.intro;
      const opening = seg.start < Number(intro?.lyricLockUntil) ||
        (i < 2 && intro?.enabled && intro.style === 'neon');
      const next = sorted[i + 1];
      const nextStart = next?.start ?? Infinity;
      const mainCue = backing.length && main.end > nextStart ? { ...main, end: nextStart } : main;
      const item = renderLyricSegment(mainCue, t, opening || backing.length > 0, sorted[i - 1], next);
      for (const vocal of backing) {
        if (t >= vocal.start && t < vocal.end + BACKING_DISSOLVE_DURATION) activeBacking.push(vocal);
      }
      if (item && Math.max(item.opacity ?? 1, item.dustOpacity ?? 0) > 0.008) {
        visibleItems.push({ seg, item });
      }
    }

    if (!visibleItems.length && !activeBacking.length) return;
    // Draw dimmer/exiting lines behind the bright active center line
    visibleItems.sort((a, b) => (a.item.opacity ?? 1) - (b.item.opacity ?? 1));

    // 2026-11-16: Khách hàng yêu cầu khi tựa bài hát còn hiển thị ở đầu bài thì chữ lời hát nằm thấp phía dưới để không đụng tựa bài, và ngay khi tựa bài vừa biến mất thì chữ tự động đẩy mượt lên giữa màn hình (H * 0.50); nội suy baseY theo trạng thái hiển thị của intro.
    let baseY = Number.isFinite(data.lyricCenterY) ? data.lyricCenterY : H * (data.position === 'upper' ? 0.33 : data.position === 'lower' ? 0.64 : 0.5);
    if (data.position !== 'upper' && data.intro?.enabled && (data.intro?.style === 'homecoming-remix' || data.intro?.style === 'twilight-eternal')) {
      const introStart = Number(data.intro.start) || 0;
      const introEnd = Number(data.intro.end) || 19.2;
      const introActive = smooth((t - introStart) / 0.6) * (1 - smooth((t - (introEnd - 1.1)) / 1.1));
      const outroActive = data.intro?.style === 'homecoming-remix'
        ? smooth((t - 246.0) / 0.8) * (1 - smooth((t - 278.0) / 1.0))
        : 0;
      const pushDown = Math.max(introActive, outroActive);
      baseY = H * (0.50 + 0.14 * pushDown);
    }

    // 2026-11-19: Khách hàng phản hồi khi chữ ở giữa nhún theo nhịp bị giật; trước đó dùng NebulaMotion.beatBreath() bám theo các beat phát hiện không đều (khoảng cách + độ mạnh thay đổi từng nhịp) gây nhún méo nhịp, nên đổi sang dao động sin liên tục theo lưới BPM (chu kỳ 2 phách, neo ở beat đầu) với biên độ nhỏ để nhún êm, đều và không bao giờ giật.
    let breath = 0;
    const fx = data.beatEffect;
    if (fx?.enabled && Number(fx.bpm) > 0) {
      const period = (60 / Number(fx.bpm)) * 2;
      const anchor = Number(fx.beats?.[0]?.time) || 0;
      const amount = clamp(Number(fx.amount) || 0.8, 0, 1);
      breath = amount * (0.5 - 0.5 * Math.cos(((t - anchor) / period) * Math.PI * 2));
    }
    const pulse = 0;

    for (const { seg, item } of visibleItems) {
      const art = item.art;
      const visibleOpacity = clamp(item.opacity ?? 1, 0, 1);
      const edgeFade = clamp(item.edgeFade ?? 0, 0, 1);
      const centerX = (Number.isFinite(data.lyricCenterX) ? data.lyricCenterX : W * 0.5) + (item.offsetX || 0);
      const centerY = baseY + (item.offsetY || 0);
      const scale = item.scale || 1;
      const textCenterX = art.textCenterX;
      const focusWeight = 1 - edgeFade;
      const lineLift = -breath * clamp(Number(data.lyricBeatLift ?? 2.6), 0, 36) * focusWeight;
      const lineScale = 1 + breath * 0.014 * focusWeight;
      const dissolving = art.dust && item.dustAge != null;
      if (dissolving) {
        TelegramDust.drawArtItems(ctx, [{
          art: art.dust,
          pose: { x: centerX + scale * textCenterX, y: centerY + scale * lineLift, scale: scale * lineScale, angle: 0, alpha: 1 },
          elapsed: item.dustAge,
          dustOpacity: item.dustOpacity
        }]);
      }
      if (visibleOpacity < 0.008) continue;

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.scale(scale, scale);
      ctx.globalAlpha = visibleOpacity;

      if (art.text && !dissolving) {
        ctx.save();
        ctx.translate(textCenterX, lineLift);
        ctx.scale(lineScale, lineScale);

        // Zero-cost optical soft-blur haze while small/faded near top & bottom
        if (edgeFade > 0.14) {
          const blurShift = 2.4 * edgeFade;
          ctx.globalAlpha = visibleOpacity * edgeFade * 0.24;
          ctx.drawImage(art.text, -art.text.displayWidth / 2, -art.text.displayHeight / 2 - blurShift, art.text.displayWidth, art.text.displayHeight);
          ctx.drawImage(art.text, -art.text.displayWidth / 2, -art.text.displayHeight / 2 + blurShift, art.text.displayWidth, art.text.displayHeight);
          ctx.globalAlpha = visibleOpacity * (1 - edgeFade * 0.18);
        }

        ctx.drawImage(art.text, -art.text.displayWidth / 2, -art.text.displayHeight / 2, art.text.displayWidth, art.text.displayHeight);
        ctx.restore();
      } else if (!art.text && art.label) {
        ctx.font = `${fontWeight()} ${art.size}px ${fontFamily()}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = data.textColor || '#ffffff';
        ctx.fillText(art.label, textCenterX, 0);
      }

      if (art.leadingSymbol || art.symbol) {
        const floatY = Math.sin(t * 2.4 + Number(seg.start || 0)) * 3.0 - pulse * 4.5;
        const iconScale = 1 + 0.035 * Math.sin(t * 2.8 + Number(seg.start || 0)) + pulse * 0.08;
        for (const [symbol, x] of [[art.leadingSymbol, art.leadingX], [art.symbol, art.trailingX]]) {
          if (!symbol) continue;
          const width = symbol.displayWidth * iconScale;
          const height = symbol.displayHeight * iconScale;
          ctx.drawImage(symbol, x - width / 2, floatY - height / 2, width, height);
        }
      }
      ctx.restore();
    }

    if (!activeBacking.length) return;
    const mainSize = clamp(Number(data.fontSize) || 76, 28, 130);
    const size = clamp(mainSize * 0.48, 20, 48);
    ctx.save();
    ctx.font = `600 ${size}px ${fontFamily()}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(24, 8, 34, 0.9)';
    ctx.fillStyle = '#ffd9ef';
    for (const [index, vocal] of activeBacking.entries()) {
      const y = baseY + mainSize * 0.94 + index * size * 1.3;
      const dissolve = clamp((t - vocal.end) / BACKING_DISSOLVE_DURATION, 0, 1);
      ctx.globalAlpha = 1 - smooth(dissolve);
      ctx.filter = dissolve > 0 ? `blur(${size * 0.13 * dissolve}px)` : 'none';
      ctx.strokeText(vocal.text, W / 2, y, W * 0.83);
      ctx.fillText(vocal.text, W / 2, y, W * 0.83);
    }
    ctx.restore();
  }

  // 2026-11-07: Khách hàng cần chèn ảnh hoặc ảnh GIF tách nền vào video, kéo di chuyển & chỉnh kích thước trực tiếp trên màn hình canvas, đồng thời chọn hiển thị xuyên suốt video hoặc chỉ trong khoảng thời gian chỉ định; giải mã từng frame GIF qua ImageDecoder + hỗ trợ tách nền màu tự động (chroma key) và ẩn khung chọn khi đang ghi hình xuất video.
  function hexToRgb(hex) {
    const clean = String(hex || '#ffffff').replace('#', '');
    const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16) || 0xffffff;
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }

  function rgbToHex(r, g, b) {
    return (
      '#' +
      [r, g, b]
        .map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0'))
        .join('')
    );
  }

  function sampleCornerColor(source, w, h) {
    try {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.min(64, w));
      c.height = Math.max(1, Math.min(64, h));
      const cctx = c.getContext('2d');
      cctx.drawImage(source, 0, 0, c.width, c.height);
      const px = cctx.getImageData(0, 0, 1, 1).data;
      return { hex: rgbToHex(px[0], px[1], px[2]), alpha: px[3] };
    } catch (e) {
      return { hex: '#ffffff', alpha: 255 };
    }
  }

  function applyChromaCanvas(srcCanvas, bgColor, tolerance) {
    const w = srcCanvas.width || srcCanvas.naturalWidth || 1;
    const h = srcCanvas.height || srcCanvas.naturalHeight || 1;
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const octx = out.getContext('2d');
    octx.drawImage(srcCanvas, 0, 0, w, h);
    try {
      const imgData = octx.getImageData(0, 0, w, h);
      const d = imgData.data;
      const target = hexToRgb(bgColor);
      const thresh = (Number(tolerance) || 32) * 2.55;
      const feather = Math.max(12, thresh * 0.38);
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] === 0) continue;
        const dr = d[i] - target.r;
        const dg = d[i + 1] - target.g;
        const db = d[i + 2] - target.b;
        const dist = Math.sqrt(dr * dr + dg * dg + db * db);
        if (dist <= thresh) {
          d[i + 3] = 0;
        } else if (dist < thresh + feather) {
          const factor = (dist - thresh) / feather;
          d[i + 3] = Math.round(d[i + 3] * factor);
        }
      }
      octx.putImageData(imgData, 0, 0);
    } catch (e) {
      /* ignore security/canvas errors */
    }
    return out;
  }

  // 2026-11-07: Khách hàng cần chèn thêm lớp Văn bản (chữ mở đầu / Intro, tên bài hát, ca sĩ) hoạt động giống hệt lớp GIF: chỉnh được font chữ, kích thước (kéo 4 góc trên màn hình hoặc thanh trượt), màu chữ/màu phát sáng và hẹn giờ xuất hiện; bổ sung nhánh type === 'text' trong bộ đo khung getStickerBox và bộ vẽ drawStickers.
  function getStickerFontSpec(fontKey) {
    if(fontKey==='poetic') return {family:"'Lora',Georgia,serif",weight:'500',upper:false};
    if (fontKey === 'oswald') return { family: `'Oswald','Be Vietnam Pro','Segoe UI',Arial,sans-serif`, weight: '700', upper: true };
    if (fontKey === 'elegant') return { family: `'Playfair Display',Georgia,serif`, weight: '700', upper: false };
    if (fontKey === 'modern') return { family: `'DM Sans','Be Vietnam Pro',sans-serif`, weight: '800', upper: false };
    return { family: `'Be Vietnam Pro','Segoe UI',Arial,sans-serif`, weight: '800', upper: false };
  }

  function getTextStickerLines(st) {
    const raw = String(st.text || '').trim();
    const fallback = capturing() ? '' : 'Nhập văn bản mở đầu...';
    const content = raw || fallback;
    if (!content) return [];
    const spec = getStickerFontSpec(st.font);
    const formatted = spec.upper ? content.toLocaleUpperCase('vi-VN') : content;
    return formatted.split(/\r?\n/).slice(0, 6);
  }

  function measureTextSticker(st) {
    const lines = getTextStickerLines(st);
    const basePx = 64;
    const spec = getStickerFontSpec(st.font);
    ctx.save();
    ctx.font = `${spec.weight} ${basePx}px ${spec.family}`;
    let maxW = 140;
    for (const line of lines) {
      maxW = Math.max(maxW, ctx.measureText(line || ' ').width);
    }
    ctx.restore();
    const lineH = basePx * 1.32;
    st.baseW = Math.round(maxW + 44);
    st.baseH = Math.round(Math.max(1, lines.length) * lineH + 28);
    return { lines, basePx, lineH, spec };
  }

  function isStickerVisible(st, t) {
    if (!st) return false;
    if (st.alwaysOn) return true;
    return t >= st.start && t <= st.end;
  }

  function getStickerBox(st) {
    if (st.type === 'text') {
      measureTextSticker(st);
    }
    const w = st.baseW * st.scale;
    const h = st.baseH * st.scale;
    const left = st.x - w / 2;
    const right = st.x + w / 2;
    const top = st.y - h / 2;
    const bottom = st.y + h / 2;
    return {
      x: st.x,
      y: st.y,
      w,
      h,
      left,
      right,
      top,
      bottom,
      corners: {
        nw: { x: left, y: top },
        ne: { x: right, y: top },
        se: { x: right, y: bottom },
        sw: { x: left, y: bottom }
      }
    };
  }

  function getStickerRenderSource(st, t) {
    const key = `${st.removeBg ? 1 : 0}:${st.bgColor}:${st.tolerance}`;
    if (st._chromaKey !== key) {
      st._chromaKey = key;
      st._processedStatic = null;
      if (st.frames && st.frames.length) {
        for (const f of st.frames) f.processed = null;
      }
    }

    if (st.frames && st.frames.length > 0) {
      const loopDur = Math.max(0.05, st.totalGifDuration || 1);
      const localT = ((t % loopDur) + loopDur) % loopDur;
      let acc = 0;
      let picked = st.frames[0];
      for (const f of st.frames) {
        acc += f.duration;
        if (localT <= acc) {
          picked = f;
          break;
        }
      }
      if (!st.removeBg) return picked.canvas;
      if (!picked.processed) {
        picked.processed = applyChromaCanvas(picked.canvas, st.bgColor, st.tolerance);
      }
      return picked.processed;
    }

    if (!st.img) return null;
    if (!st.removeBg) return st.img;
    if (!st._processedStatic) {
      st._processedStatic = applyChromaCanvas(st.img, st.bgColor, st.tolerance);
    }
    return st._processedStatic;
  }

  // Cache alpha-derived glow layers; only their intensity follows the audio.
  function drawBeatStickerGlow(st, src, box, t) {
    const fx = st.beatGlow;
    if (!fx?.enabled || !data.audioPulse?.values?.length) return;
    const sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height;
    const ratio = Math.min(1, 1000 / Math.max(sw, sh));
    const w = Math.round(sw * ratio), h = Math.round(sh * ratio), pad = 64;
    const key = [w, h, fx.color, fx.secondaryColor, fx.radius, fx.outlineWidth].join('|');
    if (!st._beatGlowArt || st._beatGlowArt.key !== key || st._beatGlowArt.source !== src) {
      const make = () => { const c = document.createElement('canvas'); c.width = w + pad * 2; c.height = h + pad * 2; return c; };
      const tint = make(), tg = tint.getContext('2d');
      tg.drawImage(src, pad, pad, w, h);
      tg.globalCompositeOperation = 'source-in';
      const color = tg.createLinearGradient(0, pad, w + pad, h + pad);
      color.addColorStop(0, fx.color || '#ffad4d');
      color.addColorStop(1, fx.secondaryColor || '#ff42b5');
      tg.fillStyle = color; tg.fillRect(0, 0, tint.width, tint.height);
      const cut = make(), cg = cut.getContext('2d');
      cg.drawImage(src, pad, pad, w, h);
      const pixels = cg.getImageData(0, 0, cut.width, cut.height);
      for (let i = 3; i < pixels.data.length; i += 4) pixels.data[i] = pixels.data[i] > 16 ? 255 : 0;
      cg.putImageData(pixels, 0, 0);
      const halo = make(), hg = halo.getContext('2d');
      hg.filter = 'blur(' + Math.max(3, Math.min(28, Number(fx.radius) || 16)) + 'px)';
      hg.drawImage(tint, 0, 0); hg.filter = 'none';
      hg.globalCompositeOperation = 'destination-out'; hg.drawImage(cut, 0, 0);
      const edge = make(), eg = edge.getContext('2d');
      const radius = Math.max(.6, Math.min(5, Number(fx.outlineWidth) || 1.8));
      for (let i = 0; i < 16; i++) {
        const angle = i / 16 * Math.PI * 2;
        eg.drawImage(tint, Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      eg.globalCompositeOperation = 'destination-out'; eg.drawImage(cut, 0, 0);
      st._beatGlowArt = { key, source: src, halo, edge, w, h, pad };
    }
    const art = st._beatGlowArt, pulse = SongPulse.level(data, t);
    const baseline = clamp(Number(fx.baseline) || .08, 0, 1);
    const amount = clamp(Number(fx.amount) || 1, 0, 2);
    const alpha = ctx.globalAlpha, k = box.w / art.w;
    const args = [box.left - art.pad * k, box.top - art.pad * k, art.halo.width * k, art.halo.height * k];
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = alpha * Math.min(1, baseline + pulse * amount);
    ctx.drawImage(art.halo, ...args);
    ctx.globalAlpha = alpha * Math.min(1, baseline * 1.3 + Math.pow(pulse, .8) * amount * .9);
    ctx.drawImage(art.edge, ...args);
    ctx.restore();
  }

  function drawStickers(t, targetLayer) {
    for (const st of stickers) {
      if ((st.layer || 'front') !== targetLayer) continue;
      if (!isStickerVisible(st, t)) continue;

      const duration = Math.max(0.01, (st.alwaysOn ? totalTime() : st.end) - (st.alwaysOn ? 0 : st.start));
      const effectLen = Math.min(Number(st.effectDuration) || 0.45, duration / 2);
      const incoming = clamp((t - (st.alwaysOn ? 0 : st.start)) / effectLen);
      const outgoing = clamp(((st.alwaysOn ? totalTime() : st.end) - t) / effectLen);
      const enter = st.type === 'text' ? st.effectIn || 'fade' : 'fade';
      const leave = st.type === 'text' ? st.effectOut || 'fade' : 'fade';
      const timeFade = st.type !== 'text' && st.alwaysOn ? 1 : Math.min(enter === 'none' ? 1 : incoming, leave === 'none' ? 1 : outgoing);
      const motionY = (enter === 'slide' ? (1 - smooth(incoming)) * 80 : 0) - (leave === 'slide' ? (1 - smooth(outgoing)) * 80 : 0);
      const zoom = (enter === 'zoom' ? 0.6 + 0.4 * outCubic(incoming) : 1) * (leave === 'zoom' ? 0.6 + 0.4 * smooth(outgoing) : 1);
      const baseAlpha = clamp((Number(st.opacity) || 100) / 100, 0.05, 1) * timeFade;
      if (baseAlpha <= 0.005) continue;

      if (st.type === 'text') {
        const raw = String(st.text || '').trim();
        if (!raw && capturing()) continue;
        const { lines, basePx, lineH, spec } = measureTextSticker(st);
        if (!lines.length) continue;

        ctx.save();
        ctx.translate(st.x, st.y + motionY);
        // Keep overlay text steady while the background reacts to the beat.
        ctx.scale(Math.max(0.05, st.scale) * zoom, Math.max(0.05, st.scale) * zoom);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `${spec.weight} ${basePx}px ${spec.family}`;

        const isPlaceholder = !raw;
        for (let i = 0; i < lines.length; i++) {
          const ly = (i - (lines.length - 1) / 2) * lineH;
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#050816';
          ctx.globalAlpha = baseAlpha * (isPlaceholder ? 0.28 : 0.48);
          ctx.fillText(lines[i], 2, ly + 4);

          ctx.shadowColor = st.glowColor || '#a78bfa';
          ctx.shadowBlur = isPlaceholder ? 8 : 24;
          ctx.globalAlpha = baseAlpha * (isPlaceholder ? 0.55 : 1);
          ctx.fillStyle = st.textColor || '#ffffff';
          ctx.fillText(lines[i], 0, ly);
        }
        ctx.shadowBlur = 0;
        ctx.restore();
        continue;
      }

      const src = getStickerRenderSource(st, t);
      if (!src) continue;
      const box = getStickerBox(st);
      ctx.save();
      ctx.globalAlpha = baseAlpha;
      drawBeatStickerGlow(st, src, box, t);
      ctx.drawImage(src, box.left, box.top, box.w, box.h);
      ctx.restore();
    }
  }

  function drawStickerSelection(t) {
    if (!selectedStickerId || capturing()) return;
    const st = stickers.find((x) => String(x.id) === String(selectedStickerId));
    if (!st || !isStickerVisible(st, t)) return;
    const box = getStickerBox(st);

    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.strokeRect(box.left, box.top, box.w, box.h);
    ctx.setLineDash([]);

    const handleRadius = 7;
    for (const pt of Object.values(box.corners)) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, handleRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#8b5cf6';
      ctx.stroke();
    }
    ctx.restore();
  }

  async function decodeAnimatedFrames(file) {
    if (!('ImageDecoder' in window)) return null;
    const mime = file.type || (file.name.toLowerCase().endsWith('.gif') ? 'image/gif' : '');
    if (!mime.includes('gif') && !mime.includes('webp')) return null;
    try {
      const supported = await ImageDecoder.isTypeSupported(mime);
      if (!supported) return null;
      const buf = await file.arrayBuffer();
      const decoder = new ImageDecoder({ data: buf, type: mime });
      await decoder.tracks.ready;
      const track = decoder.tracks.selectedTrack;
      const count = track ? track.frameCount : 0;
      if (!count || count <= 1) {
        decoder.close();
        return null;
      }
      const frames = [];
      let totalGifDuration = 0;
      const maxFrames = Math.min(count, 180);
      for (let i = 0; i < maxFrames; i++) {
        const res = await decoder.decode({ frameIndex: i });
        const vf = res.image;
        const fw = vf.displayWidth || vf.codedWidth || 200;
        const fh = vf.displayHeight || vf.codedHeight || 200;
        const fc = document.createElement('canvas');
        fc.width = fw;
        fc.height = fh;
        fc.getContext('2d').drawImage(vf, 0, 0, fw, fh);
        const durSec = Math.max(0.02, (vf.duration || 80000) / 1e6);
        vf.close();
        frames.push({ canvas: fc, processed: null, duration: durSec });
        totalGifDuration += durSec;
      }
      decoder.close();
      return { frames, totalGifDuration };
    } catch (e) {
      return null;
    }
  }

  function addTextOverlay(entry = {}, opts = {}) {
    const startT = Number.isFinite(entry.start) ? entry.start : Math.max(0, Math.floor(time() * 10) / 10);
    const endT = Number.isFinite(entry.end) ? entry.end : Math.max(startT + 4.5, 4.5);
    const rawText = typeof entry.text === 'string' ? entry.text : '';
    const firstLine = rawText.trim().split(/\r?\n/)[0] || 'Văn bản mở đầu';
    const offset = (stickers.length % 4) * 24;

    const st = {
      id: entry.id || Date.now() + Math.random(),
      type: 'text',
      effectIn: entry.effectIn || 'fade',
      effectOut: entry.effectOut || 'fade',
      effectDuration: Number(entry.effectDuration) || 0.45,
      name: entry.name || firstLine,
      text: rawText,
      font: ['oswald', 'vietnam', 'elegant', 'modern', 'poetic'].includes(entry.font) ? entry.font : data.font || 'oswald',
      textColor: entry.textColor || '#ffffff',
      glowColor: entry.glowColor || data.accentColor || '#a78bfa',
      baseW: 360,
      baseH: 110,
      x: Number.isFinite(entry.x) ? entry.x : Math.round(W * 0.5),
      y: Number.isFinite(entry.y) ? entry.y : Math.round(H * 0.42 + offset),
      scale: Number.isFinite(entry.scale) ? entry.scale : 1,
      opacity: Number.isFinite(entry.opacity) ? entry.opacity : 100,
      layer: entry.layer === 'behind' ? 'behind' : 'front',
      alwaysOn: entry.alwaysOn !== undefined ? Boolean(entry.alwaysOn) : false,
      start: startT,
      end: endT
    };
    measureTextSticker(st);
    stickers.push(st);
    selectedStickerId = String(st.id);

    if (!opts.deferRender) {
      buildStickerList();
      draw(time());
      const ta = document.querySelector(`[data-sticker-id="${st.id}"] [data-sticker-field="text"]`);
      if (ta && !opts.skipSave) ta.focus();
    }
    if (!opts.skipSave) {
      persistStickers();
      persist();
      toast('Đã thêm lớp Văn bản. Nhập chữ, chọn font/kích thước hoặc kéo trực tiếp trên màn hình.');
    }
    return st;
  }

  async function addStickerFiles(fileList, opts = {}) {
    const items = Array.from(fileList || []);
    if (!items.length) return;

    for (let idx = 0; idx < items.length; idx++) {
      const entry = items[idx];
      if (entry && entry.type === 'text') {
        addTextOverlay(entry, { skipSave: true, deferRender: true });
        continue;
      }
      const file = entry.blob || entry;
      if (!file || !(file instanceof Blob)) continue;
      const name = entry.name || file.name || `sticker-${idx + 1}.png`;
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.src = url;
      const mount = $('stickerDomMount');
      if (mount) mount.appendChild(img);

      await new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve;
      });

      const nw = Math.max(16, img.naturalWidth || 220);
      const nh = Math.max(16, img.naturalHeight || 220);
      const maxSide = 250;
      const ratio = Math.min(maxSide / nw, maxSide / nh, 1.5);
      const baseW = Math.round(nw * ratio);
      const baseH = Math.round(nh * ratio);

      const anim = await decodeAnimatedFrames(file);
      const sampleSrc = anim && anim.frames.length ? anim.frames[0].canvas : img;
      const corner = sampleCornerColor(sampleSrc, nw, nh);

      const offset = (stickers.length % 4) * 28;
      const st = {
        id: entry.id || Date.now() + Math.random() + idx,
        type: 'image',
        name,
        blob: file,
        isGif: Boolean(anim && anim.frames.length > 1) || name.toLowerCase().endsWith('.gif'),
        url,
        img,
        frames: anim ? anim.frames : null,
        totalGifDuration: anim ? anim.totalGifDuration : 0,
        naturalW: nw,
        naturalH: nh,
        baseW,
        baseH,
        x: Number.isFinite(entry.x) ? entry.x : Math.round(W * 0.78 - offset),
        y: Number.isFinite(entry.y) ? entry.y : Math.round(H * 0.34 + offset),
        scale: Number.isFinite(entry.scale) ? entry.scale : 1,
        opacity: Number.isFinite(entry.opacity) ? entry.opacity : 100,
        layer: entry.layer === 'behind' ? 'behind' : 'front',
        alwaysOn: entry.alwaysOn !== undefined ? Boolean(entry.alwaysOn) : true,
        start: Number.isFinite(entry.start) ? entry.start : Math.max(0, Math.floor(time() * 10) / 10),
        end: Number.isFinite(entry.end) ? entry.end : Math.max(4, Math.round(totalTime() * 10) / 10),
        effectIn: entry.effectIn || 'fade',
        effectOut: entry.effectOut || 'fade',
        effectDuration: Number.isFinite(entry.effectDuration) ? entry.effectDuration : 0.6,
        removeBg: Boolean(entry.removeBg),
        bgColor: entry.bgColor || corner.hex,
        tolerance: Number.isFinite(entry.tolerance) ? entry.tolerance : 32,
        beatGlow: entry.beatGlow && typeof entry.beatGlow === 'object' ? { ...entry.beatGlow } : null
      };
      stickers.push(st);
      selectedStickerId = String(st.id);
    }

    buildStickerList();
    draw(time());
    if (!opts.skipSave) {
      persistStickers();
      persist();
      toast(`Đã chèn ${items.length} ảnh/GIF. Kéo trực tiếp trên màn hình để đổi vị trí & kích thước.`);
    }
  }

  function buildStickerList() {
    const countEl = $('stickerCount');
    const pagBar = $('stickerPaginationBar');
    const pagEl = $('stickerPagination');
    const listEl = $('stickerList');
    if (!listEl) return;

    if (countEl) countEl.textContent = `${String(stickers.length).padStart(2, '0')} lớp`;

    if (!stickers.length) {
      selectedStickerId = null;
      if (pagBar) pagBar.classList.add('hidden');
      listEl.innerHTML = `<div class="sticker-empty">Chưa có lớp phủ nào. Bấm <b>+ Văn bản</b> (làm đoạn mở đầu) hoặc <b>+ Ảnh / GIF</b> rồi kéo trên màn hình.</div>`;
      return;
    }

    const activeSt =
      stickers.find((s) => String(s.id) === String(selectedStickerId)) || stickers[stickers.length - 1];
    const activeIdStr = String(activeSt.id);

    if (pagBar) pagBar.classList.remove('hidden');
    if (pagEl) {
      pagEl.innerHTML = stickers
        .map((st, idx) => {
          const isSel = String(st.id) === activeIdStr;
          const badge = st.type === 'text' ? `T${idx + 1}` : `${idx + 1}`;
          return `<button type="button" class="page-btn${isSel ? ' is-selected' : ''}" data-sticker-page="${st.id}" title="${escapeHtml(st.name || 'Lớp phủ')}">${badge}</button>`;
        })
        .join('');
    }

    const pageIdx = stickers.findIndex((s) => String(s.id) === activeIdStr) + 1;
    const scalePct = Math.round(activeSt.scale * 100);
    const isText = activeSt.type === 'text';
    const fontPx = Math.round(64 * activeSt.scale);

    const thumbHtml = isText
      ? `<div class="sticker-thumb-wrap sticker-thumb-text">Aa</div>`
      : `<div class="sticker-thumb-wrap"><img src="${activeSt.url}" alt="" /></div>`;

    const subText = isText
      ? `Văn bản nổi (${fontPx}px) · Kéo trên màn hình hoặc chỉnh 4 góc để đổi cỡ chữ`
      : `${activeSt.isGif ? 'GIF động' : 'Ảnh tĩnh'} · Kéo trên màn hình hoặc chỉnh góc để phóng to/thu nhỏ`;

    const effectOptions = value => Object.entries({none: 'Không hiệu ứng', fade: 'Mờ dần', slide: 'Trượt', zoom: 'Thu phóng'}).map(([key,label]) => `<option value="${key}" ${value === key ? 'selected' : ''}>${label}</option>`).join('');
    const effectControls = `<div class="text-effect-controls"><label>Xuất hiện<select class="select" data-sticker-field="effectIn">${effectOptions(activeSt.effectIn || 'fade')}</select></label><label>Biến mất<select class="select" data-sticker-field="effectOut">${effectOptions(activeSt.effectOut || 'fade')}</select></label><label>Thời lượng (giây)<input class="input" type="number" min="0.1" max="3" step="0.05" data-sticker-field="effectDuration" value="${activeSt.effectDuration || 0.45}" /></label></div>`;
    const textSpecificHtml = isText
      ? `${effectControls}<textarea class="textarea sticker-text-editor" data-sticker-field="text" placeholder="Nhập văn bản mở đầu, tên bài hát, ca sĩ...">${escapeHtml(activeSt.text || '')}</textarea>
      <div class="sticker-text-style-row">
        <select class="select" data-sticker-field="font" title="Font chữ văn bản" style="padding:6px 24px 6px 9px;font-size:10.5px">
          <option value="oswald" ${activeSt.font === 'oswald' ? 'selected' : ''}>Oswald Poster (Hoa)</option>
          <option value="vietnam" ${activeSt.font === 'vietnam' ? 'selected' : ''}>Be Vietnam Pro</option>
          <option value="elegant" ${activeSt.font === 'elegant' ? 'selected' : ''}>Playfair Display</option>
          <option value="modern" ${activeSt.font === 'modern' ? 'selected' : ''}>DM Sans Modern</option>
        </select>
        <label class="sticker-color-chip" title="Màu chữ">
          <span>Màu chữ</span>
          <input type="color" class="mini-color" data-sticker-field="textColor" value="${activeSt.textColor || '#ffffff'}" style="width:22px;height:22px" />
        </label>
        <label class="sticker-color-chip" title="Màu viền phát sáng">
          <span>Phát sáng</span>
          <input type="color" class="mini-color" data-sticker-field="glowColor" value="${activeSt.glowColor || '#a78bfa'}" style="width:22px;height:22px" />
        </label>
      </div>`
      : '';

    const chromaHtml = !isText
      ? `<div class="sticker-chroma-row">
        <label class="sticker-check">
          <input type="checkbox" data-sticker-field="removeBg" ${activeSt.removeBg ? 'checked' : ''} />
          <span>Tách nền màu</span>
        </label>
        <div class="sticker-chroma-controls ${activeSt.removeBg ? '' : 'hidden'}" data-role="chromaControls">
          <input type="color" class="mini-color" data-sticker-field="bgColor" value="${activeSt.bgColor}" title="Màu nền cần tách" style="width:24px;height:24px" />
          <input class="range" type="range" min="5" max="90" step="1" data-sticker-field="tolerance" value="${activeSt.tolerance}" title="Độ nhạy tách nền" />
        </div>
      </div>`
      : '';

    listEl.innerHTML = `<div class="sticker-card" data-sticker-id="${activeSt.id}">
      <div class="sticker-head">
        ${thumbHtml}
        <div class="sticker-meta">
          <div class="sticker-name" data-role="stickerName">#${pageIdx} · ${escapeHtml(activeSt.name || 'Văn bản mở đầu')}</div>
          <div class="sticker-sub" data-role="stickerSub">${subText}</div>
        </div>
        <button class="lyric-action" type="button" data-sticker-action="center" title="Đưa về giữa khung">⌖</button>
        <button class="lyric-action" type="button" data-sticker-action="remove" title="Xóa lớp này">×</button>
      </div>

      ${textSpecificHtml}

      <div class="sticker-grid">
        <div class="sticker-box">
          <div class="sticker-box-head"><span>${isText ? 'Cỡ chữ' : 'Kích thước'}</span><b data-sticker-val="scale">${isText ? `${fontPx}px (${scalePct}%)` : `${scalePct}%`}</b></div>
          <input class="range" type="range" min="20" max="300" step="2" data-sticker-field="scale" value="${scalePct}" />
        </div>
        <div class="sticker-box">
          <div class="sticker-box-head"><span>Độ rõ</span><b data-sticker-val="opacity">${activeSt.opacity}%</b></div>
          <input class="range" type="range" min="10" max="100" step="2" data-sticker-field="opacity" value="${activeSt.opacity}" />
        </div>
        <div class="sticker-box">
          <div class="sticker-box-head"><span>Lớp hiển thị</span></div>
          <select class="select" data-sticker-field="layer" style="padding:4px 22px 4px 7px;font-size:10px">
            <option value="front" ${activeSt.layer === 'front' ? 'selected' : ''}>Trên lời hát</option>
            <option value="behind" ${activeSt.layer === 'behind' ? 'selected' : ''}>Dưới lời hát</option>
          </select>
        </div>
      </div>

      <div class="sticker-row">
        <div class="sticker-mode-pills">
          <button type="button" class="sticker-pill ${activeSt.alwaysOn ? 'active' : ''}" data-sticker-action="setAlways" data-val="1">Xuyên suốt video</button>
          <button type="button" class="sticker-pill ${!activeSt.alwaysOn ? 'active' : ''}" data-sticker-action="setAlways" data-val="0">Chọn thời gian</button>
        </div>
        <div class="sticker-time-inputs ${activeSt.alwaysOn ? 'hidden' : ''}" data-role="stickerTimeBox">
          <div class="time-input-row">
            <input class="input" data-sticker-field="start" value="${secText(activeSt.start)}" title="Bắt đầu hiện" />
            <button class="time-capture" type="button" data-sticker-action="captureStart" title="Lấy mốc hiện tại">⊙</button>
          </div>
          <span style="color:#64748b;font-size:10px">→</span>
          <div class="time-input-row">
            <input class="input" data-sticker-field="end" value="${secText(activeSt.end)}" title="Kết thúc hiện" />
            <button class="time-capture" type="button" data-sticker-action="captureEnd" title="Lấy mốc hiện tại">⊙</button>
          </div>
        </div>
      </div>

      ${chromaHtml}
    </div>`;
  }

  // 2026-11-16: Khách hàng phản hồi video xuất ra đăng lên YouTube chỉ tối đa được 720p mà không lên được 1080p; trước đó sizePreviewCanvas(true) đặt độ phân giải xuất là 1600×900 (nhỏ hơn chuẩn 1920×1080 nên bị YouTube hạ xuống bậc 720p) và thiếu khóa contentHint="detail" cùng bitrate 12Mbps cho Full HD, nên nâng độ phân giải xuất cố định lên 1920×1080 (EXPORT_W × EXPORT_H) và khóa không cho resize làm tụt độ phân giải khi đang ghi hình.
  let isExporting = false;
  // Holds { cancelled } while an offline MP4 render is running, otherwise null.
  let offlineExport = null;
  function sizePreviewCanvas(fullSize = false) {
    if ((recording() || isExporting) && !fullSize) return;
    const shownWidth = canvas.getBoundingClientRect().width || W;
    const width = fullSize
      ? EXPORT_W
      : Math.min(W, Math.max(800, Math.ceil((shownWidth * Math.min(window.devicePixelRatio || 1, 1.25)) / 16) * 16));
    const height = fullSize ? EXPORT_H : Math.round((width * H) / W);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      draw(time());
    }
  }
  let previewResizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(previewResizeTimer);
    previewResizeTimer=setTimeout(()=>sizePreviewCanvas(),120);
  });

  let lastDrawnTime = NaN;
  // 2026-11-15: Khách hàng phản hồi hiệu ứng tự zoom lớn nhỏ rất khó chịu; trước đó draw(t) tính cameraScale nhấp nhô theo beatPulse(t)*.025 trên mỗi nhịp trống làm toàn bộ khung cảnh phóng to thu nhỏ liên tục, nên bỏ cameraScale để giữ khung hình ổn định tuyệt đối.
  function draw(t) {
    drawScene(t);
    if (mobileCtx && !recording() && !isExporting) {
      mobileCtx.drawImage(canvas, 0, 0, mobileCanvas.width, mobileCanvas.height);
    }
  }

  function drawScene(t) {
    lastDrawnTime = t;
    ctx.setTransform(canvas.width/W, 0, 0, canvas.height/H, 0, 0);
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    drawBackground(t);
    drawWeather(t);
    drawBeatAccents(t);
    drawStickers(t, 'behind');
    drawWords(t);
    drawStickers(t, 'front');
    drawStickerSelection(t);
    ctx.restore();
  }

  // 2026-11-16: Khách hàng phản hồi khi đang xuất video mà chuyển sang tab khác trên Chrome để xem thì video xuất ra bị đơ; nguyên nhân do Chrome tạm dừng requestAnimationFrame và hoãn flush GPU 2D Canvas khi tab bị ẩn (document.hidden). Khắc phục bằng cách kết hợp Web Worker 30fps + xung nhịp AudioContext ScriptProcessorNode (không bao giờ bị Chrome khóa khi có nhạc) + ép flush GPU bằng getImageData(0,0,1,1) và requestFrame() khi tab ẩn.
  let exportWorker = null;
  let exportAudioTicker = null;
  let exportWakeLock = null;
  let lastRecordDrawStamp = 0;

  function startExportBackgroundTicker() {
    stopExportBackgroundTicker();
    try {
      const blob = new Blob(
        ['let id=setInterval(()=>postMessage(Date.now()),33);onmessage=e=>{if(e.data==="stop")clearInterval(id);}'],
        { type: 'application/javascript' }
      );
      exportWorker = new Worker(URL.createObjectURL(blob));
      exportWorker.onmessage = () => {
        if (recording() && (document.hidden || performance.now() - lastRecordDrawStamp >= 32)) {
          loop(performance.now(), true);
        }
      };
    } catch (e) {}
    try {
      ensureAudioContextSync();
      const proc = audioContext.createScriptProcessor(2048, 1, 1);
      proc.onaudioprocess = () => {
        if (recording() && (document.hidden || performance.now() - lastRecordDrawStamp >= 33)) {
          loop(performance.now(), true);
        }
      };
      proc.connect(audioContext.destination);
      exportAudioTicker = proc;
    } catch (e) {}
    if (navigator.wakeLock && navigator.wakeLock.request) {
      navigator.wakeLock.request('screen').then((wl) => { exportWakeLock = wl; }).catch(() => {});
    }
  }

  function stopExportBackgroundTicker() {
    if (exportWorker) {
      try {
        exportWorker.postMessage('stop');
        exportWorker.terminate();
      } catch (e) {}
      exportWorker = null;
    }
    if (exportAudioTicker) {
      try {
        exportAudioTicker.onaudioprocess = null;
        exportAudioTicker.disconnect();
      } catch (e) {}
      exportAudioTicker = null;
    }
    if (exportWakeLock) {
      try { exportWakeLock.release(); } catch (e) {}
      exportWakeLock = null;
    }
  }

  function loop(stamp, fromWorker = false) {
    if (offlineExport) {
      if (!fromWorker) requestAnimationFrame(loop);
      return;
    }
    if (!lastStamp) lastStamp = stamp;
    const dt = Math.min(0.1, (stamp - lastStamp) / 1000);
    lastStamp = stamp;
    if (playing && !pcmReady && !audioReady) {
      demoTime += dt;
      if (demoTime >= totalTime()) {
        demoTime = 0;
        pause();
      }
    }
    const t = time();
    if (playing && pcmReady && pcmBuffer && t >= pcmBuffer.duration - 0.015) {
      if (recording()) {
        stopRecord();
      } else {
        pcmOffset = 0;
        pause();
      }
    }
    if (playing && previewSegEnd !== null && t >= previewSegEnd) {
      pause();
    }
    if (recording()) {
      if (stamp - lastRecordDrawStamp >= 30 || fromWorker) {
        lastRecordDrawStamp = stamp;
        draw(t);
        try {
          if (document.hidden) ctx.getImageData(0, 0, 1, 1);
          const vTrack = exportStream?.getVideoTracks?.()?.[0];
          if (vTrack && typeof vTrack.requestFrame === 'function') vTrack.requestFrame();
        } catch (e) {}
      }
    } else if (playing || t !== lastDrawnTime) {
      draw(t);
    }
    if (!document.hidden && Math.floor(stamp / 120) !== Math.floor((stamp - dt * 1000) / 120)) updateTransport(t);
    if (!fromWorker) requestAnimationFrame(loop);
  }

  function getCanvasPoint(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * W,
      y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * H
    };
  }

  function hitStickerHandle(st, pt) {
    const box = getStickerBox(st);
    for (const [key, corner] of Object.entries(box.corners)) {
      if (Math.hypot(pt.x - corner.x, pt.y - corner.y) <= 20) {
        return key;
      }
    }
    return null;
  }

  function hitStickerBody(pt, t) {
    for (let i = stickers.length - 1; i >= 0; i--) {
      const st = stickers[i];
      if (!isStickerVisible(st, t)) continue;
      const box = getStickerBox(st);
      if (pt.x >= box.left && pt.x <= box.right && pt.y >= box.top && pt.y <= box.bottom) {
        return st;
      }
    }
    return null;
  }

  // Control connections
  $('playBtn').addEventListener('click', togglePlay);
  $('reloadStudioBtn').addEventListener('click', () => window.location.reload());
  $('overlayPlay').addEventListener('click', togglePlay);
  canvas.addEventListener('click', () => {
    if (canvasStickerInteracted) {
      canvasStickerInteracted = false;
      return;
    }
    togglePlay();
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!stickers.length) {
      canvas.style.cursor = 'pointer';
      return;
    }
    const pt = getCanvasPoint(e);
    const t = time();
    const sel = stickers.find((s) => String(s.id) === String(selectedStickerId));
    if (sel && isStickerVisible(sel, t)) {
      const hKey = hitStickerHandle(sel, pt);
      if (hKey) {
        canvas.style.cursor = hKey === 'nw' || hKey === 'se' ? 'nwse-resize' : 'nesw-resize';
        return;
      }
    }
    if (hitStickerBody(pt, t)) {
      canvas.style.cursor = 'grab';
      return;
    }
    canvas.style.cursor = 'pointer';
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (!stickers.length) return;
    const pt = getCanvasPoint(e);
    const t = time();

    let targetSt = stickers.find((s) => String(s.id) === String(selectedStickerId));
    let handleKey = targetSt && isStickerVisible(targetSt, t) ? hitStickerHandle(targetSt, pt) : null;

    if (!handleKey) {
      targetSt = hitStickerBody(pt, t);
      if (!targetSt) {
        if (selectedStickerId) {
          selectedStickerId = null;
          draw(t);
        }
        return;
      }
    }

    e.preventDefault();
    canvasStickerInteracted = true;
    const prevSel = selectedStickerId;
    selectedStickerId = String(targetSt.id);
    if (String(prevSel) !== selectedStickerId) {
      buildStickerList();
    }

    const startX = pt.x;
    const startY = pt.y;
    const origX = targetSt.x;
    const origY = targetSt.y;
    const origScale = targetSt.scale;
    const origDist = Math.max(20, Math.hypot(startX - origX, startY - origY));

    const onMove = (ev) => {
      const cur = getCanvasPoint(ev);
      if (handleKey) {
        const newDist = Math.max(12, Math.hypot(cur.x - origX, cur.y - origY));
        targetSt.scale = clamp((origScale * newDist) / origDist, 0.2, 3.2);
        const scalePct = Math.round(targetSt.scale * 100);
        const fontPx = Math.round(64 * targetSt.scale);
        const card = document.querySelector(`[data-sticker-id="${targetSt.id}"]`);
        if (card) {
          const rng = card.querySelector('[data-sticker-field="scale"]');
          const lbl = card.querySelector('[data-sticker-val="scale"]');
          const sub = card.querySelector('[data-role="stickerSub"]');
          if (rng) rng.value = scalePct;
          if (lbl) lbl.textContent = targetSt.type === 'text' ? `${fontPx}px (${scalePct}%)` : scalePct + '%';
          if (sub && targetSt.type === 'text') {
            sub.textContent = `Văn bản nổi (${fontPx}px) · Kéo trên màn hình hoặc chỉnh 4 góc để đổi cỡ chữ`;
          }
        }
      } else {
        targetSt.x = clamp(Math.round(origX + (cur.x - startX)), 20, W - 20);
        targetSt.y = clamp(Math.round(origY + (cur.y - startY)), 20, H - 20);
        canvas.style.cursor = 'grabbing';
      }
      draw(time());
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      canvas.style.cursor = 'grab';
      persistStickers();
      setTimeout(() => {
        canvasStickerInteracted = false;
      }, 40);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  });

  if ($('addTextOverlayBtn')) {
    $('addTextOverlayBtn').addEventListener('click', () => {
      addTextOverlay();
    });
  }
  if ($('stickerInput')) {
    $('stickerInput').addEventListener('change', (e) => {
      addStickerFiles(e.target.files);
      e.target.value = '';
    });
  }
  if ($('deselectStickerBtn')) {
    $('deselectStickerBtn').addEventListener('click', () => {
      selectedStickerId = null;
      draw(time());
    });
  }
  if ($('stickerPagination')) {
    $('stickerPagination').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-sticker-page]');
      if (!btn) return;
      selectedStickerId = btn.dataset.stickerPage;
      buildStickerList();
      draw(time());
    });
  }
  if ($('stickerList')) {
    $('stickerList').addEventListener('input', (e) => {
      const field = e.target.dataset.stickerField;
      if (!field) return;
      const card = e.target.closest('[data-sticker-id]');
      if (!card) return;
      const st = stickers.find((x) => String(x.id) === card.dataset.stickerId);
      if (!st) return;

      if (field === 'effectIn' || field === 'effectOut') {
        st[field] = e.target.value;
      } else if (field === 'effectDuration') {
        st.effectDuration = clamp(Number(e.target.value) || 0.45, 0.1, 3);
      } else if (field === 'text') {
        st.text = e.target.value;
        const firstLine = String(st.text || '').trim().split(/\r?\n/)[0] || 'Văn bản mở đầu';
        st.name = firstLine;
        const pageIdx = stickers.findIndex((s) => String(s.id) === String(st.id)) + 1;
        const nameEl = card.querySelector('[data-role="stickerName"]');
        if (nameEl) nameEl.textContent = `#${pageIdx} · ${st.name}`;
        const pagBtn = document.querySelector(`[data-sticker-page="${st.id}"]`);
        if (pagBtn) pagBtn.title = st.name;
      } else if (field === 'font') {
        st.font = e.target.value;
      } else if (field === 'textColor') {
        st.textColor = e.target.value;
      } else if (field === 'glowColor') {
        st.glowColor = e.target.value;
      } else if (field === 'scale') {
        const pct = Number(e.target.value) || 100;
        st.scale = clamp(pct / 100, 0.2, 3.2);
        const fontPx = Math.round(64 * st.scale);
        const lbl = card.querySelector('[data-sticker-val="scale"]');
        const sub = card.querySelector('[data-role="stickerSub"]');
        if (lbl) lbl.textContent = st.type === 'text' ? `${fontPx}px (${pct}%)` : pct + '%';
        if (sub && st.type === 'text') {
          sub.textContent = `Văn bản nổi (${fontPx}px) · Kéo trên màn hình hoặc chỉnh 4 góc để đổi cỡ chữ`;
        }
      } else if (field === 'opacity') {
        st.opacity = Number(e.target.value) || 100;
        const lbl = card.querySelector('[data-sticker-val="opacity"]');
        if (lbl) lbl.textContent = st.opacity + '%';
      } else if (field === 'layer') {
        st.layer = e.target.value;
      } else if (field === 'removeBg') {
        st.removeBg = e.target.checked;
        const box = card.querySelector('[data-role="chromaControls"]');
        if (box) box.classList.toggle('hidden', !st.removeBg);
      } else if (field === 'bgColor') {
        st.bgColor = e.target.value;
      } else if (field === 'tolerance') {
        st.tolerance = Number(e.target.value) || 32;
      }
      persistStickers();
      draw(time());
    });

    $('stickerList').addEventListener('change', (e) => {
      const field = e.target.dataset.stickerField;
      if (field !== 'start' && field !== 'end') return;
      const card = e.target.closest('[data-sticker-id]');
      if (!card) return;
      const st = stickers.find((x) => String(x.id) === card.dataset.stickerId);
      if (!st) return;
      const parsed = parseTime(e.target.value);
      if (!Number.isFinite(parsed) || parsed < 0) {
        e.target.value = secText(st[field]);
        return;
      }
      st[field] = parsed;
      if (st.end <= st.start) st.end = st.start + 1;
      card.querySelector('[data-sticker-field="start"]').value = secText(st.start);
      card.querySelector('[data-sticker-field="end"]').value = secText(st.end);
      persistStickers();
      draw(time());
    });

    $('stickerList').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-sticker-action]');
      if (!btn) return;
      const card = btn.closest('[data-sticker-id]');
      if (!card) return;
      const idx = stickers.findIndex((x) => String(x.id) === card.dataset.stickerId);
      if (idx < 0) return;
      const st = stickers[idx];
      const act = btn.dataset.stickerAction;

      if (act === 'remove') {
        if (st.img && st.img.parentNode) st.img.remove();
        // Retain URL for undo until page unload.
        stickers.splice(idx, 1);
        selectedStickerId = stickers.length ? String(stickers[stickers.length - 1].id) : null;
        buildStickerList();
        persistStickers();
        draw(time());
      } else if (act === 'center') {
        st.x = Math.round(W * 0.5);
        st.y = Math.round(H * 0.5);
        persistStickers();
        draw(time());
      } else if (act === 'setAlways') {
        st.alwaysOn = btn.dataset.val === '1';
        buildStickerList();
        persistStickers();
        draw(time());
      } else if (act === 'captureStart') {
        st.start = Math.max(0, time());
        if (st.end <= st.start) st.end = st.start + 2;
        card.querySelector('[data-sticker-field="start"]').value = secText(st.start);
        card.querySelector('[data-sticker-field="end"]').value = secText(st.end);
        persistStickers();
        draw(time());
      } else if (act === 'captureEnd') {
        st.end = Math.max(st.start + 0.3, time());
        card.querySelector('[data-sticker-field="end"]').value = secText(st.end);
        persistStickers();
        draw(time());
      }
    });
  }
  $('seek').addEventListener('input', (e) => {
    previewSegId = null;
    previewSegEnd = null;
    setTime(Number(e.target.value));
  });
  $('mobilePlayBtn').addEventListener('click', togglePlay);
  $('mobileSeek').addEventListener('input', (e) => setTime(Number(e.target.value)));
  if ($('sidePlayBtn')) $('sidePlayBtn').addEventListener('click', togglePlay);
  if ($('sideRewBtn')) $('sideRewBtn').addEventListener('click', () => setTime(time() - 2));
  if ($('sideFwdBtn')) $('sideFwdBtn').addEventListener('click', () => setTime(time() + 2));
  if ($('sideSeek')) {
    $('sideSeek').addEventListener('input', (e) => {
      previewSegId = null;
      previewSegEnd = null;
      setTime(Number(e.target.value));
    });
  }
  if ($('lyricPagination')) {
    $('lyricPagination').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-page-id]');
      if (!btn) return;
      selectedSegId = btn.dataset.pageId;
      buildList();
    });
  }
  $('prevBtn').addEventListener('click', () => {
    const starts = sortedLyrics().map((s) => s.start);
    const t = time();
    const previous = starts.filter((x) => x < t - 0.35);
    setTime(previous.length ? previous[previous.length - 1] : 0);
  });
  $('nextBtn').addEventListener('click', () => {
    const next = sortedLyrics().find((x) => x.start > time() + 0.05);
    if (next) setTime(next.start);
  });
  $('imageInput').addEventListener('change', (e) => useImage(e.target.files[0]));
  $('audioInput').addEventListener('change', (e) => useAudio(e.target.files[0]));
  $('copyAudioPathBtn')?.addEventListener('click', copyLoadedAudioPath);
  $('removeAudioBtn')?.addEventListener('click', () => removeAudio().catch(() => toast('Không thể gỡ bài hát.')));
  $('newProjectBtn')?.addEventListener('click', () => createNewProject().catch(() => toast('Không thể tạo dự án mới.')));
  $('debugLogBtn')?.addEventListener('click', () => {
    const output = $('debugLogText');
    if (output) output.textContent = debugEntries.length ? debugEntries.join('\n') : 'Chưa có log.';
    $('debugDialog')?.showModal();
  });
  $('clearDebugLogBtn')?.addEventListener('click', () => {
    debugEntries = [];
    localStorage.removeItem(DEBUG_LOG_KEY);
    const output = $('debugLogText');
    if (output) output.textContent = 'Chưa có log.';
  });
  let debugSpaceTimer = 0;
  window.addEventListener('keydown', (e) => {
    if (e.key === 'F5') {
      e.preventDefault();
      if (!e.repeat) location.reload();
      return;
    }
    if (e.code !== 'Space' || e.repeat || debugSpaceTimer) return;
    debugSpaceTimer = window.setTimeout(() => {
      debugSpaceTimer = 0;
      const output = $('debugLogText');
      if (output) output.textContent = debugEntries.length ? debugEntries.join('\n') : 'Chưa có log.';
      const dialog = $('debugDialog');
      if (dialog?.open) dialog.close();
      else dialog?.showModal();
    }, 10000);
  });
  window.addEventListener('keyup', (e) => {
    if (e.code !== 'Space' || !debugSpaceTimer) return;
    window.clearTimeout(debugSpaceTimer);
    debugSpaceTimer = 0;
  });
  window.addEventListener('blur', () => {
    if (debugSpaceTimer) window.clearTimeout(debugSpaceTimer);
    debugSpaceTimer = 0;
  });


  audio.addEventListener('ended', () => {
    playing = false;
    setPlayingUI();
    if (recording()) stopRecord();
  });
  audio.addEventListener('pause', () => {
    if (!recording()) {
      playing = false;
      setPlayingUI();
    }
  });
  audio.addEventListener('play', () => {
    playing = true;
    setPlayingUI();
  });

  document.querySelectorAll('.weather').forEach((el) =>
    el.addEventListener('click', () => {
      data.weather = el.dataset.weather;
      document.querySelectorAll('.weather').forEach((x) => x.classList.toggle('selected', x === el));
      persist();
      draw(time());
    })
  );

  // 2026-11-15: Khách hàng phản hồi chỉnh hiệu ứng chung và gõ sửa lời bên phải không ăn vào lời trên màn hình; trước đó thiếu lắng nghe sự kiện cho #lyricModeSelect và khi gõ vào textarea data-field="text" thì mảng seg.words vẫn giữ chữ cũ, nên bổ sung lyricModeSelect vào bộ lắng nghe điều khiển chung và tự động đồng bộ lại seg.words + xóa cache lyricArtwork ngay khi gõ chữ.
  for (const prop of [
    'density',
    'dim',
    'fontSize',
    'glow',
    'fontSelect',
    'positionSelect',
    'directionSelect',
    'lyricModeSelect',
    'textColor',
    'accentColor'
  ]) {
    const el = $(prop);
    if (!el) continue;
    const onControlUpdate = () => {
      const name = {
        fontSelect: 'font',
        positionSelect: 'position',
        directionSelect: 'lyricDirection',
        lyricModeSelect: 'lyricMode'
      }[prop] || prop;
      data[name] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? Number(el.value) : el.value;
      if (prop === 'lyricModeSelect' && Array.isArray(data.lyrics)) {
        for (const s of data.lyrics) s.mode = data.lyricMode;
      }
      if (['density', 'dim', 'glow'].includes(prop)) $(prop + 'Val').textContent = data[name] + '%';
      if (prop === 'fontSize') $('fontSizeVal').textContent = data.fontSize + ' px';
      lyricArtwork.clear();
      persist();
      draw(time());
    };
    el.addEventListener('input', onControlUpdate);
    el.addEventListener('change', onControlUpdate);
  }

  $('lyricList')?.addEventListener('input', (e) => {
    const field = e.target.dataset.field;
    if (!field) return;
    const item = e.target.closest('.lyric-item');
    const seg = data.lyrics.find((x) => String(x.id) === item.dataset.id);
    if (!seg) return;
    if (field === 'text' || field === 'mode' || field === 'icon') {
      seg[field] = e.target.value;
      if (field === 'text') {
        const rawIcon = seg.icon || seg.tag || '';
        const parts = NebulaMotion.textAndIcons(seg.text, rawIcon);
        if (parts.icon && !seg.icon) seg.icon = parts.icon;
        const tokens = parts.text.trim() ? parts.text.trim().split(/\s+/) : [];
        const oldWords = Array.isArray(seg.words) ? seg.words : [];
        const segDur = Math.max(0.2, (Number(seg.end) || 0) - (Number(seg.start) || 0));
        seg.words = tokens.map((tok, i) => {
          if (oldWords.length === tokens.length && oldWords[i]) {
            return { ...oldWords[i], word: tok };
          }
          const st = Number(seg.start) + (i / Math.max(1, tokens.length)) * segDur;
          const en = Number(seg.start) + ((i + 1) / Math.max(1, tokens.length)) * segDur;
          return {
            word: tok,
            start: Math.round(st * 100) / 100,
            end: Math.round(en * 100) / 100
          };
        });
      }
      lyricArtwork.clear();
      persist();
      draw(time());
      return;
    }
    if (field === 'timingIn' || field === 'timingMid' || field === 'timingOut') {
      seg[field] = Number(e.target.value);
      const valNode = item.querySelector(`[data-val="${field}"]`);
      if (valNode) valNode.textContent = seg[field].toFixed(2) + '×';
      persist();
      draw(time());
    }
  });

  function syncSortedOrderAndBadge(item, seg) {
    data.lyrics = sortedLyrics();
    const sorted = data.lyrics;
    renderScrubberSegments();
    renderPagination(sorted);
    if (item && seg) {
      const newPageNum = sorted.findIndex((s) => String(s.id) === String(seg.id)) + 1;
      const idxBadge = item.querySelector('.lyric-index');
      const timingTitle = item.querySelector('.seg-timing-head strong');
      if (idxBadge && newPageNum > 0) {
        idxBadge.textContent = `#${String(newPageNum).padStart(2, '0')} / ${String(sorted.length).padStart(2, '0')}`;
      }
      if (timingTitle && newPageNum > 0) {
        timingTitle.textContent = `Nhịp chuyển động #${newPageNum}`;
      }
    }
  }

  $('lyricList')?.addEventListener('change', (e) => {
    const field = e.target.dataset.field;
    if (!field) return;
    const item = e.target.closest('.lyric-item');
    const seg = data.lyrics.find((x) => String(x.id) === item.dataset.id);
    if (!seg) return;
    if (field === 'start' || field === 'end') {
      const next = parseTime(e.target.value);
      if (!Number.isFinite(next) || next < 0) {
        toast('Thời gian không hợp lệ, ví dụ 00:12.50');
        e.target.value = secText(seg[field]);
        return;
      }
      seg[field] = next;
      validSegment(seg);
      e.target.value = secText(seg[field]);
      const other = item.querySelector(`[data-field="${field === 'start' ? 'end' : 'start'}"]`);
      other.value = secText(seg[field === 'start' ? 'end' : 'start']);
      item.querySelector('.lyric-status').textContent = `${secText(seg.start)} – ${secText(seg.end)}`;
      syncSegmentTrackUI(item, seg, time());
      syncSortedOrderAndBadge(item, seg);
      activeId = null;
      highlightCurrent();
      persist();
      updateTransport(time());
    }
  });

  $('lyricList')?.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-action]');
    if (!b) return;
    const item = b.closest('.lyric-item');
    const index = data.lyrics.findIndex((x) => String(x.id) === item.dataset.id);
    if (index < 0) return;
    const seg = data.lyrics[index];
    if (b.dataset.action === 'remove') {
      const sorted = sortedLyrics();
      const sortedIdx = sorted.findIndex((x) => String(x.id) === String(seg.id));
      data.lyrics.splice(index, 1);
      const nextSorted = sortedLyrics();
      if (nextSorted.length) {
        const pick = nextSorted[Math.min(sortedIdx, nextSorted.length - 1)];
        selectedSegId = String(pick.id);
      } else {
        selectedSegId = null;
      }
      activeId = null;
      buildList();
      persist();
      return;
    }
    if (b.dataset.action === 'duplicate') {
      const sorted = sortedLyrics();
      const curIdx = Math.max(0, sorted.findIndex((x) => String(x.id) === String(seg.id)));
      const nextSeg = sorted[curIdx + 1] || null;
      let start = seg.end + 0.15;
      let end = start + Math.max(2, seg.end - seg.start);
      if (nextSeg && nextSeg.start <= start) {
        start = Math.min(seg.end, nextSeg.start);
        end = Math.max(start + 0.5, Math.min(start + 3, nextSeg.end));
      }
      const newSeg = {
        ...seg,
        id: Date.now() + Math.random(),
        start,
        end
      };
      sorted.splice(curIdx + 1, 0, newSeg);
      data.lyrics = sorted;
      data.lyrics = sortedLyrics();
      selectedSegId = String(newSeg.id);
      activeId = null;
      buildList();
      persist();
      return;
    }
    if (b.dataset.action === 'setStart' || b.dataset.action === 'setEnd') {
      const field = b.dataset.action === 'setStart' ? 'start' : 'end';
      seg[field] = time();
      validSegment(seg);
      item.querySelector('[data-field=start]').value = secText(seg.start);
      item.querySelector('[data-field=end]').value = secText(seg.end);
      item.querySelector('.lyric-status').textContent = `${secText(seg.start)} – ${secText(seg.end)}`;
      syncSegmentTrackUI(item, seg, time());
      syncSortedOrderAndBadge(item, seg);
      persist();
      activeId = null;
      highlightCurrent();
      return;
    }
    if (b.dataset.action === 'playSegment') {
      const sid = String(seg.id);
      if (playing && previewSegId === sid) {
        pause();
        syncSegmentTrackUI(item, seg, time());
        return;
      }
      const previewLead = Math.max(0.45, Number(seg.timingIn) || 0.6);
      const previewTail = Math.max(0.45, Number(seg.timingOut) || 0.6);
      setTime(Math.max(0, seg.start - previewLead));
      previewSegId = sid;
      previewSegEnd = seg.end + previewTail;
      play();
      syncSegmentTrackUI(item, seg, seg.start);
      return;
    }
    if (b.dataset.action === 'syncTimingAll') {
      const tIn = Math.max(0.1, Number(seg.timingIn) || 0.75);
      const tMid = Math.max(0, Number(seg.timingMid ?? 1.5));
      const tOut = Math.max(0.1, Number(seg.timingOut) || 0.75);
      for (const itemSeg of data.lyrics) {
        itemSeg.timingIn = tIn;
        itemSeg.timingMid = tMid;
        itemSeg.timingOut = tOut;
      }
      persist();
      draw(time());
      toast(`Đã áp dụng Timing (${tIn.toFixed(2)}× · ${tMid.toFixed(2)}× · ${tOut.toFixed(2)}×) cho tất cả ${data.lyrics.length} đoạn.`);
    }
  });

  // 2026-11-07: Khách hàng muốn kéo trực tiếp trên thanh thời gian của từng câu lời để chỉnh thời điểm Bắt đầu / Kết thúc hoặc tua nghe thử ngay tại đó; xử lý pointerdown trên .seg-track để kéo mượt 2 đầu mốc start/end hoặc tua con chạy phát nhạc.
  $('lyricList')?.addEventListener('pointerdown', (e) => {
    const track = e.target.closest('[data-role="segTrack"]');
    if (!track) return;
    const item = track.closest('.lyric-item');
    if (!item) return;
    const seg = data.lyrics.find((x) => String(x.id) === item.dataset.id);
    if (!seg) return;

    e.preventDefault();
    const boxEl = track.closest('.seg-timeline-box');
    const areaEl = track.closest('.seg-track-area');
    if (areaEl) areaEl.focus({ preventScroll: true });
    if (boxEl) boxEl.classList.add('is-dragging');
    const handleEl = e.target.closest('[data-handle]');
    const mode = handleEl ? handleEl.dataset.handle : 'scrub';
    const { winMin, winMax } = getSegmentWindow(item, seg);
    item._dragWinMin = winMin;
    item._dragWinMax = winMax;

    const updateFromClientX = (clientX) => {
      const rect = track.getBoundingClientRect();
      const ratio = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      const val = winMin + ratio * (winMax - winMin);

      if (mode === 'start') {
        seg.start = clamp(val, 0, Math.max(0, seg.end - 0.35));
        item.querySelector('[data-field="start"]').value = secText(seg.start);
        item.querySelector('.lyric-status').textContent = `${secText(seg.start)} – ${secText(seg.end)}`;
        setTime(seg.start);
        syncSegmentTrackUI(item, seg, seg.start);
        renderScrubberSegments();
      } else if (mode === 'end') {
        seg.end = Math.max(seg.start + 0.35, val);
        item.querySelector('[data-field="end"]').value = secText(seg.end);
        item.querySelector('.lyric-status').textContent = `${secText(seg.start)} – ${secText(seg.end)}`;
        setTime(Math.max(seg.start, seg.end - 0.6));
        syncSegmentTrackUI(item, seg, time());
        renderScrubberSegments();
      } else {
        previewSegId = null;
        previewSegEnd = null;
        setTime(val);
        syncSegmentTrackUI(item, seg, val);
      }
    };

    updateFromClientX(e.clientX);

    const onMove = (ev) => updateFromClientX(ev.clientX);
    const onUp = () => {
      delete item._dragWinMin;
      delete item._dragWinMax;
      if (boxEl) boxEl.classList.remove('is-dragging');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      syncSegmentTrackUI(item, seg, time());
      syncSortedOrderAndBadge(item, seg);
      persist();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  });

  // 2026-11-07: Khách hàng cần chèn câu lời mới vào vị trí bất kỳ (Trước câu 1, Giữa câu 1 và 2 / Sau câu đang chọn, hoặc Cuối danh sách) với nguyên tắc giữ nguyên toàn bộ thời gian & nội dung các câu cũ và tự động sắp xếp thứ tự trước-sau; trước đó chỉ có nút thêm vào cuối làm không thể chèn vào đầu hoặc giữa dàn câu có sẵn, nay bổ sung insertLyricSegment('before' | 'after' | 'end') tính mốc thời gian hợp lý và splice đúng vị trí để đẩy các câu phía sau lên (ví dụ chèn trước #1 thì câu mới là #1, câu #1 cũ đẩy thành #2).
  function insertLyricSegment(positionMode = 'end') {
    const sorted = sortedLyrics();
    const curIdx = sorted.findIndex((s) => String(s.id) === String(selectedSegId));
    const activeIdx = curIdx >= 0 ? curIdx : 0;
    const curSeg = sorted[activeIdx] || null;

    let start = 0;
    let end = 4;
    let insertIdx = sorted.length;

    if (!sorted.length || positionMode === 'end') {
      const last = Math.max(0, ...sorted.map((x) => x.end));
      start = Math.max(time(), last + 0.15);
      end = start + 4;
      insertIdx = sorted.length;
    } else if (positionMode === 'before') {
      insertIdx = activeIdx;
      const prevSeg = activeIdx > 0 ? sorted[activeIdx - 1] : null;
      if (!prevSeg) {
        // Chèn vào trước câu #1 -> câu mới trở thành #1, đẩy câu #1 cũ thành #2
        if (curSeg.start >= 0.45) {
          start = Math.max(0, Number((curSeg.start - 4).toFixed(2)));
          end = Number(Math.max(start + 0.35, curSeg.start - 0.05).toFixed(2));
        } else {
          start = 0;
          end = Number(Math.max(0.5, Math.min(2.5, curSeg.end)).toFixed(2));
        }
      } else {
        // Chèn vào giữa prevSeg và curSeg
        if (curSeg.start - prevSeg.end >= 0.4) {
          start = Number((prevSeg.end + 0.02).toFixed(2));
          end = Number((curSeg.start - 0.02).toFixed(2));
        } else if (curSeg.start > prevSeg.start) {
          start = Number(Math.min(prevSeg.end, (prevSeg.start + curSeg.start) / 2).toFixed(2));
          end = Number(Math.max(start + 0.5, Math.min(start + 3, curSeg.end)).toFixed(2));
        } else {
          start = curSeg.start;
          end = Number((start + 2.5).toFixed(2));
        }
      }
    } else if (positionMode === 'after') {
      insertIdx = activeIdx + 1;
      const nextSeg = activeIdx + 1 < sorted.length ? sorted[activeIdx + 1] : null;
      if (!nextSeg) {
        start = Number((curSeg.end + 0.15).toFixed(2));
        end = Number((start + 4).toFixed(2));
      } else if (nextSeg.start - curSeg.end >= 0.4) {
        start = Number((curSeg.end + 0.02).toFixed(2));
        end = Number((nextSeg.start - 0.02).toFixed(2));
      } else if (nextSeg.start > curSeg.start) {
        start = Number(Math.min(curSeg.end, nextSeg.start).toFixed(2));
        end = Number(Math.max(start + 0.5, Math.min(start + 3, nextSeg.end)).toFixed(2));
      } else {
        start = curSeg.start;
        end = Number((start + 2.5).toFixed(2));
      }
    }

    const seg = {
      id: Date.now() + Math.random(),
      start,
      end,
      text: '',
      mode: curSeg ? curSeg.mode : 'queue',
      timingIn: curSeg ? Number(curSeg.timingIn) || 0.75 : 0.75,
      timingMid: curSeg ? Number(curSeg.timingMid ?? 1.5) : 1.5,
      timingOut: curSeg ? Number(curSeg.timingOut) || 0.75 : 0.75
    };

    sorted.splice(insertIdx, 0, seg);
    data.lyrics = sorted;
    data.lyrics = sortedLyrics();
    selectedSegId = String(seg.id);
    activeId = null;
    buildList();
    persist();

    const finalSorted = sortedLyrics();
    const newPos = finalSorted.findIndex((x) => String(x.id) === String(seg.id)) + 1;
    const node = [...document.querySelectorAll('.lyric-item')].find((e) => e.dataset.id === String(seg.id));
    if (node) {
      node.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      node.querySelector('textarea').focus();
    }
    updateTransport(time());
    if (positionMode === 'before') {
      toast(`Đã chèn câu mới vào vị trí #${newPos} (các câu phía sau tự động đẩy lên).`);
    } else if (positionMode === 'after') {
      toast(`Đã chèn câu mới vào vị trí #${newPos} (giữ nguyên các câu cũ).`);
    }
  }

  if ($('insertBeforeBtn')) {
    $('insertBeforeBtn').addEventListener('click', () => insertLyricSegment('before'));
  }
  if ($('insertAfterBtn')) {
    $('insertAfterBtn').addEventListener('click', () => insertLyricSegment('after'));
  }
  $('addLyricBtn')?.addEventListener('click', () => insertLyricSegment('end'));

  $('resetDemoBtn')?.addEventListener('click', () => {
    if (!confirm('Khôi phục 3 đoạn lời mẫu? Các đoạn hiện tại sẽ bị thay thế.')) return;
    data.lyrics = structuredClone(DEFAULT_LYRICS);
    selectedSegId = String(data.lyrics[0].id);
    activeId = null;
    buildList();
    persist();
    toast('Đã khôi phục lời mẫu.');
  });

  $('importLrcBtn')?.addEventListener('click', () => $('lyricsDialog').showModal());
  $('cancelLrcBtn').addEventListener('click', () => $('lyricsDialog').close());
  // Parses LRC text into timed rows; lines without a timestamp get NaN and are spaced later.
  function parseLrcRows(text) {
    const rows = text.split(/\r?\n/).filter((x) => x.trim());
    const parsed = [];
    for (const row of rows) {
      const m = row.match(/^\[(\d{1,2}:\d{2}(?:[.,]\d{1,3})?)\]\s*(.*)$/);
      if (m) parsed.push({ start: parseTime(m[1]), text: m[2] || '♪' });
      else if (!row.match(/^\[(ar|ti|al|by|offset):/i)) parsed.push({ start: NaN, text: row.trim() });
    }
    return parsed;
  }

  // Replaces the project lyrics with the parsed rows and returns whether real timestamps were present.
  function applyLrcRows(parsed) {
    const hasTimes = parsed.some((r) => Number.isFinite(r.start));
    let current = 0;
    for (const p of parsed) {
      if (!Number.isFinite(p.start)) p.start = current;
      current = p.start + 4;
    }
    parsed.sort((a, b) => a.start - b.start);
    data.lyrics = parsed.map((p, i) => ({
      id: Date.now() + i,
      start: p.start,
      end: i + 1 < parsed.length ? Math.max(p.start + 0.35, parsed[i + 1].start - 0.08) : p.start + 4,
      text: p.text,
      mode: data.lyricMode || 'queue',
      timingIn: 0.75,
      timingMid: 1.5,
      timingOut: 0.75
    }));
    selectedSegId = String(data.lyrics[0].id);
    activeId = null;
    buildList();
    persist();
    updateTransport(time());
    return hasTimes;
  }

  $('confirmLrcBtn').addEventListener('click', () => {
    const s = $('lrcText').value.trim();
    if (!s) {
      toast('Hãy nhập ít nhất một dòng lời hát.');
      return;
    }
    const parsed = parseLrcRows(s);
    if (!parsed.length) {
      toast('Không tìm thấy lời bài hát hợp lệ.');
      return;
    }
    const hasTimes = applyLrcRows(parsed);
    $('lyricsDialog').close();
    toast(`Đã nhập ${parsed.length} đoạn lời ${hasTimes ? 'theo mốc LRC' : 'mỗi đoạn 4 giây'}.`);
  });

  const download = (blob, name) => {
    const url = URL.createObjectURL(blob),
      a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };

  function syncBeatControls() {
    const effect=data.beatEffect;
    if($('beatEnabled')) { $('beatEnabled').checked=Boolean(effect?.enabled); $('beatEnabled').disabled=!effect?.beats?.length; }
    if($('beatAmount')) { $('beatAmount').value=Math.round((effect?.amount ?? .8)*100); $('beatAmount').disabled=!effect; }
    if($('beatAmountVal')) $('beatAmountVal').textContent=Math.round((effect?.amount ?? .8)*100)+'%';
    if($('beatBpm')) $('beatBpm').textContent=effect?.bpm ? Math.round(effect.bpm)+' BPM' : 'Chưa phân tích nhạc';
    if($('introEnabled')) $('introEnabled').checked=Boolean(data.intro?.enabled);
  }
  $('beatEnabled')?.addEventListener('change',e=>{if(data.beatEffect){data.beatEffect.enabled=e.target.checked;persist();draw(time());}});
  $('beatAmount')?.addEventListener('input',e=>{if(data.beatEffect){data.beatEffect.amount=Number(e.target.value)/100;syncBeatControls();persist();draw(time());}});
  $('introEnabled')?.addEventListener('change',e=>{
    data.intro={title:data.songTitle||$('musicTitle').textContent,subtitle:data.artist||'',end:(sortedLyrics()[0]?.start||30)-1.2,...data.intro,enabled:e.target.checked};
    persist();draw(time());
  });

  async function applySunsetPreset() {
    try {
      const response = await fetch('assets/sunset-deep-plum-v2.png');
      if (!response.ok) throw new Error('background unavailable');
      useImage(await response.blob(), {name:'Hoàng hôn tím hồng', silent:true});
      Object.assign(data, {weather:'none', density:8, dim:0, font:data.font, fontSize:76,
        glow:24, textColor:'#fff5fa', accentColor:'#f2a6d5', position:'center'});
      data.lyrics.forEach(seg => { seg.mode='soft'; seg.timingIn=0.45; seg.timingMid=2.2; seg.timingOut=0.45; });
      applyData(); persist();
      toast('Đã áp dụng nền hoàng hôn và chuyển động mềm.');
    } catch (error) { toast('Chưa tải được nền hoàng hôn. Hãy thử lại.'); }
  }

  function splitShortLyrics() {
    data.lyrics = sortedLyrics().flatMap(seg => NebulaMotion.splitSegment(seg));
    selectedSegId = data.lyrics.length ? String(data.lyrics[0].id) : null;
    activeId = null; applyData(); persist();
    toast(`Đã tách theo dấu câu và xuống dòng: ${data.lyrics.length} cụm lời, tự vừa một dòng.`);
  }




  function clearMotionBackground() {
    motionBackgroundRequest++;
    if (!motionBackground) return;
    const {video, url} = motionBackground;
    motionBackground = null;
    video.onseeked = null;
    video.pause();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }

  async function loadMotionBackground(src) {
    clearMotionBackground();
    if (!src) return;
    const request = motionBackgroundRequest;
    const response = await fetch(src);
    if (!response.ok) throw new Error('missing motion background');
    const file = await response.blob();
    if (request !== motionBackgroundRequest) return;
    const video = document.createElement('video');
    video.preload = 'auto';
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    const url = URL.createObjectURL(file.type.startsWith('video/') ? file :
      file.slice(0, file.size, 'video/mp4'));
    try {
      await new Promise((resolve, reject) => {
        video.addEventListener('loadeddata', resolve, {once: true});
        video.addEventListener('error', () => reject(new Error('cannot decode motion background')), {once: true});
        video.src = url;
      });
      if (request === motionBackgroundRequest) {
        motionBackground = {video, url};
        video.onseeked = () => {
          if (!playing && motionBackground?.video === video) draw(time());
        };
        return;
      }
    } catch (error) {
      URL.revokeObjectURL(url);
      throw error;
    }
    URL.revokeObjectURL(url);
  }

  function motionBackgroundFrame(t) {
    const video = motionBackground?.video;
    if (!video || !Number.isFinite(video.duration) || video.duration <= 0) return null;
    const desired = Math.max(0, t) % video.duration;
    const error = Math.abs(video.currentTime - desired);
    if (playing) {
      if (!video.seeking && Math.min(error, video.duration - error) > .11) video.currentTime = desired;
      if (video.paused) video.play().catch(() => {});
    } else {
      if (!video.paused) video.pause();
      if (!video.seeking && error > .025) video.currentTime = desired;
    }
    return video.readyState >= 2 ? video : null;
  }

  async function loadProjectMedia(obj) {
    const media = obj.media || {};
    const localAsset = value => {
      if (!value) return null;
      const url = new URL(value, location.href);
      return url.origin === location.origin ? url.href : null;
    };
    const bgUrl = localAsset(media.background === null ? null : media.background || obj.backgroundUrl);
    const audioUrl = localAsset(media.audio || obj.audioUrl);
    const videoUrl = localAsset(media.motionBackground);
    await loadMotionBackground(videoUrl);
    if (media.background === null) {
      imageRequest++;
      if (imageURL) URL.revokeObjectURL(imageURL);
      imageURL = null;
      background = null;
      $('imageName').textContent = 'PNG, JPG, WEBP';
    }
    if (bgUrl) {
      const result = await fetch(bgUrl);
      if (!result.ok) throw new Error('missing background');
      useImage(await result.blob(), {
        name: media.backgroundName || obj.backgroundFile || 'Hồ Hoàng Hôn Dưới Ánh Trăng Sao',
        silent: true, keepMotion: Boolean(videoUrl)
      });
    }
    if (audioUrl) {
      const result = await fetch(audioUrl);
      if (!result.ok) throw new Error('missing audio');
      await loadAudioBlob(await result.blob(), obj.songTitle || 'Nhạc', obj.artist || '');
    }
    const rawStickers = Array.isArray(media.stickers) ? media.stickers : (Array.isArray(obj.stickers) ? obj.stickers : null);
    if (rawStickers) {
      stickers = stickers.filter(s => s && s.type === 'text');
      for (const st of rawStickers) {
        if (!st) continue;
        const assetUrl = localAsset(st.url || st.src);
        if (assetUrl) {
          try {
            const res = await fetch(assetUrl);
            if (res.ok) {
              const blob = await res.blob();
              await addStickerFiles([{ ...st, blob }], { skipSave: true });
            }
          } catch (e) {}
        }
      }
      buildStickerList();
      persistStickers();
    }
  }
  $('sunsetPresetBtn')?.addEventListener('click', applySunsetPreset);
  $('splitLyricsBtn')?.addEventListener('click', splitShortLyrics);

  $('saveProjectBtn').addEventListener('click', () =>
    download(
      new Blob(
        [
          JSON.stringify(
            {
              ...data,
              version: 3,
              textOverlays: projectTextOverlays(),
              note: 'Media files are stored locally; put them in the input folder when opening this project.'
            },
            null,
            2
          )
        ],
        { type: 'application/json' }
      ),
      'nebula-lyric-project.json'
    )
  );

  $('loadProjectBtn').addEventListener('click', () => $('projectInput').click());
  async function applyProjectObject(obj) {
      if (!obj || !Array.isArray(obj.lyrics)) throw Error('bad json');
      const importedFont = ['oswald', 'vietnam', 'elegant', 'modern', 'poetic'].includes(obj.font)
        ? obj.font
        : 'oswald';
      const importedWeather = VALID_WEATHERS.includes(obj.weather) ? obj.weather : 'galaxy';
      const importedMode = VALID_MODES.includes(obj.lyricMode)
        ? obj.lyricMode
        : VALID_MODES.includes(obj.lyrics?.[0]?.mode)
        ? obj.lyrics[0].mode
        : 'queue';
      const fallbackIn = Math.max(0.1, Number(obj.timingIn) || 0.75);
      const fallbackMid = Math.max(0, Number(obj.timingMid ?? 1.5));
      const fallbackOut = Math.max(0.1, Number(obj.timingOut) || 0.75);
      data = {
        ...structuredClone(DEFAULT),
        ...obj,
        weather: importedWeather,
        font: importedFont,
        lyricMode: importedMode,
        fontSize: Number(obj.fontSize) || 76,
        beatEffect: normalizeBeatEffect(obj.beatEffect || obj.rhythmEffect || obj.rhythm || obj.beatTrack),
        lyrics: obj.lyrics.map((p, i) => ({
          ...p,
          id: p.id || i + Date.now(),
          start: Number(p.start) || 0,
          end: Number(p.end) || 4,
          text: String(p.text || ''),
          icon: String(p.icon || ''),
          words: Array.isArray(p.words) ? p.words : undefined,
          mode: VALID_MODES.includes(p.mode) ? p.mode : importedMode,
          timingIn: Math.max(0.1, Number(p.timingIn) || fallbackIn),
          timingMid: Math.max(0, Number(p.timingMid ?? fallbackMid)),
          timingOut: Math.max(0.1, Number(p.timingOut) || fallbackOut)
        }))
      };
      if (data.lyricMode === 'fall-dust' && data.font === 'oswald') {
        await document.fonts.load('700 82px "Studio Oswald"');
      }
      await loadProjectMedia(obj);
      importTextOverlays(obj.textOverlays);
      selectedSegId = data.lyrics.length ? String(data.lyrics[0].id) : null;
      activeId = null;
      applyData();
      persist();
      toast('Đã mở dự án thành công.');
  }

  $('projectInput').addEventListener('change', async (e) => {
    const file=e.target.files[0];
    if(!file)return;
    try { await applyProjectObject(JSON.parse(await file.text())); }
    catch(error) { toast('Không mở được dự án. Kiểm tra tệp JSON và các tệp media.'); }
    e.target.value='';
  });

  async function openRequestedProject() {
    const current=new URL(location.href);
    const requested=current.searchParams.get('project');
    if(!requested)return;
    try {
      const target=new URL(requested,location.origin+'/');
      if(target.origin!==location.origin || !target.pathname.startsWith('/exports/') || !target.pathname.endsWith('.json')) throw Error('invalid project path');
      const response=await fetch(target.href, { cache: 'no-store' });
      if(!response.ok)throw Error('project unavailable');
      await applyProjectObject(await response.json());
      current.searchParams.delete('project');
      history.replaceState(null,'',current.pathname+current.search+current.hash);
    } catch(error) {
      toast('Không mở được dự án từ liên kết. Bạn có thể dùng nút Mở dự án.');
    }
  }

  // --- Drag and drop / file picker: uploads into input/ then rebuilds the timeline ---
  const INPUT_FILE_PATTERN = /\.(mp3|m4a|wav|ogg|png|jpe?g|webp|lrc)$/i;
  const dropOverlay = $('dropOverlay');
  let dragDepth = 0;

  async function uploadInputFiles(files) {
    const accepted = files.filter((file) => INPUT_FILE_PATTERN.test(file.name));
    if (!accepted.length) {
      toast('Chỉ nhận file mp3, png/jpg và lrc.');
      return;
    }
    try {
      for (const [index, file] of accepted.entries()) {
        toast(`Đang tải lên ${index + 1}/${accepted.length}: ${file.name}`);
        const response = await fetch(`${LOCAL_API_BASE}/api/input?name=${encodeURIComponent(file.name)}`, {
          method: 'POST',
          body: file
        });
        if (!response.ok) throw new Error(`${file.name} (HTTP ${response.status})`);
      }
    } catch (err) {
      debugLog('input:upload-error', { message: err.message });
      toast(`Không tải lên được: ${err.message}`);
      return;
    }
    await loadInputFolder();
  }

  const carriesFiles = (event) => Array.from(event.dataTransfer?.types || []).includes('Files');
  const setDropOverlay = (visible) => dropOverlay?.classList.toggle('hidden', !visible);

  window.addEventListener('dragenter', (e) => {
    if (!carriesFiles(e)) return;
    e.preventDefault();
    dragDepth++;
    setDropOverlay(true);
  });
  window.addEventListener('dragover', (e) => {
    if (carriesFiles(e)) e.preventDefault();
  });
  window.addEventListener('dragleave', (e) => {
    if (!carriesFiles(e)) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (!dragDepth) setDropOverlay(false);
  });
  window.addEventListener('drop', (e) => {
    if (!carriesFiles(e)) return;
    e.preventDefault();
    dragDepth = 0;
    setDropOverlay(false);
    uploadInputFiles(Array.from(e.dataTransfer.files));
  });
  $('pickInputBtn')?.addEventListener('click', () => $('inputFilePicker').click());
  $('inputFilePicker')?.addEventListener('change', (e) => {
    uploadInputFiles(Array.from(e.target.files));
    e.target.value = '';
  });

  async function ensureAudioRouting() {
    ensureAudioContextSync();
    if (!audioSource && audioReady) {
      try {
        audioSource = audioContext.createMediaElementSource(audio);
        audioSource.connect(audioContext.destination);
        audioSource.connect(audioDestination);
      } catch (e) {}
    }
    await audioContext.resume();
  }

  async function startRecord() {
    if (!pcmReady && !audioReady) {
      toast('Hãy đặt file nhạc vào thư mục input trước khi xuất video.');
      return;
    }
    if (!window.MediaRecorder || !canvas.captureStream) {
      toast('Trình duyệt chưa hỗ trợ xuất video.');
      return;
    }
    if (data.lyrics.length === 0) {
      toast('Hãy nhập lời bài hát trước.');
      return;
    }
    try {
      pause();
      await ensureAudioRouting();
      const mime = [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=h264,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm'
      ].find((x) => MediaRecorder.isTypeSupported(x));
      if (!mime) {
        toast('Hệ thống chưa hỗ trợ ghi WebM.');
        return;
      }
      isExporting = true;
      clearTimeout(previewResizeTimer);
      sizePreviewCanvas(true);
      setTime(0);
      draw(0);
      const videoCanvasStream = canvas.captureStream(30);
      const vTrack = videoCanvasStream.getVideoTracks()[0];
      if (vTrack && 'contentHint' in vTrack) {
        try { vTrack.contentHint = 'detail'; } catch (e) {}
      }
      exportStream = new MediaStream([
        ...videoCanvasStream.getVideoTracks(),
        ...audioDestination.stream.getAudioTracks()
      ]);
      recordingChunks = [];
      exportRecorder = new MediaRecorder(exportStream, {
        mimeType: mime,
        videoBitsPerSecond: 12000000,
        audioBitsPerSecond: 256000
      });
      exportRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size) recordingChunks.push(e.data);
      };
      exportRecorder.onstop = () => {
        isExporting = false;
        stopExportBackgroundTicker();
        const chunks = recordingChunks;
        recordingChunks = [];
        if (chunks.length) download(new Blob(chunks, { type: mime }), 'nebula-lyric-video-1080p.webm');
        if (exportStream)
          exportStream
            .getTracks()
            .filter((t) => t.kind === 'video')
            .forEach((t) => t.stop());
        exportStream = null;
        exportRecorder = null;
        sizePreviewCanvas();
        $('exportBtn').classList.remove('recording');
        $('exportBtn').innerHTML = EXPORT_BUTTON_IDLE_HTML;
        $('previewStatus').textContent = 'LIVE PREVIEW';
        toast('Đã lưu video WebM 1080p Full HD thành công!');
      };
      exportRecorder.onerror = () => {
        isExporting = false;
        stopExportBackgroundTicker();
        toast('Có lỗi trong lúc ghi video.');
      };
      startExportBackgroundTicker();
      exportRecorder.start(1000);
      $('exportBtn').classList.add('recording');
      $('exportBtn').textContent = '■ Dừng & lưu video';
      $('previewStatus').textContent = '● ĐANG GHI 1080P';
      if (pcmReady && pcmBuffer) {
        startPcmSourceAt(0);
        playing = true;
      } else {
        await audio.play();
        playing = true;
      }
      setPlayingUI();
      toast('Đang ghi video Full HD 1080p (1920×1080 · 30fps). Chờ nhạc hết hoặc bấm Dừng & lưu.');
    } catch (err) {
      isExporting = false;
      console.error(err);
      if (exportRecorder && exportRecorder.state === 'recording') exportRecorder.stop();
      toast('Không thể xuất video.');
    }
  }

  function stopRecord() {
    if (!recording()) return;
    pause();
    try {
      exportRecorder.stop();
    } catch (e) {}
  }

  const EXPORT_BUTTON_IDLE_HTML = $('exportBtn').innerHTML;
  const EXPORT_FPS = 30;
  const EXPORT_VIDEO_BITRATE = 8000000;
  const EXPORT_AUDIO_BITRATE = 192000;

  function formatDuration(totalSeconds) {
    const seconds = Math.max(0, Math.round(totalSeconds));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  function buildOfflineExportOptions(progressHandler, state) {
    return {
      canvas,
      drawFrame: (t) => drawScene(t),
      audioBuffer: pcmBuffer,
      width: EXPORT_W,
      height: EXPORT_H,
      fps: EXPORT_FPS,
      videoBitrate: EXPORT_VIDEO_BITRATE,
      audioBitrate: EXPORT_AUDIO_BITRATE,
      onProgress: progressHandler,
      shouldCancel: () => state.cancelled
    };
  }

  function showExportProgress({ frame, total, elapsedMs }) {
    const ratio = frame / total;
    const remainingSeconds = ratio > 0.02 ? (elapsedMs / 1000) * (1 / ratio - 1) : NaN;
    const eta = Number.isFinite(remainingSeconds) ? ` · còn ${formatDuration(remainingSeconds)}` : '';
    $('exportBtn').textContent = `■ Đang xuất ${Math.round(ratio * 100)}%${eta} (bấm để huỷ)`;
  }

  // Renders every frame offline (faster than real time) and downloads an MP4.
  async function startOfflineExport() {
    const state = { cancelled: false };
    offlineExport = state;
    pause();
    isExporting = true;
    sizePreviewCanvas(true);
    $('exportBtn').classList.add('recording');
    $('previewStatus').textContent = '● ĐANG XUẤT MP4';
    try {
      const blob = await VideoExporter.render(buildOfflineExportOptions(showExportProgress, state));
      if (blob) {
        download(blob, 'nebula-lyric-video-1080p.mp4');
        toast('Đã lưu video MP4 1080p Full HD thành công!');
      } else {
        toast('Đã huỷ xuất video.');
      }
    } catch (err) {
      debugLog('export:offline-error', { message: err.message });
      toast(`Không thể xuất video: ${err.message}`);
    } finally {
      offlineExport = null;
      isExporting = false;
      sizePreviewCanvas();
      $('exportBtn').classList.remove('recording');
      $('exportBtn').innerHTML = EXPORT_BUTTON_IDLE_HTML;
      $('previewStatus').textContent = 'LIVE PREVIEW';
      draw(time());
    }
  }

  async function canExportOffline() {
    if (!pcmReady || !pcmBuffer) return false;
    return VideoExporter.isSupported(buildOfflineExportOptions(() => {}, { cancelled: false }));
  }

  async function handleExportClick() {
    if (offlineExport) {
      offlineExport.cancelled = true;
      return;
    }
    if (recording()) {
      stopRecord();
      return;
    }
    if (!pcmReady && !audioReady) {
      toast('Hãy đặt file nhạc vào thư mục input trước khi xuất video.');
      return;
    }
    if (data.lyrics.length === 0) {
      toast('Hãy nhập lời bài hát trước.');
      return;
    }
    if (await canExportOffline()) startOfflineExport();
    else startRecord();
  }

  $('exportBtn').addEventListener('click', handleExportClick);
  // 2026-11-15: Khách hàng cần khi tải lại trang (F5) sẽ hiển thị ngay dữ liệu chuẩn mới nhất từ workspace_state.json; trước đó beforeunload gọi persist() ghi đè dữ liệu cũ trong RAM lên localStorage với _updatedAt=Date.now() khiến bản cập nhật trên đĩa bị bỏ qua, nên không gọi persist() khi unload và luôn ưu tiên nạp từ /api/workspace.
  window.addEventListener('beforeunload', (e) => {
    if (recording()) {
      e.preventDefault();
      e.returnValue = 'Video đang ghi chưa lưu.';
    }
  });

  // 2026-11-15: Khách hàng mong muốn khi tạo hoặc cập nhật dự án vào workspace_state.json thì mở/F5 ứng dụng lên sẽ hiển thị ngay dự án chuẩn mới nhất; luôn ưu tiên nạp bản từ /api/workspace và đồng bộ xuống localStorage.
  async function restoreWorkspaceFromCache() {
    try {
      const savedLocal = JSON.parse(localStorage.getItem(KEY) || 'null');
      let diskObj = null;
      try {
        const res = await fetch(`${LOCAL_API_BASE}/api/workspace`, { cache: 'no-store' });
        if (res.ok) {
          const parsed = await res.json();
          if (parsed && Array.isArray(parsed.lyrics) && parsed.lyrics.length > 0) diskObj = parsed;
        }
      } catch (e) {}
      if (diskObj) {
        localStorage.setItem(KEY, JSON.stringify(diskObj));
        await applyProjectObject(diskObj);
        return;
      }
      const stateObj = savedLocal || diskObj;
      if (stateObj) {
        if (stateObj._selectedSegId) selectedSegId = String(stateObj._selectedSegId);
        if (stateObj._selectedStickerId) selectedStickerId = String(stateObj._selectedStickerId);
      }

      const [savedAudio, savedBg, savedStickers] = await Promise.all([
        idbGet('active_audio'),
        idbGet('active_bg'),
        idbGet('active_stickers')
      ]);

      if (savedBg && savedBg.blob) {
        useImage(savedBg.blob, { name: savedBg.name, skipSave: true, silent: true });
      }
      if (Array.isArray(savedStickers) && savedStickers.length) {
        await addStickerFiles(savedStickers, { skipSave: true });
      }
      if (savedAudio && savedAudio.blob) {
        if (audioGeneration > 0) return;
        await loadAudioBlob(savedAudio.blob, savedAudio.displayTitle || 'audio.m4a', savedAudio.subLabel, {
          skipSave: true
        });
      }
    } catch (e) {}
  }

  // Check local studio server status
  fetch(`${LOCAL_API_BASE}/api/health`)
    .then((r) => r.ok && r.json())
    .then((d) => {
      if (d && d.ok) {
        $('engineDot')?.classList.add('online');
        if ($('engineText')) $('engineText').textContent = 'Studio Engine · Tự lưu tiến trình';
      }
    })
    .catch(() => {
      if ($('engineText')) $('engineText').textContent = 'Chế độ trình duyệt';
    });

  data.beatEffect = normalizeBeatEffect(data.beatEffect);
  applyData();
  setPlayingUI();
  updateTransport(time());
  $('rescanInputBtn')?.addEventListener('click', () => loadInputFolder());
  restoreWorkspaceFromCache().then(openRequestedProject).then(loadInputFolder).finally(() => { historyCurrent = historySnapshot(); historyReady = true; updateHistoryButtons(); });
  sizePreviewCanvas();
  requestAnimationFrame(loop);

  // Load web fonts without blocking the offline-capable editor, and force-load Vietnamese subsets before caching intro/lyric canvases.
  const refreshWebFonts = () => {
    clearAllTextArtworks();
    draw(time());
  };
  const webFont = document.createElement('link');
  webFont.rel = 'stylesheet';
  webFont.href =
    'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&family=DM+Sans:wght@400;500;600;700;800&family=Lora:ital,wght@0,400;0,500;1,500&family=Oswald:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,600&display=swap';
  webFont.onload = () => document.fonts.ready.then(refreshWebFonts);
  if (document.fonts) {
    document.fonts.addEventListener('loadingdone', refreshWebFonts);
    if (typeof document.fonts.load === 'function') {
      Promise.all([
        document.fonts.load('700 86px "Oswald"', 'ĐẾN KHI NÀO SAO MÌNH CHƯA NẮM TAY NHAU ĂÂĐÊÔƠƯẤẾỐỚỨỲỶỸỴ'),
        document.fonts.load('600 26px "Oswald"', 'ĐẾN KHI NÀO SAO MÌNH CHƯA NẮM TAY NHAU ĂÂĐÊÔƠƯẤẾỐỚỨỲỶỸỴ'),
        document.fonts.load('700 84px "Be Vietnam Pro"', 'ĐẾN KHI NÀO SAO MÌNH CHƯA NẮM TAY NHAU ĂÂĐÊÔƠƯẤẾỐỚỨỲỶỸỴ')
      ]).then(refreshWebFonts).catch(() => {});
    }
    if (document.fonts.ready) document.fonts.ready.then(refreshWebFonts);
  }
  document.head.appendChild(webFont);
})();
