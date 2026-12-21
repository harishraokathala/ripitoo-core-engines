/**
 * Centralized Schema.org Structured Data Generator
 * Builds validated JSON-LD metadata for tools, categories, breadcrumbs, articles, and site entities.
 */

import { SITE_CONFIG } from '../site.config.js';

export function generateSiteSchema() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "name": SITE_CONFIG.siteName,
      "url": `${SITE_CONFIG.siteUrl}/`,
      "description": SITE_CONFIG.siteDescription,
      "potentialAction": {
        "@type": "SearchAction",
        "target": `${SITE_CONFIG.siteUrl}/?q={search_term_string}`,
        "query-input": "required name=search_term_string"
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": SITE_CONFIG.siteName,
      "url": SITE_CONFIG.siteUrl,
      "logo": `${SITE_CONFIG.siteUrl}/favicon.svg`,
      "sameAs": [
        SITE_CONFIG.social?.github || "https://github.com/ripitoo",
        SITE_CONFIG.social?.twitter || "https://twitter.com/ripitoo"
      ]
    }
  ];
}

export function generateToolSchema(tool, canonicalUrl, currencyCode = 'USD') {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "name": tool.name,
    "url": canonicalUrl,
    "description": tool.description,
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "All",
    "browserRequirements": "Requires JavaScript. Requires modern HTML5 browser.",
    "publisher": {
      "@type": "Organization",
      "name": SITE_CONFIG.siteName,
      "url": SITE_CONFIG.siteUrl
    },
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": currencyCode || "USD"
    },
    "featureList": tool.useCases || [tool.purpose]
  };
}

export function generateCategorySchema(category, tools = [], canonicalUrl = '') {
  const url = canonicalUrl || `${SITE_CONFIG.siteUrl}/category/${category.slug}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "name": `${category.name} – Free Online Utilities`,
      "description": category.description,
      "url": url,
      "isPartOf": {
        "@type": "WebSite",
        "name": SITE_CONFIG.siteName,
        "url": `${SITE_CONFIG.siteUrl}/`
      },
      "mainEntity": {
        "@type": "ItemList",
        "name": `${category.name} Tools`,
        "numberOfItems": tools.length,
        "itemListElement": tools.map((t, idx) => ({
          "@type": "ListItem",
          "position": idx + 1,
          "name": t.name,
          "url": `${SITE_CONFIG.siteUrl}/tools/${t.slug || t.id}`
        }))
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": `${SITE_CONFIG.siteUrl}/`
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": category.name,
          "item": url
        }
      ]
    }
  ];
}

export function generateBreadcrumbSchema(items = []) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": items.map((item, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": item.name,
      "item": item.url.startsWith('http') ? item.url : `${SITE_CONFIG.siteUrl}${item.url}`
    }))
  };
}

export function generateFAQSchema(faqs = []) {
  if (!faqs || faqs.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqs.map(faq => ({
      "@type": "Question",
      "name": faq.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.answer
      }
    }))
  };
}

export function generateArticleSchema({
  title,
  description,
  url,
  datePublished = '2026-01-01',
  dateModified = '2026-03-01'
}) {
  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    "headline": title,
    "description": description,
    "url": url,
    "datePublished": datePublished,
    "dateModified": dateModified,
    "author": {
      "@type": "Organization",
      "name": SITE_CONFIG.siteName
    },
    "publisher": {
      "@type": "Organization",
      "name": SITE_CONFIG.siteName,
      "logo": {
        "@type": "ImageObject",
        "url": `${SITE_CONFIG.siteUrl}/favicon.svg`
      }
    }
  };
}

export default {
  generateSiteSchema,
  generateToolSchema,
  generateCategorySchema,
  generateBreadcrumbSchema,
  generateFAQSchema,
  generateArticleSchema
};
