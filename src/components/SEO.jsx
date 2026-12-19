import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import leadersSeoData from '../data/leadersSeoData.json';
import { buildOrganizationSchema } from '../utils/leaderSeo';
import {
  SITE_NAME,
  SITE_LEGAL_NAME,
  DEFAULT_SITE_URL,
  DEFAULT_LANG,
  DEFAULT_LOCALE,
  ALTERNATE_LOCALES,
  HREFLANG_CODES,
  DEFAULT_DESCRIPTION,
  DEFAULT_KEYWORDS,
  DEFAULT_IMAGE,
  DEFAULT_IMAGE_ALT,
  THEME_COLOR_LIGHT,
  THEME_COLOR_DARK,
  MS_TILE_COLOR,
  DEFAULT_GEO,
  getSiteOrigin,
  toAbsoluteUrl as baseToAbsoluteUrl,
  normalizeCanonicalUrl,
  detectImageMimeType,
  getKnownImageDimensions,
  toIsoDate,
  safeJsonLd,
  clampDescription,
  resolvePageTitle,
  getRobotsContent,
  buildWebPageSchema,
} from '../utils/seoConfig';

export function toAbsoluteUrl(pathOrUrl, origin = getSiteOrigin()) {
  return baseToAbsoluteUrl(pathOrUrl, origin);
}

export const ORGANIZATION_SCHEMA = buildOrganizationSchema(leadersSeoData, DEFAULT_SITE_URL);

