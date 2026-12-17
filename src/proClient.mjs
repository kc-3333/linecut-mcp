import crypto from 'node:crypto';

export const PRO_STYLES = [
  'utility',
  'sharp',
  'thin',
  'bold',
  'duotone',
  'bulk',
  'twotone',
  'solid',
  'glass',
  'pixel',
];

export const ALL_ICON_STYLES = [
  'outline',
  'utility',
  'sharp',
  'thin',
  'bold',
  'filled',
  'duotone',
  'bulk',
  'twotone',
  'solid',
  'glass',
  'pixel',
];

const PRO_STYLE_SET = new Set(PRO_STYLES);
const REQUEST_TIMEOUT_MS = 12_000;
const MAX_SESSION_CACHE = 250;

const renderSessionCache = new Map();
const statusSessionCache = new Map();

export function __clearProSessionCacheForTests() {
  renderSessionCache.clear();
  statusSessionCache.clear();
}

export function isProStyle(style) {
  return PRO_STYLE_SET.has(String(style ?? 'outline').trim().toLowerCase());
}

export function getProApiKey() {
  return (process.env.LINECUT_API_KEY ?? '').trim();
}

export function hasProApiKey() {
  return getProApiKey().length > 0;
}

export function resolveProApiBase() {
  const raw = (process.env.LINECUT_API_BASE ?? '').trim() || 'https://linecut.dev';
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(`Invalid LINECUT_API_BASE URL: "${raw}"`);
  }
  const host = parsed.hostname.toLowerCase();
  const isLocalHttp =
    parsed.protocol === 'http:' &&
    (host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1');
  if (parsed.protocol !== 'https:' && !isLocalHttp) {
    throw new Error(
      'LINECUT_API_BASE must use https:// (plaintext http:// is permitted only for localhost or 127.0.0.1).'
    );
  }
  return parsed.toString().replace(/\/+$/, '');
}

function keyFingerprint(key) {
  return crypto.createHash('sha256').update(key).digest('hex').slice(0, 12);
}

function redactKeyFromMessage(message, key) {
  let out = String(message ?? 'Request failed');
  if (key && out.includes(key)) {
    out = out.split(key).join('[redacted]');
  }
  return out.replace(/\bLC-(?:KIT|PRO|LIFE)-[A-Z0-9]{8}-[A-F0-9]{8}\b/gi, '[redacted-key]');
}

function writeSessionCache(map, cacheKey, value) {
  if (map.size >= MAX_SESSION_CACHE) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(cacheKey, value);
}

