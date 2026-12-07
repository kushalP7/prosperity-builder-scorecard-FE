/**
 * Vercel serverless proxy: /sitemap.xml → NestJS dynamic sitemap
 * (static pages + published CMS /report/:slug URLs).
 *
 * Env (Vercel project settings):
 *   API_ORIGIN or VITE_API_URL — e.g. https://api.roseassociates.com
 */
/// <reference types="node" />

function apiOrigin(): string {
  const raw = process.env.API_ORIGIN || process.env.VITE_API_URL || 'https://api.roseassociates.com';
  return String(raw).replace(/\/api\/v1\/?$/, '').replace(/\/+$/, '');
}

export default async function handler(
  _req: { method?: string },
  res: {
    setHeader: (k: string, v: string) => void;
    status: (code: number) => { send: (body: string) => void };
  },
) {
  try {
    const upstream = await fetch(`${apiOrigin()}/api/v1/sitemap.xml`, {
      headers: { Accept: 'application/xml' },
      signal: AbortSignal.timeout(8000),
    });
    const body = await upstream.text();
    if (!upstream.ok || !body.includes('<urlset')) {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.status(502).send('Sitemap upstream error');
      return;
    }
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.status(200).send(body);
  } catch {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).send('Sitemap upstream unavailable');
  }
}
