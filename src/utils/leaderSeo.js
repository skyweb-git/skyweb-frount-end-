const SITE_URL = 'https://skywebitsolutions.com';

const LEADER_ALIAS_MAP = {
  'ian-chenjerai': 'ian-tapiwa-chenjerai',
  'mohammed-rabbani': 'mohammed-rabbani-pasha',
  'vikhyath-nimmalapudi': 'nimmalapudi-vikhyath',
  'uday-sangisetti': 'uday-kumar-sangisetti',
};

const GENERIC_SOCIAL_DOMAINS = new Set([
  'https://linkedin.com',
  'https://www.linkedin.com',
  'http://linkedin.com',
  'https://twitter.com',
  'https://www.twitter.com',
  'https://x.com',
  'https://www.x.com',
]);

function resolveLeaderId(rawId = '') {
  const normalized = String(rawId || '').trim().toLowerCase();
  return LEADER_ALIAS_MAP[normalized] || normalized;
}

function isVerifiedSocialUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const cleaned = url.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(cleaned)) return false;
  return !GENERIC_SOCIAL_DOMAINS.has(cleaned.toLowerCase());
}

function toAbsoluteUrl(pathOrUrl, origin = SITE_URL) {
  const base = (origin || SITE_URL).replace(/\/+$/, '');
  if (!pathOrUrl) return `${base}/logo512.png`;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${base}${normalizedPath}`;
}

function getLeaderCanonicalPath(leaderOrId) {
  const rawId = typeof leaderOrId === 'string' ? leaderOrId : leaderOrId?.id;
  const canonicalId = resolveLeaderId(rawId);
  return `/about/leadership/${canonicalId}`;
}

function getLeaderCanonicalUrl(leaderOrId, origin = SITE_URL) {
  return toAbsoluteUrl(getLeaderCanonicalPath(leaderOrId), origin);
}

function getLeaderAlternateNames(leader = {}) {
  const names = new Set();
  if (Array.isArray(leader.alternateNames)) {
    leader.alternateNames.forEach((n) => n && names.add(String(n).trim()));
  }
  const fullName = String(leader.name || '').trim();
  const parts = fullName.split(/\s+/).filter(Boolean);
  if (parts.length === 2) {
    names.add(`${parts[1]} ${parts[0]}`);
  } else if (parts.length === 3) {
    names.add(`${parts[0]} ${parts[2]}`);
    names.add(`${parts[0]} ${parts[1]}`);
    names.add(`${parts[2]} ${parts[0]}`);
  }
  if (fullName) {
    names.add(`${fullName} SkyWeb`);
    names.add(`${fullName} SkyWeb IT Solutions`);
  }
  names.delete(fullName);
  return Array.from(names);
}

function splitLeaderName(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return { givenName: parts[0] || '', familyName: '' };
  }
  return {
    givenName: parts.slice(0, -1).join(' '),
    familyName: parts[parts.length - 1],
  };
}

function truncateText(text = '', maxLen = 158) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const trimmed = (lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced)
    .replace(/[\s|,;:\-–—]+$/, '')
    .trim();
  return `${trimmed}…`;
}

function getShortLocation(location = '') {
  const parts = String(location || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length <= 1) return parts[0] || '';
  return `${parts[0]}, ${parts[parts.length - 1]}`;
}

function getLeaderMetaTitle(leader = {}) {
  const roleLabel = leader.badge && leader.badge !== leader.role
    ? leader.role
    : (leader.role || 'Leadership');
  const full = `${leader.name} — ${roleLabel} | SkyWeb IT Solutions`;
  if (full.length <= 60) return full;
  const shortBrand = `${leader.name} — ${roleLabel} | SkyWeb`;
  if (shortBrand.length <= 60) return shortBrand;
  const compactRole = String(roleLabel).split(/[&,]/)[0].trim();
  const compact = `${leader.name} — ${compactRole} | SkyWeb`;
  if (compact.length <= 60) return compact;
  return `${leader.name} | SkyWeb`;
}

function getLeaderMetaDescription(leader = {}) {
  const shortLoc = getShortLocation(leader.location);
  const lead = `${leader.name} is ${leader.role || 'an Executive Leader'} at SkyWeb IT Solutions${shortLoc ? ` (${shortLoc})` : ''}.`;
  const rawDetail = String(leader.summary || leader.bio || leader.headline || '')
    .replace(/\bPvt\.\s*Ltd\./gi, 'Pvt Ltd')
    .replace(/\s+/g, ' ')
    .trim();

  if (!rawDetail) return truncateText(lead, 160);

  const sentences = rawDetail.split(/(?<=[.!?])\s+/).filter(Boolean);
  const distinctSentence = sentences.find(
    (s) => !s.toLowerCase().startsWith(String(leader.name || '').toLowerCase())
  );
  let detail = distinctSentence || '';
  if (!detail && sentences[0]) {
    const commaIdx = sentences[0].indexOf(',');
    if (commaIdx > -1 && commaIdx < sentences[0].length - 10) {
      const clause = sentences[0].slice(commaIdx + 1).trim();
      detail = clause.charAt(0).toUpperCase() + clause.slice(1);
    }
  }
  const combined = detail ? `${lead} ${detail}` : lead;
  return truncateText(combined, 160);
}

function getLeaderKeywords(leader = {}) {
  const parts = [
    leader.name,
    ...getLeaderAlternateNames(leader),
    leader.role,
    leader.badge,
    leader.company || 'SkyWeb IT Solutions',
    'SkyWeb Executive Leadership',
    leader.location,
    ...(Array.isArray(leader.skills) ? leader.skills : []),
    ...(Array.isArray(leader.focusAreas) ? leader.focusAreas : []),
    ...(Array.isArray(leader.focus) ? leader.focus : []),
    ...(Array.isArray(leader.experience) ? leader.experience.map((e) => e.company) : []),
    ...(Array.isArray(leader.education) ? leader.education.map((e) => e.institution) : []),
  ];
  return Array.from(
    new Set(
      parts
        .map((v) => String(v || '').trim())
        .filter(Boolean)
    )
  ).join(', ');
}

function getLeaderFaqs(leader = {}) {
  if (!leader?.name) return [];
  const company = leader.company || 'SkyWeb IT Solutions Pvt. Ltd.';
  const skills = Array.isArray(leader.skills) ? leader.skills : [];
  const focus = Array.isArray(leader.focusAreas) && leader.focusAreas.length
    ? leader.focusAreas
    : (Array.isArray(leader.focus) ? leader.focus : []);
  const expertiseList = Array.from(new Set([...focus, ...skills])).slice(0, 6);
  const expCompanies = Array.isArray(leader.experience)
    ? leader.experience.map((e) => `${e.role} at ${e.company}`).slice(0, 4)
    : [];
  const eduList = Array.isArray(leader.education)
    ? leader.education.map((e) => `${e.degree} (${e.institution})`).slice(0, 3)
    : [];

  const faqs = [
    {
      question: `Who is ${leader.name}?`,
      answer:
        leader.summary ||
        leader.bio ||
        `${leader.name} is ${leader.role} at ${company}${leader.location ? `, based in ${leader.location}` : ''}.`,
    },
    {
      question: `What is ${leader.name}'s role and expertise at SkyWeb IT Solutions?`,
      answer: `${leader.name} serves as ${leader.badge || leader.role} at ${company}${
        expertiseList.length
          ? `, specializing in ${expertiseList.join(', ')}.`
          : '.'
      }`,
    },
  ];

  if (expCompanies.length || eduList.length) {
    const backgroundParts = [];
    if (expCompanies.length) {
      backgroundParts.push(`Career highlights include ${expCompanies.join('; ')}`);
    }
    if (eduList.length) {
      backgroundParts.push(`Academic background includes ${eduList.join('; ')}`);
    }
    faqs.push({
      question: `What is ${leader.name}'s professional background and education?`,
      answer: `${backgroundParts.join('. ')}.`,
    });
  }

  const contactBits = [];
  if (leader.email) contactBits.push(`email (${leader.email})`);
  if (isVerifiedSocialUrl(leader.linkedin)) contactBits.push('LinkedIn');
  faqs.push({
    question: `How can I connect with ${leader.name}?`,
    answer: `You can view ${leader.name}'s full executive profile on SkyWeb IT Solutions${
      contactBits.length ? `, reach out via ${contactBits.join(' or ')},` : ''
    } or schedule an executive consultation through our contact page.`,
  });

  return faqs;
}