async function fetchProJson(pathname, { method = 'GET', body } = {}) {
  const key = getProApiKey();
  if (!key) {
    throw new Error(
      'LINECUT_API_KEY is not configured. Set LINECUT_API_KEY in your MCP environment from https://linecut.dev/?view=icons.'
    );
  }

  const base = resolveProApiBase();
  const targetUrl = `${base}${pathname}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const headers = {
      Authorization: `Bearer ${key}`,
      Accept: 'application/json',
    };
    const init = {
      method,
      headers,
      signal: controller.signal,
    };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }

    const res = await fetch(targetUrl, init);
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }

    if (!res.ok || (data && data.ok === false)) {
      const serverErr = data && typeof data.error === 'string' ? data.error : `HTTP ${res.status}`;
      throw new Error(redactKeyFromMessage(serverErr, key));
    }
    return data ?? {};
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`Linecut Pro API request timed out after ${REQUEST_TIMEOUT_MS}ms.`);
    }
    const rawMsg = err instanceof Error ? err.message : String(err);
    throw new Error(redactKeyFromMessage(rawMsg, key));
  } finally {
    clearTimeout(timer);
  }
}

export async function getProStatus() {
  const key = getProApiKey();
  if (!key) {
    throw new Error(
      'LINECUT_API_KEY is not configured. Add your Studio Pro key from https://linecut.dev/?view=icons.'
    );
  }
  const base = resolveProApiBase();
  const cacheKey = `${keyFingerprint(key)}|${base}`;
  if (statusSessionCache.has(cacheKey)) {
    return statusSessionCache.get(cacheKey);
  }
  const data = await fetchProJson('/api/pro/status');
  writeSessionCache(statusSessionCache, cacheKey, data);
  return data;
}

export async function searchProIcons({ query = '', category = '', tier = 'all', limit = 20 } = {}) {
  const params = new URLSearchParams();
  if (query) params.set('q', String(query).trim());
  if (category) params.set('category', String(category).trim());
  if (tier) params.set('tier', String(tier).trim());
  if (limit) params.set('limit', String(limit));
  const qs = params.toString();
  return fetchProJson(`/api/pro/search${qs ? `?${qs}` : ''}`);
}

export async function renderProIcons(items) {
  const key = getProApiKey();
  if (!key) {
    throw new Error(
      'LINECUT_API_KEY is required for Studio Pro icons or styles. Get a Studio Pro key at https://linecut.dev/?view=icons.'
    );
  }

  const base = resolveProApiBase();
  const fp = keyFingerprint(key);
  const resolvedByIndex = new Array(items.length);
  const uncachedEntries = [];

  for (let i = 0; i < items.length; i++) {
    const raw = items[i] ?? {};
    const norm = {
      name: String(raw.name ?? '').trim().toLowerCase(),
      style: String(raw.style ?? 'outline').trim().toLowerCase() || 'outline',
      size: Number.isFinite(Number(raw.size)) ? Math.max(8, Math.min(512, Math.round(Number(raw.size)))) : 24,
      strokeWidth: Number.isFinite(Number(raw.strokeWidth))
        ? Math.max(0.5, Math.min(4, Number(Number(raw.strokeWidth).toFixed(2))))
        : 1.5,
      color: String(raw.color ?? 'currentColor').trim() || 'currentColor',
      secondaryColor: raw.secondaryColor ? String(raw.secondaryColor).trim() : '',
      brandColorMode: raw.brandColorMode === 'color' ? 'color' : 'mono',
      family: raw.family === 'soft-squircle' ? 'soft-squircle' : 'precision-geometric',
    };
    const cacheKey = `${fp}|${base}|${JSON.stringify(norm)}`;
    if (renderSessionCache.has(cacheKey)) {
      resolvedByIndex[i] = { hit: true, data: renderSessionCache.get(cacheKey) };
    } else {
      uncachedEntries.push({ index: i, norm, cacheKey });
    }
  }

  let serverTier = null;
  const missingSet = new Set();

  if (uncachedEntries.length > 0) {
    for (let offset = 0; offset < uncachedEntries.length; offset += 25) {
      const batch = uncachedEntries.slice(offset, offset + 25);
      const response = await fetchProJson('/api/pro/render', {
        method: 'POST',
        body: {
          items: batch.map((entry) => ({
            name: entry.norm.name,
            style: entry.norm.style,
            size: entry.norm.size,
            strokeWidth: entry.norm.strokeWidth,
            color: entry.norm.color,
            ...(entry.norm.secondaryColor ? { secondaryColor: entry.norm.secondaryColor } : {}),
            brandColorMode: entry.norm.brandColorMode,
            family: entry.norm.family,
          })),
        },
      });
      if (response.tier) serverTier = response.tier;
      for (const m of response.missing ?? []) {
        missingSet.add(String(m).toLowerCase());
      }
      const byName = new Map();
      for (const r of response.results ?? []) {
        if (r && r.name) byName.set(String(r.name).toLowerCase(), r);
      }
      for (const entry of batch) {
        const rendered = byName.get(entry.norm.name);
        if (rendered) {
          writeSessionCache(renderSessionCache, entry.cacheKey, rendered);
          resolvedByIndex[entry.index] = { hit: true, data: rendered };
        } else {
          missingSet.add(entry.norm.name);
          resolvedByIndex[entry.index] = { hit: false, name: entry.norm.name };
        }
      }
    }
  }

  const results = [];
  for (const entry of resolvedByIndex) {
    if (entry && entry.hit) {
      results.push(entry.data);
    }
  }

  return {
    tier: serverTier,
    results,
    missing: Array.from(missingSet),
  };
}
