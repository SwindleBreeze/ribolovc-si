'use client';

import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Check, Copy } from 'lucide-react';
import { routing } from '@/i18n/routing';
import { EMBED_HEIGHT, embedCode, embedSrc, type EmbedTheme } from '@/lib/embed';

export type BuilderClub = { name: string; sections: { id: string; name: string; nameEn: string; sub: string }[] };

const LANG_NAMES: Record<string, string> = { sl: 'Slovenščina', en: 'English', de: 'Deutsch', it: 'Italiano' };

/** Pick a club and section, preview the forecast box and copy the code to paste into a website. */
export function EmbedBuilder({
  clubs,
  siteUrl,
  locale,
  linkTexts,
  frameTitles,
}: {
  clubs: BuilderClub[];
  siteUrl: string;
  locale: string;
  linkTexts: Record<string, string>;
  frameTitles: Record<string, string>;
}) {
  const t = useTranslations('clubs');
  const params = useSearchParams();
  const wanted = params.get('revir');
  const start = clubs.find((c) => c.sections.some((s) => s.id === wanted)) ?? clubs[0];
  const [clubName, setClubName] = useState(start?.name ?? '');
  const [revirId, setRevirId] = useState(start?.sections.find((s) => s.id === wanted)?.id ?? start?.sections[0]?.id ?? '');
  const [lang, setLang] = useState(locale);
  const [theme, setTheme] = useState<EmbedTheme>('auto');
  const [showScore, setShowScore] = useState(false);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  const club = clubs.find((c) => c.name === clubName) ?? clubs[0];
  const section = club?.sections.find((s) => s.id === revirId) ?? club?.sections[0];
  const name = section ? (lang === 'sl' ? section.name : section.nameEn) : '';
  const code = useMemo(
    () =>
      section
        ? embedCode({
            siteUrl,
            lang,
            id: section.id,
            theme,
            showScore,
            frameTitle: frameTitles[lang].replace('{name}', name),
            linkText: linkTexts[lang].replace('{name}', name),
          })
        : '',
    [section, siteUrl, lang, theme, showScore, frameTitles, linkTexts, name],
  );

  if (!club || !section) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
    setTimeout(() => setCopyState('idle'), 2500);
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="flex flex-col gap-4">
        <label className="label flex flex-col gap-1">
          {t('club')}
          <select
            className="field normal-case tracking-normal"
            value={club.name}
            onChange={(e) => {
              setClubName(e.target.value);
              setRevirId(clubs.find((c) => c.name === e.target.value)?.sections[0]?.id ?? '');
            }}
            data-testid="builder-club"
          >
            {clubs.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="label flex flex-col gap-1">
          {t('section')}
          <select className="field normal-case tracking-normal" value={section.id} onChange={(e) => setRevirId(e.target.value)} data-testid="builder-section">
            {club.sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.sub ? `${s.name} – ${s.sub}` : s.name}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-4">
          <label className="label flex flex-col gap-1">
            {t('language')}
            <select className="field normal-case tracking-normal" value={lang} onChange={(e) => setLang(e.target.value)}>
              {routing.locales.map((l) => (
                <option key={l} value={l}>
                  {LANG_NAMES[l]}
                </option>
              ))}
            </select>
          </label>
          <label className="label flex flex-col gap-1">
            {t('theme')}
            <select className="field normal-case tracking-normal" value={theme} onChange={(e) => setTheme(e.target.value as EmbedTheme)}>
              <option value="auto">{t('themeAuto')}</option>
              <option value="light">{t('themeLight')}</option>
              <option value="dark">{t('themeDark')}</option>
            </select>
          </label>
        </div>

        <label className="flex items-start gap-2.5 text-[15px]">
          <input type="checkbox" checked={showScore} onChange={(e) => setShowScore(e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--brand)]" data-testid="builder-score" />
          <span>
            {t('showScore')}
            <span className="block text-[13px] text-muted">{t('showScoreHint')}</span>
          </span>
        </label>

        <div className="mt-2">
          <div className="mb-1 flex items-end justify-between gap-3">
            <span className="label">{t('code')}</span>
            <button type="button" onClick={copy} className="btn btn-line !min-h-9 text-sm" data-testid="builder-copy">
              {copyState === 'copied' ? <Check aria-hidden="true" size={16} /> : <Copy aria-hidden="true" size={16} />}
              {copyState === 'copied' ? t('copied') : t('copy')}
            </button>
          </div>
          <textarea
            readOnly
            value={code}
            rows={7}
            onFocus={(e) => e.currentTarget.select()}
            className="field num !min-h-0 w-full resize-y py-2 text-[12.5px] leading-snug"
            data-testid="builder-code"
            aria-label={t('code')}
          />
          {copyState === 'failed' && <p className="mt-1 text-sm text-poor">{t('copyFailed')}</p>}
          <p className="mt-2 text-[13px] text-muted">{t('keepLink')}</p>
        </div>
      </div>

      <div>
        <p className="label mb-2">{t('preview')}</p>
        <div className={`border border-dashed border-rule p-4 ${theme === 'dark' ? 'bg-[#2a2f2d]' : theme === 'light' ? 'bg-white' : 'bg-raised'}`}>
          <iframe
            key={`${section.id}-${lang}-${theme}-${showScore}`}
            src={embedSrc('', lang, section.id, theme, showScore)}
            title={frameTitles[lang].replace('{name}', name)}
            width="100%"
            height={EMBED_HEIGHT}
            style={{ border: 0, maxWidth: 720, display: 'block' }}
            data-testid="builder-preview"
          />
          <p className="mt-1.5 text-[13px]">
            <a href={`/${lang}/revirji/${section.id}`}>{linkTexts[lang].replace('{name}', name)}</a> · Ribolovc.si
          </p>
        </div>
      </div>
    </div>
  );
}
