import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { getSpecies } from '@/lib/content';
import { outlinePath, SHAPES, shapeFor } from '@/lib/fish-shapes';
import { loc } from '@/lib/text';
import { fishArt, ogImage, OG_SIZE } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'Ribolovc.si';

export default async function Image({ params }: { params: Promise<{ locale: Locale; slug: string }> }) {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale });
  const s = getSpecies(slug);
  if (!s) return ogImage({ eyebrow: t('species.title'), title: t('site.name'), footer: t('og.footer') });
  return ogImage({
    eyebrow: `${t('species.title')} · ${s.latin}`,
    title: loc(s.name, locale),
    subtitle: loc(s.description, locale),
    art: fishArt(outlinePath(SHAPES[shapeFor(s.slug, s.group)].outline)),
    artWide: true,
    footer: t('og.footer'),
  });
}
