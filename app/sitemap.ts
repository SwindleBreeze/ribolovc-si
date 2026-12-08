import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';
import { getAllSpecies, getGuideSlugs, getRevirji, getSpots } from '@/lib/content';
import { site } from '@/lib/site';

/**
 * Every page in every language, each listing its language versions (hreflang), with the
 * date it last changed where we know it: the crawl date for sections, the check date for spots.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: { path: string; lastModified?: string; priority: number }[] = [
    { path: '', priority: 1 },
    { path: '/revirji', priority: 0.9 },
    { path: '/species', priority: 0.8 },
    { path: '/guides', priority: 0.8 },
    { path: '/lure-finder', priority: 0.7 },
    { path: '/za-druzine', priority: 0.4 },
    { path: '/podpri', priority: 0.3 },
    { path: '/about', priority: 0.3 },
    ...getRevirji().map((r) => ({ path: `/revirji/${r.id}`, lastModified: r.scrapedAt.slice(0, 10), priority: 0.8 })),
    ...getSpots().map((s) => ({ path: `/spots/${s.slug}`, lastModified: s.lastVerified, priority: 0.8 })),
    ...getAllSpecies().map((s) => ({ path: `/species/${s.slug}`, priority: 0.7 })),
    ...getGuideSlugs().map((g) => ({ path: `/guides/${g}`, priority: 0.7 })),
  ];
  return pages.flatMap(({ path, lastModified, priority }) => {
    const languages = {
      ...Object.fromEntries(routing.locales.map((l) => [l, `${site.url}/${l}${path}`])),
      'x-default': `${site.url}/${routing.defaultLocale}${path}`,
    };
    return routing.locales.map((locale) => ({
      url: `${site.url}/${locale}${path}`,
      ...(lastModified ? { lastModified } : {}),
      priority: locale === routing.defaultLocale ? priority : Math.round(priority * 8) / 10,
      alternates: { languages },
    }));
  });
}
