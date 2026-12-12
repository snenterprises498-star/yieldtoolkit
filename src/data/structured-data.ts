import { SITE } from './site';

const siteRoot = `${SITE.url}/`;

export interface SchemaFaq {
  question: string;
  answer: string;
}

export function breadcrumbSchema(label: string, pathname: string) {
  const itemUrl = new URL(pathname, SITE.url).toString();
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteRoot },
      { '@type': 'ListItem', position: 2, name: label, item: itemUrl },
    ],
  };
}

export function faqPageSchema(faqs: SchemaFaq[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };
}

export const AUTHOR = {
  '@type': 'Person',
  name: 'Imran Quraishi',
  jobTitle: 'Founder & Editor',
  worksFor: { '@type': 'Organization', name: 'YieldToolkit' },
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Kanpur',
    addressRegion: 'Uttar Pradesh',
    postalCode: '208013',
    addressCountry: 'IN',
  },
} as const;

export function articleSchema({ headline, description, pathname }: { headline: string; description: string; pathname: string }) {
  const url = new URL(pathname, SITE.url).toString();
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline,
    description,
    author: AUTHOR,
    datePublished: '2026-12-12',
    dateModified: '2026-12-12',
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    url,
  };
}

export function aboutPageSchemas(pathname: string) {
  const url = new URL(pathname, SITE.url).toString();
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'AboutPage',
      name: 'About YieldToolkit',
      url,
      about: { '@type': 'Organization', name: 'YieldToolkit', url: siteRoot },
      mainEntity: AUTHOR,
    },
    {
      '@context': 'https://schema.org',
      ...AUTHOR,
      url: siteRoot,
    },
  ];
}
