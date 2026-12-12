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

export function articleSchema({ headline, description, pathname }: { headline: string; description: string; pathname: string }) {
  const url = new URL(pathname, SITE.url).toString();
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline,
    description,
    author: { '@type': 'Organization', name: 'YieldToolkit Team' },
    datePublished: '2026-12-12',
    dateModified: '2026-12-12',
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    url,
  };
}
