import fs from 'node:fs';
import { compileSolidStyle } from './solidCompiler.mjs';

let cachedCatalog = null;
let iconIndexByName = null;
let indexedCatalogEntries = null;

const EMOJI_TO_SLUG = {
  '🔥': 'flame',
  '🚀': 'rocket',
  '❤️': 'heart',
  '❤': 'heart',
  '♥': 'heart',
  '🏠': 'home',
  '🏡': 'home',
  '🔔': 'bell',
  '📁': 'folder',
  '📂': 'folder',
  '💳': 'credit-card',
  '💰': 'wallet',
  '👛': 'wallet',
  '🛡️': 'shield',
  '🛡': 'shield',
  '✉️': 'mail',
  '✉': 'mail',
  '📧': 'mail',
  '🔒': 'lock',
  '📊': 'bar-chart',
  '📈': 'trending-up',
  '☁️': 'cloud',
  '☁': 'cloud',
  '⭐': 'star',
  '✨': 'sparkles',
  '⚡': 'bolt',
  '📅': 'calendar',
  '⏰': 'clock',
  '🕒': 'clock',
  '🔍': 'search',
  '⚙️': 'settings',
  '⚙': 'settings',
  '👤': 'user',
  '👥': 'users',
  '🗑️': 'trash',
  '🗑': 'trash',
  '✏️': 'edit',
  '✏': 'edit',
  '🌐': 'globe',
  '🌍': 'globe',
  '💬': 'message-square',
  '🛒': 'shopping-cart',
  '🛍️': 'shopping-bag',
  '🛍': 'shopping-bag',
  '📷': 'camera',
  '🎥': 'video',
  '🎵': 'music',
  '🌙': 'moon',
  '☀️': 'sun',
  '☀': 'sun',
  '✅': 'check',
  '⚠️': 'alert-triangle',
  '⚠': 'alert-triangle',
  '😀': 'smile',
  '😊': 'smile',
  '🤖': 'bot',
  '💻': 'laptop',
  '📱': 'smartphone',
  '🎯': 'target',
  '💎': 'gem',
  '👑': 'crown',
  '🎁': 'gift',
  '🔑': 'key',
  '📌': 'pin',
  '📎': 'paperclip',
  '🧠': 'brain',
  '📦': 'package',
  '🏷️': 'tag',
  '🏷': 'tag',
  '🧭': 'compass',
  '🔋': 'battery',
  '📶': 'wifi',
  '🔊': 'volume',
  '🔇': 'volume-x',
  '📞': 'phone',
  '📍': 'map-pin',
  '🔖': 'bookmark',
  '📥': 'inbox',
  '📤': 'upload',
};

const SLUG_ALIASES = {
  cog: 'settings',
  gear: 'settings',
  preferences: 'settings',
  options: 'settings',
  'magnifying-glass': 'search',
  find: 'search',
  lookup: 'search',
  delete: 'trash',
  bin: 'trash',
  remove: 'trash',
  garbage: 'trash',
  dismiss: 'x',
  cancel: 'x',
  cross: 'x',
  checkmark: 'check',
  tick: 'check',
  done: 'check',
  verify: 'check',
  verified: 'check',
  warning: 'alert-triangle',
  caution: 'alert-triangle',
  danger: 'alert-triangle',
  error: 'alert-circle',
  failure: 'alert-circle',
  avatar: 'user',
  account: 'user',
  profile: 'user',
  person: 'user',
  people: 'users',
  team: 'users',
  members: 'users',
  group: 'users',
  notification: 'bell',
  notifications: 'bell',
  alarm: 'bell',
  signin: 'log-in',
  login: 'log-in',
  signout: 'log-out',
  logout: 'log-out',
  spinner: 'loader',
  loading: 'loader',
  lightning: 'bolt',
  flash: 'bolt',
  message: 'message-square',
  chat: 'message-square',
  comment: 'message-square',
  email: 'mail',
  envelope: 'mail',
  cart: 'shopping-cart',
  bag: 'shopping-bag',
  money: 'wallet',
  cash: 'wallet',
  chart: 'bar-chart',
  graph: 'bar-chart',
  analytics: 'bar-chart',
  'dark-mode': 'moon',
  night: 'moon',
  'light-mode': 'sun',
  day: 'sun',
  homepage: 'home',
  'home-page': 'home',
  favorite: 'heart',
  favourite: 'heart',
  like: 'heart',
  question: 'help-circle',
  faq: 'help-circle',
  docs: 'book-open',
  documentation: 'book-open',
  launch: 'rocket',
  security: 'shield',
  billing: 'credit-card',
  payment: 'credit-card',
  card: 'credit-card',
  photo: 'image',
  picture: 'image',
  attachment: 'paperclip',
};

function stripEmojiVariation(value) {
  return String(value ?? '').replace(/\uFE0F/g, '').trim();
}

function normalizeLookupSlug(raw) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return '';

  const emojiExact = EMOJI_TO_SLUG[trimmed] ?? EMOJI_TO_SLUG[stripEmojiVariation(trimmed)];
  if (emojiExact) return emojiExact;

  // Split camelCase / PascalCase into kebab-case before lowercasing.
  const kebab = trimmed
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (kebab.length > 5 && kebab.endsWith('-icon')) {
    return kebab.slice(0, -5);
  }
  return kebab;
}

function stemSearchToken(token) {
  if (token.length <= 4) return token;
  if (token.endsWith('ies') && token.length > 5) return `${token.slice(0, -3)}y`;
  if (token.endsWith('es') && /(?:ch|sh|x|s|z)es$/.test(token)) return token.slice(0, -2);
  if (token.endsWith('s') && !/(?:ss|us|is|gs)$/.test(token)) return token.slice(0, -1);
  return token;
}

function loadCatalogData() {
  if (!cachedCatalog) {
    const raw = fs.readFileSync(new URL('../data/free-icons.json', import.meta.url), 'utf8');
    cachedCatalog = JSON.parse(raw);
    iconIndexByName = new Map();
    indexedCatalogEntries = [];
    for (const item of cachedCatalog.icons) {
      iconIndexByName.set(item.n, item);
      const nameLower = item.n.toLowerCase();
      const nameWords = nameLower.split('-');
      const categoryLower = String(item.c ?? '').toLowerCase();
      const keywordsLower = String(item.k ?? '').toLowerCase();
      const keywordWords = keywordsLower ? keywordsLower.split(/\s+/).filter(Boolean) : [];
      indexedCatalogEntries.push({
        item,
        nameLower,
        nameWords,
        nameWordSet: new Set(nameWords),
        categoryLower,
        keywordsLower,
        keywordWordSet: new Set(keywordWords),
        haystack: `${nameLower} ${keywordsLower} ${categoryLower}`,
      });
    }
  }
  return cachedCatalog;
}

