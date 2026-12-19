const SITE_NAME = 'SkyWeb';
const SITE_BRAND_SUFFIX = 'SkyWeb IT Solutions';
const SITE_LEGAL_NAME = 'SkyWeb IT Solutions Pvt. Ltd.';
const DEFAULT_SITE_URL = 'https://skywebitsolutions.com';
const DEFAULT_LANG = 'en';
const DEFAULT_LOCALE = 'en_IN';
const ALTERNATE_LOCALES = ['en_US', 'en_GB', 'en_AE', 'en_ZA'];
const HREFLANG_CODES = ['en', 'en-IN', 'en-AE', 'en-ZA', 'x-default'];

const DEFAULT_TITLE = 'SkyWeb — Website, Software, AI & Cloud Engineering';
const DEFAULT_DESCRIPTION =
  'SkyWeb builds custom websites, scalable web apps, enterprise software, AI systems, and cloud infrastructure across India, UAE, and South Africa.';
const DEFAULT_KEYWORDS =
  'SkyWeb, Sky Web, SkyWeb IT Solutions, Sky Web IT Solutions, SkyWeb Website, Sky Web Website, skywebitsolutions.com, Website Development, Custom Website Design, Business Website Development, Web Application Development, Enterprise Software Development, Agentic AI Systems, Cloud Infrastructure, Digital Transformation, Hyderabad Software Company, Full-Stack Engineering';
const DEFAULT_IMAGE = '/og-image.png';
const DEFAULT_IMAGE_ALT =
  'SkyWeb — Website, Software, AI & Cloud Engineering';
const DEFAULT_IMAGE_WIDTH = 1200;
const DEFAULT_IMAGE_HEIGHT = 630;

const THEME_COLOR_LIGHT = '#004AAD';
const THEME_COLOR_DARK = '#0A1628';
const MS_TILE_COLOR = '#004AAD';

const DEFAULT_GEO = {
  region: 'IN-TG',
  placename: 'Hyderabad, Telangana, India',
  position: '17.4483;78.3915',
  icbm: '17.4483, 78.3915',
};

const INDEX_ROBOTS =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
const NOINDEX_ROBOTS = 'noindex, nofollow';
const NOINDEX_FOLLOW_ROBOTS = 'noindex, follow';

const MONTH_MAP = {
  jan: '01',
  january: '01',
  feb: '02',
  february: '02',
  mar: '03',
  march: '03',
  apr: '04',
  april: '04',
  may: '05',
  jun: '06',
  june: '06',
  jul: '07',
  july: '07',
  aug: '08',
  august: '08',
  sep: '09',
  sept: '09',
  september: '09',
  oct: '10',
  october: '10',
  nov: '11',
  november: '11',
  dec: '12',
  december: '12',
};

const TRACKING_PARAM_REGEX =
  /^(utm_[a-z_]+|fbclid|gclid|msclkid|yclid|mc_cid|mc_eid|ref|ref_src)$/i;

function normalizeOrigin(rawOrigin) {
  const cleaned = String(rawOrigin || DEFAULT_SITE_URL)
    .trim()
    .replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(cleaned)) {
    return DEFAULT_SITE_URL;
  }
  return cleaned;
}

function getSiteOrigin() {
  if (typeof window !== 'undefined' && window.location && window.location.origin) {
    const origin = window.location.origin;
    if (!/localhost|127\.0\.0\.1|0\.0\.0\.0/i.test(origin)) {
      return normalizeOrigin(origin);
    }
  }
  const envUrl =
    typeof process !== 'undefined' && process.env
      ? process.env.REACT_APP_SITE_URL
      : '';
  return normalizeOrigin(envUrl || DEFAULT_SITE_URL);
}

