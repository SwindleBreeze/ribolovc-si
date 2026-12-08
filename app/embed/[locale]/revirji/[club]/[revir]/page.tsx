import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { getAllSpecies, getRevir } from '@/lib/content';
import { revirTitle } from '@/lib/places';
import { site } from '@/lib/site';
import { EmbedForecast } from '@/components/embed/EmbedForecast';

type Params = { locale: Locale; club: string; revir: string };

// Built on first request and cached for a day; the forecast itself loads in the browser.
export const revalidate = 86400;
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { locale, club, revir } = await params;
  const r = getRevir(`${club}/${revir}`);
  const t = await getTranslations({ locale, namespace: 'embed' });
  // The full section page is the one to index; this frame only lives inside other sites.
  return { title: r ? t('frameTitle', { name: revirTitle(r, locale).name }) : t('title'), robots: { index: false, follow: true } };
}

export default async function EmbedRevir({ params }: { params: Promise<Params> }) {
  const { locale, club, revir } = await params;
  setRequestLocale(locale);
  const r = getRevir(`${club}/${revir}`);
  if (!r || !r.center) notFound();
  const { name, sub } = revirTitle(r, locale);
  const href = `${site.url}/${locale}/revirji/${r.id}?utm_source=embed&utm_medium=widget&utm_campaign=${encodeURIComponent(r.clubSlug)}`;
  const salmonids = new Set(getAllSpecies().filter((s) => s.group === 'salmonid').map((s) => s.slug));
  const salmonid = r.waterType === 'river' && r.species.some((s) => salmonids.has(s));
  return <EmbedForecast revirId={r.id} name={name} sub={sub} club={r.club.name} href={href} salmonid={salmonid} />;
}