function buildPersonEntity(leader = {}, origin = SITE_URL) {
  const canonicalUrl = getLeaderCanonicalUrl(leader, origin);
  const { givenName, familyName } = splitLeaderName(leader.name);
  const sameAs = [leader.linkedin, leader.twitter].filter(isVerifiedSocialUrl);
  const knowsAbout = Array.from(
    new Set([
      ...(Array.isArray(leader.focusAreas) ? leader.focusAreas : []),
      ...(Array.isArray(leader.focus) ? leader.focus : []),
      ...(Array.isArray(leader.skills) ? leader.skills : []),
    ])
  ).filter(Boolean);

  const entity = {
    '@type': 'Person',
    '@id': `${canonicalUrl}#person`,
    name: leader.name,
    givenName: givenName || undefined,
    familyName: familyName || undefined,
    alternateName: getLeaderAlternateNames(leader),
    jobTitle: leader.role,
    description: leader.summary || leader.bio || leader.headline,
    url: canonicalUrl,
    mainEntityOfPage: canonicalUrl,
    image: {
      '@type': 'ImageObject',
      url: toAbsoluteUrl(leader.image, origin),
      caption: `${leader.name} — ${leader.role} at SkyWeb IT Solutions`,
    },
    email: leader.email ? `mailto:${leader.email}` : undefined,
    sameAs: sameAs.length ? sameAs : undefined,
    worksFor: {
      '@type': 'Organization',
      '@id': `${toAbsoluteUrl('/', origin)}#organization`,
      name: leader.company || 'SkyWeb IT Solutions Pvt. Ltd.',
      url: toAbsoluteUrl('/', origin),
    },
  };

  if (leader.location) {
    entity.workLocation = {
      '@type': 'Place',
      name: leader.location,
    };
  }

  if (knowsAbout.length) {
    entity.knowsAbout = knowsAbout;
  }

  if (Array.isArray(leader.education) && leader.education.length) {
    entity.alumniOf = leader.education.map((edu) => ({
      '@type': 'EducationalOrganization',
      name: edu.institution,
    }));
  }

  if (Array.isArray(leader.certifications) && leader.certifications.length) {
    entity.hasCredential = leader.certifications.map((cert) => ({
      '@type': 'EducationalOccupationalCredential',
      name: cert.name,
      recognizedBy: cert.issuer
        ? {
            '@type': 'Organization',
            name: cert.issuer,
          }
        : undefined,
    }));
  }

  if (Array.isArray(leader.initiatives) && leader.initiatives.length) {
    entity.award = leader.initiatives;
  }

  return entity;
}

