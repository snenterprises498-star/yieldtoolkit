import { SITE } from './site';
import { SITE_REVIEWED } from './updated';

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

/** No rating or review fields: the site has no real reviews, and invented ones break Google's rules. */
export function calculatorSchema({ name, description, pathname, updated }: { name: string; description: string; pathname: string; updated: string }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name,
    description,
    url: new URL(pathname, SITE.url).toString(),
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    dateModified: updated,
    author: PUBLISHER,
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

export const PUBLISHER = {
  '@type': 'Organization',
  name: 'YieldToolkit',
  url: siteRoot,
  email: 'hello@yieldtoolkit.com',
} as const;

export function articleSchema({ headline, description, pathname }: { headline: string; description: string; pathname: string }) {
  const url = new URL(pathname, SITE.url).toString();
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline,
    description,
    author: PUBLISHER,
    datePublished: '2026-12-12',
    dateModified: SITE_REVIEWED,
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
      mainEntity: PUBLISHER,
    },
    {
      '@context': 'https://schema.org',
      ...PUBLISHER,
      url: siteRoot,
    },
  ];
}
