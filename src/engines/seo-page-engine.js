/**
 * Ripitoo SEO Page Engine
 * Programmatic structured data, canonical resolution, search-snippet-first answer box formatting, and topic island graphs.
 */

import { generateToolSchema, generateBreadcrumbSchema } from '../schema.js';

export const seoPageEngine = {
  // Topic Islands / Clusters Graph
  topicClusters: {
    percentage: {
      name: 'Percentage Calculations',
      rootSlug: 'percentage-calculator',
      relatedTools: ['fraction-calculator', 'ratio-calculator', 'average-calculator', 'discount-calculator', 'cagr-calculator']
    },
    salary: {
      name: 'Salary, Tax & Paycheck',
      rootSlug: 'salary-hourly-converter',
      relatedTools: ['indian-tax-calculator', 'gst-calculator', 'work-hours-calculator', 'savings-goal-calculator']
    },
    loans: {
      name: 'Loans & Mortgage',
      rootSlug: 'mortgage-calculator',
      relatedTools: ['loan-emi-calculator', 'loan-eligibility-calculator', 'loan-comparison-calculator', 'debt-payoff-calculator']
    },
    image: {
      name: 'Image Processing & Metadata',
      rootSlug: 'image-compressor',
      relatedTools: ['image-resizer', 'image-cropper', 'exif-metadata-viewer', 'color-palette-extractor', 'svg-to-png']
    },
    pdf: {
      name: 'PDF Suite',
      rootSlug: 'pdf-merge',
      relatedTools: ['pdf-split', 'pdf-rotate', 'pdf-page-numbering', 'pdf-metadata', 'pdf-to-text']
    },
    developer: {
      name: 'Developer Utilities',
      rootSlug: 'json-formatter',
      relatedTools: ['json-diff-checker', 'regex-explainer-tester', 'jwt-inspector', 'curl-to-fetch-converter', 'uuid-generator', 'password-generator']
    }
  },

  getClusterForTool(toolId) {
    for (const [clusterKey, cluster] of Object.entries(this.topicClusters)) {
      if (cluster.rootSlug === toolId || cluster.relatedTools.includes(toolId)) {
        return { key: clusterKey, ...cluster };
      }
    }
    return null;
  },

  // Search Snippet First Answer Box Generator
  buildSnippetAnswerBox({ title, formula, summary, calculationSteps }) {
    return {
      title,
      formula,
      summary,
      steps: calculationSteps || []
    };
  },

  // Schema Generator Integration
  getToolStructuredData(tool, canonicalUrl = 'https://ripitoo.com') {
    return generateToolSchema(tool, canonicalUrl);
  }
};

export default seoPageEngine;
