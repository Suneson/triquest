// sports-news: the club room's news table. Headlines (title, link, source, time, sport) from a few public sports
// feeds, per language, kept in public.sports_news and fetched again at most every 12 hours, so the app never waits
// on the news sites. Only headlines and links: the story opens on the site that wrote it.
import { createClient } from 'npm:@supabase/supabase-js@2';

const FEEDS: Record<string, [string, string, string][]> = {   // [sport, source, url]
  en: [
    ['run', 'BBC Sport', 'https://feeds.bbci.co.uk/sport/athletics/rss.xml'],
    ['bike', 'BBC Sport', 'https://feeds.bbci.co.uk/sport/cycling/rss.xml'],
    ['swim', 'BBC Sport', 'https://feeds.bbci.co.uk/sport/swimming/rss.xml'],
    ['tri', 'Triathlete', 'https://www.triathlete.com/feed/'],
    ['sport', 'BBC Sport', 'https://feeds.bbci.co.uk/sport/rss.xml'],
  ],
  es: [
    ['run', 'Marca', 'https://e00-marca.uecdn.es/rss/atletismo.xml'],
    ['bike', 'Marca', 'https://e00-marca.uecdn.es/rss/ciclismo.xml'],
    ['sport', 'Marca', 'https://e00-marca.uecdn.es/rss/portada.xml'],
    ['sport', 'AS', 'https://as.com/rss/tags/ultimas_noticias.xml'],
  ],
};
const FRESH_MS = 12 * 3600 * 1000;
const PER_FEED = 6;
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };

const unwrap = (s = '') => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '')
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).trim();
const tag = (xml: string, name: string) => unwrap(xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i'))?.[1]);

async function feed([sport, source, url]: [string, string, string]) {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'SprintVille-news/1.0' }, signal: AbortSignal.timeout(6000) });
    if (!r.ok) return [];
    const xml = await r.text();
    return [...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)].slice(0, PER_FEED).map(([it]) => {
      const link = tag(it, 'link') || (it.match(/<guid[^>]*>(https?:[^<]+)<\/guid>/i)?.[1] ?? '');
      const at = Date.parse(tag(it, 'pubDate') || tag(it, 'dc:date'));
      return { title: tag(it, 'title').slice(0, 200), link, source, sport, at: Number.isFinite(at) ? new Date(at).toISOString() : null };
    }).filter((x) => x.title && /^https:\/\//.test(x.link));
  } catch { return []; }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  let lang = 'en';
  try { lang = (await req.json())?.lang === 'es' ? 'es' : 'en'; } catch { /* no body */ }
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: row } = await db.from('sports_news').select('items, fetched_at').eq('lang', lang).maybeSingle();
  let items = row?.items ?? [];
  let at = row?.fetched_at ?? null;
  if (!at || Date.now() - Date.parse(at) > FRESH_MS || !items.length) {
    const got = (await Promise.all(FEEDS[lang].map(feed))).flat();
    const seen = new Set<string>();
    const fresh = got.filter((x) => !seen.has(x.title) && seen.add(x.title)).sort((a, b) => (b.at ?? '').localeCompare(a.at ?? '')).slice(0, 24);
    if (fresh.length) {
      items = fresh; at = new Date().toISOString();
      await db.from('sports_news').upsert({ lang, items, fetched_at: at });
    }
  }
  return new Response(JSON.stringify({ lang, at, items }), { headers: { ...cors, 'Content-Type': 'application/json' } });
});
