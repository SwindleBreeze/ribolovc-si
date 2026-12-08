/**
 * Tells IndexNow search engines (Bing, Yandex, Seznam, Naver …) that every page in the
 * sitemap is new or changed, so they recrawl soon instead of eventually. Run after a deploy
 * that changes content (new domain, weekly section data):
 *   SITE_URL=https://ribolovc.si INDEXNOW_KEY=<same key as on the host> npm run seo:indexnow
 * Google does not use IndexNow; for Google, submit the sitemap once in Search Console.
 */
const site = (process.env.SITE_URL ?? '').replace(/\/$/, '');
const key = process.env.INDEXNOW_KEY;
if (!site || !key) {
  console.error('Set SITE_URL and INDEXNOW_KEY.');
  process.exit(1);
}

const keyRes = await fetch(`${site}/indexnow-key.txt`);
if (!keyRes.ok || (await keyRes.text()).trim() !== key) {
  console.error(`${site}/indexnow-key.txt does not serve this key – set INDEXNOW_KEY on the host and redeploy first.`);
  process.exit(1);
}

const xml = await (await fetch(`${site}/sitemap.xml`)).text();
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const host = new URL(site).host;
for (let i = 0; i < urls.length; i += 10000) {
  const urlList = urls.slice(i, i + 10000);
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host, key, keyLocation: `${site}/indexnow-key.txt`, urlList }),
  });
  console.log(`Submitted ${urlList.length} URLs: HTTP ${res.status}`);
}
