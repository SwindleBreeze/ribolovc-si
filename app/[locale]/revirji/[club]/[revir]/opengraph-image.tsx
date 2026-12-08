import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { getAllSpecies, getRevir } from '@/lib/content';
import { revirTitle } from '@/lib/places';
import { loc } from '@/lib/text';
import { ogImage, OG_SIZE } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'Ribolovc.si';
// Cache each rendered image for a week: map tiles are fetched once, not on every share.
export const revalidate = 604800;

export default async function Image({ params }: { params: Promise<{ locale: Locale; club: string; revir: string }> }) {
  const { locale, club, revir } = await params;
  const t = await getTranslations({ locale });
  const r = getRevir(`${club}/${revir}`);
  if (!r) return ogImage({ eyebrow: t('og.revir'), title: t('site.name'), footer: t('og.footer') });
  const { name, sub } = revirTitle(r, locale);
  const all = getAllSpecies();
  return ogImage({
    eyebrow: [t('og.revir'), r.region ? t(`region.${r.region}`) : null, r.club.name].filter(Boolean).join(' · '),
    title: name,
    subtitle: sub,
    fish: r.species.map((s) => all.find((x) => x.slug === s)).filter((s): s is NonNullable<typeof s> => Boolean(s)).map((s) => loc(s.name, locale)),
    map: r.quality === 'none' ? undefined : { geometry: r.geometry, center: r.center },
    footer: t('og.footer'),
  });
}