function buildLeaderSchemas(leader = {}, origin = SITE_URL) {
  const canonicalUrl = getLeaderCanonicalUrl(leader, origin);
  const personEntity = buildPersonEntity(leader, origin);
  const faqs = getLeaderFaqs(leader);

  const profilePageSchema = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': `${canonicalUrl}#profilepage`,
    url: canonicalUrl,
    name: getLeaderMetaTitle(leader),
    description: getLeaderMetaDescription(leader),
    inLanguage: 'en',
    mainEntity: personEntity,
  };

  const schemas = [profilePageSchema];

  if (faqs.length) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return schemas;
}

function buildLeadershipDirectorySchema(leaders = [], origin = SITE_URL) {
  const listUrl = toAbsoluteUrl('/about/leadership', origin);
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${listUrl}#collection`,
    url: listUrl,
    name: 'Executive Leadership & Board of Directors | SkyWeb IT Solutions',
    description:
      'Complete executive leadership directory of SkyWeb IT Solutions Pvt. Ltd., featuring founders, directors, and engineering leaders.',
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: leaders.length,
      itemListElement: leaders.map((leader, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: getLeaderCanonicalUrl(leader, origin),
        item: buildPersonEntity(leader, origin),
      })),
    },
  };
}

function buildOrganizationSchema(leaders = [], origin = SITE_URL) {
  const baseUrl = toAbsoluteUrl('/', origin).replace(/\/+$/, '');
  const founders = leaders
    .filter((l) => /founder/i.test(String(l.role || '') + ' ' + String(l.badge || '')))
    .map((l) => ({
      '@type': 'Person',
      '@id': `${getLeaderCanonicalUrl(l, origin)}#person`,
      name: l.name,
      jobTitle: l.role,
      url: getLeaderCanonicalUrl(l, origin),
    }));

  const employees = leaders.map((l) => ({
    '@type': 'Person',
    '@id': `${getLeaderCanonicalUrl(l, origin)}#person`,
    name: l.name,
    jobTitle: l.role,
    url: getLeaderCanonicalUrl(l, origin),
  }));

  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${baseUrl}/#organization`,
    name: 'SkyWeb IT Solutions Pvt. Ltd.',
    alternateName: [
      'SkyWeb',
      'Sky Web',
      'SkyWeb IT Solutions',
      'Sky Web IT Solutions',
      'SkyWeb Private Limited',
      'SkyWeb Website',
      'Sky Web Website',
      'skywebitsolutions.com',
    ],
    url: baseUrl,
    logo: `${baseUrl}/logo512.png`,
    email: 'offical@skywebitsolutions.com',
    telephone: '+91-9121428210',
    description:
      'SkyWeb IT Solutions Pvt. Ltd. engineers custom websites, web applications, scalable enterprise software, autonomous AI systems, and cloud infrastructure across India, UAE, and South Africa.',
    knowsAbout: [
      'Website Development',
      'Custom Website Design',
      'Web Application Development',
      'E-Commerce Websites',
      'Enterprise Software Engineering',
      'Agentic AI Systems',
      'Cloud Infrastructure',
      'Digital Platforms',
    ],
    areaServed: ['India', 'United Arab Emirates', 'South Africa', 'Global'],
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Cohort, HITEC City, Madhapur',
      addressLocality: 'Hyderabad',
      addressRegion: 'Telangana',
      postalCode: '500081',
      addressCountry: 'IN',
    },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: '+91-9121428210',
        email: 'offical@skywebitsolutions.com',
        contactType: 'sales',
        areaServed: ['IN', 'AE', 'ZA', 'US', 'GB'],
        availableLanguage: ['English'],
      },
    ],
    sameAs: ['https://www.linkedin.com/company/skyweb-it-solutions/'],
    ...(founders.length ? { founder: founders } : {}),
    ...(employees.length ? { employee: employees } : {}),
  };
}

