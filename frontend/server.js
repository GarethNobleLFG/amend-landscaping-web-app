import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';

const port = Number(process.env.PORT) || 5173;
const host = process.env.HOST || '0.0.0.0';
const distDir = path.resolve('./dist');
const template = await fs.readFile(path.join(distDir, 'index.html'), 'utf-8');

function resolveApiBaseUrl(rawUrl) {
  const cleaned = (rawUrl || '').trim().replace(/\/$/, '');
  if (!cleaned) return '';

  try {
    const parsed = new URL(cleaned);
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      parsed.hostname = 'api';
    }
    return parsed.toString().replace(/\/$/, '');
  } catch {
    return cleaned;
  }
}

const API_BASE_URL = resolveApiBaseUrl(process.env.VITE_API_BASE_URL);

const FALLBACK_COLOR = '#166534';
const CACHE_TTL_MS = 30_000;

let cachedColor = null;
let cachedAt = 0;

const MIME = {
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function sanitizeHex(raw) {
  if (typeof raw !== 'string') return FALLBACK_COLOR;
  const trimmed = raw.trim();
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(trimmed)
    ? trimmed
    : FALLBACK_COLOR;
}

async function getPrimaryColor() {
  const now = Date.now();
  if (cachedColor && now - cachedAt < CACHE_TTL_MS) {
    return cachedColor;
  }

  if (!API_BASE_URL) {
    return FALLBACK_COLOR;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/settings/color`, {
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) return cachedColor || FALLBACK_COLOR;

    const data = await res.json();
    const candidate = data?.value ?? data?.color ?? data?.data?.value;
    const safe = sanitizeHex(candidate);

    cachedColor = safe;
    cachedAt = now;
    return safe;
  } catch {
    return cachedColor || FALLBACK_COLOR;
  }
}

http
  .createServer(async (req, res) => {
    const urlPath = (req.url || '/').split('?')[0];

    // Serve static assets from dist/
    if (urlPath !== '/') {
      const candidatePath = path.resolve(distDir, '.' + urlPath);
      if (candidatePath.startsWith(distDir + path.sep)) {
        try {
          const stat = await fs.stat(candidatePath);
          if (stat.isFile()) {
            const data = await fs.readFile(candidatePath);
            const ext = path.extname(candidatePath).toLowerCase();
            res.writeHead(200, {
              'Content-Type': MIME[ext] || 'application/octet-stream',
              'Cache-Control': 'public, max-age=31536000, immutable',
            });
            return res.end(data);
          }
        } catch {
          // Fall through to SPA index.html
        }
      }
    }

    const color = await getPrimaryColor();
    const html = template.replace(
      /<html([^>]*)>/i,
      (match, attrs) =>
        /style=/i.test(attrs)
          ? match
          : `<html${attrs} style="--color-primary: ${color};">`
    );

    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache',
    });
    res.end(html);
  })
  .listen(port, host, () => {
    console.log(`Server listening on http://${host}:${port}`);
  });