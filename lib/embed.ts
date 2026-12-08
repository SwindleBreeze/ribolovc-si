/** Height of the embedded forecast box, in pixels; the box is laid out to fit it at any width. */
export const EMBED_HEIGHT = 272;

export type EmbedTheme = 'auto' | 'light' | 'dark';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function embedSrc(siteUrl: string, lang: string, id: string, theme: EmbedTheme) {
  return `${siteUrl}/embed/${lang}/revirji/${id}${theme === 'auto' ? '' : `?theme=${theme}`}`;
}

/**
 * The snippet a club pastes into its website: the forecast box in an iframe, and under it a
 * plain link to the section page (an iframe's own links don't count as links from the host
 * site, the line below it does).
 */
export function embedCode(opts: { siteUrl: string; lang: string; id: string; theme: EmbedTheme; frameTitle: string; linkText: string }) {
  const { siteUrl, lang, id, theme, frameTitle, linkText } = opts;
  return [
    `<iframe src="${embedSrc(siteUrl, lang, id, theme)}" title="${esc(frameTitle)}" width="100%" height="${EMBED_HEIGHT}" style="border:0;max-width:720px;display:block" loading="lazy"></iframe>`,
    `<p style="margin:6px 0 0;font:13px/1.4 sans-serif"><a href="${siteUrl}/${lang}/revirji/${id}">${esc(linkText)}</a> · Ribolovc.si</p>`,
  ].join('\n');
}