function buildWebsiteServiceSchemas(origin = SITE_URL) {
  const baseUrl = toAbsoluteUrl('/', origin).replace(/\/+$/, '');

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${baseUrl}/#website`,
    name: 'SkyWeb',
    alternateName: [
      'Sky Web',
      'SkyWeb IT Solutions',
      'Sky Web IT Solutions',
      'SkyWeb IT Solutions Pvt. Ltd.',
      'SkyWeb Website',
      'Sky Web Website',
      'SkyWeb Private Limited',
      'skywebitsolutions.com',
    ],
    url: `${baseUrl}/`,
    publisher: {
      '@id': `${baseUrl}/#organization`,
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: `${baseUrl}/about/leadership?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  const professionalServiceSchema = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    '@id': `${baseUrl}/#service`,
    name: 'SkyWeb IT Solutions — Website, Software & AI Engineering',
    url: `${baseUrl}/`,
    image: `${baseUrl}/logo512.png`,
    telephone: '+91-9121428210',
    email: 'offical@skywebitsolutions.com',
    priceRange: '$$',
    description:
      'Custom website development, high-conversion business websites, e-commerce platforms, web applications, enterprise software, AI automation, and cloud engineering.',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Cohort, HITEC City, Madhapur',
      addressLocality: 'Hyderabad',
      addressRegion: 'Telangana',
      postalCode: '500081',
      addressCountry: 'IN',
    },
    areaServed: ['Hyderabad', 'India', 'Dubai', 'UAE', 'Cape Town', 'South Africa', 'Global'],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Website, Software, AI & Cloud Services',
      itemListElement: [
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'Custom Website Design & Web Development',
            description: 'Fast, SEO-ready business websites, corporate portals, and responsive web applications built with React and Next.js.',
            url: `${baseUrl}/capabilities/application-services`,
          },
        },
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'E-Commerce Websites & Digital Platforms',
            description: 'High-conversion online stores, multi-vendor marketplaces, and interactive web platforms.',
            url: `${baseUrl}/capabilities/products-platforms`,
          },
        },
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'Enterprise Software & API Engineering',
            description: 'Scalable custom software, microservices, and backend APIs engineered for growing businesses.',
            url: `${baseUrl}/services`,
          },
        },
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'Applied AI, Agentic Systems & Cloud Infrastructure',
            description: 'Autonomous AI workflows, LLM integration, and resilient AWS/GCP cloud architectures.',
            url: `${baseUrl}/capabilities/artificial-intelligence`,
          },
        },
      ],
    },
  };

  const homeFaqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'What does SkyWeb IT Solutions build?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'SkyWeb IT Solutions Pvt. Ltd. builds custom business websites, high-performance web applications, e-commerce websites, enterprise software platforms, applied AI and agentic automation systems, and scalable cloud infrastructure.',
        },
      },
      {
        '@type': 'Question',
        name: 'Does SkyWeb build custom websites and web applications for businesses?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. SkyWeb designs and engineers custom SEO-ready websites, corporate web portals, SaaS products, and full-stack web applications using modern React, Next.js, TypeScript, Node.js, and cloud-native stacks.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is SkyWeb the same as Sky Web IT Solutions?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. SkyWeb (also searched as Sky Web) is the official brand of SkyWeb IT Solutions Pvt. Ltd. at skywebitsolutions.com, specializing in custom websites, software, AI, and cloud engineering.',
        },
      },
      {
        '@type': 'Question',
        name: 'Where is SkyWeb IT Solutions located?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'SkyWeb IT Solutions is headquartered at HITEC City, Madhapur, Hyderabad, Telangana, India, with international delivery hubs serving UAE and Cape Town, South Africa.',
        },
      },
    ],
  };

  return [websiteSchema, professionalServiceSchema, homeFaqSchema];
}