export function formatIconLabel(slug) {
  return String(slug)
    .replace(/^(brand|dev|flag)-/, '')
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function toPascalComponentName(slug) {
  const cleaned = String(slug)
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
  const base = cleaned || 'LinecutIcon';
  return /^[0-9]/.test(base) ? `Icon${base}` : `${base}Icon`;
}

export function toSnakeName(slug) {
  const cleaned = String(slug)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const base = cleaned || 'icon';
  return /^[0-9]/.test(base) ? `icon_${base}` : base;
}

export function toCamelVarName(slug) {
  const pascal = toPascalComponentName(slug);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

export const SUPPORTED_COMPONENT_FORMATS = [
  'svg',
  'html',
  'react',
  'vue',
  'svelte',
  'rust-leptos',
  'rust-dioxus',
  'go-templ',
  'flutter',
  'swift',
  'python',
];

export function escapeXmlAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function sanitizeColor(color) {
  const cleaned = typeof color === 'string' ? color.trim() : '';
  if (!cleaned || cleaned.length > 64 || /[<>'"\\;\r\n]/.test(cleaned)) {
    return 'currentColor';
  }
  return cleaned;
}

function clampSize(size) {
  const n = Number(size);
  if (!Number.isFinite(n)) return 24;
  return Math.max(8, Math.min(512, Math.round(n)));
}

function clampStrokeWidth(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 1.5;
  return Math.max(0.5, Math.min(4, Number(n.toFixed(2))));
}

export function listCategories() {
  const data = loadCatalogData();
  return data.categories.map((c) => ({ name: c.name, count: c.count }));
}

function lookupDirectSlug(normalized) {
  if (!normalized) return null;
  const direct =
    iconIndexByName.get(normalized) ??
    iconIndexByName.get(`brand-${normalized}`) ??
    iconIndexByName.get(`flag-${normalized}`);
  if (direct) return direct;

  if (normalized.startsWith('brand-')) {
    const candidate = iconIndexByName.get(normalized.slice(6));
    if (candidate && candidate.s === 'brand') return candidate;
  }
  if (normalized.startsWith('flag-')) {
    const candidate = iconIndexByName.get(normalized.slice(5));
    if (candidate && candidate.c === 'Flags') return candidate;
  }
  return null;
}

export function getIconByName(name) {
  if (typeof name !== 'string' || !name.trim()) return null;
  loadCatalogData();

  const rawLower = name.trim().toLowerCase();
  const normalized = normalizeLookupSlug(name);

  const direct = lookupDirectSlug(rawLower) ?? lookupDirectSlug(normalized);
  if (direct) return direct;

  const aliased = SLUG_ALIASES[normalized];
  if (aliased) {
    return lookupDirectSlug(aliased);
  }
  return null;
}

function boundedLevenshtein(a, b, maxDist) {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > maxDist) return maxDist + 1;
  let prev = new Array(n + 1);
  let curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      const val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[n];
}

export function suggestIconSlugs(query, limit = 5) {
  const q = typeof query === 'string' ? query.trim() : '';
  if (!q) return [];
  loadCatalogData();
  const normalized = normalizeLookupSlug(q) || q.toLowerCase();
  const results = searchIcons({ query: normalized, limit }).icons.map((i) => i.name);
  if (results.length >= limit || normalized.length < 3) {
    return results.slice(0, limit);
  }

  const seen = new Set(results);
  const maxDist = normalized.length >= 6 ? 2 : 1;
  const candidates = [];
  for (const entry of indexedCatalogEntries) {
    if (seen.has(entry.item.n) || entry.item.c === 'Flags') continue;
    const target = entry.nameLower;
    if (Math.abs(target.length - normalized.length) > maxDist) continue;
    const dist = boundedLevenshtein(normalized, target, maxDist);
    if (dist <= maxDist) {
      candidates.push({
        name: entry.item.n,
        dist,
        lenDiff: Math.abs(target.length - normalized.length),
      });
    }
  }
  candidates.sort((a, b) => a.dist - b.dist || a.lenDiff - b.lenDiff || a.name.localeCompare(b.name));
  for (const cand of candidates) {
    results.push(cand.name);
    if (results.length >= limit) break;
  }
  return results.slice(0, limit);
}

const SEARCH_SYNONYMS = {
  deploy: ['rocket', 'upload', 'cloud', 'server', 'git-branch', 'send'],
  deployment: ['rocket', 'upload', 'cloud', 'server', 'git-branch'],
  payment: ['credit-card', 'wallet', 'dollar', 'coin', 'banknote', 'receipt'],
  pay: ['credit-card', 'wallet', 'dollar', 'coin'],
  billing: ['credit-card', 'wallet', 'receipt', 'dollar', 'banknote'],
  invoice: ['receipt', 'file-text', 'document', 'dollar'],
  checkout: ['shopping-cart', 'credit-card', 'shopping-bag', 'wallet'],
  subscription: ['credit-card', 'repeat', 'crown', 'calendar'],
  pricing: ['tag', 'dollar', 'credit-card', 'sparkles'],
  auth: ['lock', 'key', 'shield', 'user-check', 'fingerprint'],
  authentication: ['lock', 'key', 'shield', 'fingerprint', 'user-check'],
  login: ['log-in', 'lock', 'key', 'user'],
  logout: ['log-out', 'door-open', 'lock'],
  signup: ['user-plus', 'sparkles', 'check-circle'],
  security: ['shield', 'shield-check', 'lock', 'key', 'fingerprint'],
  privacy: ['shield', 'eye-off', 'lock'],
  analytics: ['bar-chart', 'activity', 'trending-up', 'pie-chart'],
  metrics: ['bar-chart', 'activity', 'gauge', 'trending-up'],
  dashboard: ['layout-dashboard', 'bar-chart', 'layers', 'home'],
  fintech: ['wallet', 'bar-chart', 'bank', 'dollar', 'credit-card'],
  finance: ['wallet', 'bar-chart', 'dollar', 'banknote', 'credit-card'],
  ai: ['bot', 'brain', 'sparkles', 'cpu', 'wand'],
  llm: ['bot', 'brain', 'sparkles', 'message-square'],
  agent: ['bot', 'sparkles', 'terminal', 'cpu'],
  mcp: ['plug', 'terminal', 'server', 'sparkles'],
  api: ['webhook', 'code', 'key', 'plug', 'terminal', 'server'],
  webhook: ['webhook', 'link', 'bolt', 'plug'],
  database: ['database', 'server', 'hard-drive', 'layers'],
  storage: ['folder', 'hard-drive', 'database', 'cloud'],
  hydration: ['droplet', 'water', 'waves', 'cup-soda'],
  fitness: ['activity', 'heart', 'dumbbell', 'flame'],
  health: ['heart', 'activity', 'shield-plus', 'stethoscope'],
  notification: ['bell', 'bell-ring', 'mail', 'message-square'],
  alert: ['bell', 'alert-triangle', 'alert-circle', 'info'],
  warning: ['alert-triangle', 'alert-circle', 'shield-alert'],
  error: ['alert-circle', 'x-circle', 'bug'],
  success: ['check-circle', 'check', 'sparkles'],
  delete: ['trash', 'x', 'eraser'],
  settings: ['settings', 'sliders-horizontal', 'wrench'],
  preferences: ['settings', 'sliders-horizontal'],
  profile: ['user', 'user-circle', 'id-card'],
  team: ['users', 'user-plus', 'building'],
  share: ['share', 'send', 'external-link', 'link'],
  download: ['download', 'arrow-down', 'folder-down'],
  upload: ['upload', 'arrow-up', 'cloud'],
  code: ['code', 'terminal', 'git-branch', 'brackets'],
  git: ['git-branch', 'git-commit', 'git-pull-request', 'git-merge'],
  email: ['mail', 'inbox', 'send'],
  chat: ['message-square', 'message-circle', 'send'],
  support: ['help-circle', 'life-buoy', 'message-square', 'mail'],
  docs: ['book-open', 'file-text', 'library'],
  search: ['search', 'compass', 'filter'],
  ecommerce: ['shopping-cart', 'shopping-bag', 'package', 'tag', 'truck'],
  shipping: ['truck', 'package', 'map-pin'],
  calendar: ['calendar', 'clock', 'bell'],
  dark: ['moon', 'sparkles', 'contrast'],
  light: ['sun', 'brightness'],
};

function expandSearchQuery(rawQuery) {
  const trimmed = typeof rawQuery === 'string' ? rawQuery.trim() : '';
  if (!trimmed) {
    return { q: '', qSlug: '', tokens: [], synonyms: new Set() };
  }

  const emojiMapped = EMOJI_TO_SLUG[trimmed] ?? EMOJI_TO_SLUG[stripEmojiVariation(trimmed)];
  const baseText = emojiMapped
    ? emojiMapped
    : trimmed
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .toLowerCase();

  const q = baseText.replace(/\s+/g, ' ').trim();
  const qSlug = q.replace(/[\s_]+/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
  const rawTokens = q ? q.split(/[\s\-_/]+/).filter(Boolean) : [];
  const tokenSet = new Set(rawTokens);
  for (const t of rawTokens) {
    const stemmed = stemSearchToken(t);
    if (stemmed !== t) tokenSet.add(stemmed);
  }
  const tokens = Array.from(tokenSet);

  const synonyms = new Set();
  if (qSlug && SLUG_ALIASES[qSlug]) synonyms.add(SLUG_ALIASES[qSlug]);
  if (SEARCH_SYNONYMS[q]) {
    for (const s of SEARCH_SYNONYMS[q]) synonyms.add(s);
  }
  for (const t of tokens) {
    if (SLUG_ALIASES[t]) synonyms.add(SLUG_ALIASES[t]);
    if (SEARCH_SYNONYMS[t]) {
      for (const s of SEARCH_SYNONYMS[t]) synonyms.add(s);
    }
  }

  return { q, qSlug, tokens, synonyms };
}

export function searchIcons({ query = '', category = '', limit = 20 } = {}) {
  loadCatalogData();
  const { q, qSlug, tokens, synonyms } = expandSearchQuery(query);
  const cat = typeof category === 'string' ? category.trim().toLowerCase() : '';
  const safeLimit = Math.max(1, Math.min(50, Number.isFinite(Number(limit)) ? Math.round(Number(limit)) : 20));

  const scored = [];
  for (const entry of indexedCatalogEntries) {
    const { item, nameLower: name, nameWords, nameWordSet, categoryLower, keywordsLower: keywords, keywordWordSet, haystack } = entry;
    if (cat && cat !== 'all' && categoryLower !== cat) {
      continue;
    }
    if (!q) {
      scored.push({ item, score: 1 });
      continue;
    }

    let score = 0;

    if (name === q || name === qSlug) {
      score = 130;
    } else if (name === `brand-${qSlug}` || name === `flag-${qSlug}`) {
      score = 118;
    } else if (nameWordSet.has(q) || nameWordSet.has(qSlug)) {
      score = 90;
    } else if (name.startsWith(`${qSlug}-`)) {
      score = 75;
    } else if (tokens.length > 1 && tokens.every((t) => haystack.includes(t))) {
      const exactNameWords = tokens.filter((t) => nameWordSet.has(t)).length;
      score = 62 + exactNameWords * 10 + (name.includes(qSlug) ? 12 : 0);
    } else if (qSlug.length >= 3 && name.startsWith(qSlug)) {
      score = 65;
    } else if (qSlug.length >= 3 && name.includes(qSlug)) {
      score = 45;
    } else if (tokens.length === 1 && tokens[0].length >= 3 && nameWordSet.has(tokens[0])) {
      score = 72;
    } else if (keywords.includes(q) && q.length >= 3) {
      score = 25;
    } else if (categoryLower.includes(q) && q.length >= 3) {
      score = 15;
    }

    for (const syn of synonyms) {
      let synScore = 0;
      if (name === syn) synScore = 58;
      else if (nameWordSet.has(syn)) synScore = 52;
      else if (name.startsWith(`${syn}-`) || name.startsWith(syn)) synScore = 46;
      else if (name.includes(syn)) synScore = 35;
      if (synScore > score) score = synScore;
    }

    if (score === 0 && tokens.length > 1) {
      let partialHits = 0;
      for (const t of tokens) {
        if (t.length >= 3 && haystack.includes(t)) partialHits++;
      }
      if (partialHits > 0) {
        score = Math.min(34, partialHits * 11);
      }
    }

    if (score === 0 && q.length === 2 && keywordWordSet.has(q)) {
      score = 70;
    } else if (score === 0 && q.length <= 2 && name.includes(q)) {
      score = 10;
    }

    if (score > 0) {
      if (nameWords.length > 0 && item.or) {
        score += 2;
      }
      scored.push({ item, score });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.item.n.localeCompare(b.item.n);
  });

  const icons = scored.slice(0, safeLimit).map(({ item }) => {
    const out = {
      name: item.n,
      label: formatIconLabel(item.n),
      category: item.c,
      styles: ['outline', 'filled'],
    };
    if (Array.isArray(item.cp) && item.cp.length > 0) {
      out.hasBrandColor = true;
    }
    return out;
  });

  return {
    totalMatches: scored.length,
    icons,
    more: 'https://linecut.dev/?view=icons',
  };
}

export function resolveFreeIconGeometry(
  icon,
  { style = 'outline', strokeWidth = 1.5, brandColorMode = 'mono' } = {}
) {
  const safeStyle = style === 'filled' ? 'filled' : 'outline';
  const safeBrandMode = brandColorMode === 'color' ? 'color' : 'mono';
  const viewBoxSize = Number(icon.v) > 0 ? Number(icon.v) : 24;
  const isFillNativeBase = icon.m === 'f' || icon.s === 'brand';
  const swBase = clampStrokeWidth(strokeWidth);
  const swScale = viewBoxSize > 24 ? viewBoxSize / 40 : 1;
  const scaledSw = Number(Math.max(0.5, swBase * swScale).toFixed(2));

  if (icon.s === 'brand') {
    if (safeBrandMode === 'color' && Array.isArray(icon.cp) && icon.cp.length > 0) {
      return {
        viewBoxSize,
        nodes: icon.cp,
        paintMode: 'fill',
        strokeWidth: 0,
        isBrandColor: true,
      };
    }
    return {
      viewBoxSize,
      nodes: icon.f ?? icon.p,
      paintMode: 'fill',
      strokeWidth: 0,
      isBrandColor: false,
    };
  }

  if (isFillNativeBase) {
    return {
      viewBoxSize,
      nodes: safeStyle === 'filled' ? (icon.f ?? icon.p) : icon.p,
      paintMode: 'fill',
      strokeWidth: 0,
      isBrandColor: false,
    };
  }

  if (safeStyle === 'filled') {
    return compileSolidStyle(icon, swBase);
  }

  return {
    viewBoxSize,
    nodes: icon.p,
    paintMode: 'stroke',
    strokeWidth: scaledSw,
    isBrandColor: false,
  };
}

const ALLOWED_TAGS = new Set(['path', 'circle', 'rect', 'line', 'polygon', 'polyline', 'ellipse']);

function toCamelAttr(name) {
  return name.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
}

function toSnakeAttr(name) {
  return name.replace(/-/g, '_');
}

function escapeStringLiteral(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function toSafeId(slug, fallback = 'icon') {
  const clean = String(slug || '').replace(/[^a-z0-9]/gi, '');
  return clean || fallback;
}

function hasSolidMaskLayout(resolved) {
  return Boolean(
    (resolved.solidMaskFillCutouts && resolved.solidMaskFillCutouts.length > 0) ||
      (resolved.solidMaskCutoutNodes && resolved.solidMaskCutoutNodes.length > 0) ||
      (resolved.solidExteriorNodes && resolved.solidExteriorNodes.length > 0)
  );
}

function stripPaintAttrs(attrs) {
  const out = {};
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'fill' || k === 'stroke' || k === 'stroke-width') continue;
    out[k] = v;
  }
  return out;
}

function serializeAttrs(attrs, { jsx = false } = {}) {
  return Object.entries(attrs)
    .map(([k, v]) => {
      const key = jsx ? toCamelAttr(k) : k;
      if (jsx && typeof v === 'number') {
        return `${key}={${v}}`;
      }
      return `${key}="${escapeXmlAttr(v)}"`;
    })
    .join(' ');
}

function renderChildNodes(nodes, { jsx = false, indent = '  ', stripPaint = false } = {}) {
  return nodes
    .filter(([tag]) => ALLOWED_TAGS.has(tag))
    .map(([tag, rawAttrs]) => {
      const attrs = stripPaint ? stripPaintAttrs(rawAttrs) : { ...rawAttrs };
      const attrStr = serializeAttrs(attrs, { jsx });
      return `${indent}<${tag}${attrStr ? ` ${attrStr}` : ''} />`;
    })
    .join('\n');
}

function renderDioxusNodes(nodes, indent = '            ', { stripPaint = false } = {}) {
  return nodes
    .filter(([tag]) => ALLOWED_TAGS.has(tag))
    .map(([tag, rawAttrs]) => {
      const attrs = stripPaint ? stripPaintAttrs(rawAttrs) : { ...rawAttrs };
      const attrParts = Object.entries(attrs).map(
        ([k, v]) => `${toSnakeAttr(k)}: "${escapeStringLiteral(v)}"`
      );
      return `${indent}${tag} { ${attrParts.join(', ')} }`;
    })
    .join('\n');
}

function buildMaskPartsData(resolved) {
  const hasFillCutout = Boolean(resolved.solidMaskFillCutouts?.length);
  const hasRestoreFill = Boolean(resolved.solidMaskRestoreFills?.length);
  const hasStrokeCutout = Boolean(resolved.solidMaskCutoutNodes?.length);
  const hasCutout = hasFillCutout || hasStrokeCutout;
  const maskSw = resolved.solidMaskStrokeWidth ?? 1.75;
  return { hasFillCutout, hasRestoreFill, hasStrokeCutout, hasCutout, maskSw };
}

function renderSvgSolidMaskContent(resolved, colorAttr, maskId, { indent = '  ', jsx = false } = {}) {
  const { hasFillCutout, hasRestoreFill, hasStrokeCutout, hasCutout, maskSw } =
    buildMaskPartsData(resolved);
  const vbSize = resolved.viewBoxSize;
  let defs = '';

  if (hasCutout) {
    const maskParts = [];
    if (hasFillCutout) {
      const c = renderChildNodes(resolved.solidMaskFillCutouts, {
        jsx,
        indent: `${indent}      `,
        stripPaint: true,
      });
      maskParts.push(`${indent}    <g fill="black" stroke="none">\n${c}\n${indent}    </g>`);
    }
    if (hasRestoreFill) {
      const c = renderChildNodes(resolved.solidMaskRestoreFills, {
        jsx,
        indent: `${indent}      `,
        stripPaint: true,
      });
      maskParts.push(`${indent}    <g fill="white" stroke="none">\n${c}\n${indent}    </g>`);
    }
    if (hasStrokeCutout) {
      const c = renderChildNodes(resolved.solidMaskCutoutNodes, {
        jsx,
        indent: `${indent}      `,
        stripPaint: true,
      });
      const strokeProps = jsx
        ? `strokeWidth={${maskSw}} strokeLinecap="round" strokeLinejoin="round"`
        : `stroke-width="${maskSw}" stroke-linecap="round" stroke-linejoin="round"`;
      maskParts.push(`${indent}    <g fill="none" stroke="black" ${strokeProps}>\n${c}\n${indent}    </g>`);
    }
    defs = `${indent}<defs>\n${indent}  <mask id="${maskId}">\n${indent}    <rect width="${vbSize}" height="${vbSize}" fill="white" />\n${maskParts.join('\n')}\n${indent}  </mask>\n${indent}</defs>`;
  }

  const bodyChildren = renderChildNodes(resolved.nodes, {
    jsx,
    indent: `${indent}  `,
  });
  const bodyGroup = `${indent}<g fill=${colorAttr}${hasCutout ? ` mask="url(#${maskId})"` : ''}>\n${bodyChildren}\n${indent}</g>`;

  let extGroup = '';
  if (resolved.solidExteriorNodes && resolved.solidExteriorNodes.length > 0) {
    const extChildren = renderChildNodes(resolved.solidExteriorNodes, {
      jsx,
      indent: `${indent}  `,
      stripPaint: true,
    });
    const extSw = resolved.strokeWidth || 2;
    const extStrokeProps = jsx
      ? `strokeWidth={${extSw}} strokeLinecap="round" strokeLinejoin="round"`
      : `stroke-width="${extSw}" stroke-linecap="round" stroke-linejoin="round"`;
    extGroup = `${indent}<g fill="none" stroke=${colorAttr} ${extStrokeProps}>\n${extChildren}\n${indent}</g>`;
  }

  return { defs, bodyGroup, extGroup };
}

export function renderResolvedIconLayer(
  resolved,
  color,
  { transform = '', indent = '  ', maskId = 'lc-cut-icon' } = {}
) {
  const safeColor = sanitizeColor(color);
  const transformAttr = transform ? ` transform="${escapeXmlAttr(transform)}"` : '';

  if (hasSolidMaskLayout(resolved)) {
    const { defs, bodyGroup, extGroup } = renderSvgSolidMaskContent(
      resolved,
      `"${escapeXmlAttr(safeColor)}"`,
      maskId,
      { indent: `${indent}  `, jsx: false }
    );
    const inner = [bodyGroup, extGroup].filter(Boolean).join('\n');
    return {
      defs,
      group: `${indent}<g${transformAttr}>\n${inner}\n${indent}</g>`,
    };
  }

  const children = renderChildNodes(resolved.nodes, { jsx: false, indent: `${indent}  ` });
  if (resolved.isBrandColor) {
    return {
      defs: '',
      group: `${indent}<g${transformAttr}>\n${children}\n${indent}</g>`,
    };
  }
  if (resolved.paintMode === 'fill') {
    return {
      defs: '',
      group: `${indent}<g${transformAttr} fill="${escapeXmlAttr(safeColor)}">\n${children}\n${indent}</g>`,
    };
  }
  return {
    defs: '',
    group: `${indent}<g${transformAttr} fill="none" stroke="${escapeXmlAttr(safeColor)}" stroke-width="${resolved.strokeWidth}" stroke-linecap="round" stroke-linejoin="round">\n${children}\n${indent}</g>`,
  };
}

export function renderResolvedIconGroup(
  resolved,
  color,
  { transform = '', indent = '  ', maskId = 'lc-cut-icon' } = {}
) {
  const { defs, group } = renderResolvedIconLayer(resolved, color, { transform, indent, maskId });
  return defs ? `${defs}\n${group}` : group;
}

export function renderIconSvg(
  icon,
  { style = 'outline', size = 24, strokeWidth = 1.5, color = 'currentColor', brandColorMode = 'mono' } = {}
) {
  const resolved = resolveFreeIconGeometry(icon, { style, strokeWidth, brandColorMode });
  const safeSize = clampSize(size);
  const safeColor = sanitizeColor(color);
  const escapedColor = escapeXmlAttr(safeColor);
  const vb = `0 0 ${resolved.viewBoxSize} ${resolved.viewBoxSize}`;

  if (hasSolidMaskLayout(resolved)) {
    const maskId = `lc-cut-${toSafeId(icon.n)}`;
    const { defs, bodyGroup, extGroup } = renderSvgSolidMaskContent(
      resolved,
      `"${escapedColor}"`,
      maskId,
      { indent: '  ', jsx: false }
    );
    const sections = [defs, bodyGroup, extGroup].filter(Boolean).join('\n');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${safeSize}" height="${safeSize}" viewBox="${vb}" fill="none" aria-hidden="true">\n${sections}\n</svg>`;
  }

  const children = renderChildNodes(resolved.nodes, { jsx: false, indent: '  ' });

  if (resolved.isBrandColor) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${safeSize}" height="${safeSize}" viewBox="${vb}" fill="none" aria-hidden="true">\n${children}\n</svg>`;
  }

  if (resolved.paintMode === 'fill') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${safeSize}" height="${safeSize}" viewBox="${vb}" fill="${escapedColor}" aria-hidden="true">\n${children}\n</svg>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${safeSize}" height="${safeSize}" viewBox="${vb}" fill="none" stroke="${escapedColor}" stroke-width="${resolved.strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">\n${children}\n</svg>`;
}

export function renderIconComponent(
  icon,
  {
    format = 'react',
    style = 'outline',
    size = 24,
    strokeWidth = 1.5,
    color = 'currentColor',
    brandColorMode = 'mono',
  } = {}
) {
  const safeFormat = typeof format === 'string' ? format.trim().toLowerCase() : 'react';
  if (safeFormat === 'svg' || safeFormat === 'html') {
    return renderIconSvg(icon, { style, size, strokeWidth, color, brandColorMode });
  }

  const resolved = resolveFreeIconGeometry(icon, { style, strokeWidth, brandColorMode });
  const safeSize = clampSize(size);
  const safeColor = sanitizeColor(color);
  const vb = `0 0 ${resolved.viewBoxSize} ${resolved.viewBoxSize}`;
  const compName = toPascalComponentName(icon.n);
  const maskLayout = hasSolidMaskLayout(resolved);

  if (safeFormat === 'react') {
    if (maskLayout) {
      const maskId = `lcCut${compName}`;
      const { defs, bodyGroup, extGroup } = renderSvgSolidMaskContent(resolved, '{color}', maskId, {
        indent: '      ',
        jsx: true,
      });
      const sections = [defs, bodyGroup, extGroup].filter(Boolean).join('\n');
      return `import React from 'react';

export interface ${compName}Props extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  color?: string;
}

export function ${compName}({ size = ${safeSize}, color = '${safeColor}', ...props }: ${compName}Props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="${vb}"
      fill="none"
      aria-hidden="true"
      {...props}
    >
${sections}
    </svg>
  );
}
`;
    }

    const jsxChildren = renderChildNodes(resolved.nodes, { jsx: true, indent: '      ' });
    if (resolved.isBrandColor) {
      return `import React from 'react';

