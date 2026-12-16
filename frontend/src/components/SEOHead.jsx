import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useTheme } from '../context/ThemeContext';

export default function SEOHead({
  title,
  description,
  keywords,
  ogImage,
  canonicalUrl,
  metaRobots,
  schemaJson = null,
  type = 'website',
}) {
  const { settings, seoConfig } = useTheme();
  const siteName = settings?.websiteName || 'EduPro Academy';

  const fullTitle = title
    ? `${title} | ${siteName}`
    : seoConfig?.websiteMetaTitle ||
      settings?.seo?.metaTitle ||
      `${siteName} — Industry-Ready Online Courses`;

  const metaDesc =
    description ||
    seoConfig?.websiteMetaDescription ||
    settings?.seo?.metaDescription ||
    'Master in-demand engineering, data, AI, and design skills with structured mentorship and hands-on projects.';

  const metaKeywords =
    keywords ||
    seoConfig?.websiteKeywords ||
    settings?.seo?.keywords ||
    'online courses, bootcamp, tech learning';

  const image =
    ogImage ||
    seoConfig?.defaultOgImage ||
    settings?.seo?.ogImage ||
    settings?.homepage?.heroImage ||
    '';

  const robots = metaRobots || seoConfig?.defaultMetaRobots || 'index, follow';

  const orgSchema =
    seoConfig?.organizationSchemaEnabled !== false
      ? {
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: siteName,
          url: seoConfig?.canonicalBaseUrl || window.location.origin,
          contactPoint: {
            '@type': 'ContactPoint',
            telephone: settings?.contactPhone || '',
            email: settings?.contactEmail || '',
            contactType: 'customer support',
          },
        }
      : null;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={metaDesc} />
      <meta name="robots" content={robots} />
      {metaKeywords && <meta name="keywords" content={metaKeywords} />}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={metaDesc} />
      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={siteName} />
      {image && <meta property="og:image" content={image} />}
      <meta name="twitter:card" content={seoConfig?.twitterCardType || 'summary_large_image'} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={metaDesc} />
      {image && <meta name="twitter:image" content={image} />}
      {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
      {orgSchema && (
        <script type="application/ld+json">{JSON.stringify(orgSchema)}</script>
      )}
      {schemaJson && (
        <script type="application/ld+json">{JSON.stringify(schemaJson)}</script>
      )}
    </Helmet>
  );
}
