import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { getGuide } from '@/lib/content';
import { ogImage, OG_SIZE } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'Ribolovc.si';

export default async function Image({ params }: { params: Promise<{ locale: Locale; slug: string }> }) {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale });
  const g = getGuide(slug, locale);
  return ogImage({
    eyebrow: g ? `${t('og.guide')} · ${t(`guides.category.${g.category}`)}` : t('og.guide'),
    title: g?.title ?? t('site.name'),
    subtitle: g?.summary,
    footer: t('og.footer'),
  });
}