export interface ${compName}Props extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
}

export function ${compName}({ size = ${safeSize}, ...props }: ${compName}Props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="${vb}"
      fill="none"
      aria-hidden="true"
      {...props}
    >
${jsxChildren}
    </svg>
  );
}
`;
    }

    if (resolved.paintMode === 'fill') {
      return `import React from 'react';

export interface ${compName}Props extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  color?: string;
}

export function ${compName}({ size = ${safeSize}, color = '${safeColor}', ...props }: ${compName}Props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="${vb}"
      fill={color}
      aria-hidden="true"
      {...props}
    >
${jsxChildren}
    </svg>
  );
}
`;
    }

    return `import React from 'react';

export interface ${compName}Props extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  color?: string;
  strokeWidth?: number;
}

export function ${compName}({ size = ${safeSize}, color = '${safeColor}', strokeWidth = ${resolved.strokeWidth}, ...props }: ${compName}Props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="${vb}"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
${jsxChildren}
    </svg>
  );
}
`;
  }

  const svg = renderIconSvg(icon, { style, size: safeSize, strokeWidth, color: safeColor, brandColorMode });

  if (safeFormat === 'vue') {
    const indented = svg
      .split('\n')
      .map((line) => `  ${line}`)
      .join('\n');
    return `<template>\n${indented}\n</template>\n`;
  }

  if (safeFormat === 'svelte') {
    return `${svg}\n`;
  }

  if (safeFormat === 'rust-leptos') {
    if (maskLayout) {
      const maskId = `lc-cut-${toSafeId(icon.n)}`;
      const { defs, bodyGroup, extGroup } = renderSvgSolidMaskContent(resolved, 'color', maskId, {
        indent: '            ',
        jsx: false,
      });
      const sections = [defs, bodyGroup, extGroup].filter(Boolean).join('\n');
      return `use leptos::prelude::*;

