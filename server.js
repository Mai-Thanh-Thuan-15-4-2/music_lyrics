const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 3456;
const ROOT = __dirname;
const CACHE_DIR = path.join(ROOT, '.studio_cache');
const WORKSPACE_FILE = path.join(CACHE_DIR, 'workspace_state.json');
const INPUT_DIR = path.join(ROOT, 'input');
const MAX_WORKSPACE_BYTES = 20 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 1024 * 1024 * 1024;

const AUDIO_EXTENSIONS = new Set(['.mp3', '.m4a', '.wav', '.ogg']);
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const LYRICS_EXTENSION = '.lrc';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.lrc': 'text/plain; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav'
};

// Only these top-level entries are reachable over HTTP; everything else (server code, git data) stays private.
const PUBLIC_ROOT_FILES = new Set([
  'index.html', 'style.css', 'script.js', 'video-exporter.js', 'lyric-motion.js', 'song-pulse.js', 'telegram-dust.js',
  'favicon.svg', 'logo.svg', 'icon.ico', 'manifest.json'
]);
const PUBLIC_DIRECTORIES = ['assets', 'input', 'vendor'];

fs.mkdirSync(CACHE_DIR, { recursive: true });
fs.mkdirSync(INPUT_DIR, { recursive: true });

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function compareNames(a, b) {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

// Groups the files in input/ by role so the studio can build its timeline from them.
function listInputFiles() {
  const names = fs.readdirSync(INPUT_DIR).filter((name) => !name.startsWith('.'));
  const byExtension = (extensions) =>
    names.filter((name) => extensions.has(path.extname(name).toLowerCase())).sort(compareNames);
  const lyrics = names.filter((name) => path.extname(name).toLowerCase() === LYRICS_EXTENSION).sort(compareNames);
  const toUrl = (name) => `/input/${encodeURIComponent(name)}`;
  return {
    audio: byExtension(AUDIO_EXTENSIONS).map((name) => ({ name, url: toUrl(name) })),
    images: byExtension(IMAGE_EXTENSIONS).map((name) => ({ name, url: toUrl(name) })),
    lyrics: lyrics.map((name) => ({ name, url: toUrl(name) }))
  };
}

// Returns a safe file name for input/, or null when the name or extension is not allowed.
function sanitizeInputName(rawName) {
  const name = path.basename(String(rawName || '')).replace(/[\u0000-\u001f<>:"|?*\\]/g, '').trim();
  const extension = path.extname(name).toLowerCase();
  const allowed = AUDIO_EXTENSIONS.has(extension) || IMAGE_EXTENSIONS.has(extension) || extension === LYRICS_EXTENSION;
  if (!name || name.startsWith('.') || !allowed) return null;
  return name;
}

// Only one lyrics file is used, so a new .lrc replaces the previous ones.
function removeExistingLyrics(exceptName) {
  for (const existing of fs.readdirSync(INPUT_DIR)) {
    if (path.extname(existing).toLowerCase() === LYRICS_EXTENSION && existing !== exceptName) {
      fs.unlinkSync(path.join(INPUT_DIR, existing));
    }
  }
}

function handleInputUpload(req, res, reqUrl) {
  const name = sanitizeInputName(reqUrl.searchParams.get('name'));
  if (!name) {
    sendJson(res, 400, { ok: false, error: 'unsupported file name or type' });
    return;
  }
  const targetPath = path.join(INPUT_DIR, name);
  const partialPath = `${targetPath}.part`;
  const output = fs.createWriteStream(partialPath);
  let received = 0;
  let failed = false;
  const fail = (status, message) => {
    if (failed) return;
    failed = true;
    output.destroy();
    fs.rm(partialPath, { force: true }, () => {});
    sendJson(res, status, { ok: false, error: message });
  };
  req.on('data', (chunk) => {
    received += chunk.length;
    if (received > MAX_UPLOAD_BYTES) {
      fail(413, 'file too large');
      req.destroy();
    }
  });
  req.on('error', () => fail(400, 'upload interrupted'));
  output.on('error', (err) => {
    console.error('Input upload failed:', err.message);
    fail(500, 'cannot write file');
  });
  output.on('finish', () => {
    if (failed) return;
    try {
      fs.renameSync(partialPath, targetPath);
      if (path.extname(name).toLowerCase() === LYRICS_EXTENSION) removeExistingLyrics(name);
      sendJson(res, 200, { ok: true, name });
    } catch (err) {
      console.error('Input upload finalize failed:', err.message);
      fail(500, 'cannot save file');
    }
  });
  req.pipe(output);
}

function handleWorkspace(req, res) {
  if (req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    if (fs.existsSync(WORKSPACE_FILE)) fs.createReadStream(WORKSPACE_FILE).pipe(res);
    else res.end('null');
    return;
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'method not allowed' });
    return;
  }
  const chunks = [];
  let received = 0;
  let rejected = false;
  req.on('data', (chunk) => {
    received += chunk.length;
    if (received > MAX_WORKSPACE_BYTES) {
      rejected = true;
      sendJson(res, 413, { ok: false, error: 'workspace state too large' });
      req.destroy();
      return;
    }
    chunks.push(chunk);
  });
  req.on('end', () => {
    if (rejected) return;
    try {
      fs.writeFileSync(WORKSPACE_FILE, Buffer.concat(chunks).toString('utf8'), 'utf8');
      sendJson(res, 200, { ok: true });
    } catch (err) {
      console.error('Workspace write failed:', err.message);
      sendJson(res, 500, { ok: false, error: 'cannot write workspace state' });
    }
  });
}

// Resolves a request path to a file inside the allow-listed public area, or null.
function resolvePublicFile(requestPath) {
  const relPath = requestPath === '/' ? 'index.html' : requestPath.replace(/^\/+/, '');
  const topLevel = relPath.split('/')[0];
  const isPublic = PUBLIC_ROOT_FILES.has(relPath) || PUBLIC_DIRECTORIES.includes(topLevel);
  if (!isPublic) return null;
  const resolved = path.resolve(ROOT, relPath);
  if (!resolved.startsWith(ROOT + path.sep)) return null;
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) return null;
  return resolved;
}

