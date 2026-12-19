const fs = require('fs');
const path = require('path');

const {
  SITE_URL,
  LEADER_ALIAS_MAP,
  resolveLeaderId,
  isVerifiedSocialUrl,
  toAbsoluteUrl,
  getLeaderCanonicalPath,
  getLeaderCanonicalUrl,
  getLeaderAlternateNames,
  splitLeaderName,
  getLeaderMetaTitle,
  getLeaderMetaDescription,
  getLeaderKeywords,
  getLeaderFaqs,
  buildLeaderSchemas,
  buildLeadershipDirectorySchema,
  buildOrganizationSchema,
  buildWebsiteServiceSchemas,
} = require('../src/utils/leaderSeo');

const {
  SITE_NAME,
  SITE_LEGAL_NAME,
  DEFAULT_LOCALE,
  ALTERNATE_LOCALES,
  HREFLANG_CODES,
  DEFAULT_GEO,
  INDEX_ROBOTS,
  NOINDEX_FOLLOW_ROBOTS,
  detectImageMimeType,
  toIsoDate,
  safeJsonLd,
  clampDescription,
  clampTitle,
  buildWebPageSchema,
} = require('../src/utils/seoConfig');

const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;

const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const BUILD_DIR = path.join(ROOT_DIR, 'build');
const LOCAL_SNAPSHOT_PATH = path.join(ROOT_DIR, 'src', 'data', 'leadersSeoData.json');
const LOCAL_SITE_SNAPSHOT_PATH = path.join(ROOT_DIR, 'src', 'data', 'siteSeoData.json');
const BACKEND_DATA_DIR = path.resolve(ROOT_DIR, '../backend/data');
const BACKEND_LEADERS_PATH = path.join(BACKEND_DATA_DIR, 'allLeadersList.json');

const imageDimensionCache = new Map();

function readPngDimensions(buf) {
  if (buf.length < 24) return null;
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  if (buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47) return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function readJpegDimensions(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 9 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buf[offset + 1];
    // Skip padding bytes (0xFF)
    if (marker === 0xff) {
      offset += 1;
      continue;
    }
    // Standalone markers without length
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    const segmentLength = buf.readUInt16BE(offset + 2);
    // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
    if (
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf)
    ) {
      return {
        height: buf.readUInt16BE(offset + 5),
        width: buf.readUInt16BE(offset + 7),
      };
    }
    if (segmentLength < 2) break;
    offset += 2 + segmentLength;
  }
  return null;
}

function getLocalImageDimensions(imageUrl = '') {
  if (!imageUrl) return null;
  if (imageDimensionCache.has(imageUrl)) return imageDimensionCache.get(imageUrl);

  let relPath = String(imageUrl).split('?')[0].split('#')[0];
  if (/^https?:\/\//i.test(relPath)) {
    if (!relPath.startsWith(SITE_URL)) {
      imageDimensionCache.set(imageUrl, null);
      return null;
    }
    relPath = relPath.slice(SITE_URL.length);
  }
  const cleanRel = relPath.replace(/^\/+/, '');
  const fullPath = path.join(PUBLIC_DIR, cleanRel);
  if (!fullPath.startsWith(PUBLIC_DIR) || !fs.existsSync(fullPath)) {
    imageDimensionCache.set(imageUrl, null);
    return null;
  }

  try {
    const buf = fs.readFileSync(fullPath);
    const dims = readPngDimensions(buf) || readJpegDimensions(buf);
    imageDimensionCache.set(imageUrl, dims || null);
    return dims || null;
  } catch (err) {
    imageDimensionCache.set(imageUrl, null);
    return null;
  }
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function readJsonSafe(filePath) {
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    console.warn(`[SEO] Skipping ${filePath}:`, err.message);
    return null;
  }
}

function loadSiteData() {
  const snapshot = readJsonSafe(LOCAL_SITE_SNAPSHOT_PATH) || {};
  const backendOrSnapshot = (filename, fallbackKey) => {
    const backendData = readJsonSafe(path.join(BACKEND_DATA_DIR, filename));
    if (backendData) return backendData;
    return snapshot[fallbackKey];
  };

  const insightsRaw = backendOrSnapshot('insightsArticles.json', 'insights') || [];
  const subpagesRaw = backendOrSnapshot('subpagesData.json', 'subpages') || {};

  return {
    provisions: backendOrSnapshot('provisions.json', 'provisions') || [],
    solutions: backendOrSnapshot('solutions.json', 'solutions') || [],
    capabilityPillars: backendOrSnapshot('capabilityPillars.json', 'capabilityPillars') || [],
    projects: backendOrSnapshot('projects.json', 'projects') || [],
    industries: backendOrSnapshot('industries.json', 'industries') || [],
    industrySectors: backendOrSnapshot('industrySectors.json', 'industrySectors') || [],
    locations: backendOrSnapshot('locations.json', 'locations') || [],
    processSteps: backendOrSnapshot('processSteps.json', 'processSteps') || [],
    techCategories: backendOrSnapshot('techCategories.json', 'techCategories') || [],
    openRoles: backendOrSnapshot('openRoles.json', 'openRoles') || [],
    insights: Array.isArray(insightsRaw) ? insightsRaw : [],
    subpages: subpagesRaw && typeof subpagesRaw === 'object' ? subpagesRaw : {},
  };
}

async function loadLeadersData() {
  const merged = new Map();

  const upsertList = (list = []) => {
    for (const item of list) {
      if (!item || !item.name) continue;
      const canonicalId = resolveLeaderId(item.id || item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
      const prev = merged.get(canonicalId) || {};
      merged.set(canonicalId, { ...prev, ...item, id: canonicalId });
    }
  };

  if (fs.existsSync(LOCAL_SNAPSHOT_PATH)) {
    upsertList(JSON.parse(fs.readFileSync(LOCAL_SNAPSHOT_PATH, 'utf8')));
  }

  if (fs.existsSync(BACKEND_LEADERS_PATH)) {
    try {
      upsertList(JSON.parse(fs.readFileSync(BACKEND_LEADERS_PATH, 'utf8')));
    } catch (err) {
      console.warn('[SEO] Skipping local backend leaders merge:', err.message);
    }
  }

  const envApi = (process.env.REACT_APP_API_URL || '').trim().replace(/\/+$/, '');
  if (envApi && /^https?:\/\//i.test(envApi) && !/localhost|127\.0\.0\.1/i.test(envApi)) {
    const endpoint = envApi.endsWith('/api') ? `${envApi}/leaders` : `${envApi}/api/leaders`;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(endpoint, { signal: controller.signal });
      clearTimeout(timeout);
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json?.allLeadersList) && json.allLeadersList.length) {
          upsertList(json.allLeadersList);
        }
      }
    } catch (err) {
      console.warn('[SEO] Remote API unreachable during build, using local snapshot:', err.message);
    }
  }

  return Array.from(merged.values());
}

function makeBreadcrumbSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url ? toAbsoluteUrl(item.url, SITE_URL) : undefined,
    })),
  };
}

function renderNavLinks() {
  const links = [
    { href: '/', label: 'Home' },
    { href: '/services', label: 'Services' },
    { href: '/capabilities', label: 'Capabilities' },
    { href: '/solutions', label: 'Solutions' },
    { href: '/work', label: 'Our Work' },
    { href: '/industries', label: 'Industries' },
    { href: '/insights', label: 'Insights & News' },
    { href: '/about', label: 'About Us' },
    { href: '/about/leadership', label: 'Executive Leadership' },
    { href: '/process', label: 'Process' },
    { href: '/tech-stack', label: 'Tech Stack' },
    { href: '/careers', label: 'Careers' },
    { href: '/contact', label: 'Contact' },
  ];
  return `<nav aria-label="Primary Navigation" style="font-size:13px;margin-bottom:24px;display:flex;flex-wrap:wrap;gap:12px;">${links
    .map((l) => `<a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a>`)
    .join('')}</nav>`;
}

function renderPrerenderFooter() {
  return `
<footer style="margin-top:48px;padding-top:20px;border-top:1px solid #cbd5e1;font-size:13px;color:#475569;">
  <p><strong>SkyWeb IT Solutions Pvt. Ltd.</strong> — Cohort, HITEC City, Madhapur, Hyderabad, Telangana 500081, India</p>
  <p>
    Email: <a href="mailto:offical@skywebitsolutions.com">offical@skywebitsolutions.com</a> |
    Phone: <a href="tel:+919121428210">+91-9121428210</a> |
    <a href="/sitemap.xml">Sitemap</a> |
    <a href="/feed.xml">RSS Feed</a> |
    <a href="/llms.txt">llms.txt</a> |
    <a href="/contact">Contact</a>
  </p>
</footer>`.trim();
}