#[component]
pub fn ${compName}(
    #[prop(default = ${safeSize})] size: u32,
    #[prop(default = "${escapeStringLiteral(safeColor)}".to_string())] color: String,
) -> impl IntoView {
    view! {
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width=size
            height=size
            viewBox="${vb}"
            fill="none"
            aria-hidden="true"
        >
${sections}
        </svg>
    }
}
`;
    }

    const leptosChildren = renderChildNodes(resolved.nodes, { jsx: false, indent: '            ' });
    if (resolved.isBrandColor) {
      return `use leptos::prelude::*;

#[component]
pub fn ${compName}(
    #[prop(default = ${safeSize})] size: u32,
) -> impl IntoView {
    view! {
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width=size
            height=size
            viewBox="${vb}"
            fill="none"
            aria-hidden="true"
        >
${leptosChildren}
        </svg>
    }
}
`;
    }

    const paintAttrs =
      resolved.paintMode === 'fill'
        ? `fill=color\n            aria-hidden="true"`
        : `fill="none"\n            stroke=color\n            stroke-width=stroke_width\n            stroke-linecap="round"\n            stroke-linejoin="round"\n            aria-hidden="true"`;
    const extraProp =
      resolved.paintMode === 'fill'
        ? ''
        : `\n    #[prop(default = ${resolved.strokeWidth})] stroke_width: f32,`;
    return `use leptos::prelude::*;

#[component]
pub fn ${compName}(
    #[prop(default = ${safeSize})] size: u32,
    #[prop(default = "${escapeStringLiteral(safeColor)}".to_string())] color: String,${extraProp}
) -> impl IntoView {
    view! {
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width=size
            height=size
            viewBox="${vb}"
            ${paintAttrs}
        >
${leptosChildren}
        </svg>
    }
}
`;
  }

  if (safeFormat === 'rust-dioxus') {
    if (maskLayout) {
      const maskId = `lc-cut-${toSafeId(icon.n)}`;
      const { hasFillCutout, hasRestoreFill, hasStrokeCutout, hasCutout, maskSw } =
        buildMaskPartsData(resolved);
      const vbSize = resolved.viewBoxSize;
      const maskGroups = [];
      if (hasFillCutout) {
        maskGroups.push(
          `                    g { fill: "black", stroke: "none",\n${renderDioxusNodes(resolved.solidMaskFillCutouts, '                        ', { stripPaint: true })}\n                    }`
        );
      }
      if (hasRestoreFill) {
        maskGroups.push(
          `                    g { fill: "white", stroke: "none",\n${renderDioxusNodes(resolved.solidMaskRestoreFills, '                        ', { stripPaint: true })}\n                    }`
        );
      }
      if (hasStrokeCutout) {
        maskGroups.push(
          `                    g { fill: "none", stroke: "black", stroke_width: "${maskSw}", stroke_linecap: "round", stroke_linejoin: "round",\n${renderDioxusNodes(resolved.solidMaskCutoutNodes, '                        ', { stripPaint: true })}\n                    }`
        );
      }
      const defsBlock = hasCutout
        ? `            defs {\n                mask { id: "${maskId}",\n                    rect { width: "${vbSize}", height: "${vbSize}", fill: "white" }\n${maskGroups.join('\n')}\n                }\n            }\n`
        : '';
      const bodyMaskProp = hasCutout ? `, mask: "url(#${maskId})"` : '';
      const bodyBlock = `            g { fill: "{color}"${bodyMaskProp},\n${renderDioxusNodes(resolved.nodes, '                ')}\n            }`;
      const extBlock =
        resolved.solidExteriorNodes && resolved.solidExteriorNodes.length > 0
          ? `\n            g { fill: "none", stroke: "{color}", stroke_width: "${resolved.strokeWidth || 2}", stroke_linecap: "round", stroke_linejoin: "round",\n${renderDioxusNodes(resolved.solidExteriorNodes, '                ', { stripPaint: true })}\n            }`
          : '';
      return `use dioxus::prelude::*;

#[component]
pub fn ${compName}(
    #[props(default = ${safeSize})] size: u32,
    #[props(default = "${escapeStringLiteral(safeColor)}".to_string())] color: String,
) -> Element {
    rsx! {
        svg {
            xmlns: "http://www.w3.org/2000/svg",
            width: "{size}",
            height: "{size}",
            view_box: "${vb}",
            fill: "none",
            aria_hidden: "true",
${defsBlock}${bodyBlock}${extBlock}
        }
    }
}
`;
    }

    const dioxusChildren = renderDioxusNodes(resolved.nodes);
    if (resolved.isBrandColor) {
      return `use dioxus::prelude::*;

#[component]
pub fn ${compName}(
    #[props(default = ${safeSize})] size: u32,
) -> Element {
    rsx! {
        svg {
            xmlns: "http://www.w3.org/2000/svg",
            width: "{size}",
            height: "{size}",
            view_box: "${vb}",
            fill: "none",
            aria_hidden: "true",
${dioxusChildren}
        }
    }
}
`;
    }

    const svgAttrs =
      resolved.paintMode === 'fill'
        ? `fill: "{color}"`
        : `fill: "none",\n            stroke: "{color}",\n            stroke_width: "{stroke_width}",\n            stroke_linecap: "round",\n            stroke_linejoin: "round"`;
    const extraProp =
      resolved.paintMode === 'fill'
        ? ''
        : `\n    #[props(default = ${resolved.strokeWidth})] stroke_width: f32,`;
    return `use dioxus::prelude::*;

#[component]
pub fn ${compName}(
    #[props(default = ${safeSize})] size: u32,
    #[props(default = "${escapeStringLiteral(safeColor)}".to_string())] color: String,${extraProp}
) -> Element {
    rsx! {
        svg {
            xmlns: "http://www.w3.org/2000/svg",
            width: "{size}",
            height: "{size}",
            view_box: "${vb}",
            ${svgAttrs},
            aria_hidden: "true",
${dioxusChildren}
        }
    }
}
`;
  }

  if (safeFormat === 'go-templ') {
    if (maskLayout) {
      const maskId = `lc-cut-${toSafeId(icon.n)}`;
      const { defs, bodyGroup, extGroup } = renderSvgSolidMaskContent(resolved, '{ color }', maskId, {
        indent: '\t\t',
        jsx: false,
      });
      const sections = [defs, bodyGroup, extGroup].filter(Boolean).join('\n');
      return `package icons

import "strconv"

templ ${compName}(size int, color string) {
\t<svg xmlns="http://www.w3.org/2000/svg" width={ strconv.Itoa(size) } height={ strconv.Itoa(size) } viewBox="${vb}" fill="none" aria-hidden="true">
${sections}
\t</svg>
}
`;
    }

    const templChildren = renderChildNodes(resolved.nodes, { jsx: false, indent: '\t\t' });
    if (resolved.isBrandColor) {
      return `package icons

import "strconv"

templ ${compName}(size int) {
\t<svg xmlns="http://www.w3.org/2000/svg" width={ strconv.Itoa(size) } height={ strconv.Itoa(size) } viewBox="${vb}" fill="none" aria-hidden="true">
${templChildren}
\t</svg>
}
`;
    }

    const paintAttrs =
      resolved.paintMode === 'fill'
        ? `fill={ color }`
        : `fill="none" stroke={ color } stroke-width="${resolved.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"`;
    return `package icons

import "strconv"

templ ${compName}(size int, color string) {
\t<svg xmlns="http://www.w3.org/2000/svg" width={ strconv.Itoa(size) } height={ strconv.Itoa(size) } viewBox="${vb}" ${paintAttrs} aria-hidden="true">
${templChildren}
\t</svg>
}
`;
  }

  if (safeFormat === 'flutter') {
    const sentinel = '__LINECUT_COLOR__';
    const rawSvg = resolved.isBrandColor
      ? svg
      : renderIconSvg(icon, { style, size: safeSize, strokeWidth, color: sentinel, brandColorMode });
    const templateSvg = rawSvg
      .replace(`width="${safeSize}"`, 'width="$size"')
      .replace(`height="${safeSize}"`, 'height="$size"')
      .replaceAll(sentinel, '$colorHex');
    return `import 'package:flutter/widgets.dart';
import 'package:flutter_svg/flutter_svg.dart';

class ${compName} extends StatelessWidget {
  final double size;
  final Color color;

  const ${compName}({
    super.key,
    this.size = ${safeSize}.0,
    this.color = const Color(0xFF0A0A0A),
  });

  @override
  Widget build(BuildContext context) {
    final hex = color.toARGB32() & 0xFFFFFF;
    final colorHex = '#\${hex.toRadixString(16).padLeft(6, '0')}';
    final svgMarkup = '''
${templateSvg}
''';
    return SvgPicture.string(svgMarkup, width: size, height: size);
  }
}
`;
  }

  if (safeFormat === 'swift') {
    const swiftProp = toCamelVarName(icon.n);
    return `import Foundation

public enum LinecutIcons {
    public static let ${swiftProp}Svg: String = """
${svg}
"""
}
`;
  }

  if (safeFormat === 'python') {
    if (maskLayout) {
      const maskId = `lc-cut-${toSafeId(icon.n)}`;
      const { defs, bodyGroup, extGroup } = renderSvgSolidMaskContent(
        resolved,
        '"{safe_color}"',
        maskId,
        { indent: '        ', jsx: false }
      );
      const sections = [defs, bodyGroup, extGroup].filter(Boolean).join('\n');
      return `from html import escape


def ${toSnakeName(icon.n)}_svg(size: int = ${safeSize}, color: str = "${escapeStringLiteral(safeColor)}") -> str:
    safe_color = escape(color, quote=True)
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="${vb}" fill="none" aria-hidden="true">
${sections}
    </svg>"""
`;
    }

    const fnName = `${toSnakeName(icon.n)}_svg`;
    const children = renderChildNodes(resolved.nodes, { jsx: false, indent: '        ' });
    if (resolved.isBrandColor) {
      return `def ${fnName}(size: int = ${safeSize}) -> str:
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="${vb}" fill="none" aria-hidden="true">
${children}
    </svg>"""
`;
    }

    const svgHeader =
      resolved.paintMode === 'fill'
        ? `<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="${vb}" fill="{safe_color}" aria-hidden="true">`
        : `<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="${vb}" fill="none" stroke="{safe_color}" stroke-width="${resolved.strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">`;
    return `from html import escape


def ${fnName}(size: int = ${safeSize}, color: str = "${escapeStringLiteral(safeColor)}") -> str:
    safe_color = escape(color, quote=True)
    return f"""${svgHeader}
${children}
    </svg>"""
`;
  }

  return svg;
}

