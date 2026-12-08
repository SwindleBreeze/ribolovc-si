import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing, type Locale } from '@/i18n/routing';
import { getRevirji } from '@/lib/content';
import { pageMeta } from '@/lib/seo';
import { site } from '@/lib/site';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmbedBuilder, type BuilderClub } from '@/components/embed/EmbedBuilder';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'clubs' });
  const s = await getTranslations({ locale, namespace: 'site' });
  return pageMeta({ locale, path: '/za-druzine', title: t('title'), description: t('lede'), siteName: s('name') });
}

export default async function ForClubsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('clubs');

  // Only sections with a place on the map have a forecast to show.
  const byClub = new Map<string, BuilderClub['sections']>();
  for (const r of getRevirji()) {
    if (!r.center) continue;
    const list = byClub.get(r.club.name) ?? [];
    list.push({ id: r.id, name: r.name, nameEn: r.en?.name || r.name, sub: r.subtitle });
    byClub.set(r.club.name, list);
  }
  const clubs = [...byClub]
    .map(([name, sections]) => ({ name, sections: sections.sort((a, b) => a.name.localeCompare(b.name, 'sl')) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'sl'));

  // Snippet texts in every language, since the box's language can differ from this page's.
  const linkTexts: Record<string, string> = {};
  const frameTitles: Record<string, string> = {};
  for (const l of routing.locales) {
    const te = await getTranslations({ locale: l, namespace: 'embed' });
    linkTexts[l] = te.raw('linkText') as string;
    frameTitles[l] = te.raw('frameTitle') as string;
  }

  return (
    <>
      <PageHeader title={t('title')} lede={t('lede')} />
      <div className="mx-auto max-w-[1360px] px-4 pb-16 pt-9 md:px-8">
        <Suspense>
          <EmbedBuilder clubs={clubs} siteUrl={site.url} locale={locale} linkTexts={linkTexts} frameTitles={frameTitles} />
        </Suspense>
        <section className="mt-12 grid gap-8 border-t border-ink pt-6 md:grid-cols-2">
          <div>
            <h2 className="text-[26px] font-semibold">{t('howTo')}</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-[15px] marker:font-mono marker:text-muted">
              <li>{t('stepWordpress')}</li>
              <li>{t('stepBuilders')}</li>
              <li>{t('stepOther')}</li>
            </ol>
          </div>
          <p className="self-end border-l-4 border-accent bg-raised px-4 py-3 text-[15px]">{t('free')}</p>
        </section>
      </div>
    </>
  );
}
