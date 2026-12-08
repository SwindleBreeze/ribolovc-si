import type { Locale } from '@/i18n/routing';
import type { Revir, Species } from './schema';
import { loc } from './text';

type T = (key: string, values?: Record<string, string | number>) => string;

// The fish most anglers come for, so the summary names one of them for timing.
const MAIN_FISH = ['soska-postrv', 'potocna-postrv', 'sulec', 'lipan', 'sarenka', 'krap', 'scuka', 'smuc', 'brancin', 'som', 'mrena', 'klen', 'linj'];

/** Month numbers as compact ranges in the reader's language: [4,5,6,9,10] → "april–junij, september–oktober". */
export function monthRanges(months: number[], locale: Locale): string {
  const name = new Intl.DateTimeFormat(locale, { month: 'long' });
  const label = (m: number) => name.format(new Date(2024, m - 1, 15));
  const sorted = [...new Set(months)].sort((a, b) => a - b);
  const ranges: [number, number][] = [];
  for (const m of sorted) {
    const last = ranges.at(-1);
    if (last && m === last[1] + 1) last[1] = m;
    else ranges.push([m, m]);
  }
  return ranges.map(([a, b]) => (a === b ? label(a) : `${label(a)}–${label(b)}`)).join(', ');
}

/**
 * A few plain sentences about a section, written from our own data (water, club, region,
 * fish and their best months, methods, rules, permit price, parking). Rendered on the server,
 * so search engines see unique text on every section page, not just the excerpt we quote.
 */
export function revirSummary(r: Revir, species: Species[], locale: Locale, t: T): string[] {
  const list = new Intl.ListFormat(locale, { type: 'conjunction' });
  const fmt = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  const out: string[] = [];
  // German capitalises nouns, so fish and method names keep their case there.
  const lower = (s: string) => (locale === 'de' ? s : s.toLocaleLowerCase(locale));

  out.push(t('revir.summary.intro', { kind: t(`revir.summary.kind.${r.waterType}`), club: r.club.name }));
  if (r.region) out.push(t('revir.summary.region', { region: t(`region.${r.region}`) }));
  if (r.lengthKm && r.waterType === 'river') out.push(t('revir.summary.length', { km: r.lengthKm }));

  if (species.length) {
    const names = species.slice(0, 8).map((s) => lower(loc(s.name, locale)));
    const more = species.length - names.length;
    out.push(t('revir.summary.species', { list: list.format(names), more }));
    const main = [...species].sort((a, b) => (MAIN_FISH.indexOf(a.slug) + 1 || 99) - (MAIN_FISH.indexOf(b.slug) + 1 || 99))[0];
    if (main.bestMonths.length && main.bestMonths.length < 12) {
      out.push(t('revir.summary.bestMonths', { fish: loc(main.name, locale), months: monthRanges(main.bestMonths, locale) }));
    }
  }

  if (r.flyOnly) out.push(t('revir.summary.flyOnly'));
  else if (r.techniques.length) {
    out.push(t('revir.summary.techniques', { list: list.format(r.techniques.map((x) => lower(t(`technique.${x}`)))) }));
  }
  if (r.catchAndReleaseOnly) out.push(t('revir.summary.catchAndRelease'));

  const prices = r.passes.map((p) => p.priceEur).filter((p): p is number => p !== null);
  if (prices.length) out.push(t(r.online ? 'revir.summary.permitOnline' : 'revir.summary.permit', { price: fmt.format(Math.min(...prices)) }));
  if (r.parking.length) out.push(t('revir.summary.parking', { count: r.parking.length }));
  return out;
}