const SVG_ATTR_TO_JSX = {
  'stroke-width': 'strokeWidth',
  'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
  'stroke-dasharray': 'strokeDasharray',
  'stroke-dashoffset': 'strokeDashoffset',
  'stroke-miterlimit': 'strokeMiterlimit',
  'stroke-opacity': 'strokeOpacity',
  'fill-opacity': 'fillOpacity',
  'fill-rule': 'fillRule',
  'clip-rule': 'clipRule',
  'clip-path': 'clipPath',
  'stop-color': 'stopColor',
  'stop-opacity': 'stopOpacity',
  'flood-color': 'floodColor',
  'flood-opacity': 'floodOpacity',
  'lighting-color': 'lightingColor',
  'color-interpolation-filters': 'colorInterpolationFilters',
  'font-family': 'fontFamily',
  'font-size': 'fontSize',
  'font-weight': 'fontWeight',
  'text-anchor': 'textAnchor',
  'dominant-baseline': 'dominantBaseline',
  'letter-spacing': 'letterSpacing',
  'shape-rendering': 'shapeRendering',
  'vector-effect': 'vectorEffect',
  'gradient-units': 'gradientUnits',
  'filter-units': 'filterUnits',
  'std-deviation': 'stdDeviation',
  'xmlns:xlink': 'xmlnsXlink',
  'xlink:href': 'xlinkHref',
  'xml:space': 'xmlSpace',
  class: 'className',
};

