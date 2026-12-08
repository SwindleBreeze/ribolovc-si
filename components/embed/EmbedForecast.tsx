'use client';

import { useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowUpRight, Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Droplets, Sun, Wind } from 'lucide-react';
import type { ConditionsDay, ConditionsResponse } from '@/lib/conditions';
import type { ScoreLabel } from '@/lib/score';

const SCORE_CLS: Record<ScoreLabel, string> = { great: 'text-good', good: 'text-good', fair: 'text-fair', poor: 'text-poor' };

/** WMO weather code → icon. */
function WeatherIcon({ code, className }: { code: number; className?: string }) {
  const Icon =
    code === 0
      ? Sun
      : code <= 2
        ? CloudSun
        : code === 3
          ? Cloud
          : code <= 48
            ? CloudFog
            : code <= 57
              ? CloudDrizzle
              : code <= 67 || (code >= 80 && code <= 82)
                ? CloudRain
                : code <= 77 || code === 85 || code === 86
                  ? CloudSnow
                  : CloudLightning;
  return <Icon aria-hidden="true" className={className} />;
}

type State = { status: 'loading' } | { status: 'error' } | { status: 'ok'; data: ConditionsResponse };

/**
 * The compact 4-day forecast for one section, for clubs to embed on their own websites.
 * Fits a fixed-height iframe (lib/embed.ts) from about 300 px wide upwards.
 */
export function EmbedForecast({ revirId, name, sub, club, href }: { revirId: string; name: string; sub: string; club: string; href: string }) {
  const t = useTranslations('embed');
  const tc = useTranslations('conditions');
  const locale = useLocale();
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`/api/conditions?revir=${encodeURIComponent(revirId)}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: ConditionsResponse) => setState({ status: 'ok', data }))
      .catch((e) => {
        if ((e as Error).name !== 'AbortError') setState({ status: 'error' });
      });
    return () => ctrl.abort();
  }, [revirId]);

  const fmtDay = useMemo(() => new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric' }), [locale]);
  const fmtNum = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }), [locale]);
  const dayLabel = (d: ConditionsDay, i: number) => (i === 0 ? tc('today') : fmtDay.format(new Date(`${d.date}T12:00:00`)));

  return (
    <div className="box-border flex h-[272px] flex-col overflow-hidden border border-ink bg-paper px-3.5 pb-2.5 pt-3 text-ink" data-testid="embed">
      <a href={href} target="_blank" rel="noopener" className="block min-w-0 text-ink no-underline hover:text-ink">
        <span className="label block !text-[10px]">{t('title')}</span>
        <span className="block truncate font-display text-[21px] font-semibold leading-tight">{name}</span>
        <span className="block truncate text-[12.5px] text-muted">{sub ? `${sub} · ${club}` : club}</span>
      </a>

      <div className="mt-2 flex-1 border-t-2 border-ink">
        {state.status === 'loading' && (
          <div aria-busy="true" className="grid h-full grid-cols-4 gap-px pt-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse bg-panel" />
            ))}
            <span className="sr-only">{t('loading')}</span>
          </div>
        )}
        {state.status === 'error' && <p className="pt-3 text-sm text-muted">{t('error')}</p>}
        {state.status === 'ok' && (
          <ol className="grid h-full grid-cols-4" data-testid="embed-days">
            {state.data.days.slice(0, 4).map((d, i) => (
              <li key={d.date} className={`flex min-w-0 flex-col border-rule pl-2 pt-1.5 first:pl-0 [&:not(:first-child)]:border-l`}>
                <span className={`label truncate !text-[10.5px] ${i === 0 ? '!text-accent-ink font-semibold' : ''}`}>{dayLabel(d, i)}</span>
                <span className="mt-1 flex items-center gap-1.5">
                  <span className="num text-[26px] leading-none sm:text-[30px]">{d.score}</span>
                  <WeatherIcon code={d.weatherCode} className="h-5 w-5 shrink-0 text-ink-2" />
                </span>
                <span className={`truncate text-[12px] font-medium ${SCORE_CLS[d.label]}`}>{tc(`label.${d.label}`)}</span>
                <span className="num mt-auto truncate text-[12px]">
                  {Math.round(d.tMin)}° / {Math.round(d.tMax)}°
                </span>
                <span className="num flex items-center gap-1 truncate text-[11.5px] text-muted" title={t('wind')}>
                  <Wind aria-hidden="true" className="h-3 w-3 shrink-0" />
                  <span className="sr-only">{t('wind')}</span>
                  {Math.round(d.windMax)} km/h
                </span>
                <span className="num flex items-center gap-1 truncate text-[11.5px] text-muted" title={t('rain')}>
                  <Droplets aria-hidden="true" className="h-3 w-3 shrink-0" />
                  <span className="sr-only">{t('rain')}</span>
                  {fmtNum.format(d.precip)} mm
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between gap-3 border-t border-rule pt-1.5 text-[11.5px]">
        <span className="num min-w-0 truncate text-muted">
          {state.status === 'ok' && state.data.water
            ? `${state.data.water.river} · ${state.data.water.place}: ${[
                state.data.water.level !== null ? `${fmtNum.format(state.data.water.level)} cm` : null,
                state.data.water.waterTemp !== null ? `${fmtNum.format(state.data.water.waterTemp)} °C` : null,
              ]
                .filter(Boolean)
                .join(' · ')}`
            : ''}
        </span>
        <a href={href} target="_blank" rel="noopener" className="inline-flex shrink-0 items-center gap-0.5 font-medium">
          <span className="hidden min-[380px]:inline">{t('open')} · </span>Ribolovc.si
          <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