function serveStatic(req, res, reqUrl) {
  let requestPath;
  try {
    requestPath = decodeURIComponent(reqUrl.pathname);
  } catch (err) {
    res.writeHead(400);
    res.end('Bad request');
    return;
  }
  const filePath = resolvePublicFile(requestPath);
  if (!filePath) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const mime = MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-store' });
  fs.createReadStream(filePath).pipe(res);
}

function createStudioServer() {
  return http.createServer((req, res) => {
    const reqUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

    if (reqUrl.pathname === '/api/health') {
      sendJson(res, 200, { ok: true, service: 'nebula-lyric-studio' });
      return;
    }
    if (reqUrl.pathname === '/api/workspace') {
      handleWorkspace(req, res);
      return;
    }
    if (reqUrl.pathname === '/api/input' && req.method === 'GET') {
      try {
        sendJson(res, 200, listInputFiles());
      } catch (err) {
        console.error('Input listing failed:', err.message);
        sendJson(res, 500, { ok: false, error: 'cannot read input folder' });
      }
      return;
    }
    if (reqUrl.pathname === '/api/input' && req.method === 'POST') {
      handleInputUpload(req, res, reqUrl);
      return;
    }
    serveStatic(req, res, reqUrl);
  });
}

function startStudioServer(port = PORT) {
  return new Promise((resolve) => {
    const srv = createStudioServer();
    srv.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        resolve({ port, alreadyRunning: true });
      } else {
        console.error('Server error:', err);
        resolve({ port, error: err });
      }
    });
    srv.listen(port, '127.0.0.1', () => {
      console.log(`Nebula Lyric Studio Server running at http://127.0.0.1:${port}`);
      resolve({ port, server: srv });
    });
  });
}

if (require.main === module) {
  startStudioServer(PORT);
}

module.exports = { startStudioServer, PORT };
