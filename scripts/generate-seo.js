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
} = require('../src/utils/leaderSeo');

const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const BUILD_DIR = path.join(ROOT_DIR, 'build');
const LOCAL_SNAPSHOT_PATH = path.join(ROOT_DIR, 'src', 'data', 'leadersSeoData.json');
const BACKEND_LEADERS_PATH = path.resolve(ROOT_DIR, '../backend/data/allLeadersList.json');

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

function safeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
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
</main>`.trim();
}

function renderDirectoryPrerenderHtml(leaders, pageHeading = 'Executive Leadership & Board of Directors') {
  return `
<main class="seo-prerender-shell" style="max-width:1120px;margin:0 auto;padding:48px 24px;font-family:'DM Sans',system-ui,sans-serif;color:#0f172a;background:#f6f4ee;">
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
</main>`.trim();
}

function injectHeadAndRoot(baseHtml, {
  title,
  description,
  keywords,
  author = 'SkyWeb IT Solutions Pvt. Ltd.',
  canonicalUrl,
  ogType = 'website',
  ogImage = `${SITE_URL}/logo512.png`,
  ogImageAlt = 'SkyWeb IT Solutions',
  profileFirstName,
  profileLastName,
  profileUsername,
  schemas = [],
  rootHtml = '',
}) {
  let html = baseHtml;

  // Replace existing title and default data-rh meta tags cleanly
  html = html.replace(/<title[^>]*>[\s\S]*?<\/title>/i, `<title data-rh="true">${escapeHtml(title)}</title>`);
  html = html.replace(/<meta\s+name="description"[^>]*\/?>/i, `<meta name="description" content="${escapeHtml(description)}" data-rh="true" />`);
  html = html.replace(/<meta\s+property="og:title"[^>]*\/?>/i, `<meta property="og:title" content="${escapeHtml(title)}" data-rh="true" />`);
  html = html.replace(/<meta\s+property="og:description"[^>]*\/?>/i, `<meta property="og:description" content="${escapeHtml(description)}" data-rh="true" />`);
  html = html.replace(/<meta\s+property="og:image"[^>]*\/?>/i, `<meta property="og:image" content="${escapeHtml(ogImage)}" data-rh="true" />`);
  html = html.replace(/<meta\s+property="og:type"[^>]*\/?>/i, `<meta property="og:type" content="${escapeHtml(ogType)}" data-rh="true" />`);
  html = html.replace(/<meta\s+name="twitter:title"[^>]*\/?>/i, `<meta name="twitter:title" content="${escapeHtml(title)}" data-rh="true" />`);
  html = html.replace(/<meta\s+name="twitter:description"[^>]*\/?>/i, `<meta name="twitter:description" content="${escapeHtml(description)}" data-rh="true" />`);
  html = html.replace(/<meta\s+name="twitter:image"[^>]*\/?>/i, `<meta name="twitter:image" content="${escapeHtml(ogImage)}" data-rh="true" />`);

  const extraHeadTags = [
    `<meta name="keywords" content="${escapeHtml(keywords)}" data-rh="true" />`,
    `<meta name="author" content="${escapeHtml(author)}" data-rh="true" />`,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" data-rh="true" />`,
    `<meta property="og:locale" content="en_IN" data-rh="true" />`,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" data-rh="true" />`,
    `<meta property="og:image:alt" content="${escapeHtml(ogImageAlt)}" data-rh="true" />`,
    `<meta name="twitter:image:alt" content="${escapeHtml(ogImageAlt)}" data-rh="true" />`,
  ];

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

  for (const schema of schemas) {
    extraHeadTags.push(`<script type="application/ld+json" data-rh="true">${safeJsonLd(schema)}</script>`);
  }

  html = html.replace('</head>', `${extraHeadTags.join('\n')}\n</head>`);

  if (rootHtml) {
    html = html.replace('<div id="root"></div>', `<div id="root">${rootHtml}</div>`);
  }

  return html;
}

function writeRouteHtml(routePath, htmlContent) {
  const cleaned = routePath.replace(/^\/+|\/+$/g, '');
  if (!cleaned) return;

  // Write both /route/index.html and /route.html for cleanUrls + directory compatibility
  const dirFile = path.join(BUILD_DIR, cleaned, 'index.html');
  const flatFile = path.join(BUILD_DIR, `${cleaned}.html`);

  fs.mkdirSync(path.dirname(dirFile), { recursive: true });
  fs.writeFileSync(dirFile, htmlContent, 'utf8');

  fs.mkdirSync(path.dirname(flatFile), { recursive: true });
  fs.writeFileSync(flatFile, htmlContent, 'utf8');
}