function convertSvgMarkupToJsx(markup) {
  return markup.replace(/\s([a-zA-Z_:][a-zA-Z0-9_:-]*)=/g, (full, attrName) => {
    const mapped = SVG_ATTR_TO_JSX[attrName];
    return mapped ? ` ${mapped}=` : full;
  });
}

function parseRootSvgAttributes(openAttrs) {
  const attrs = {};
  const attrRegex = /([a-zA-Z_:][a-zA-Z0-9_:-]*)="([^"]*)"/g;
  let match;
  while ((match = attrRegex.exec(openAttrs)) !== null) {
    const name = match[1];
    if (
      name === 'xmlns' ||
      name === 'width' ||
      name === 'height' ||
      name === 'viewBox' ||
      name === 'aria-hidden'
    ) {
      continue;
    }
    attrs[name] = match[2];
  }
  if (!('fill' in attrs)) {
    attrs.fill = 'none';
  }
  return attrs;
}

function serializeRootAttrs(attrs, { jsx = false } = {}) {
  return Object.entries(attrs)
    .map(([k, v]) => {
      const key = jsx ? (SVG_ATTR_TO_JSX[k] || k) : k;
      return `${key}="${escapeXmlAttr(v)}"`;
    })
    .join(' ');
}

function extractSvgParts(rawSvg) {
  const trimmed = String(rawSvg ?? '').trim();
  const openMatch = /^<svg([^>]*)>([\s\S]*)<\/svg>$/i.exec(trimmed);
  if (!openMatch) {
    return { viewBox: '0 0 24 24', rootAttrs: { fill: 'none' }, inner: trimmed };
  }
  const openAttrs = openMatch[1];
  const inner = openMatch[2].trim();
  const vbMatch = /viewBox="([^"]+)"/i.exec(openAttrs);
  return {
    viewBox: vbMatch ? vbMatch[1] : '0 0 24 24',
    rootAttrs: parseRootSvgAttributes(openAttrs),
    inner,
  };
}

