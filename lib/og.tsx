import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import type { Revir } from './schema';

type Geometry = Revir['geometry'];

/**
 * Link-preview images (1200 × 630) in the field-guide style: paper background, serif title,
 * mono eyebrow, the place's fish, and a drawing on the right – the section's stretch of
 * river or lake, or a fish silhouette. The image renderer has no CSS variables, so the
 * light-theme colours are spelled out here.
 */

export const OG_SIZE = { width: 1200, height: 630 };

const C = { paper: '#F3EFE6', ink: '#1C2321', muted: '#6B7069', brand: '#0E6B5C', accent: '#E2561B', water: '#D6E4E4', rule: '#CFC6B4' };

let fonts: Promise<{ name: string; data: Buffer; weight: 400 | 500 | 600; style: 'normal' }[]> | undefined;
function loadFonts() {
  const dir = path.join(process.cwd(), 'assets/fonts');
  const f = (file: string) => readFile(path.join(dir, file));
  fonts ??= Promise.all([
    f('fraunces-latin-600-normal.woff'),
    f('fraunces-latin-ext-600-normal.woff'),
    f('ibm-plex-sans-latin-400-normal.woff'),
    f('ibm-plex-sans-latin-ext-400-normal.woff'),
    f('ibm-plex-mono-latin-500-normal.woff'),
    f('ibm-plex-mono-latin-ext-500-normal.woff'),
  ]).then(([fr, frx, sa, sax, mo, mox]) => [
    { name: 'Fraunces', data: fr, weight: 600, style: 'normal' },
    { name: 'Fraunces', data: frx, weight: 600, style: 'normal' },
    { name: 'Plex', data: sa, weight: 400, style: 'normal' },
    { name: 'Plex', data: sax, weight: 400, style: 'normal' },
    { name: 'PlexMono', data: mo, weight: 500, style: 'normal' },
    { name: 'PlexMono', data: mox, weight: 500, style: 'normal' },
  ]);
  return fonts;
}

const svgUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

const CONTOURS = svgUri(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><g fill="none" stroke="${C.ink}" stroke-opacity=".06" stroke-width="2">${Array.from(
    { length: 9 },
    (_, i) => `<path d="M-20 ${560 - i * 60}C160 ${470 - i * 60} 300 ${640 - i * 60} 520 ${560 - i * 60}S900 ${430 - i * 60} 1220 ${520 - i * 60}"/>`,
  ).join('')}</g></svg>`,
);

/** The section's geometry, fitted into a square map panel with a scale bar. */
export function mapArt(geometry: Geometry | null, center: [number, number] | null): string | null {
  const S = 420;
  const pad = 56;
  const lines: [number, number][][] = [];
  let polygon = false;
  if (geometry?.type === 'LineString') lines.push(geometry.coordinates as [number, number][]);
  else if (geometry?.type === 'Polygon') {
    lines.push((geometry.coordinates as [number, number][][])[0]);
    polygon = true;
  }
  const pts = lines.flat();
  if (!pts.length && !center) return null;
  const all = pts.length ? pts : [[center![1], center![0]] as [number, number]];
  const lat0 = all.reduce((s, p) => s + p[1], 0) / all.length;
  const kx = Math.cos((lat0 * Math.PI) / 180);
  const xs = all.map((p) => p[0] * kx);
  const ys = all.map((p) => p[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  // At least ~1.5 km across, so a small pond doesn't fill the whole panel.
  const span = Math.max(maxX - minX, maxY - minY, 0.014);
  const scale = (S - pad * 2) / span;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const P = ([lon, lat]: [number, number]) => `${(S / 2 + (lon * kx - cx) * scale).toFixed(1)} ${(S / 2 - (lat - cy) * scale).toFixed(1)}`;
  const km = span * 111.32;
  const barKm = [0.2, 0.5, 1, 2, 5, 10, 20, 50].find((k) => (k / km) * (S - pad * 2) >= 60) ?? 50;
  const barPx = (barKm / km) * (S - pad * 2);
  const shapes = lines
    .map((l) => {
      const d = `M${l.map(P).join('L')}${polygon ? 'Z' : ''}`;
      return polygon
        ? `<path d="${d}" fill="${C.brand}" fill-opacity=".85" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>`
        : `<path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${C.brand}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
    })
    .join('');
  const pin = !pts.length && center ? `<circle cx="${S / 2}" cy="${S / 2}" r="14" fill="${C.accent}" stroke="${C.ink}" stroke-width="4"/>` : '';
  return svgUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">
      <rect width="${S}" height="${S}" fill="${C.water}"/>
      <g fill="none" stroke="${C.ink}" stroke-opacity=".08" stroke-width="2">${Array.from({ length: 8 }, (_, i) => `<path d="M-10 ${60 + i * 48}C100 ${30 + i * 48} 220 ${100 + i * 48} 430 ${50 + i * 48}"/>`).join('')}</g>
      ${shapes}${pin}
      <path d="M${S - 40} 58V30M${S - 48} 42L${S - 40} 28L${S - 32} 42" fill="none" stroke="${C.ink}" stroke-width="3"/>
      <path d="M28 ${S - 30}H${28 + barPx}M28 ${S - 38}V${S - 22}M${28 + barPx} ${S - 38}V${S - 22}" stroke="${C.ink}" stroke-width="3"/>
      <text x="${28 + barPx + 10}" y="${S - 24}" font-size="18" fill="${C.ink}" font-family="monospace">${barKm} km</text>
      <rect x="1.5" y="1.5" width="${S - 3}" height="${S - 3}" fill="none" stroke="${C.ink}" stroke-width="3"/>
    </svg>`,
  );
}

/** A fish silhouette as a panel image, from an outline path in the 200 × 60 fish box. */
export function fishArt(outline: string): string {
  return svgUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="140" viewBox="-4 -6 208 72"><path d="${outline}" fill="${C.ink}"/></svg>`,
  );
}

