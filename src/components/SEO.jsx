import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import leadersSeoData from '../data/leadersSeoData.json';
import { buildOrganizationSchema } from '../utils/leaderSeo';

const SITE_NAME = 'SkyWeb IT Solutions';
const DEFAULT_SITE_URL = 'https://skywebitsolutions.com';
const DEFAULT_TITLE = 'SkyWeb IT Solutions — Website Development, Software, AI & Cloud Engineering';
const DEFAULT_DESCRIPTION =
  'SkyWeb IT Solutions Pvt. Ltd. builds custom websites, scalable web applications, enterprise software, autonomous AI systems, and cloud infrastructure across India, UAE, and South Africa.';
const DEFAULT_KEYWORDS =
  'SkyWeb, SkyWeb IT Solutions, SkyWeb Website, skywebitsolutions.com, Website Development, Custom Website Design, Business Website Development, Web Application Development, Enterprise Software Development, Agentic AI Systems, Cloud Infrastructure, Digital Transformation, Hyderabad Software Company, Full-Stack Engineering';
const DEFAULT_IMAGE = '/logo512.png';

function getSiteOrigin() {
  if (typeof window !== 'undefined' && window.location?.origin) {
    const origin = window.location.origin;
    if (!origin.includes('localhost') && !origin.includes('127.0.0.1')) {
      return origin;
    }
  }
  return (process.env.REACT_APP_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');
}

export function toAbsoluteUrl(pathOrUrl, origin = getSiteOrigin()) {
  if (!pathOrUrl) return `${origin}${DEFAULT_IMAGE}`;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${origin}${normalizedPath}`;
}

export const ORGANIZATION_SCHEMA = buildOrganizationSchema(leadersSeoData, DEFAULT_SITE_URL);

export default function SEO({
  title,
  rawTitle = false,
  description,
  keywords,
  canonical,
  image,
  ogImageAlt,
  type = 'website',
  noindex = false,
  publishedTime,
  modifiedTime,
  author,
  profileFirstName,
  profileLastName,
  profileUsername,
  breadcrumbs,
  schema,
}) {
  const location = useLocation();
  const origin = getSiteOrigin();

  const resolvedTitle = title
    ? rawTitle || /skyweb/i.test(title)
      ? title
      : `${title} | ${SITE_NAME}`
    : DEFAULT_TITLE;

  const resolvedDescription = (description || DEFAULT_DESCRIPTION).trim();
  const resolvedKeywords = keywords || DEFAULT_KEYWORDS;
  const canonicalUrl = canonical
    ? toAbsoluteUrl(canonical, origin)
    : `${origin}${location.pathname === '/' ? '/' : location.pathname.replace(/\/+$/, '')}`;
  const resolvedImage = toAbsoluteUrl(image || DEFAULT_IMAGE, origin);
  const robotsContent = noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  const jsonLdList = [];

  if (Array.isArray(schema)) {
    jsonLdList.push(...schema.filter(Boolean));
  } else if (schema) {
    jsonLdList.push(schema);
  }

  if (Array.isArray(breadcrumbs) && breadcrumbs.length > 0) {
    jsonLdList.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.name,
        item: crumb.url ? toAbsoluteUrl(crumb.url, origin) : canonicalUrl,
      })),
    });
  }

  return (
    <Helmet>
      <html lang="en" />
      <title>{resolvedTitle}</title>
      <meta name="description" content={resolvedDescription} />
      <meta name="keywords" content={resolvedKeywords} />
      <meta name="robots" content={robotsContent} />
      <meta name="author" content={author || 'SkyWeb IT Solutions Pvt. Ltd.'} />
      <link rel="canonical" href={canonicalUrl} />

      {/* Open Graph */}
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="en_IN" />
      <meta property="og:type" content={type} />
      <meta property="og:title" content={resolvedTitle} />
      <meta property="og:description" content={resolvedDescription} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={resolvedImage} />
      {ogImageAlt && <meta property="og:image:alt" content={ogImageAlt} />}
      {type === 'profile' && profileFirstName && (
        <meta property="profile:first_name" content={profileFirstName} />
      )}
      {type === 'profile' && profileLastName && (
        <meta property="profile:last_name" content={profileLastName} />
      )}
      {type === 'profile' && profileUsername && (
        <meta property="profile:username" content={profileUsername} />
      )}
      {publishedTime && <meta property="article:published_time" content={publishedTime} />}
      {modifiedTime && <meta property="article:modified_time" content={modifiedTime} />}
      {author && type === 'article' && <meta property="article:author" content={author} />}

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={resolvedTitle} />
      <meta name="twitter:description" content={resolvedDescription} />
      <meta name="twitter:image" content={resolvedImage} />
      {ogImageAlt && <meta name="twitter:image:alt" content={ogImageAlt} />}

      {/* Structured Data (JSON-LD) */}
      {jsonLdList.map((item, idx) => (
        <script key={idx} type="application/ld+json">
          {JSON.stringify(item)}
        </script>
      ))}
    </Helmet>
  );
}
