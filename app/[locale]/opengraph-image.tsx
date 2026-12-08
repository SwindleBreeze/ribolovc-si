import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { ogImage, OG_SIZE } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'Ribolovc.si';

/** Default share image for the home page and every page without its own. */
export default async function Image({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return ogImage({ eyebrow: t('home.eyebrow'), title: t('home.heroTitle'), subtitle: t('home.heroText'), footer: t('og.footer') });
}