export async function ogImage(opts: { eyebrow: string; title: string; subtitle?: string; fish?: string[]; art?: string | null; artWide?: boolean; footer: string }) {
  const { eyebrow, title, subtitle, fish = [], art, artWide, footer } = opts;
  const titleSize = title.length > 46 ? 54 : title.length > 28 ? 66 : 80;
  // Chips are ~14 px per character plus padding; the text column is ~620 px wide.
  let chipCount = 0;
  for (let used = 0; chipCount < fish.length && used + fish[chipCount].length * 13 + 50 <= (art ? 560 : 980); chipCount++) used += fish[chipCount].length * 13 + 50;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: C.paper, color: C.ink, fontFamily: 'Plex', position: 'relative' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={CONTOURS} width={1200} height={630} style={{ position: 'absolute', left: 0, top: 0 }} alt="" />
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 0 56px 72px', width: art ? 700 : 1100 }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontFamily: 'PlexMono', fontSize: 20, letterSpacing: 2, textTransform: 'uppercase', color: C.muted, lineHeight: 1.35 }}>{eyebrow}</div>
            <div style={{ fontFamily: 'Fraunces', fontSize: titleSize, lineHeight: 1.04, marginTop: 22, letterSpacing: -1 }}>{title}</div>
            {subtitle && <div style={{ fontSize: 28, lineHeight: 1.3, marginTop: 18, color: C.muted, maxHeight: 76, overflow: 'hidden' }}>{subtitle}</div>}
            {fish.length > 0 && (
              <div style={{ display: 'flex', marginTop: 26, fontSize: 24 }}>
                {/* one row: as many chips as fit, then a "+N" chip */}
                {[...fish.slice(0, chipCount), ...(fish.length > chipCount ? [`+${fish.length - chipCount}`] : [])].map((f) => (
                  <div key={f} style={{ display: 'flex', border: `2px solid ${C.ink}`, padding: '4px 14px', marginRight: 10, marginBottom: 8 }}>
                    {f}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', borderTop: `3px solid ${C.ink}`, paddingTop: 18 }}>
            <div style={{ fontFamily: 'Fraunces', fontSize: 36, paddingRight: 8 }}>Ribolovc.si</div>
            <div style={{ display: 'flex', width: 12, height: 12, background: C.accent, borderRadius: 6, margin: '0 16px' }} />
            <div style={{ fontFamily: 'PlexMono', fontSize: 16, color: C.muted, letterSpacing: 1, whiteSpace: 'nowrap' }}>{footer}</div>
          </div>
        </div>
        {art && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 500, paddingRight: 30 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={art} width={artWide ? 420 : 420} height={artWide ? 140 : 420} alt="" />
          </div>
        )}
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts() },
  );
}
