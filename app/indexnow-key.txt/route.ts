/**
 * IndexNow key file (Bing, Yandex, Seznam … use it to trust our "these pages changed" pings).
 * The key is public by design; set INDEXNOW_KEY on the host and run `npm run seo:indexnow`.
 */
export function GET() {
  const key = process.env.INDEXNOW_KEY;
  if (!key) return new Response('Not configured', { status: 404 });
  return new Response(key, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
