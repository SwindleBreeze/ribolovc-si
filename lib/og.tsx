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

// ── Real map panel from OpenStreetMap tiles ─────────────────────────────────

const TILE = 256;
const UA = 'RibolovcBot/1.0 (+https://github.com/swindlebreeze/ribolovc-si)';
const tileCache = new Map<string, Promise<string | null>>();

/** One OSM tile as a data URI; cached per server instance (OSM asks clients to cache). */
function tile(z: number, x: number, y: number): Promise<string | null> {
  const key = `${z}/${x}/${y}`;
  let hit = tileCache.get(key);
  if (!hit) {
    hit = fetch(`https://tile.openstreetmap.org/${key}.png`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(5000) })
      .then(async (r) => (r.ok ? `data:image/png;base64,${Buffer.from(await r.arrayBuffer()).toString('base64')}` : null))
      .catch(() => null);
    if (tileCache.size > 400) tileCache.clear();
    tileCache.set(key, hit);
  }
  return hit;
}

const mercX = (lon: number, z: number) => ((lon + 180) / 360) * TILE * 2 ** z;
const mercY = (lat: number, z: number) => {
  const r = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * TILE * 2 ** z;
};

export type MapPanel = { tiles: { src: string; x: number; y: number }[]; overlay: string; width: number; height: number };

/**
 * The section on a real map: OSM tiles at the zoom where its stretch or lake fits the panel,
 * the geometry drawn over them, a scale bar and the attribution OSM requires.
 * Returns null when tiles can't be fetched, so the caller can fall back to the sketch.
 */
export async function osmPanel(geometry: Geometry | null, center: [number, number] | null, W = 500, H = 630): Promise<MapPanel | null> {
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
  const lons = all.map((p) => p[0]);
  const lats = all.map((p) => p[1]);
  const [w, e, s, n] = [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)];

  // Closest zoom (max 15) at which the whole geometry fits inside the panel with a margin.
  let z = 15;
  if (pts.length) {
    while (z > 7 && (mercX(e, z) - mercX(w, z) > W - 120 || mercY(s, z) - mercY(n, z) > H - 170)) z--;
  } else z = 13;
  const cx = (mercX(w, z) + mercX(e, z)) / 2;
  const cy = (mercY(n, z) + mercY(s, z)) / 2;
  const x0 = Math.round(cx - W / 2);
  const y0 = Math.round(cy - H / 2);

  const jobs: Promise<{ src: string | null; x: number; y: number }>[] = [];
  for (let tx = Math.floor(x0 / TILE); tx <= Math.floor((x0 + W - 1) / TILE); tx++) {
    for (let ty = Math.floor(y0 / TILE); ty <= Math.floor((y0 + H - 1) / TILE); ty++) {
      jobs.push(tile(z, tx, ty).then((src) => ({ src, x: tx * TILE - x0, y: ty * TILE - y0 })));
    }
  }
  const tiles = await Promise.all(jobs);
  if (tiles.some((t) => !t.src)) return null;

  const P = ([lon, lat]: [number, number]) => `${(mercX(lon, z) - x0).toFixed(1)} ${(mercY(lat, z) - y0).toFixed(1)}`;
  const shapes = lines
    .map((l) => {
      const d = `M${l.map(P).join('L')}${polygon ? 'Z' : ''}`;
      return polygon
        ? `<path d="${d}" fill="${C.accent}" fill-opacity=".1" stroke="${C.accent}" stroke-width="5" stroke-linejoin="round"/>`
        : `<path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${C.accent}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
    })
    .join('');
  const pin = pts.length
    ? ''
    : `<path d="M${W / 2} ${H / 2}c-12-16-20-26-20-36a20 20 0 0 1 40 0c0 10-8 20-20 36z" fill="${C.accent}" stroke="${C.ink}" stroke-width="3"/><circle cx="${W / 2}" cy="${H / 2 - 36}" r="7" fill="#fff"/>`;
  // Scale bar: metres per pixel at this latitude and zoom.
  const mpp = (156543.03392 * Math.cos((((n + s) / 2) * Math.PI) / 180)) / 2 ** z;
  const barKm = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50].find((k) => (k * 1000) / mpp >= 70) ?? 50;
  const barPx = (barKm * 1000) / mpp;
  const overlay = svgUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
      <rect width="${W}" height="${H}" fill="#FFFFFF" fill-opacity=".18"/>
      ${shapes}${pin}
      <rect x="20" y="${H - 52}" width="${barPx + 70}" height="34" fill="#FFFFFF" fill-opacity=".85"/>
      <path d="M30 ${H - 30}H${30 + barPx}M30 ${H - 38}V${H - 22}M${30 + barPx} ${H - 38}V${H - 22}" stroke="${C.ink}" stroke-width="3"/>
      <text x="${38 + barPx}" y="${H - 28}" font-size="16" fill="${C.ink}" font-family="monospace">${barKm} km</text>
      <rect x="${W - 170}" y="${H - 26}" width="170" height="26" fill="#FFFFFF" fill-opacity=".85"/>
      <text x="${W - 10}" y="${H - 8}" font-size="14" fill="${C.ink}" font-family="sans-serif" text-anchor="end">© OpenStreetMap</text>
    </svg>`,
  );
  return { tiles: tiles.map((t) => ({ src: t.src!, x: t.x, y: t.y })), overlay, width: W, height: H };
}

