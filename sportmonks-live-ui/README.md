# SportMonks Live UI (Next.js)

Ready-to-deploy Next.js app that fetches SportMonks livescores every **3 seconds**, proxies the API via a Next.js API route to avoid **CORS**, and displays a sticky-header table with search and column hide/show.

## Deploy (GitHub → Vercel)

1. Zip this folder and upload to a new GitHub repo.
2. In Vercel, **Import Project** → Select the repo → Framework: Next.js → Build Command: `npm run build` → Output Dir: `.next` (default).
3. (Optional) Add an environment variable `SPORTMONKS_LIVE_URL` to override the default API URL.
4. Deploy.

## Dev

```bash
npm i
npm run dev
```

Open http://localhost:3000

## Notes
- The server-side API route `/api/livescores` proxies to SportMonks to prevent CORS problems.
- The top status pill is **green** when the 3s refresh is working and **red** when fetch fails or is delayed.
- Sticky table header and left-most column, multi-line headers, search, and column toggles are included.
- Calculations follow your spec (speed APPM, max dangerous attacks by half, crosses blocked, etc.).
