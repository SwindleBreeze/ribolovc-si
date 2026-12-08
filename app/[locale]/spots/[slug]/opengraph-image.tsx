import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { getAllSpecies, getRevir, getSpot } from '@/lib/content';
import { loc } from '@/lib/text';
import { ogImage, OG_SIZE } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'Ribolovc.si';
// Cache each rendered image for a week: map tiles are fetched once, not on every share.
export const revalidate = 604800;

export default async function Image({ params }: { params: Promise<{ locale: Locale; slug: string }> }) {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale });
  const spot = getSpot(slug);
  if (!spot) return ogImage({ eyebrow: t('og.spot'), title: t('site.name'), footer: t('og.footer') });
  const all = getAllSpecies();
  // A spot linked to a section shows that section's stretch; otherwise a pin.
  const revir = spot.revir ? getRevir(spot.revir) : undefined;
  return ogImage({
    eyebrow: [t('og.spot'), t(`region.${spot.region}`), spot.club?.name].filter(Boolean).join(' · '),
    title: loc(spot.name, locale),
    subtitle: loc(spot.description, locale),
    fish: spot.species.map((s) => all.find((x) => x.slug === s)).filter((s): s is NonNullable<typeof s> => Boolean(s)).map((s) => loc(s.name, locale)),
    map: { geometry: revir?.geometry ?? null, center: spot.coords },
    footer: t('og.footer'),
  });
}