/** A fish silhouette as a panel image, from an outline path in the 200 × 60 fish box. */
export function fishArt(outline: string): string {
  return svgUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="140" viewBox="-4 -6 208 72"><path d="${outline}" fill="${C.ink}"/></svg>`,
  );
}

export async function ogImage(opts: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  fish?: string[];
  art?: string | null;
  artWide?: boolean;
  /** Draw this place on a real map panel (falls back to the sketch if tiles fail). */
  map?: { geometry: Geometry | null; center: [number, number] | null };
  footer: string;
}) {
  const { eyebrow, title, fish = [], artWide, footer } = opts;
  // Two lines of subtitle fit; longer text ends at a word with an ellipsis instead of mid-word.
  const subtitle = opts.subtitle && opts.subtitle.length > 88 ? `${opts.subtitle.slice(0, 88).replace(/\s+\S*$/, '').replace(/[,;:–-]$/, '')}…` : opts.subtitle;
  const panel = opts.map ? await osmPanel(opts.map.geometry, opts.map.center) : null;
  const art = panel ? null : opts.map ? mapArt(opts.map.geometry, opts.map.center) : opts.art;
  const titleSize = title.length > 46 ? 54 : title.length > 28 ? 66 : 80;
  // Chips are ~14 px per character plus padding; the text column is ~620 px wide.
  let chipCount = 0;
  for (let used = 0; chipCount < fish.length && used + fish[chipCount].length * 13 + 50 <= (art || panel ? 560 : 980); chipCount++) used += fish[chipCount].length * 13 + 50;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: C.paper, color: C.ink, fontFamily: 'Plex', position: 'relative' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={CONTOURS} width={1200} height={630} style={{ position: 'absolute', left: 0, top: 0 }} alt="" />
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: art || panel ? '64px 40px 56px 72px' : '64px 0 56px 72px', width: art || panel ? 700 : 1100 }}>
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
            <div style={{ fontFamily: 'PlexMono', fontSize: 14, color: C.muted, letterSpacing: 0.5, whiteSpace: 'nowrap' }}>{footer}</div>
          </div>
        </div>
        {panel && (
          <div style={{ display: 'flex', position: 'absolute', right: 0, top: 0, width: panel.width, height: panel.height, overflow: 'hidden', borderLeft: `3px solid ${C.ink}` }}>
            {panel.tiles.map((t) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={`${t.x},${t.y}`} src={t.src} width={TILE} height={TILE} style={{ position: 'absolute', left: t.x, top: t.y }} alt="" />
            ))}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={panel.overlay} width={panel.width} height={panel.height} style={{ position: 'absolute', left: 0, top: 0 }} alt="" />
          </div>
        )}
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