export function wrapSvgAsComponent(
  rawSvg,
  { name = 'icon', format = 'react', size = 24 } = {}
) {
  const safeFormat = typeof format === 'string' ? format.trim().toLowerCase() : 'react';
  const cleanSvg = String(rawSvg ?? '').trim();
  if (safeFormat === 'svg' || safeFormat === 'html') {
    return cleanSvg;
  }

  const safeSize = clampSize(size);
  const compName = toPascalComponentName(name);
  const { viewBox, rootAttrs, inner } = extractSvgParts(cleanSvg);

  if (safeFormat === 'vue') {
    const indented = cleanSvg
      .split('\n')
      .map((line) => `  ${line}`)
      .join('\n');
    return `<template>\n${indented}\n</template>\n`;
  }

  if (safeFormat === 'svelte') {
    return `${cleanSvg}\n`;
  }

  if (safeFormat === 'react') {
    const jsxInner = convertSvgMarkupToJsx(inner)
      .split('\n')
      .map((line) => `      ${line}`)
      .join('\n');
    const jsxRootAttrLines = Object.entries(rootAttrs)
      .map(([k, v]) => `      ${SVG_ATTR_TO_JSX[k] || k}="${escapeXmlAttr(v)}"`)
      .join('\n');
    return `import React from 'react';

export interface ${compName}Props extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
}

export function ${compName}({ size = ${safeSize}, ...props }: ${compName}Props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="${escapeXmlAttr(viewBox)}"
${jsxRootAttrLines}
      aria-hidden="true"
      {...props}
    >
${jsxInner}
    </svg>
  );
}
`;
  }

  if (safeFormat === 'rust-leptos') {
    const leptosInner = inner
      .split('\n')
      .map((line) => `            ${line}`)
      .join('\n');
    const rootAttrStr = serializeRootAttrs(rootAttrs, { jsx: false });
    return `use leptos::prelude::*;

#[component]
pub fn ${compName}(#[prop(default = ${safeSize})] size: u32) -> impl IntoView {
    view! {
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width=size
            height=size
            viewBox="${escapeXmlAttr(viewBox)}"
            ${rootAttrStr}
        >
${leptosInner}
        </svg>
    }
}
`;
  }

  if (safeFormat === 'rust-dioxus') {
    const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(cleanSvg)}`;
    return `use dioxus::prelude::*;

#[component]
pub fn ${compName}(#[props(default = ${safeSize})] size: u32) -> Element {
    rsx! {
        img {
            src: "${escapeStringLiteral(dataUri)}",
            width: "{size}",
            height: "{size}",
            alt: "",
            aria_hidden: "true",
        }
    }
}
`;
  }

  if (safeFormat === 'go-templ') {
    const templInner = inner
      .split('\n')
      .map((line) => `\t\t${line}`)
      .join('\n');
    const rootAttrStr = serializeRootAttrs(rootAttrs, { jsx: false });
    return `package icons

import "strconv"

templ ${compName}(size int) {
\t<svg xmlns="http://www.w3.org/2000/svg" width={ strconv.Itoa(size) } height={ strconv.Itoa(size) } viewBox="${escapeXmlAttr(viewBox)}" ${rootAttrStr} aria-hidden="true">
${templInner}
\t</svg>
}
`;
  }

  if (safeFormat === 'flutter') {
    const templateSvg = cleanSvg
      .replace(/'''/g, "\\'\\'\\'")
      .replace(/\$/g, '\\$')
      .replace(/width="[^"]*"/, 'width="$size"')
      .replace(/height="[^"]*"/, 'height="$size"');
    return `import 'package:flutter/widgets.dart';
import 'package:flutter_svg/flutter_svg.dart';

class ${compName} extends StatelessWidget {
  final double size;

  const ${compName}({
    super.key,
    this.size = ${safeSize}.0,
  });

  @override
  Widget build(BuildContext context) {
    final svgMarkup = '''
${templateSvg}
''';
    return SvgPicture.string(svgMarkup, width: size, height: size);
  }
}
`;
  }

  if (safeFormat === 'swift') {
    const swiftProp = toCamelVarName(name);
    return `import Foundation

public enum LinecutIcons {
    public static let ${swiftProp}Svg: String = """
${cleanSvg}
"""
}
`;
  }

  if (safeFormat === 'python') {
    const fnName = `${toSnakeName(name)}_svg`;
    const pyTemplate = cleanSvg
      .replace(/width="[^"]*"/, 'width="__LC_SIZE__"')
      .replace(/height="[^"]*"/, 'height="__LC_SIZE__"')
      .replace(/\{/g, '{{')
      .replace(/\}/g, '}}')
      .replace(/__LC_SIZE__/g, '{size}')
      .replace(/"""/g, '\\"\\"\\"');
    return `def ${fnName}(size: int = ${safeSize}) -> str:
    return f"""${pyTemplate}"""
`;
  }

  return cleanSvg;
}