function renderShell({ breadcrumbs, title, subtitle, bodyHtml }) {
  return `
<main id="main-content" class="seo-prerender-shell" style="max-width:1120px;margin:0 auto;padding:48px 24px;font-family:'DM Sans',system-ui,sans-serif;color:#0f172a;background:#f6f4ee;">
  ${renderNavLinks()}
  ${breadcrumbs?.length ? `
  <nav aria-label="Breadcrumb" style="font-size:12px;margin-bottom:16px;">
    ${breadcrumbs
      .map((b, idx) =>
        b.url && idx < breadcrumbs.length - 1
          ? `<a href="${escapeHtml(b.url)}">${escapeHtml(b.name)}</a>`
          : `<span>${escapeHtml(b.name)}</span>`
      )
      .join(' &rsaquo; ')}
  </nav>` : ''}
  <header style="margin-bottom:32px;">
    <h1 style="font-size:36px;font-weight:800;color:#004AAD;margin:0 0 10px;">${escapeHtml(title)}</h1>
    ${subtitle ? `<p style="font-size:17px;line-height:1.6;color:#334155;margin:0;">${escapeHtml(subtitle)}</p>` : ''}
  </header>
  ${bodyHtml}
  ${renderPrerenderFooter()}
</main>`.trim();
}

function renderHomePrerenderHtml(siteData, leaders) {
  const faqs = buildWebsiteServiceSchemas(SITE_URL).find((s) => s['@type'] === 'FAQPage')?.mainEntity || [];

  const bodyHtml = `
  <section style="margin-bottom:32px;">
    <h2>Website Development, Software Engineering, AI &amp; Cloud Services</h2>
    <p>SkyWeb IT Solutions Pvt. Ltd. (SkyWeb, also known as Sky Web) designs and engineers custom business websites, responsive web applications, e-commerce platforms, enterprise software, autonomous AI workflows, and resilient cloud infrastructure across India, UAE, and South Africa.</p>
    <ul>
      ${siteData.provisions
        .map(
          (item) => `
      <li>
        <h3><a href="${escapeHtml(item.href || '/services')}">${escapeHtml(item.title)}</a></h3>
        <p>${escapeHtml(item.desc)}${Array.isArray(item.highlights) && item.highlights.length ? ` — ${escapeHtml(item.highlights.join(', '))}` : ''}</p>
      </li>`
        )
        .join('')}
    </ul>
  </section>

  <section style="margin-bottom:32px;">
    <h2>Technology Solutions</h2>
    <ul>
      ${siteData.solutions
        .map(
          (sol) => `
      <li>
        <h3><a href="/solutions#${escapeHtml(sol.id)}">${escapeHtml(sol.title)}</a></h3>
        <p>${escapeHtml(sol.desc)} ${escapeHtml(sol.details || '')}</p>
      </li>`
        )
        .join('')}
    </ul>
  </section>

  <section style="margin-bottom:32px;">
    <h2>Delivered Websites, Digital Platforms &amp; Client Work</h2>
    <ul>
      ${siteData.projects
        .map(
          (proj) => `
      <li>
        <h3><a href="/work">${escapeHtml(proj.title)}</a> (${escapeHtml(proj.badge || proj.category || 'Platform')})</h3>
        <p>${escapeHtml(proj.fullDesc || proj.desc)}</p>
      </li>`
        )
        .join('')}
    </ul>
  </section>

  <section style="margin-bottom:32px;">
    <h2>Latest Engineering Insights &amp; Press</h2>
    <ul>
      ${siteData.insights
        .slice(0, 8)
        .map(
          (article) => `
      <li>
        <a href="/insights/${escapeHtml(article.slug)}">${escapeHtml(article.title)}</a>
        ${article.description ? ` — ${escapeHtml(article.description)}` : ''}
      </li>`
        )
        .join('')}
    </ul>
  </section>

  <section style="margin-bottom:32px;">
    <h2>Executive Leadership</h2>
    <ul>
      ${leaders
        .map(
          (leader) => `
      <li><a href="${escapeHtml(getLeaderCanonicalPath(leader))}">${escapeHtml(leader.name)}</a> — ${escapeHtml(leader.role)}</li>`
        )
        .join('')}
    </ul>
  </section>

  <section style="margin-bottom:32px;">
    <h2>Global Engineering Hubs &amp; Contact</h2>
    <ul>
      ${siteData.locations
        .map(
          (loc) => `
      <li><strong>${escapeHtml(loc.label)}</strong>: ${escapeHtml((loc.addressLines || []).join(' '))} | Email: <a href="mailto:${escapeHtml(loc.email)}">${escapeHtml(loc.email)}</a> | Phone: ${escapeHtml(loc.phone)}</li>`
        )
        .join('')}
    </ul>
  </section>

  ${faqs.length ? `
  <section>
    <h2>Frequently Asked Questions</h2>
    <dl>
      ${faqs
        .map(
          (q) => `<dt><strong>${escapeHtml(q.name)}</strong></dt><dd>${escapeHtml(q.acceptedAnswer?.text || '')}</dd>`
        )
        .join('')}
    </dl>
  </section>` : ''}`;

  return renderShell({
    breadcrumbs: [],
    title: 'SkyWeb IT Solutions — Custom Websites, Enterprise Software, AI & Cloud Engineering',
    subtitle: 'Technology that drives business growth. We build custom websites, scalable web platforms, AI solutions, and cloud systems for businesses worldwide.',
    bodyHtml,
  });
}