function toAbsoluteUrl(pathOrUrl, origin = DEFAULT_SITE_URL) {
  const base = normalizeOrigin(origin);
  if (!pathOrUrl) return `${base}${DEFAULT_IMAGE}`;
  const trimmed = String(pathOrUrl).trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${base}${normalizedPath}`;
}

function normalizeCanonicalUrl(pathOrUrl, origin = DEFAULT_SITE_URL) {
  const abs = toAbsoluteUrl(pathOrUrl || '/', origin);
  try {
    const parsed = new URL(abs);
    parsed.hash = '';
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (TRACKING_PARAM_REGEX.test(key)) {
        parsed.searchParams.delete(key);
      }
    }
    if (parsed.pathname !== '/') {
      parsed.pathname = parsed.pathname.replace(/\/+$/, '') || '/';
    }
    return parsed.toString();
  } catch (err) {
    return abs.split('#')[0].replace(/\/+$/, '') || `${normalizeOrigin(origin)}/`;
  }
}

function detectImageMimeType(urlOrPath = '') {
  const clean = String(urlOrPath || '').split('?')[0].split('#')[0].toLowerCase();
  if (clean.endsWith('.png')) return 'image/png';
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return 'image/jpeg';
  if (clean.endsWith('.webp')) return 'image/webp';
  if (clean.endsWith('.avif')) return 'image/avif';
  if (clean.endsWith('.gif')) return 'image/gif';
  if (clean.endsWith('.svg')) return 'image/svg+xml';
  return 'image/png';
}

function getKnownImageDimensions(imageUrl = '') {
  const clean = String(imageUrl || '').split('?')[0].toLowerCase();
  if (clean.endsWith('/og-image.png') || clean === 'og-image.png') {
    return { width: DEFAULT_IMAGE_WIDTH, height: DEFAULT_IMAGE_HEIGHT };
  }
  if (clean.endsWith('/logo512.png') || clean === 'logo512.png') {
    return { width: 512, height: 512 };
  }
  if (clean.endsWith('/logo192.png') || clean === 'logo192.png') {
    return { width: 192, height: 192 };
  }
  if (clean.endsWith('/assets/hero-poster.jpg')) {
    return { width: 1920, height: 1080 };
  }
  return { width: undefined, height: undefined };
}

function toIsoDate(value) {
  if (!value) return undefined;
  const raw = String(value).trim();
  if (!raw) return undefined;
  // Already ISO date or datetime (YYYY-MM-DD...)
  if (/^\d{4}-\d{2}-\d{2}(?:[T\s]\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)?$/.test(raw)) {
    return raw;
  }
  // Month Year (e.g. "October 2026" or "Oct 2026")
  const monthYear = raw.match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (monthYear) {
    const mm = MONTH_MAP[monthYear[1].toLowerCase()];
    if (mm) return `${monthYear[2]}-${mm}-01`;
  }
  // Month Day, Year (e.g. "October 15, 2026")
  const monthDayYear = raw.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
  if (monthDayYear) {
    const mm = MONTH_MAP[monthDayYear[1].toLowerCase()];
    if (mm) {
      const dd = String(monthDayYear[2]).padStart(2, '0');
      return `${monthDayYear[3]}-${mm}-${dd}`;
    }
  }
  // Fallback Date parse
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().split('T')[0];
  }
  return undefined;
}

function safeJsonLd(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function clampDescription(text, maxLen = 158) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return DEFAULT_DESCRIPTION;
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const trimmed = (lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced)
    .replace(/[\s|,;:\-–—.]+$/, '')
    .trim();
  return `${trimmed}…`;
}

function clampTitle(title, maxLen = 60) {
  const clean = String(title || '').replace(/\s+/g, ' ').trim();
  if (!clean) return DEFAULT_TITLE;
  if (clean.length <= maxLen) return clean;
  // First try shortening "| SkyWeb IT Solutions" -> "| SkyWeb"
  const shorterBrand = clean.replace(/\s*\|\s*SkyWeb IT Solutions$/i, ' | SkyWeb');
  if (shorterBrand.length <= maxLen) return shorterBrand;
  // Otherwise trim cleanly at a word boundary while preserving "| SkyWeb" suffix if present
  const hasSuffix = /\s*\|\s*SkyWeb$/i.test(shorterBrand);
  const suffix = hasSuffix ? ' | SkyWeb' : '';
  const body = hasSuffix ? shorterBrand.replace(/\s*\|\s*SkyWeb$/i, '').trim() : shorterBrand;
  const avail = maxLen - suffix.length - 1;
  if (avail <= 12) return shorterBrand.slice(0, maxLen).trim();
  const sliced = body.slice(0, avail);
  const lastSpace = sliced.lastIndexOf(' ');
  const trimmedBody = (lastSpace > avail * 0.55 ? sliced.slice(0, lastSpace) : sliced)
    .replace(/[\s|,;:\-–—&]+$/, '')
    .trim();
  return `${trimmedBody}…${suffix}`;
}

function resolvePageTitle(title, rawTitle = false) {
  if (!title) return DEFAULT_TITLE;
  const trimmed = String(title).trim();
  if (!trimmed) return DEFAULT_TITLE;
  if (rawTitle) return trimmed;
  if (/skyweb/i.test(trimmed)) return clampTitle(trimmed, 60);
  const withFull = `${trimmed} | ${SITE_BRAND_SUFFIX}`;
  if (withFull.length <= 60) return withFull;
  const withShort = `${trimmed} | ${SITE_NAME}`;
  return clampTitle(withShort, 60);
}

function getRobotsContent(noindex = false, nofollow = false) {
  if (noindex && nofollow) return NOINDEX_ROBOTS;
  if (noindex) return NOINDEX_FOLLOW_ROBOTS;
  return INDEX_ROBOTS;
}

function buildWebPageSchema({
  url,
  title,
  description,
  image,
  inLanguage = DEFAULT_LANG,
  datePublished,
  dateModified,
  pageType = 'WebPage',
  origin = DEFAULT_SITE_URL,
}) {
  const baseUrl = normalizeOrigin(origin);
  const schema = {
    '@context': 'https://schema.org',
    '@type': pageType,
    '@id': `${url}#webpage`,
    url,
    name: title,
    description,
    inLanguage,
    isPartOf: { '@id': `${baseUrl}/#website` },
    about: { '@id': `${baseUrl}/#organization` },
  };
  if (image) {
    schema.primaryImageOfPage = {
      '@type': 'ImageObject',
      url: image,
    };
  }
  schema.speakable = {
    '@type': 'SpeakableSpecification',
    cssSelector: ['h1', 'header p', 'meta[name="description"]'],
  };
  const pubIso = toIsoDate(datePublished);
  const modIso = toIsoDate(dateModified);
  if (pubIso) schema.datePublished = pubIso;
  if (modIso) schema.dateModified = modIso;
  return schema;
}

module.exports = {
  SITE_NAME,
  SITE_BRAND_SUFFIX,
  SITE_LEGAL_NAME,
  DEFAULT_SITE_URL,
  DEFAULT_LANG,
  DEFAULT_LOCALE,
  ALTERNATE_LOCALES,
  HREFLANG_CODES,
  DEFAULT_TITLE,
  DEFAULT_DESCRIPTION,
  DEFAULT_KEYWORDS,
  DEFAULT_IMAGE,
  DEFAULT_IMAGE_ALT,
  DEFAULT_IMAGE_WIDTH,
  DEFAULT_IMAGE_HEIGHT,
  THEME_COLOR_LIGHT,
  THEME_COLOR_DARK,
  MS_TILE_COLOR,
  DEFAULT_GEO,
  INDEX_ROBOTS,
  NOINDEX_ROBOTS,
  NOINDEX_FOLLOW_ROBOTS,
  normalizeOrigin,
  getSiteOrigin,
  toAbsoluteUrl,
  normalizeCanonicalUrl,
  detectImageMimeType,
  getKnownImageDimensions,
  toIsoDate,
  safeJsonLd,
  clampDescription,
  clampTitle,
  resolvePageTitle,
  getRobotsContent,
  buildWebPageSchema,
};
