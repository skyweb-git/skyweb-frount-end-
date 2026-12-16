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
  return `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

function getLeaderMetaTitle(leader = {}) {
  const roleLabel = leader.badge && leader.badge !== leader.role
    ? leader.role
    : (leader.role || 'Executive Leadership');
  return `${leader.name} — ${roleLabel} | SkyWeb IT Solutions`;
}

function getLeaderMetaDescription(leader = {}) {
  const company = leader.company || 'SkyWeb IT Solutions Pvt. Ltd.';
  const location = leader.location ? ` (${leader.location})` : '';
  const lead = `${leader.name} is ${leader.role || 'an Executive Leader'} at ${company}${location}.`;
  const detail = leader.headline || leader.bio || leader.summary || '';
  if (!detail) return truncateText(lead, 160);
  const combined = `${lead} ${detail}`;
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
    alternateName: ['SkyWeb', 'SkyWeb Private Limited'],
    url: baseUrl,
    logo: `${baseUrl}/logo512.png`,
    description:
      'SkyWeb IT Solutions Pvt. Ltd. engineers scalable software, autonomous AI systems, cloud infrastructure, and enterprise digital platforms across India, UAE, and South Africa.',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Hyderabad',
      addressRegion: 'Telangana',
      addressCountry: 'IN',
    },
    sameAs: ['https://www.linkedin.com/company/skyweb-it-solutions/'],
    ...(founders.length ? { founder: founders } : {}),
    ...(employees.length ? { employee: employees } : {}),
  };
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
  matchesLeaderSearch,
  buildLeadershipTabsFromList,
};