function renderLeaderPrerenderHtml(leader, allLeaders) {
  const canonicalUrl = getLeaderCanonicalUrl(leader, SITE_URL);
  const altNames = getLeaderAlternateNames(leader);
  const focusItems =
    Array.isArray(leader.focusAreas) && leader.focusAreas.length
      ? leader.focusAreas
      : (Array.isArray(leader.focus) ? leader.focus : []);
  const faqs = getLeaderFaqs(leader);
  const otherLeaders = allLeaders.filter((l) => resolveLeaderId(l.id) !== resolveLeaderId(leader.id));

  return `
<main class="seo-prerender-shell" style="max-width:1120px;margin:0 auto;padding:48px 24px;font-family:'DM Sans',system-ui,sans-serif;color:#0f172a;background:#f6f4ee;">
  <nav aria-label="Breadcrumb" style="font-size:12px;margin-bottom:16px;">
    <a href="/">Home</a> &rsaquo;
    <a href="/about">About Us</a> &rsaquo;
    <a href="/about/leadership">Executive Leadership</a> &rsaquo;
    <span>${escapeHtml(leader.name)}</span>
  </nav>
  <article itemscope itemtype="https://schema.org/Person">
    <header style="margin-bottom:32px;">
      <h1 itemprop="name" style="font-size:36px;font-weight:800;color:#004AAD;margin:0 0 8px;">${escapeHtml(leader.name)}</h1>
      <p itemprop="jobTitle" style="font-size:18px;font-weight:700;margin:0 0 6px;">${escapeHtml(leader.role)}</p>
      <p style="font-size:14px;color:#475569;margin:0 0 6px;">
        <span itemprop="worksFor" itemscope itemtype="https://schema.org/Organization">
          <span itemprop="name">${escapeHtml(leader.company || 'SkyWeb IT Solutions Pvt. Ltd.')}</span>
        </span>
        ${leader.location ? ` &bull; <span itemprop="workLocation">${escapeHtml(leader.location)}</span>` : ''}
      </p>
      ${altNames.length ? `<p style="font-size:12px;color:#64748b;margin:4px 0 0;">Also searched as: ${escapeHtml(altNames.join(', '))}</p>` : ''}
    </header>

    <section style="margin-bottom:28px;">
      <img src="${escapeHtml(toAbsoluteUrl(leader.image, SITE_URL))}" alt="${escapeHtml(`${leader.name} — ${leader.role} at SkyWeb IT Solutions`)}" itemprop="image" width="360" height="444" style="max-width:320px;height:auto;border-radius:12px;" />
    </section>

    <section style="margin-bottom:28px;">
      <h2>${escapeHtml(leader.headline || `${leader.name} — ${leader.role}`)}</h2>
      <p itemprop="description">${escapeHtml(leader.summary || leader.bio || '')}</p>
      ${leader.quote ? `<blockquote>"${escapeHtml(leader.quote)}" — ${escapeHtml(leader.name)}</blockquote>` : ''}
    </section>

    ${Array.isArray(leader.keyMetrics) && leader.keyMetrics.length ? `
    <section style="margin-bottom:28px;">
      <h3>Executive Impact Metrics</h3>
      <ul>
        ${leader.keyMetrics.map((m) => `<li><strong>${escapeHtml(m.value)}</strong> — ${escapeHtml(m.label)}</li>`).join('')}
      </ul>
    </section>` : ''}

    ${focusItems.length ? `
    <section style="margin-bottom:28px;">
      <h3>Areas of Oversight &amp; Governance</h3>
      <ul>${focusItems.map((f) => `<li itemprop="knowsAbout">${escapeHtml(f)}</li>`).join('')}</ul>
    </section>` : ''}

    ${Array.isArray(leader.skills) && leader.skills.length ? `
    <section style="margin-bottom:28px;">
      <h3>Technical &amp; Operational Capabilities</h3>
      <ul>${leader.skills.map((s) => `<li itemprop="knowsAbout">${escapeHtml(s)}</li>`).join('')}</ul>
    </section>` : ''}

    ${Array.isArray(leader.experience) && leader.experience.length ? `
    <section style="margin-bottom:28px;">
      <h3>Career Trajectory &amp; Experience</h3>
      <ul>
        ${leader.experience.map((exp) => `
          <li>
            <strong>${escapeHtml(exp.role)}</strong> at <strong>${escapeHtml(exp.company)}</strong>
            (${escapeHtml(exp.period || '')}${exp.location ? `, ${escapeHtml(exp.location)}` : ''}):
            ${escapeHtml(exp.description || '')}
          </li>`).join('')}
      </ul>
    </section>` : ''}

    ${Array.isArray(leader.education) && leader.education.length ? `
    <section style="margin-bottom:28px;">
      <h3>Education</h3>
      <ul>
        ${leader.education.map((edu) => `
          <li itemprop="alumniOf">${escapeHtml(edu.degree)} — ${escapeHtml(edu.institution)} (${escapeHtml(edu.year || '')}) ${escapeHtml(edu.details || '')}</li>`).join('')}
      </ul>
    </section>` : ''}

    ${Array.isArray(leader.certifications) && leader.certifications.length ? `
    <section style="margin-bottom:28px;">
      <h3>Certifications</h3>
      <ul>
        ${leader.certifications.map((c) => `<li>${escapeHtml(c.name)} — ${escapeHtml(c.issuer || '')} (${escapeHtml(c.year || '')})</li>`).join('')}
      </ul>
    </section>` : ''}

    ${Array.isArray(leader.initiatives) && leader.initiatives.length ? `
    <section style="margin-bottom:28px;">
      <h3>Keynotes, Hackathons &amp; Ecosystem Impact</h3>
      <ul>${leader.initiatives.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
    </section>` : ''}

    ${faqs.length ? `
    <section style="margin-bottom:28px;">
      <h3>Frequently Asked Questions About ${escapeHtml(leader.name)}</h3>
      <dl>
        ${faqs.map((faq) => `<dt><strong>${escapeHtml(faq.question)}</strong></dt><dd>${escapeHtml(faq.answer)}</dd>`).join('')}
      </dl>
    </section>` : ''}

    <section style="margin-bottom:28px;">
      <h3>Connect with ${escapeHtml(leader.name)}</h3>
      <ul>
        <li>Official Profile: <a href="${escapeHtml(canonicalUrl)}" itemprop="url">${escapeHtml(canonicalUrl)}</a></li>
        ${isVerifiedSocialUrl(leader.linkedin) ? `<li>LinkedIn: <a href="${escapeHtml(leader.linkedin)}" itemprop="sameAs">${escapeHtml(leader.linkedin)}</a></li>` : ''}
        ${leader.email ? `<li>Email: <a href="mailto:${escapeHtml(leader.email)}" itemprop="email">${escapeHtml(leader.email)}</a></li>` : ''}
      </ul>
    </section>
  </article>

  ${otherLeaders.length ? `
  <aside>
    <h3>Other SkyWeb Executive Leadership Profiles</h3>
    <ul>
      ${otherLeaders.map((other) => `<li><a href="${escapeHtml(getLeaderCanonicalPath(other))}">${escapeHtml(other.name)} — ${escapeHtml(other.role)}</a></li>`).join('')}
    </ul>
  </aside>` : ''}
  ${renderPrerenderFooter()}
</main>`.trim();
}

function renderDirectoryPrerenderHtml(leaders, pageHeading = 'Executive Leadership & Board of Directors') {
  return `
<main class="seo-prerender-shell" style="max-width:1120px;margin:0 auto;padding:48px 24px;font-family:'DM Sans',system-ui,sans-serif;color:#0f172a;background:#f6f4ee;">
  ${renderNavLinks()}
  <nav aria-label="Breadcrumb" style="font-size:12px;margin-bottom:16px;">
    <a href="/">Home</a> &rsaquo;
    <a href="/about">About Us</a> &rsaquo;
    <span>Executive Leadership</span>
  </nav>
  <header style="margin-bottom:32px;">
    <h1 style="font-size:36px;font-weight:800;color:#004AAD;margin:0 0 8px;">${escapeHtml(pageHeading)}</h1>
    <p>Meet the founders, directors, and executive leadership team driving SkyWeb IT Solutions Pvt. Ltd. across Hyderabad, Dubai, and Cape Town.</p>
  </header>
  <section>
    <h2>Executive Leadership Directory</h2>
    <ul>
      ${leaders.map((leader) => {
        const profilePath = getLeaderCanonicalPath(leader);
        const focus = Array.isArray(leader.focusAreas) ? leader.focusAreas.slice(0, 4).join(', ') : '';
        return `
        <li style="margin-bottom:24px;">
          <h3><a href="${escapeHtml(profilePath)}">${escapeHtml(leader.name)}</a> — ${escapeHtml(leader.role)}</h3>
          <p>${escapeHtml(leader.company || 'SkyWeb IT Solutions Pvt. Ltd.')}${leader.location ? ` (${escapeHtml(leader.location)})` : ''}</p>
          <p>${escapeHtml(leader.summary || leader.bio || leader.headline || '')}</p>
          ${focus ? `<p><strong>Focus Areas:</strong> ${escapeHtml(focus)}</p>` : ''}
          <p><a href="${escapeHtml(profilePath)}">View ${escapeHtml(leader.name)} Full Executive Profile</a></p>
        </li>`;
      }).join('')}
    </ul>
  </section>
  ${renderPrerenderFooter()}
</main>`.trim();
}

function stripInjectedSeoTags(html) {
  let cleaned = html;
  cleaned = cleaned.replace(/<meta\s+name="(?:keywords|author|publisher|copyright|rating|distribution|robots|googlebot|bingbot|referrer|format-detection|application-name|mobile-web-app-capable|apple-mobile-web-app-capable|apple-mobile-web-app-title|apple-mobile-web-app-status-bar-style|msapplication-TileColor|geo\.region|geo\.placename|geo\.position|ICBM)"[^>]*\/?>\s*/gi, '');
  cleaned = cleaned.replace(/<meta\s+name="theme-color"[^>]*media="[^"]*"[^>]*\/?>\s*/gi, '');
  cleaned = cleaned.replace(/<link\s+rel="canonical"[^>]*\/?>\s*/gi, '');
  cleaned = cleaned.replace(/<link\s+rel="alternate"\s+hreflang="[^"]*"[^>]*\/?>\s*/gi, '');
  cleaned = cleaned.replace(/<link\s+rel="alternate"\s+type="(?:application\/rss\+xml|text\/markdown|text\/plain)"[^>]*\/?>\s*/gi, '');
  cleaned = cleaned.replace(/<meta\s+property="og:(?:locale|locale:alternate|url|image:secure_url|image:type|image:width|image:height|image:alt)"[^>]*\/?>\s*/gi, '');
  cleaned = cleaned.replace(/<meta\s+name="twitter:(?:image:alt|url)"[^>]*\/?>\s*/gi, '');
  cleaned = cleaned.replace(/<meta\s+property="profile:(?:first_name|last_name|username)"[^>]*\/?>\s*/gi, '');
  cleaned = cleaned.replace(/<meta\s+property="article:(?:published_time|modified_time|author|section|tag)"[^>]*\/?>\s*/gi, '');
  cleaned = cleaned.replace(/<script\s+type="application\/ld\+json"[^>]*data-rh="true"[^>]*>[\s\S]*?<\/script>\s*/gi, '');
  cleaned = cleaned.replace(/<div id="root">[\s\S]*<\/div>(\s*<\/body>)/i, () => '<div id="root"></div></body>');
  return cleaned;
}

function injectHeadAndRoot(baseHtml, {
  title,
  description,
  keywords,
  author = SITE_LEGAL_NAME,
  canonicalUrl,
  ogType = 'website',
  pageType = 'WebPage',
  ogImage = DEFAULT_OG_IMAGE,
  ogImageAlt = SITE_NAME,
  noindex = false,
  profileFirstName,
  profileLastName,
  profileUsername,
  publishedTime,
  modifiedTime,
  articleAuthor,
  articleSection,
  articleTags = [],
  schemas = [],
  rootHtml = '',
}) {
  let html = stripInjectedSeoTags(baseHtml);

  const resolvedTitle = clampTitle(title, 60);
  const resolvedDescription = clampDescription(description, 158);
  const robotsContent = noindex ? NOINDEX_FOLLOW_ROBOTS : INDEX_ROBOTS;
  const publishedIso = toIsoDate(publishedTime);
  const modifiedIso = toIsoDate(modifiedTime);
  const ogImageType = detectImageMimeType(ogImage);
  const ogImageDims = getLocalImageDimensions(ogImage);

  // IMPORTANT: always use replacer functions () => ... so "$$" / "$&" / "$'" in content never corrupt output!
  html = html.replace(/<title[^>]*>[\s\S]*?<\/title>/i, () => `<title data-rh="true">${escapeHtml(resolvedTitle)}</title>`);
  html = html.replace(/<meta\s+name="description"[^>]*\/?>/i, () => `<meta name="description" content="${escapeHtml(resolvedDescription)}" data-rh="true" />`);
  html = html.replace(/<meta\s+property="og:site_name"[^>]*\/?>/i, () => `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" data-rh="true" />`);
  html = html.replace(/<meta\s+property="og:title"[^>]*\/?>/i, () => `<meta property="og:title" content="${escapeHtml(resolvedTitle)}" data-rh="true" />`);
  html = html.replace(/<meta\s+property="og:description"[^>]*\/?>/i, () => `<meta property="og:description" content="${escapeHtml(resolvedDescription)}" data-rh="true" />`);
  html = html.replace(/<meta\s+property="og:image"[^>]*\/?>/i, () => `<meta property="og:image" content="${escapeHtml(ogImage)}" data-rh="true" />`);
  html = html.replace(/<meta\s+property="og:type"[^>]*\/?>/i, () => `<meta property="og:type" content="${escapeHtml(ogType)}" data-rh="true" />`);
  html = html.replace(/<meta\s+name="twitter:title"[^>]*\/?>/i, () => `<meta name="twitter:title" content="${escapeHtml(resolvedTitle)}" data-rh="true" />`);
  html = html.replace(/<meta\s+name="twitter:description"[^>]*\/?>/i, () => `<meta name="twitter:description" content="${escapeHtml(resolvedDescription)}" data-rh="true" />`);
  html = html.replace(/<meta\s+name="twitter:image"[^>]*\/?>/i, () => `<meta name="twitter:image" content="${escapeHtml(ogImage)}" data-rh="true" />`);

  const extraHeadTags = [
    `<meta name="keywords" content="${escapeHtml(keywords)}" data-rh="true" />`,
    `<meta name="author" content="${escapeHtml(author)}" data-rh="true" />`,
    `<meta name="publisher" content="${escapeHtml(SITE_LEGAL_NAME)}" data-rh="true" />`,
    `<meta name="copyright" content="${escapeHtml(SITE_LEGAL_NAME)}" data-rh="true" />`,
    `<meta name="rating" content="general" data-rh="true" />`,
    `<meta name="distribution" content="global" data-rh="true" />`,
    `<meta name="robots" content="${escapeHtml(robotsContent)}" data-rh="true" />`,
    `<meta name="googlebot" content="${escapeHtml(robotsContent)}" data-rh="true" />`,
    `<meta name="bingbot" content="${escapeHtml(robotsContent)}" data-rh="true" />`,
    `<meta name="referrer" content="strict-origin-when-cross-origin" data-rh="true" />`,
    `<meta name="format-detection" content="telephone=no, date=no, address=no, email=no" data-rh="true" />`,
    `<meta name="application-name" content="${escapeHtml(SITE_NAME)}" data-rh="true" />`,
    `<meta name="mobile-web-app-capable" content="yes" data-rh="true" />`,
    `<meta name="apple-mobile-web-app-capable" content="yes" data-rh="true" />`,
    `<meta name="apple-mobile-web-app-title" content="SkyWeb" data-rh="true" />`,
    `<meta name="apple-mobile-web-app-status-bar-style" content="default" data-rh="true" />`,
    `<meta name="msapplication-TileColor" content="#004AAD" data-rh="true" />`,
    `<meta name="theme-color" content="#004AAD" media="(prefers-color-scheme: light)" data-rh="true" />`,
    `<meta name="theme-color" content="#0A1628" media="(prefers-color-scheme: dark)" data-rh="true" />`,
    `<meta name="geo.region" content="${escapeHtml(DEFAULT_GEO.region)}" data-rh="true" />`,
    `<meta name="geo.placename" content="${escapeHtml(DEFAULT_GEO.placename)}" data-rh="true" />`,
    `<meta name="geo.position" content="${escapeHtml(DEFAULT_GEO.position)}" data-rh="true" />`,
    `<meta name="ICBM" content="${escapeHtml(DEFAULT_GEO.icbm)}" data-rh="true" />`,
  ];

  if (!noindex && canonicalUrl) {
    extraHeadTags.push(`<link rel="canonical" href="${escapeHtml(canonicalUrl)}" data-rh="true" />`);
    for (const code of HREFLANG_CODES) {
      extraHeadTags.push(`<link rel="alternate" hreflang="${escapeHtml(code)}" href="${escapeHtml(canonicalUrl)}" data-rh="true" />`);
    }
  }
  extraHeadTags.push(`<link rel="alternate" type="application/rss+xml" title="SkyWeb Insights &amp; News" href="${SITE_URL}/feed.xml" data-rh="true" />`);
  extraHeadTags.push(`<link rel="alternate" type="text/markdown" title="SkyWeb Markdown Summary" href="${SITE_URL}/index.md" data-rh="true" />`);
  extraHeadTags.push(`<link rel="alternate" type="text/plain" title="SkyWeb LLM Index" href="${SITE_URL}/llms.txt" data-rh="true" />`);

  extraHeadTags.push(`<meta property="og:locale" content="${escapeHtml(DEFAULT_LOCALE)}" data-rh="true" />`);
  for (const altLocale of ALTERNATE_LOCALES) {
    extraHeadTags.push(`<meta property="og:locale:alternate" content="${escapeHtml(altLocale)}" data-rh="true" />`);
  }
  if (canonicalUrl) {
    extraHeadTags.push(`<meta property="og:url" content="${escapeHtml(canonicalUrl)}" data-rh="true" />`);
  }
  if (/^https:\/\//i.test(ogImage)) {
    extraHeadTags.push(`<meta property="og:image:secure_url" content="${escapeHtml(ogImage)}" data-rh="true" />`);
  }
  extraHeadTags.push(`<meta property="og:image:type" content="${escapeHtml(ogImageType)}" data-rh="true" />`);
  if (ogImageDims?.width && ogImageDims?.height) {
    extraHeadTags.push(`<meta property="og:image:width" content="${escapeHtml(ogImageDims.width)}" data-rh="true" />`);
    extraHeadTags.push(`<meta property="og:image:height" content="${escapeHtml(ogImageDims.height)}" data-rh="true" />`);
  }
  extraHeadTags.push(`<meta property="og:image:alt" content="${escapeHtml(ogImageAlt)}" data-rh="true" />`);
  extraHeadTags.push(`<meta name="twitter:image:alt" content="${escapeHtml(ogImageAlt)}" data-rh="true" />`);
  if (canonicalUrl) {
    extraHeadTags.push(`<meta name="twitter:url" content="${escapeHtml(canonicalUrl)}" data-rh="true" />`);
  }

  if (ogType === 'profile') {
    if (profileFirstName) {
      extraHeadTags.push(`<meta property="profile:first_name" content="${escapeHtml(profileFirstName)}" data-rh="true" />`);
    }
    if (profileLastName) {
      extraHeadTags.push(`<meta property="profile:last_name" content="${escapeHtml(profileLastName)}" data-rh="true" />`);
    }
    if (profileUsername) {
      extraHeadTags.push(`<meta property="profile:username" content="${escapeHtml(profileUsername)}" data-rh="true" />`);
    }
  }

  if (ogType === 'article') {
    if (publishedIso) {
      extraHeadTags.push(`<meta property="article:published_time" content="${escapeHtml(publishedIso)}" data-rh="true" />`);
    }
    if (modifiedIso) {
      extraHeadTags.push(`<meta property="article:modified_time" content="${escapeHtml(modifiedIso)}" data-rh="true" />`);
    }
    if (articleAuthor) {
      extraHeadTags.push(`<meta property="article:author" content="${escapeHtml(articleAuthor)}" data-rh="true" />`);
    }
    if (articleSection) {
      extraHeadTags.push(`<meta property="article:section" content="${escapeHtml(articleSection)}" data-rh="true" />`);
    }
    for (const tag of (Array.isArray(articleTags) ? articleTags : []).filter(Boolean)) {
      extraHeadTags.push(`<meta property="article:tag" content="${escapeHtml(tag)}" data-rh="true" />`);
    }
  }

  const finalSchemas = [...schemas.filter(Boolean)];
  const hasPageSchema = finalSchemas.some((s) =>
    /WebPage|AboutPage|ContactPage|CollectionPage|ProfilePage|FAQPage/i.test(String(s?.['@type'] || ''))
  );
  if (!noindex && canonicalUrl && !hasPageSchema) {
    finalSchemas.unshift(
      buildWebPageSchema({
        url: canonicalUrl,
        title: resolvedTitle,
        description: resolvedDescription,
        image: ogImage,
        datePublished: publishedIso,
        dateModified: modifiedIso,
        pageType,
        origin: SITE_URL,
      })
    );
  }

  for (const schema of finalSchemas) {
    extraHeadTags.push(`<script type="application/ld+json" data-rh="true">${safeJsonLd(schema)}</script>`);
  }

  html = html.replace('</head>', () => `${extraHeadTags.join('\n')}\n</head>`);

  if (rootHtml) {
    html = html.replace('<div id="root"></div>', () => `<div id="root">${rootHtml}</div>`);
  }

  return html;
}

function writeRouteHtml(routePath, htmlContent) {
  const cleaned = routePath.replace(/^\/+|\/+$/g, '');
  if (!cleaned) {
    fs.writeFileSync(path.join(BUILD_DIR, 'index.html'), htmlContent, 'utf8');
    return;
  }

  const dirFile = path.join(BUILD_DIR, cleaned, 'index.html');
  const flatFile = path.join(BUILD_DIR, `${cleaned}.html`);

  fs.mkdirSync(path.dirname(dirFile), { recursive: true });
  fs.writeFileSync(dirFile, htmlContent, 'utf8');

  fs.mkdirSync(path.dirname(flatFile), { recursive: true });
  fs.writeFileSync(flatFile, htmlContent, 'utf8');
}

const SKIP_SUBPAGE_SITEMAP_KEYS = new Set([
  'about/leadership',
  'capabilities/nano',
]);

function generateSitemapXml(leaders, siteData) {
  const today = new Date().toISOString().split('T')[0];

  const coreRoutes = [
    { path: '/', changefreq: 'weekly', priority: '1.0' },
    { path: '/services', changefreq: 'weekly', priority: '0.95' },
    { path: '/capabilities', changefreq: 'weekly', priority: '0.9' },
    { path: '/solutions', changefreq: 'weekly', priority: '0.9' },
    { path: '/work', changefreq: 'weekly', priority: '0.85' },
    { path: '/about', changefreq: 'weekly', priority: '0.9' },
    { path: '/about/leadership', changefreq: 'weekly', priority: '0.9' },
    { path: '/industries', changefreq: 'weekly', priority: '0.8' },
    { path: '/insights', changefreq: 'weekly', priority: '0.8' },
    { path: '/careers', changefreq: 'weekly', priority: '0.8' },
    { path: '/contact', changefreq: 'monthly', priority: '0.85' },
    { path: '/process', changefreq: 'monthly', priority: '0.7' },
    { path: '/tech-stack', changefreq: 'monthly', priority: '0.7' },
  ];

  const seenUrls = new Set();
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
  ];

  for (const r of coreRoutes) {
    const loc = toAbsoluteUrl(r.path, SITE_URL);
    if (seenUrls.has(loc)) continue;
    seenUrls.add(loc);
    lines.push(
      `  <url><loc>${escapeXml(loc)}</loc><lastmod>${today}</lastmod><changefreq>${r.changefreq}</changefreq><priority>${r.priority}</priority></url>`
    );
  }

  for (const leader of leaders) {
    const loc = getLeaderCanonicalUrl(leader, SITE_URL);
    if (seenUrls.has(loc)) continue;
    seenUrls.add(loc);
    const imgLoc = toAbsoluteUrl(leader.image, SITE_URL);
    const imgTitle = `${leader.name} — ${leader.role}`;
    const imgCaption = `${leader.name}, ${leader.role} at ${leader.company || 'SkyWeb IT Solutions Pvt. Ltd.'}`;
    lines.push(
      `  <url>\n` +
      `    <loc>${escapeXml(loc)}</loc>\n` +
      `    <lastmod>${today}</lastmod>\n` +
      `    <changefreq>weekly</changefreq>\n` +
      `    <priority>0.85</priority>\n` +
      `    <image:image>\n` +
      `      <image:loc>${escapeXml(imgLoc)}</image:loc>\n` +
      `      <image:title>${escapeXml(imgTitle)}</image:title>\n` +
      `      <image:caption>${escapeXml(imgCaption)}</image:caption>\n` +
      `    </image:image>\n` +
      `  </url>`
    );
  }

  for (const article of siteData.insights) {
    if (!article?.slug) continue;
    const loc = toAbsoluteUrl(`/insights/${article.slug}`, SITE_URL);
    if (seenUrls.has(loc)) continue;
    seenUrls.add(loc);
    lines.push(
      `  <url><loc>${escapeXml(loc)}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.75</priority></url>`
    );
  }

  for (const key of Object.keys(siteData.subpages)) {
    if (SKIP_SUBPAGE_SITEMAP_KEYS.has(key)) continue;
    const loc = toAbsoluteUrl(`/${key}`, SITE_URL);
    if (seenUrls.has(loc)) continue;
    seenUrls.add(loc);
    const priority = key.startsWith('capabilities/') ? '0.8' : '0.7';
    lines.push(
      `  <url><loc>${escapeXml(loc)}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>${priority}</priority></url>`
    );
  }

  lines.push('</urlset>');
  return `${lines.join('\n')}\n`;
}

