import {
  normalizeCanonicalUrl,
  detectImageMimeType,
  toIsoDate,
  safeJsonLd,
  clampTitle,
  clampDescription,
  resolvePageTitle,
  getRobotsContent,
  buildWebPageSchema,
} from './seoConfig';

describe('seoConfig cross-browser SEO helpers', () => {
  test('normalizeCanonicalUrl strips tracking params, hashes, and trailing slashes', () => {
    expect(
      normalizeCanonicalUrl('/services/?utm_source=google&utm_medium=cpc&ref=home#top', 'https://skywebitsolutions.com')
    ).toBe('https://skywebitsolutions.com/services');

    expect(
      normalizeCanonicalUrl('/', 'https://skywebitsolutions.com')
    ).toBe('https://skywebitsolutions.com/');

    expect(
      normalizeCanonicalUrl('/about/leadership?q=rabbani&fbclid=abc123', 'https://skywebitsolutions.com')
    ).toBe('https://skywebitsolutions.com/about/leadership?q=rabbani');
  });

  test('detectImageMimeType identifies common formats accurately', () => {
    expect(detectImageMimeType('/logo512.png')).toBe('image/png');
    expect(detectImageMimeType('https://skywebitsolutions.com/assets/hero.jpg?v=2')).toBe('image/jpeg');
    expect(detectImageMimeType('/assets/photo.JPEG')).toBe('image/jpeg');
    expect(detectImageMimeType('/assets/card.webp')).toBe('image/webp');
    expect(detectImageMimeType('/assets/icon.svg')).toBe('image/svg+xml');
  });

  test('toIsoDate converts Month Year and preserves ISO dates', () => {
    expect(toIsoDate('October 2026')).toBe('2026-10-01');
    expect(toIsoDate('November 2026')).toBe('2026-11-01');
    expect(toIsoDate('August 15, 2026')).toBe('2026-08-15');
    expect(toIsoDate('2026-10-19')).toBe('2026-10-19');
    expect(toIsoDate('2026-10-19T12:00:00Z')).toBe('2026-10-19T12:00:00Z');
    expect(toIsoDate('')).toBeUndefined();
  });

  test('safeJsonLd escapes HTML-sensitive characters and preserves valid JSON', () => {
    const raw = safeJsonLd({ name: 'A <script> & "B"', priceRange: '$$' });
    expect(raw).not.toContain('<script>');
    expect(raw).not.toContain('>');
    expect(JSON.parse(raw)).toEqual({ name: 'A <script> & "B"', priceRange: '$$' });
  });

  test('resolvePageTitle and clampTitle keep titles within 60 characters and preserve SkyWeb', () => {
    expect(resolvePageTitle('Services')).toBe('Services | SkyWeb IT Solutions');
    expect(resolvePageTitle('SkyWeb — Website, Software, AI & Cloud Engineering')).toBe(
      'SkyWeb — Website, Software, AI & Cloud Engineering'
    );
    expect(resolvePageTitle('Custom Title', true)).toBe('Custom Title');
    const longTitle = clampTitle('Very Long Enterprise Engineering Capabilities Page | SkyWeb IT Solutions', 60);
    expect(longTitle.length).toBeLessThanOrEqual(60);
    expect(longTitle).toContain('SkyWeb');
  });

  test('clampDescription keeps descriptions within SEO limit', () => {
    const longDesc = 'SkyWeb builds custom websites, scalable web applications, enterprise software, autonomous AI systems, and cloud infrastructure for organizations worldwide across India, UAE, South Africa, Europe, and North America with dedicated teams.';
    const clamped = clampDescription(longDesc, 158);
    expect(clamped.length).toBeLessThanOrEqual(158);
    expect(clamped.endsWith('…')).toBe(true);
  });

  test('getRobotsContent returns rich-snippet directives or noindex directives', () => {
    expect(getRobotsContent(false, false)).toBe(
      'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    );
    expect(getRobotsContent(true, false)).toBe('noindex, follow');
    expect(getRobotsContent(true, true)).toBe('noindex, nofollow');
  });

  test('buildWebPageSchema links page to website and organization entities', () => {
    const schema = buildWebPageSchema({
      url: 'https://skywebitsolutions.com/services',
      title: 'Services | SkyWeb IT Solutions',
      description: 'Custom websites and enterprise software.',
      image: 'https://skywebitsolutions.com/logo512.png',
      datePublished: 'October 2026',
    });
    expect(schema['@type']).toBe('WebPage');
    expect(schema.isPartOf['@id']).toBe('https://skywebitsolutions.com/#website');
    expect(schema.about['@id']).toBe('https://skywebitsolutions.com/#organization');
    expect(schema.datePublished).toBe('2026-10-01');
    expect(schema.speakable['@type']).toBe('SpeakableSpecification');
  });
});
