import type { NextApiRequest, NextApiResponse } from 'next';

// We proxy the external API to avoid browser CORS and keep refresh stable.
// URL and token are taken from environment variable for safety but we also include a fallback.
const RAW_URL = process.env.SPORTMONKS_LIVE_URL ??
  "https://api.sportmonks.com/v3/football/livescores/inplay?api_token=0m3wQMYU2HJdR6FmEFIkeCPtQhCS42wogMnxfcTeFc9iktmiSiFlDj2gavhm&include=periods;scores;trends;participants;statistics&filters=fixtureStatisticTypes:34,42,43,44,45,52,58,83,98,99;trendTypes:34,42,43,44,45,52,58,83,98,99&timezone=Europe/London&populate=400";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const upstream = await fetch(RAW_URL, {
      // Ensure no caching to respect 3s real-time refresh
      cache: 'no-store',
      headers: { 'accept': 'application/json' },
    });

    const text = await upstream.text();
    // Pass through status from upstream if not 2xx
    res.status(upstream.status).setHeader('Content-Type', 'application/json').send(text);
  } catch (err: any) {
    res.status(500).json({ error: 'Proxy error', detail: err?.message ?? String(err) });
  }
}