function generateSitemapXml(leaders) {
  const today = new Date().toISOString().split('T')[0];

  const coreRoutes = [
    { path: '/', changefreq: 'weekly', priority: '1.0' },
    { path: '/about', changefreq: 'weekly', priority: '0.9' },
    { path: '/about/leadership', changefreq: 'weekly', priority: '0.9' },
    { path: '/capabilities', changefreq: 'weekly', priority: '0.9' },
    { path: '/industries', changefreq: 'weekly', priority: '0.8' },
    { path: '/insights', changefreq: 'weekly', priority: '0.8' },
    { path: '/careers', changefreq: 'weekly', priority: '0.8' },
    { path: '/contact', changefreq: 'monthly', priority: '0.8' },
    { path: '/services', changefreq: 'monthly', priority: '0.7' },
    { path: '/solutions', changefreq: 'monthly', priority: '0.7' },
    { path: '/process', changefreq: 'monthly', priority: '0.7' },
    { path: '/tech-stack', changefreq: 'monthly', priority: '0.7' },
    { path: '/work', changefreq: 'monthly', priority: '0.7' },
  ];

  const insightSlugs = [
    'software-engineering',
    'ai-machine-learning',
    'cloud-infrastructure',
    'digital-platforms',
    'business-technology',
    'technology-consulting',
    'codestars-2k26-national-hackathon-hyderabad',
    'audisankara-university-codesprint-2026-hackathon',
    'designathon-2026-hyderabad-uiux-hackathon-workshop',
    'swayamkrushi-website-launch-coral-jubilee-the-hindu',
  ];

  const capabilitySlugs = [
    'application-services',
    'artificial-intelligence',
    'cloud-infrastructure',
    'products-platforms',
    'business-technology',
    'experience-services',
    'agentic-development',
    'intelligent-automation',
    'cyber-security',
    'data-analytics',
  ];

  const industrySlugs = [
    'banking-financial',
    'healthcare-lifesciences',
    'retail-consumer',
    'manufacturing',
    'communications',
    'education',
    'insurance',
    'travel-logistics',
  ];

  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
  ];

  for (const r of coreRoutes) {
    lines.push(
      `  <url><loc>${escapeXml(toAbsoluteUrl(r.path, SITE_URL))}</loc><lastmod>${today}</lastmod><changefreq>${r.changefreq}</changefreq><priority>${r.priority}</priority></url>`
    );
  }

  for (const leader of leaders) {
    const loc = getLeaderCanonicalUrl(leader, SITE_URL);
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

  for (const slug of insightSlugs) {
    lines.push(
      `  <url><loc>${escapeXml(toAbsoluteUrl(`/insights/${slug}`, SITE_URL))}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>`
    );
  }

  for (const slug of capabilitySlugs) {
    lines.push(
      `  <url><loc>${escapeXml(toAbsoluteUrl(`/capabilities/${slug}`, SITE_URL))}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>`
    );
  }

  for (const slug of industrySlugs) {
    lines.push(
      `  <url><loc>${escapeXml(toAbsoluteUrl(`/industries/${slug}`, SITE_URL))}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>`
    );
  }

  lines.push('</urlset>');
  return `${lines.join('\n')}\n`;
}