function matchesLeaderSearch(leader = {}, query = '') {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return true;

  const tokens = q.split(/\s+/).filter(Boolean);
  const haystack = [
    leader.id,
    leader.name,
    ...getLeaderAlternateNames(leader),
    leader.role,
    leader.badge,
    leader.company,
    leader.location,
    leader.headline,
    leader.summary,
    leader.bio,
    ...(Array.isArray(leader.skills) ? leader.skills : []),
    ...(Array.isArray(leader.focusAreas) ? leader.focusAreas : []),
    ...(Array.isArray(leader.focus) ? leader.focus : []),
    ...(Array.isArray(leader.initiatives) ? leader.initiatives : []),
    ...(Array.isArray(leader.experience)
      ? leader.experience.flatMap((e) => [e.role, e.company, e.location, e.description])
      : []),
    ...(Array.isArray(leader.education)
      ? leader.education.flatMap((e) => [e.degree, e.institution, e.details])
      : []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return tokens.every((token) => haystack.includes(token));
}

function buildLeadershipTabsFromList(leaders = []) {
  const byId = new Map(leaders.map((l) => [resolveLeaderId(l.id), l]));
  const pick = (ids) => ids.map((id) => byId.get(id)).filter(Boolean);

  const allIds = leaders.map((l) => resolveLeaderId(l.id));
  const marketOrder = [
    'ian-tapiwa-chenjerai',
    'uday-kumar-sangisetti',
    'mohammed-rabbani-pasha',
    'arpan-varma',
    'tudigonda-vamshi',
    'nimmalapudi-vikhyath',
    'ch-kalyan',
    'muskaan-fathima',
  ];
  const functionalOrder = [
    'ch-kalyan',
    'muskaan-fathima',
    'tudigonda-vamshi',
    'nimmalapudi-vikhyath',
    'arpan-varma',
    'mohammed-rabbani-pasha',
    'uday-kumar-sangisetti',
    'ian-tapiwa-chenjerai',
  ];

  const appendRemaining = (ordered) => {
    const seen = new Set(ordered.map((l) => resolveLeaderId(l.id)));
    return [
      ...ordered,
      ...leaders.filter((l) => !seen.has(resolveLeaderId(l.id))),
    ];
  };

  return {
    board: [...leaders],
    executive: [...leaders],
    market: appendRemaining(pick(marketOrder.filter((id) => allIds.includes(id)))),
    functional: appendRemaining(pick(functionalOrder.filter((id) => allIds.includes(id)))),
  };
}

module.exports = {
  SITE_URL,
  LEADER_ALIAS_MAP,
  resolveLeaderId,
  isVerifiedSocialUrl,
  toAbsoluteUrl,
  getLeaderCanonicalPath,
  getLeaderCanonicalUrl,
  getLeaderAlternateNames,
  splitLeaderName,
  truncateText,
  getLeaderMetaTitle,
  getLeaderMetaDescription,
  getLeaderKeywords,
  getLeaderFaqs,
  buildPersonEntity,
  buildLeaderSchemas,
  buildLeadershipDirectorySchema,
  buildOrganizationSchema,
  buildWebsiteServiceSchemas,
  matchesLeaderSearch,
  buildLeadershipTabsFromList,
};