function generateRssFeed(siteData) {
  const buildDate = new Date().toUTCString();
  const items = siteData.insights
    .filter((a) => a && a.slug && a.title)
    .map((article) => {
      const link = toAbsoluteUrl(`/insights/${article.slug}`, SITE_URL);
      const iso = toIsoDate(article.date || article.publishedDate);
      const pubDate = iso ? new Date(`${iso}T00:00:00Z`).toUTCString() : buildDate;
      const desc = clampDescription(article.metaDescription || article.description || article.subtitle || '', 260);
      return `    <item>
      <title>${escapeXml(article.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(desc)}</description>
      <category>${escapeXml(article.category || 'Engineering')}</category>
      <pubDate>${escapeXml(pubDate)}</pubDate>
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>SkyWeb — Insights &amp; News</title>
    <link>${SITE_URL}/insights</link>
    <description>Engineering perspectives, AI transformation articles, and press coverage from SkyWeb IT Solutions Pvt. Ltd.</description>
    <language>en</language>
    <lastBuildDate>${escapeXml(buildDate)}</lastBuildDate>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
    <image>
      <url>${SITE_URL}/logo512.png</url>
      <title>SkyWeb</title>
      <link>${SITE_URL}/</link>
    </image>
${items}
  </channel>
</rss>
`;
}

function generateHomeMarkdown(siteData, leaders) {
  const servicesList = siteData.provisions
    .map((p) => `- [${p.title}](${toAbsoluteUrl(p.href || '/services', SITE_URL)}): ${p.desc}`)
    .join('\n');
  const solutionsList = siteData.solutions
    .map((s) => `- **${s.title}**: ${s.desc}`)
    .join('\n');
  const projectsList = siteData.projects
    .map((p) => `- **${p.title}** (${p.badge || p.category || 'Platform'}): ${p.desc}`)
    .join('\n');
  const leadersList = leaders
    .map((l) => `- [${l.name}](${getLeaderCanonicalUrl(l, SITE_URL)}) — ${l.role}`)
    .join('\n');
  const locationsList = siteData.locations
    .map((loc) => `- **${loc.label}**: ${(loc.addressLines || []).join(' ')} | ${loc.email} | ${loc.phone}`)
    .join('\n');

  return `# SkyWeb — Website, Software, AI & Cloud Engineering

> SkyWeb IT Solutions Pvt. Ltd. (SkyWeb / Sky Web) builds custom websites, scalable web applications, enterprise software, autonomous AI systems, and cloud infrastructure across India, UAE, and South Africa.

- Also searched as: SkyWeb, Sky Web, SkyWeb IT Solutions, Sky Web IT Solutions, skywebitsolutions.com
- Official Website: ${SITE_URL}/
- Email: offical@skywebitsolutions.com
- Phone: +91-9121428210
- Sitemap: ${SITE_URL}/sitemap.xml
- RSS Feed: ${SITE_URL}/feed.xml
- LLM Full Context: ${SITE_URL}/llms-full.txt

## Services
${servicesList}

## Solutions
${solutionsList}

## Selected Work
${projectsList}

## Executive Leadership
${leadersList}

## Global Engineering Hubs
${locationsList}
`;
}

function generateLlmsFullTxt(siteData, leaders) {
  const homeMd = generateHomeMarkdown(siteData, leaders);
  const insightsMd = siteData.insights
    .filter((a) => a && a.slug)
    .map((a) => `### ${a.title}\n- URL: ${toAbsoluteUrl(`/insights/${a.slug}`, SITE_URL)}\n- Category: ${a.category || 'Engineering'}\n- Date: ${toIsoDate(a.date || a.publishedDate) || ''}\n- Summary: ${a.metaDescription || a.description || a.subtitle || ''}`)
    .join('\n\n');
  const leadersMd = leaders
    .map((l) => {
      const focus = Array.isArray(l.focusAreas) ? l.focusAreas.join(', ') : '';
      return `### ${l.name} — ${l.role}\n- Profile URL: ${getLeaderCanonicalUrl(l, SITE_URL)}\n- Location: ${l.location || ''}\n- Focus: ${focus}\n- Summary: ${l.summary || l.bio || l.headline || ''}`;
    })
    .join('\n\n');
  const faqs = buildWebsiteServiceSchemas(SITE_URL).find((s) => s['@type'] === 'FAQPage')?.mainEntity || [];
  const faqsMd = faqs
    .map((f) => `### ${f.name}\n${f.acceptedAnswer?.text || ''}`)
    .join('\n\n');

  return `${homeMd}
## Insights & Press
${insightsMd}

## Detailed Executive Leadership Directory
${leadersMd}

## Frequently Asked Questions
${faqsMd}
`;
}

async function run() {
  const leaders = await loadLeadersData();
  const siteData = loadSiteData();
  console.log(`[SEO] Loaded ${leaders.length} executive leadership profiles and ${siteData.insights.length} insight articles.`);

  const sitemapXml = generateSitemapXml(leaders, siteData);
  const rssFeedXml = generateRssFeed(siteData);
  const homeMarkdown = generateHomeMarkdown(siteData, leaders);
  const llmsFullTxt = generateLlmsFullTxt(siteData, leaders);

  fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
  fs.writeFileSync(path.join(PUBLIC_DIR, 'feed.xml'), rssFeedXml, 'utf8');
  fs.writeFileSync(path.join(PUBLIC_DIR, 'index.md'), homeMarkdown, 'utf8');
  fs.writeFileSync(path.join(PUBLIC_DIR, 'llms-full.txt'), llmsFullTxt, 'utf8');
  console.log('[SEO] Updated public/sitemap.xml, feed.xml, index.md, and llms-full.txt.');

  const buildIndexPath = path.join(BUILD_DIR, 'index.html');
  if (!fs.existsSync(buildIndexPath)) {
    console.log('[SEO] No build/index.html found; skipping static HTML prerender (run after npm run build).');
    return;
  }

  fs.writeFileSync(path.join(BUILD_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
  fs.writeFileSync(path.join(BUILD_DIR, 'feed.xml'), rssFeedXml, 'utf8');
  fs.writeFileSync(path.join(BUILD_DIR, 'index.md'), homeMarkdown, 'utf8');
  fs.writeFileSync(path.join(BUILD_DIR, 'llms-full.txt'), llmsFullTxt, 'utf8');
  const baseHtml = stripInjectedSeoTags(fs.readFileSync(buildIndexPath, 'utf8'));
  const orgSchema = buildOrganizationSchema(leaders, SITE_URL);
  const directorySchema = buildLeadershipDirectorySchema(leaders, SITE_URL);
  const websiteServiceSchemas = buildWebsiteServiceSchemas(SITE_URL);
  const allNames = leaders.map((l) => l.name).join(', ');

  // 1. Pre-render Homepage (/) into build/index.html
  const homeHtml = injectHeadAndRoot(baseHtml, {
    title: 'SkyWeb — Website, Software, AI & Cloud Engineering',
    description:
      'SkyWeb builds custom websites, scalable web apps, enterprise software, AI systems, and cloud infrastructure across India, UAE, and South Africa.',
    keywords: `SkyWeb, Sky Web, SkyWeb IT Solutions, Sky Web IT Solutions, SkyWeb Website, Sky Web Website, skywebitsolutions.com, Website Development Company, Custom Website Design, Business Website Development, Web Application Development, Enterprise Software Engineering, Agentic AI Solutions, Cloud Infrastructure, Hyderabad Software & Website Company`,
    canonicalUrl: `${SITE_URL}/`,
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'SkyWeb — Website, Software, AI & Cloud Engineering',
    schemas: [orgSchema, ...websiteServiceSchemas],
    rootHtml: renderHomePrerenderHtml(siteData, leaders),
  });
  writeRouteHtml('', homeHtml);

  // 2. Pre-render Core Website Routes
  const corePageConfigs = [
    {
      route: 'services',
      title: 'Web, Software, AI & Cloud Services | SkyWeb',
      description: 'Custom websites, web apps, enterprise software, AI integration, and scalable cloud infrastructure engineered to launch, operate, and grow.',
      keywords: 'Website Development Services, Custom Website Design, Web App Development, Enterprise Software Services, AI Integration, Cloud Infrastructure, SkyWeb IT Solutions',
      breadcrumbs: [{ name: 'Home', url: '/' }, { name: 'Services', url: '/services' }],
      heading: 'Services',
      subtitle: 'Custom websites, software systems, AI automation, and cloud infrastructure to build, operate, and scale.',
      bodyHtml: `<ul>${siteData.provisions
        .map((p) => `<li><h2><a href="${escapeHtml(p.href || '/capabilities')}">${escapeHtml(p.title)}</a></h2><p>${escapeHtml(p.desc)}</p></li>`)
        .join('')}</ul>`,
    },
    {
      route: 'capabilities',
      title: 'Engineering & AI Capabilities | SkyWeb',
      description: 'Explore SkyWeb capabilities: custom websites, software engineering, applied AI, cloud infrastructure, digital platforms, and UI/UX design.',
      keywords: 'Website Engineering, Web Development, Software Engineering, Applied AI, Cloud Infrastructure, Digital Platforms, Business Technology, SkyWeb Capabilities',
      breadcrumbs: [{ name: 'Home', url: '/' }, { name: 'Capabilities', url: '/capabilities' }],
      heading: 'Capabilities',
      subtitle: 'Websites, software, AI, cloud, and digital platforms — designed, built, and operated for real business outcomes.',
      bodyHtml: siteData.capabilityPillars
        .map(
          (pillar) => `
          <section style="margin-bottom:24px;">
            <h2><a href="${escapeHtml(pillar.href || `/capabilities/${pillar.slug}`)}">${escapeHtml(pillar.title)}</a></h2>
            <p>${escapeHtml(pillar.blurb || '')}</p>
            ${Array.isArray(pillar.services) ? `<ul>${pillar.services.map((s) => `<li><strong>${escapeHtml(s.title)}</strong>: ${escapeHtml(s.desc)}</li>`).join('')}</ul>` : ''}
          </section>`
        )
        .join(''),
    },
    {
      route: 'solutions',
      title: 'Business Technology Solutions | SkyWeb',
      description: 'End-to-end custom websites, web portals, enterprise software, AI, and cloud solutions built for operations, digital products, and growth.',
      keywords: 'Custom Website Solutions, Business Web Portals, E-Commerce Website Development, Enterprise Software Solutions, AI & Cloud Solutions, SkyWeb IT Solutions',
      breadcrumbs: [{ name: 'Home', url: '/' }, { name: 'Solutions', url: '/solutions' }],
      heading: 'Solutions',
      subtitle: 'End-to-end websites, software, and cloud technology for operations, products, and growth.',
      bodyHtml: `<ul>${siteData.solutions
        .map((s) => `<li><h2>${escapeHtml(s.title)}</h2><p>${escapeHtml(s.desc)} ${escapeHtml(s.details || '')}</p></li>`)
        .join('')}</ul>`,
    },
    {
      route: 'work',
      title: 'Our Work & Case Studies | SkyWeb',
      description: 'Explore custom websites, e-commerce platforms, AI systems, and enterprise software delivered by SkyWeb for clients across global markets.',
      keywords: 'SkyWeb Portfolio, Website Case Studies, E-Commerce Websites, Digital Platforms, Software Engineering Work, SkyWeb IT Solutions',
      breadcrumbs: [{ name: 'Home', url: '/' }, { name: 'Work', url: '/work' }],
      heading: 'Our Work',
      subtitle: 'Websites, digital products, platforms, and enterprise systems delivered for clients across global markets.',
      bodyHtml: `<ul>${siteData.projects
        .map((p) => `<li><h2>${escapeHtml(p.title)}</h2><p>${escapeHtml(p.fullDesc || p.desc)}</p></li>`)
        .join('')}</ul>`,
    },
    {
      route: 'industries',
      title: 'Industries We Serve | SkyWeb',
      description: 'Sector-ready websites, compliance-first software, and AI platforms built for banking, healthcare, retail, manufacturing, and telecom.',
      keywords: 'Enterprise Industries, FinTech Software, Healthcare Tech, Retail & E-Commerce Websites, Regulated Cloud Systems, SkyWeb IT Solutions',
      breadcrumbs: [{ name: 'Home', url: '/' }, { name: 'Industries', url: '/industries' }],
      heading: 'Industries',
      subtitle: 'Sector-ready websites and software platforms for regulated operations, customer experience, and scale.',
      bodyHtml: `<ul>${siteData.industrySectors
        .map((sec) => `<li><h2><a href="/industries/${escapeHtml(sec.slug)}">${escapeHtml(sec.title)}</a></h2><p>${escapeHtml(sec.desc || '')}</p></li>`)
        .join('')}</ul>`,
    },
    {
      route: 'insights',
      title: 'Insights, Articles & News | SkyWeb',
      description: 'Read engineering perspectives, AI transformation articles, digital strategy guides, and official press coverage from SkyWeb IT Solutions.',
      keywords: 'SkyWeb Insights, Engineering Blog, AI Transformation Papers, Tech News & Press, SkyWeb IT Solutions',
      breadcrumbs: [{ name: 'Home', url: '/' }, { name: 'Insights', url: '/insights' }],
      heading: 'Insights & News',
      subtitle: 'Engineering notes, press coverage, and practical perspectives from SkyWeb.',
      bodyHtml: `<ul>${siteData.insights
        .map((a) => `<li><h2><a href="/insights/${escapeHtml(a.slug)}">${escapeHtml(a.title)}</a></h2><p>${escapeHtml(a.description || a.subtitle || '')}</p></li>`)
        .join('')}</ul>`,
    },
    {
      route: 'process',
      title: 'Engineering Delivery Process | SkyWeb',
      description: "See SkyWeb's structured delivery process from technical discovery and architecture design to production deployment and ongoing SLA support.",
      keywords: 'Software Delivery Process, Website Development Process, Agile Engineering, DevOps Delivery, SLA Support, SkyWeb Process',
      breadcrumbs: [{ name: 'Home', url: '/' }, { name: 'Process', url: '/process' }],
      heading: 'How We Work',
      subtitle: 'A clear path from discovery to production — less rework, more predictable delivery.',
      bodyHtml: `<ol>${siteData.processSteps
        .map((step) => `<li><h2>${escapeHtml(step.title)}</h2><p>${escapeHtml(step.desc)} ${escapeHtml(step.details || '')}</p></li>`)
        .join('')}</ol>`,
    },
    {
      route: 'tech-stack',
      title: 'Technology Stack & Toolchains | SkyWeb',
      description: 'Explore the React, Node.js, Python, cloud infrastructure, databases, and AI toolchains SkyWeb uses to ship resilient enterprise platforms.',
      keywords: 'React, Next.js, Node.js, TypeScript, Python, AWS, MongoDB, PostgreSQL, Docker, Kubernetes, SkyWeb Tech Stack',
      breadcrumbs: [{ name: 'Home', url: '/' }, { name: 'Tech Stack', url: '/tech-stack' }],
      heading: 'Tech Stack',
      subtitle: 'Frameworks, cloud, databases, and AI toolchains we use to ship reliable websites and enterprise systems.',
      bodyHtml: `<ul>${siteData.techCategories
        .map((cat) => `<li><h2>${escapeHtml(cat.name || cat.title)}</h2><p>${escapeHtml(cat.desc || '')}</p></li>`)
        .join('')}</ul>`,
    },
    {
      route: 'careers',
      title: 'Careers — Join SkyWeb Engineering',
      description: 'Join SkyWeb to build high-ownership websites, enterprise software, AI systems, and cloud infrastructure with teams in Hyderabad and globally.',
      keywords: 'SkyWeb Careers, Software Engineer Jobs Hyderabad, Web Developer Jobs, AI Engineer Jobs, Full-Stack Developer Openings',
      breadcrumbs: [{ name: 'Home', url: '/' }, { name: 'Careers', url: '/careers' }],
      heading: 'Careers at SkyWeb',
      subtitle: 'Build real websites and enterprise systems with engineers who care about clarity, quality, and ownership.',
      bodyHtml: `<ul>${siteData.openRoles
        .map((role) => `<li><h2>${escapeHtml(role.title)}</h2><p>${escapeHtml(role.department || '')} ${escapeHtml(role.location || '')} — ${escapeHtml(role.summary || role.desc || '')}</p></li>`)
        .join('')}</ul>`,
    },
    {
      route: 'contact',
      title: 'Contact SkyWeb — Start a Project',
      description: 'Contact SkyWeb engineers in Hyderabad, Dubai, and Cape Town for custom websites, enterprise AI, cloud architecture, and software delivery.',
      keywords: 'Contact SkyWeb IT Solutions, Hire Web Developers India, Website Development Quote Hyderabad, Enterprise AI Consultation',
      breadcrumbs: [{ name: 'Home', url: '/' }, { name: 'Contact', url: '/contact' }],
      heading: 'Contact SkyWeb IT Solutions',
      subtitle: 'Tell us what website or software system you are building. An engineer will follow up with clear next steps.',
      extraSchemas: [{ '@context': 'https://schema.org', '@type': 'ContactPage', name: 'Contact SkyWeb IT Solutions', mainEntity: orgSchema }],
      bodyHtml: `<ul>${siteData.locations
        .map((loc) => `<li><h2>${escapeHtml(loc.label)}</h2><p>${escapeHtml((loc.addressLines || []).join(' '))}</p><p>Email: <a href="mailto:${escapeHtml(loc.email)}">${escapeHtml(loc.email)}</a> | Phone: ${escapeHtml(loc.phone)}</p></li>`)
        .join('')}</ul>`,
    },
  ];

  for (const cfg of corePageConfigs) {
    const canonicalUrl = toAbsoluteUrl(`/${cfg.route}`, SITE_URL);
    const html = injectHeadAndRoot(baseHtml, {
      title: cfg.title,
      description: cfg.description,
      keywords: cfg.keywords,
      canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      ogImageAlt: cfg.title,
      schemas: [orgSchema, makeBreadcrumbSchema(cfg.breadcrumbs), ...(cfg.extraSchemas || [])],
      rootHtml: renderShell({
        breadcrumbs: cfg.breadcrumbs,
        title: cfg.heading,
        subtitle: cfg.subtitle,
        bodyHtml: cfg.bodyHtml,
      }),
    });
    writeRouteHtml(cfg.route, html);
  }

  // 3. Pre-render Leadership Directory (/about/leadership and /leadership)
  const leadershipBreadcrumbs = [
    { name: 'Home', url: '/' },
    { name: 'About Us', url: '/about' },
    { name: 'Executive Leadership', url: '/about/leadership' },
  ];
  const leadershipHtml = injectHeadAndRoot(baseHtml, {
    title: 'Executive Leadership & Directors | SkyWeb',
    description: 'Meet the founders, directors, and engineering leaders at SkyWeb building websites, enterprise software, AI, and cloud platforms globally.',
    keywords: `SkyWeb Executive Leadership, SkyWeb Board of Directors, ${allNames}, SkyWeb IT Solutions`,
    canonicalUrl: `${SITE_URL}/about/leadership`,
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'SkyWeb Executive Leadership',
    schemas: [orgSchema, directorySchema, makeBreadcrumbSchema(leadershipBreadcrumbs)],
    rootHtml: renderDirectoryPrerenderHtml(leaders, 'Executive Leadership & Board of Directors'),
  });
  writeRouteHtml('about/leadership', leadershipHtml);
  writeRouteHtml('leadership', leadershipHtml);

  // 4. Pre-render /about
  const aboutHtml = injectHeadAndRoot(baseHtml, {
    title: 'About SkyWeb — Leadership & Global Engineering',
    description: "Meet SkyWeb's executive leadership and engineering teams across Hyderabad, Dubai, and Cape Town building websites, software, AI, and cloud platforms.",
    keywords: `About SkyWeb IT Solutions, SkyWeb Executive Leadership, ${allNames}, Hyderabad Software Company`,
    canonicalUrl: `${SITE_URL}/about`,
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'SkyWeb About & Leadership',
    schemas: [orgSchema, directorySchema, makeBreadcrumbSchema([{ name: 'Home', url: '/' }, { name: 'About Us', url: '/about' }])],
    rootHtml: renderDirectoryPrerenderHtml(leaders, 'About SkyWeb IT Solutions — Executive Leadership'),
  });
  writeRouteHtml('about', aboutHtml);

  // 5. Pre-render every individual Executive Leadership profile & alias route
  let profilePagesCount = 0;
  for (const leader of leaders) {
    const canonicalPath = getLeaderCanonicalPath(leader);
    const canonicalUrl = getLeaderCanonicalUrl(leader, SITE_URL);
    const { givenName, familyName } = splitLeaderName(leader.name);

    const breadcrumbsSchema = makeBreadcrumbSchema([
      { name: 'Home', url: '/' },
      { name: 'About Us', url: '/about' },
      { name: 'Leadership', url: '/about/leadership' },
      { name: leader.name, url: canonicalPath },
    ]);

    const profileHtml = injectHeadAndRoot(baseHtml, {
      title: getLeaderMetaTitle(leader),
      description: getLeaderMetaDescription(leader),
      keywords: getLeaderKeywords(leader),
      author: leader.name,
      canonicalUrl,
      ogType: 'profile',
      ogImage: toAbsoluteUrl(leader.image, SITE_URL),
      ogImageAlt: `${leader.name} — ${leader.role} at SkyWeb IT Solutions`,
      profileFirstName: givenName,
      profileLastName: familyName,
      profileUsername: leader.id,
      schemas: [orgSchema, ...buildLeaderSchemas(leader, SITE_URL), breadcrumbsSchema],
      rootHtml: renderLeaderPrerenderHtml(leader, leaders),
    });

    writeRouteHtml(canonicalPath, profileHtml);
    writeRouteHtml(`leadership/${leader.id}`, profileHtml);
    profilePagesCount += 2;

    for (const [aliasSlug, targetId] of Object.entries(LEADER_ALIAS_MAP)) {
      if (targetId === leader.id) {
        writeRouteHtml(`about/leadership/${aliasSlug}`, profileHtml);
        writeRouteHtml(`leadership/${aliasSlug}`, profileHtml);
        profilePagesCount += 2;
      }
    }
  }

  // 6. Pre-render Insights articles (/insights/:slug)
  let insightPagesCount = 0;
  for (const article of siteData.insights) {
    if (!article?.slug) continue;
    const route = `insights/${article.slug}`;
    const canonicalUrl = toAbsoluteUrl(`/${route}`, SITE_URL);
    const breadcrumbs = [
      { name: 'Home', url: '/' },
      { name: 'Insights', url: '/insights' },
      { name: article.title, url: `/${route}` },
    ];
    const publishedIso = toIsoDate(article.date || article.publishedDate);
    const modifiedIso = toIsoDate(article.modifiedDate || article.updatedAt || article.date || article.publishedDate);
    const articleSchema = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.seoTitle || article.title,
      description: article.metaDescription || article.description,
      image: toAbsoluteUrl(article.image, SITE_URL),
      mainEntityOfPage: canonicalUrl,
      ...(publishedIso ? { datePublished: publishedIso } : {}),
      ...(modifiedIso ? { dateModified: modifiedIso } : {}),
      author: { '@type': 'Person', name: article.author?.name || 'SkyWeb Editorial' },
      publisher: { '@type': 'Organization', name: 'SkyWeb IT Solutions Pvt. Ltd.' },
    };
    const html = injectHeadAndRoot(baseHtml, {
      title: article.seoTitle || `${article.title} | SkyWeb IT Solutions`,
      description: article.metaDescription || article.description || article.subtitle || '',
      keywords: `${article.category || 'Technology'}, ${article.title}, SkyWeb IT Solutions`,
      author: article.author?.name || 'SkyWeb IT Solutions Pvt. Ltd.',
      canonicalUrl,
      ogType: 'article',
      ogImage: toAbsoluteUrl(article.image, SITE_URL),
      ogImageAlt: article.imageAlt || article.title,
      publishedTime: publishedIso,
      modifiedTime: modifiedIso,
      articleAuthor: article.author?.name,
      articleSection: article.category,
      articleTags: Array.isArray(article.tags) && article.tags.length ? article.tags : (article.category ? [article.category] : []),
      schemas: [orgSchema, articleSchema, makeBreadcrumbSchema(breadcrumbs)],
      rootHtml: renderShell({
        breadcrumbs,
        title: article.title,
        subtitle: article.description || article.subtitle,
        bodyHtml: `<article><p>${escapeHtml(article.subtitle || '')}</p><p>${escapeHtml(article.description || '')}</p></article>`,
      }),
    });
    writeRouteHtml(route, html);
    insightPagesCount += 1;
  }

  // 7. Pre-render Subpages (/capabilities/:slug, /industries/:slug, /about/:slug, etc.)
  let subpagesCount = 0;
  for (const [key, pageData] of Object.entries(siteData.subpages)) {
    if (key === 'about/leadership' || !pageData) continue;
    const [category] = key.split('/');
    const categoryName = pageData.category || (category.charAt(0).toUpperCase() + category.slice(1));
    const categoryHref = pageData.categoryHref || `/${category}`;
    const canonicalUrl = toAbsoluteUrl(`/${key}`, SITE_URL);
    const title = pageData.seoTitle || `${pageData.title} | SkyWeb IT Solutions`;
    const description = pageData.metaDescription || pageData.description || pageData.subtitle || '';
    const breadcrumbs = [
      { name: 'Home', url: '/' },
      { name: categoryName, url: categoryHref },
      { name: pageData.badge || pageData.title || key, url: `/${key}` },
    ];
    const serviceSchema = category === 'capabilities'
      ? {
          '@context': 'https://schema.org',
          '@type': 'Service',
          name: pageData.title,
          description,
          url: canonicalUrl,
          provider: { '@type': 'Organization', name: 'SkyWeb IT Solutions Pvt. Ltd.' },
        }
      : null;

    const offeringsHtml = Array.isArray(pageData.offerings) && pageData.offerings.length
      ? `<ul>${pageData.offerings.map((o) => `<li><strong>${escapeHtml(o.title)}</strong>: ${escapeHtml(o.desc || '')}</li>`).join('')}</ul>`
      : '';
    const highlightsHtml = Array.isArray(pageData.highlights) && pageData.highlights.length
      ? `<ul>${pageData.highlights.map((h) => `<li>${escapeHtml(typeof h === 'string' ? h : h.title || h.label || '')}</li>`).join('')}</ul>`
      : '';

    const html = injectHeadAndRoot(baseHtml, {
      title,
      description,
      keywords: `${pageData.title}, ${categoryName}, Website & Software Engineering, SkyWeb IT Solutions`,
      canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      ogImageAlt: pageData.title,
      schemas: [orgSchema, serviceSchema, makeBreadcrumbSchema(breadcrumbs)],
      rootHtml: renderShell({
        breadcrumbs,
        title: pageData.title,
        subtitle: pageData.description || pageData.subtitle,
        bodyHtml: `${offeringsHtml}${highlightsHtml}`,
      }),
    });
    writeRouteHtml(key, html);
    subpagesCount += 1;
  }

  // 8. Pre-render 404.html (noindex, follow) for static hosts
  const notFoundHtml = injectHeadAndRoot(baseHtml, {
    title: 'Page Not Found | SkyWeb IT Solutions',
    description: 'The requested page could not be found. Browse SkyWeb IT Solutions services, capabilities, insights, and leadership directory.',
    keywords: 'SkyWeb IT Solutions, 404 Page Not Found',
    noindex: true,
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'SkyWeb',
    rootHtml: renderShell({
      breadcrumbs: [{ name: 'Home', url: '/' }, { name: 'Page Not Found' }],
      title: 'Page Not Found',
      subtitle: 'The page you requested does not exist or may have moved.',
      bodyHtml: '<p><a href="/">Return to SkyWeb IT Solutions Homepage</a> or explore <a href="/services">Services</a>, <a href="/capabilities">Capabilities</a>, and <a href="/contact">Contact</a>.</p>',
    }),
  });
  fs.writeFileSync(path.join(BUILD_DIR, '404.html'), notFoundHtml, 'utf8');

  console.log(
    `[SEO] Pre-rendered homepage, ${corePageConfigs.length} core pages, ${profilePagesCount} leader routes, ${insightPagesCount} insight articles, ${subpagesCount} subpages, and 404.html into build/.`
  );
}

run().catch((err) => {
  console.error('[SEO] Generation failed:', err);
  process.exit(1);
});