async function run() {
  const leaders = await loadLeadersData();
  console.log(`[SEO] Loaded ${leaders.length} executive leadership profiles.`);

  const sitemapXml = generateSitemapXml(leaders);
  fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
  console.log('[SEO] Updated public/sitemap.xml with leader URLs and image metadata.');

  const buildIndexPath = path.join(BUILD_DIR, 'index.html');
  if (!fs.existsSync(buildIndexPath)) {
    console.log('[SEO] No build/index.html found; skipping static HTML prerender (run after npm run build).');
    return;
  }

  fs.writeFileSync(path.join(BUILD_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
  const baseHtml = fs.readFileSync(buildIndexPath, 'utf8');
  const orgSchema = buildOrganizationSchema(leaders, SITE_URL);
  const directorySchema = buildLeadershipDirectorySchema(leaders, SITE_URL);
  const allNames = leaders.map((l) => l.name).join(', ');

  // 1. Pre-render Leadership Directory (/about/leadership and /leadership)
  const leadershipBreadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'About Us', item: `${SITE_URL}/about` },
      { '@type': 'ListItem', position: 3, name: 'Executive Leadership', item: `${SITE_URL}/about/leadership` },
    ],
  };

  const leadershipHtml = injectHeadAndRoot(baseHtml, {
    title: 'Executive Leadership & Board of Directors | SkyWeb IT Solutions',
    description: 'Meet the founders, directors, and executive leadership team at SkyWeb IT Solutions Pvt. Ltd. Browse executive profiles, roles, credentials, and engineering governance.',
    keywords: `SkyWeb Executive Leadership, SkyWeb Board of Directors, ${allNames}, SkyWeb IT Solutions`,
    canonicalUrl: `${SITE_URL}/about/leadership`,
    ogType: 'website',
    ogImage: `${SITE_URL}/logo512.png`,
    ogImageAlt: 'SkyWeb IT Solutions Executive Leadership',
    schemas: [orgSchema, directorySchema, leadershipBreadcrumbs],
    rootHtml: renderDirectoryPrerenderHtml(leaders, 'Executive Leadership & Board of Directors'),
  });
  writeRouteHtml('about/leadership', leadershipHtml);
  writeRouteHtml('leadership', leadershipHtml);

  // 2. Pre-render /about
  const aboutHtml = injectHeadAndRoot(baseHtml, {
    title: 'About Us — Engineering, Leadership & Global Delivery | SkyWeb IT Solutions',
    description: "Meet SkyWeb IT Solutions' executive leadership and engineering teams across Hyderabad, Dubai, and Cape Town building enterprise software, AI, and cloud platforms.",
    keywords: `About SkyWeb IT Solutions, SkyWeb Executive Leadership, ${allNames}, Hyderabad Software Company`,
    canonicalUrl: `${SITE_URL}/about`,
    ogType: 'website',
    ogImage: `${SITE_URL}/logo512.png`,
    ogImageAlt: 'SkyWeb IT Solutions About & Leadership',
    schemas: [
      orgSchema,
      directorySchema,
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'About Us', item: `${SITE_URL}/about` },
        ],
      },
    ],
    rootHtml: renderDirectoryPrerenderHtml(leaders, 'About SkyWeb IT Solutions — Executive Leadership'),
  });
  writeRouteHtml('about', aboutHtml);

  // 3. Pre-render every individual Executive Leadership profile & alias route
  let profilePagesCount = 0;
  for (const leader of leaders) {
    const canonicalPath = getLeaderCanonicalPath(leader);
    const canonicalUrl = getLeaderCanonicalUrl(leader, SITE_URL);
    const { givenName, familyName } = splitLeaderName(leader.name);

    const breadcrumbsSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'About Us', item: `${SITE_URL}/about` },
        { '@type': 'ListItem', position: 3, name: 'Leadership', item: `${SITE_URL}/about/leadership` },
        { '@type': 'ListItem', position: 4, name: leader.name, item: canonicalUrl },
      ],
    };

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
      schemas: [...buildLeaderSchemas(leader, SITE_URL), breadcrumbsSchema],
      rootHtml: renderLeaderPrerenderHtml(leader, leaders),
    });

    // Primary canonical path (/about/leadership/:id) and /leadership/:id
    writeRouteHtml(canonicalPath, profileHtml);
    writeRouteHtml(`leadership/${leader.id}`, profileHtml);
    profilePagesCount += 2;

    // Alias slugs pointing to canonical URL
    for (const [aliasSlug, targetId] of Object.entries(LEADER_ALIAS_MAP)) {
      if (targetId === leader.id) {
        writeRouteHtml(`about/leadership/${aliasSlug}`, profileHtml);
        writeRouteHtml(`leadership/${aliasSlug}`, profileHtml);
        profilePagesCount += 2;
      }
    }
  }

  console.log(`[SEO] Pre-rendered ${profilePagesCount} leader profile routes + directory routes into build/.`);
}

run().catch((err) => {
  console.error('[SEO] Generation failed:', err);
  process.exit(1);
});
