import React, { useEffect, useMemo, useRef, useState } from 'react';
import ColumnToggles from '@/components/ColumnToggles';
import DataTable from '@/components/DataTable';
import { transformFixture, flattenRow } from '@/lib/transform';

type ApiResponse = { data?: any[]; error?: any };

export default function Home() {
  const [raw, setRaw] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [lastFetchMs, setLastFetchMs] = useState<number>(0);
  const [search, setSearch] = useState('');
  const [hidden, setHidden] = useState<Record<string, boolean>>({});

  const lastStart = useRef<number>(0);

  async function fetchData() {
    lastStart.current = Date.now();
    try {
      const resp = await fetch('/api/livescores', { cache: 'no-store' });
      if (!resp.ok) throw new Error(`Upstream ${resp.status}`);
      const json: ApiResponse = await resp.json();
      setRaw(json?.data ?? []);
      setError(null);
    } catch (e: any) {
      setError(e?.message ?? 'Fetch failed');
    } finally {
      setLastFetchMs(Date.now() - lastStart.current);
    }
  }

  useEffect(() => {
    fetchData();
    const id = setInterval(fetchData, 3000); // 3 seconds
    return () => clearInterval(id);
  }, []);

  const rows = useMemo(() => {
    const fixtures = raw ?? [];
    const mapped = fixtures.map(transformFixture).map(flattenRow);
    const filtered = mapped.filter((r) =>
      String(r['Match']).toLowerCase().includes(search.toLowerCase())
    );
    return filtered;
  }, [raw, search]);

  const columns = useMemo(() => (rows[0] ? Object.keys(rows[0]) : []), [rows]);

  function toggle(col: string) {
    setHidden((h) => ({ ...h, [col]: !h[col] }));
  }

  const healthy = !error && lastFetchMs > 0 && lastFetchMs <= 3000 + 400; // 3s + tolerance
  return (
    <div className="container">
      <div className="topbar">
        <div style={{display:'flex', alignItems:'center'}}>
          <span className="statusDot" style={{background: healthy ? 'var(--ok)' : 'var(--bad)'}}></span>
          <strong>Live refresh</strong>
          <span className="small" style={{marginLeft: 8}}>
            {healthy ? 'OK' : 'Delayed/Failed'} · last {lastFetchMs}ms
          </span>
          {error && <span className="badge" style={{marginLeft:8}}>Error: {error}</span>}
        </div>
        <div className="controls">
          <input
            className="search"
            placeholder="Search match (e.g., Fluminense)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="panel" style={{marginBottom: 10}}>
        <div className="small" style={{marginBottom:6}}>Show/Hide columns</div>
        <ColumnToggles columns={columns} hidden={hidden} onToggle={toggle} />
      </div>

      <DataTable rows={rows} hidden={hidden} />
      <hr className="sep" />
      <div className="small">Header is sticky; first column is also sticky for readability. Multi-word headers wrap automatically.</div>
    </div>
  );
}
