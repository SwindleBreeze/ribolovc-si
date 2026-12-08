import type { Metadata } from 'next';
import { routing, type Locale } from '@/i18n/routing';
import { site } from './site';

/** Open Graph locale codes for our languages. */
const OG_LOCALE: Record<Locale, string> = { sl: 'sl_SI', en: 'en_GB', de: 'de_DE', it: 'it_IT' };

/**
 * Canonical URL and hreflang links for a path that exists in every language
 * (`path` without the locale, e.g. "/revirji/rd-tolmin/ucja" or "" for the home page).
 * Slovenian is the x-default: the version for searchers whose language we don't have.
 */
export function pageAlternates(locale: Locale, path: string): NonNullable<Metadata['alternates']> {
  return {
    canonical: `/${locale}${path}`,
    languages: {
      ...Object.fromEntries(routing.locales.map((l) => [l, `/${l}${path}`])),
      'x-default': `/${routing.defaultLocale}${path}`,
    },
  };
}

/**
 * Page metadata with everything search engines and link previews need. A page's
 * `alternates` and `openGraph` replace the layout's, so they are always set here in full.
 * Share images come from the `opengraph-image` file of the route (or the locale root).
 */
export function pageMeta(opts: {
  locale: Locale;
  path: string;
  title: string;
  description?: string;
  type?: 'website' | 'article';
  siteName: string;
  /** The route has its own opengraph-image file (an explicit image here would replace it). */
  ownImage?: boolean;
}): Metadata {
  const { locale, path, title, description, type = 'website', siteName, ownImage = false } = opts;
  return {
    title,
    description,
    alternates: pageAlternates(locale, path),
    openGraph: {
      title,
      description,
      type,
      siteName,
      url: `/${locale}${path}`,
      locale: OG_LOCALE[locale],
      alternateLocale: routing.locales.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
      // Pages without their own opengraph-image file use the site image.
      ...(ownImage ? {} : { images: [{ url: `/${locale}/opengraph-image`, width: 1200, height: 630 }] }),
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

/** Shorten text to a search-result-friendly length at a word boundary. */
export function clip(text: string, max = 158): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:–-]$/, '')}…`;
}

export const absolute = (path: string) => `${site.url}${path}`;

type Crumb = { name: string; path: string };

/** schema.org BreadcrumbList for a trail of pages. */
export function breadcrumbs(items: Crumb[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: absolute(c.path) })),
  };
}