export default function SEO({
  title,
  rawTitle = false,
  description,
  keywords,
  canonical,
  image,
  imageWidth,
  imageHeight,
  imageType,
  ogImageAlt,
  type = 'website',
  pageType = 'WebPage',
  lang = DEFAULT_LANG,
  locale = DEFAULT_LOCALE,
  noindex = false,
  nofollow = false,
  publishedTime,
  modifiedTime,
  author,
  articleSection,
  articleTags,
  profileFirstName,
  profileLastName,
  profileUsername,
  twitterCard = 'summary_large_image',
  twitterSite,
  twitterCreator,
  geo = DEFAULT_GEO,
  includeHreflang = true,
  breadcrumbs,
  schema,
}) {
  const location = useLocation();
  const origin = getSiteOrigin();

  const resolvedTitle = resolvePageTitle(title, rawTitle);
  const resolvedDescription = clampDescription(description || DEFAULT_DESCRIPTION, 158);
  const resolvedKeywords = keywords || DEFAULT_KEYWORDS;
  const canonicalUrl = canonical
    ? normalizeCanonicalUrl(canonical, origin)
    : normalizeCanonicalUrl(location.pathname || '/', origin);

  const resolvedImage = toAbsoluteUrl(image || DEFAULT_IMAGE, origin);
  const resolvedImageAlt = ogImageAlt || (title ? resolvedTitle : DEFAULT_IMAGE_ALT);
  const resolvedImageType = imageType || detectImageMimeType(resolvedImage);
  const knownDims = getKnownImageDimensions(resolvedImage);
  const resolvedImageWidth = imageWidth || knownDims.width;
  const resolvedImageHeight = imageHeight || knownDims.height;

  const robotsContent = getRobotsContent(noindex, nofollow);
  const publishedIso = toIsoDate(publishedTime);
  const modifiedIso = toIsoDate(modifiedTime);
  const resolvedAuthor = author || SITE_LEGAL_NAME;

  const jsonLdList = [];
  const hasPageSchema = (Array.isArray(schema) ? schema : [schema]).some(
    (item) =>
      item &&
      typeof item === 'object' &&
      /WebPage|AboutPage|ContactPage|CollectionPage|ProfilePage|FAQPage/i.test(
        String(item['@type'] || '')
      )
  );

  if (!noindex && !hasPageSchema) {
    jsonLdList.push(
      buildWebPageSchema({
        url: canonicalUrl,
        title: resolvedTitle,
        description: resolvedDescription,
        image: resolvedImage,
        inLanguage: lang,
        datePublished: publishedIso,
        dateModified: modifiedIso,
        pageType,
        origin,
      })
    );
  }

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
        item: crumb.url ? normalizeCanonicalUrl(crumb.url, origin) : canonicalUrl,
      })),
    });
  }

  const normalizedTags = Array.isArray(articleTags)
    ? articleTags.filter(Boolean)
    : [];

  return (
    <Helmet defer={false} prioritizeSeoTags>
      <html lang={lang} dir="ltr" />
      <title>{resolvedTitle}</title>

      {/* Primary SEO */}
      <meta name="description" content={resolvedDescription} />
      <meta name="keywords" content={resolvedKeywords} />
      <meta name="author" content={resolvedAuthor} />
      <meta name="publisher" content={SITE_LEGAL_NAME} />
      <meta name="copyright" content={SITE_LEGAL_NAME} />
      <meta name="rating" content="general" />
      <meta name="distribution" content="global" />
      <meta name="robots" content={robotsContent} />
      <meta name="googlebot" content={robotsContent} />
      <meta name="bingbot" content={robotsContent} />

      {/* Cross-Browser & Mobile Web App Metadata */}
      <meta name="referrer" content="strict-origin-when-cross-origin" />
      <meta name="format-detection" content="telephone=no, date=no, address=no, email=no" />
      <meta name="application-name" content={SITE_NAME} />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-title" content="SkyWeb" />
      <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      <meta name="msapplication-TileColor" content={MS_TILE_COLOR} />
      <meta name="theme-color" content={THEME_COLOR_LIGHT} media="(prefers-color-scheme: light)" />
      <meta name="theme-color" content={THEME_COLOR_DARK} media="(prefers-color-scheme: dark)" />

      {/* Geo Metadata (Regional Search Engine Visibility) */}
      {geo?.region && <meta name="geo.region" content={geo.region} />}
      {geo?.placename && <meta name="geo.placename" content={geo.placename} />}
      {geo?.position && <meta name="geo.position" content={geo.position} />}
      {geo?.icbm && <meta name="ICBM" content={geo.icbm} />}

      {/* Canonical, International Hreflang & Machine-Readable Alternates */}
      {!noindex && <link rel="canonical" href={canonicalUrl} />}
      {!noindex &&
        includeHreflang &&
        HREFLANG_CODES.map((code) => (
          <link key={code} rel="alternate" hrefLang={code} href={canonicalUrl} />
        ))}
      <link rel="alternate" type="application/rss+xml" title="SkyWeb Insights & News" href={`${origin}/feed.xml`} />
      <link rel="alternate" type="text/markdown" title="SkyWeb Markdown Summary" href={`${origin}/index.md`} />
      <link rel="alternate" type="text/plain" title="SkyWeb LLM Index" href={`${origin}/llms.txt`} />

      {/* Open Graph (Facebook, LinkedIn, WhatsApp, Slack, Discord, Telegram, iMessage) */}
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content={locale} />
      {ALTERNATE_LOCALES.filter((alt) => alt !== locale).map((alt) => (
        <meta key={alt} property="og:locale:alternate" content={alt} />
      ))}
      <meta property="og:type" content={type} />
      <meta property="og:title" content={resolvedTitle} />
      <meta property="og:description" content={resolvedDescription} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={resolvedImage} />
      {resolvedImage.startsWith('https://') && (
        <meta property="og:image:secure_url" content={resolvedImage} />
      )}
      <meta property="og:image:type" content={resolvedImageType} />
      {resolvedImageWidth && (
        <meta property="og:image:width" content={String(resolvedImageWidth)} />
      )}
      {resolvedImageHeight && (
        <meta property="og:image:height" content={String(resolvedImageHeight)} />
      )}
      <meta property="og:image:alt" content={resolvedImageAlt} />

      {/* Open Graph Profile */}
      {type === 'profile' && profileFirstName && (
        <meta property="profile:first_name" content={profileFirstName} />
      )}
      {type === 'profile' && profileLastName && (
        <meta property="profile:last_name" content={profileLastName} />
      )}
      {type === 'profile' && profileUsername && (
        <meta property="profile:username" content={profileUsername} />
      )}

      {/* Open Graph Article */}
      {type === 'article' && publishedIso && (
        <meta property="article:published_time" content={publishedIso} />
      )}
      {type === 'article' && modifiedIso && (
        <meta property="article:modified_time" content={modifiedIso} />
      )}
      {type === 'article' && author && (
        <meta property="article:author" content={author} />
      )}
      {type === 'article' && articleSection && (
        <meta property="article:section" content={articleSection} />
      )}
      {type === 'article' &&
        normalizedTags.map((tag) => (
          <meta key={tag} property="article:tag" content={tag} />
        ))}

      {/* Twitter / X Cards */}
      <meta name="twitter:card" content={twitterCard} />
      <meta name="twitter:title" content={resolvedTitle} />
      <meta name="twitter:description" content={resolvedDescription} />
      <meta name="twitter:image" content={resolvedImage} />
      <meta name="twitter:image:alt" content={resolvedImageAlt} />
      <meta name="twitter:url" content={canonicalUrl} />
      {twitterSite && <meta name="twitter:site" content={twitterSite} />}
      {twitterCreator && <meta name="twitter:creator" content={twitterCreator} />}

      {/* Structured Data (JSON-LD) */}
      {jsonLdList.map((item, idx) => (
        <script key={idx} type="application/ld+json">
          {safeJsonLd(item)}
        </script>
      ))}
    </Helmet>
  );
}
