import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Cpu,
  Database,
  Globe2,
  Info,
  Radio,
  RefreshCw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import Globe from './components/Globe';
import EventDetail from './components/EventDetail';
import { getFallbackEarthquakes } from './data/fallback';
import { FEED_LABELS, fetchEarthquakes } from './lib/earthquakes';
import { fallbackCore, loadWasmCore } from './lib/wasm';
import { formatMagnitude, formatUtc, relativeTime, shortPlace } from './lib/format';
import type { DataMode, Earthquake, FeedKey, WasmCore } from './types';

const bandNames = ['Micro', 'Minor', 'Moderate', 'Strong', 'Major'];
const distributionLabels = ['< 2', '2–3.9', '4–4.9', '5–5.9', '6+'];

function App() {
  const [feed, setFeed] = useState<FeedKey>('day');
  const [events, setEvents] = useState<Earthquake[]>(() => getFallbackEarthquakes());
  const [mode, setMode] = useState<DataMode>('loading');
  const [error, setError] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const [core, setCore] = useState<WasmCore>(fallbackCore);
  const [wasmMode, setWasmMode] = useState<'loading' | 'wasm' | 'fallback'>('loading');
  const [selectedEvent, setSelectedEvent] = useState<Earthquake | null>(null);
  const [query, setQuery] = useState('');
  const [minimumMagnitude, setMinimumMagnitude] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [aboutOpen, setAboutOpen] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let mounted = true;
    loadWasmCore()
      .then((loadedCore) => {
        if (!mounted) return;
        setCore(loadedCore);
        setWasmMode('wasm');
      })
      .catch(() => {
        if (!mounted) return;
        setCore(fallbackCore);
        setWasmMode('fallback');
      });
    return () => { mounted = false; };
  }, []);

  const loadFeed = useCallback(async (requestedFeed: FeedKey, signal: AbortSignal) => {
    setIsRefreshing(true);
    try {
      const nextEvents = await fetchEarthquakes(requestedFeed, signal);
      if (signal.aborted) return;
      setEvents(nextEvents);
      setMode('live');
      setError('');
      setLastUpdated(Date.now());
    } catch (requestError) {
      if (signal.aborted) return;
      setMode('demo');
      setEvents(getFallbackEarthquakes());
      setError(requestError instanceof Error ? requestError.message : 'The live feed is unavailable.');
    } finally {
      if (!signal.aborted) setIsRefreshing(false);
    }
  }, []);

  const startRequest = useCallback(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    void loadFeed(feed, controller.signal);
  }, [feed, loadFeed]);

  useEffect(() => {
    setSelectedEvent(null);
    setEvents(getFallbackEarthquakes());
    setMode('loading');
    setError('');
    setLastUpdated(null);
    startRequest();
    const interval = window.setInterval(startRequest, 60_000);
    return () => {
      abortRef.current?.abort();
      window.clearInterval(interval);
    };
  }, [feed, startRequest]);

  const refresh = startRequest;
  const closeEvent = useCallback(() => setSelectedEvent(null), []);

  const filteredEvents = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return events.filter((event) => {
      const matchesQuery = !normalizedQuery || `${event.place} ${event.id}`.toLowerCase().includes(normalizedQuery);
      const matchesMagnitude = event.magnitude != null && event.magnitude >= minimumMagnitude;
      return matchesQuery && (minimumMagnitude === 0 || matchesMagnitude);
    });
  }, [events, minimumMagnitude, query]);

  const stats = useMemo(() => {
    const largest = events.reduce<Earthquake | null>((current, event) => {
      if (event.magnitude == null) return current;
      if (!current || (current.magnitude ?? -Infinity) < event.magnitude) return event;
      return current;
    }, null);
    return {
      total: events.length,
      strong: events.filter((event) => (event.magnitude ?? 0) >= 4.5).length,
      significant: events.filter((event) => event.significance >= 600).length,
      largest,
    };
  }, [events]);

  const distribution = useMemo(() => {
    const counts = [0, 0, 0, 0, 0];
    for (const event of events) counts[core.magnitudeBand(event.magnitude ?? 0)] += 1;
    return counts;
  }, [core, events]);
  const distributionMax = Math.max(1, ...distribution);

  const statusLabel = mode === 'live' ? 'LIVE · USGS' : mode === 'demo' ? 'DEMO DATA' : 'CONNECTING';
  const wasmLabel = wasmMode === 'wasm' ? 'WASM online' : wasmMode === 'fallback' ? 'JS fallback' : 'Loading WASM';

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#overview" aria-label="WebQuake home">
          <span className="brand-mark"><Activity size={23} strokeWidth={2.2} /></span>
          <span className="brand-type"><strong>WEBQUAKE</strong><small>GLOBAL SEISMIC MONITOR</small></span>
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          <a className="nav-link active" href="#overview">Overview</a>
          <a className="nav-link" href="#events">Earthquakes</a>
          <button className="nav-link nav-button" onClick={() => setAboutOpen(true)}>About</button>
        </nav>
        <div className="topbar-right">
          <div className="utc-clock"><Clock3 size={14} /><span>{formatUtc(now, true)} <b>UTC</b></span></div>
          <div className={`feed-status ${mode}`}><span className="status-dot" />{statusLabel}</div>
        </div>
      </header>

      <main id="overview">
        <section className="hero-section">
          <div className="hero-copy">
            <div className="eyebrow"><span /> GLOBAL NETWORK <b>/</b> LIVE CATALOG</div>
            <h1>Earthquakes, <span>in real time.</span></h1>
            <p>Explore worldwide seismic activity through an interactive globe.<br className="desktop-break" /> Built for the browser. Powered by WebAssembly.</p>
          </div>
          <div className="hero-actions">
            <label className="feed-picker"><Database size={16} /><span className="sr-only">Feed window</span><select value={feed} onChange={(event) => setFeed(event.target.value as FeedKey)}><option value="hour">Past hour</option><option value="day">Past 24 hours</option><option value="week">Past 7 days</option></select></label>
            <button className="refresh-button" onClick={refresh} disabled={isRefreshing}><RefreshCw size={16} className={isRefreshing ? 'spinning' : ''} />{isRefreshing ? 'Refreshing' : 'Refresh'}</button>
          </div>
        </section>

        <div className="catalog-meta">
          <span><Radio size={14} /> USGS All Earthquakes <b>·</b> {FEED_LABELS[feed]}</span>
          <span>{lastUpdated ? `Last synced ${formatUtc(lastUpdated)} UTC` : 'Establishing secure feed connection…'}<i className="meta-separator" />{wasmLabel}</span>
        </div>

        {mode === 'demo' && (
          <div className="notice-banner warning"><AlertTriangle size={17} /><span><strong>Offline preview.</strong> The USGS feed could not be loaded ({error}). Showing labelled sample data.</span><button onClick={refresh}>Try again <ArrowUpRight size={14} /></button></div>
        )}
        {mode === 'loading' && <div className="notice-banner info"><span className="loading-pulse" /><span>Connecting to the live USGS catalog. Sample markers are shown until the feed arrives.</span></div>}

        <section className="stats-grid" aria-label="Earthquake summary">
          <article className="stat-card panel"><div className="stat-icon mint"><Activity size={19} /></div><div className="stat-content"><span>EVENTS IN WINDOW</span><strong>{stats.total}</strong><small>{FEED_LABELS[feed]} · all magnitudes</small></div><div className="stat-decoration bars"><i /><i /><i /><i /><i /></div></article>
          <article className="stat-card panel"><div className="stat-icon amber"><Zap size={19} /></div><div className="stat-content"><span>STRONG EVENTS</span><strong>{stats.strong}</strong><small>Magnitude 4.5 and above</small></div><div className="stat-decoration pulse-ring" /></article>
          <article className="stat-card panel"><div className="stat-icon coral"><ShieldAlert size={19} /></div><div className="stat-content"><span>SIGNIFICANT</span><strong>{stats.significant}</strong><small>USGS significance ≥ 600</small></div><div className="stat-decoration shield-line" /></article>
          <article className="stat-card panel"><div className="stat-icon blue"><Waves size={19} /></div><div className="stat-content"><span>LARGEST EVENT</span><strong className="stat-magnitude">{formatMagnitude(stats.largest?.magnitude ?? null)}<small>M</small></strong><small title={stats.largest?.place}>{stats.largest ? shortPlace(stats.largest.place, 27) : 'No event reported'}</small></div><div className="stat-decoration wave-line">⌁</div></article>
        </section>

        <div className="dashboard-grid">
          <Globe events={events} selectedId={selectedEvent?.id ?? null} onSelect={setSelectedEvent} core={core} />
          <aside className="activity-panel panel" id="activity">
            <div className="panel-heading activity-heading"><div><div className="section-kicker"><span className="status-dot" /> CATALOG FEED</div><h2>Latest activity</h2></div><span className="count-badge">{filteredEvents.length}</span></div>
            <div className="activity-controls">
              <label className="search-box"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search location or ID…" aria-label="Search earthquakes" />{query && <button onClick={() => setQuery('')} aria-label="Clear search"><X size={13} /></button>}</label>
              <label className="filter-select"><SlidersHorizontal size={14} /><select value={minimumMagnitude} onChange={(event) => setMinimumMagnitude(Number(event.target.value))} aria-label="Filter by magnitude"><option value="0">All magnitudes</option><option value="4.5">M4.5+</option><option value="6">M6+</option></select></label>
            </div>
            <div className="activity-list">
              {filteredEvents.slice(0, 7).map((event) => {
                const band = core.magnitudeBand(event.magnitude ?? 0);
                return <button className="activity-item" key={event.id} onClick={() => setSelectedEvent(event)}><span className={`magnitude-badge band-${band}`}>{formatMagnitude(event.magnitude)}</span><span className="activity-item-copy"><strong>{shortPlace(event.place, 38)}</strong><small>{relativeTime(event.time, now)} <i>·</i> {event.depth.toFixed(0)} km deep</small></span><ChevronRight className="activity-chevron" size={16} /></button>;
              })}
              {!filteredEvents.length && <div className="empty-state"><Search size={22} /><strong>No matching events</strong><span>Try another location or magnitude filter.</span></div>}
            </div>
            <div className="activity-footer"><span><span className="status-dot" />{mode === 'live' ? 'Updating every 60 seconds' : 'Catalog preview'}</span><a href="#events">View all <ArrowUpRight size={13} /></a></div>
          </aside>
        </div>

        <div className="bottom-grid" id="events">
          <section className="event-table-panel panel">
            <div className="panel-heading"><div><div className="section-kicker">RECENT CATALOG</div><h2>Earthquake log</h2></div><span className="panel-caption">Sorted by origin time</span></div>
            <div className="table-scroll"><table><thead><tr><th>MAG</th><th>LOCATION</th><th>ORIGIN TIME (UTC)</th><th>DEPTH</th><th>SIGNIFICANCE</th><th><span className="sr-only">Open</span></th></tr></thead><tbody>
              {filteredEvents.slice(0, 8).map((event) => {
                const band = core.magnitudeBand(event.magnitude ?? 0);
                return <tr key={event.id}><td><span className={`table-magnitude band-${band}`}>{formatMagnitude(event.magnitude)}</span></td><td><button className="table-location" onClick={() => setSelectedEvent(event)}>{event.place}<span>{event.id}</span></button></td><td><span className="table-time">{formatUtc(event.time)}<small>{formatUtc(event.time).slice(0, 2)}:{formatUtc(event.time).slice(3, 5)} UTC</small></span></td><td>{event.depth.toFixed(0)} km</td><td><span className={`significance ${event.significance >= 600 ? 'high' : ''}`}>{event.significance}</span></td><td><button className="row-open" onClick={() => setSelectedEvent(event)} aria-label={`Open ${event.place}`}><ChevronRight size={16} /></button></td></tr>;
              })}
            </tbody></table></div>
            {!filteredEvents.length && <div className="empty-state table-empty"><Search size={22} /><strong>No matching events</strong><span>Clear your filters to see the catalog.</span></div>}
          </section>

          <section className="distribution-panel panel">
            <div className="panel-heading"><div><div className="section-kicker">WASM ANALYSIS</div><h2>Magnitude mix</h2></div><Cpu size={18} className="muted-icon" /></div>
            <p className="panel-description">Event count by magnitude band</p>
            <div className="distribution-chart" aria-label="Magnitude distribution chart">
              {distribution.map((count, index) => <div className="distribution-column" key={distributionLabels[index]}><span className="bar-value">{count}</span><div className="bar-track"><div className={`distribution-bar bar-${index}`} style={{ height: `${Math.max(5, (count / distributionMax) * 100)}%` }} /></div><span>{distributionLabels[index]}</span></div>)}
            </div>
            <div className="distribution-footer"><span><i className="legend-dot mint-bg" />{events.filter((event) => (event.magnitude ?? 0) >= 4.5).length} events M4.5+</span><span>Core v{core.coreVersion()}</span></div>
          </section>
        </div>

        <section className="network-strip panel" aria-label="System status">
          <div><span className="network-icon"><Globe2 size={17} /></span><span><small>DATA SOURCE</small><strong>USGS real-time catalog</strong></span><span className={`network-state ${mode}`}>{mode === 'live' ? 'Connected' : mode === 'demo' ? 'Offline sample' : 'Connecting'}</span></div>
          <div><span className="network-icon"><Cpu size={17} /></span><span><small>COMPUTATION</small><strong>WebAssembly core</strong></span><span className={`network-state ${wasmMode === 'wasm' ? 'live' : ''}`}>{wasmMode === 'wasm' ? 'Active' : wasmMode === 'fallback' ? 'Fallback' : 'Loading'}</span></div>
          <div><span className="network-icon"><CheckCircle2 size={17} /></span><span><small>DEPLOYMENT</small><strong>Static · GitHub Pages ready</strong></span><span className="network-state live">Ready</span></div>
        </section>
      </main>

      <footer className="footer"><div><span className="footer-brand">WEBQUAKE</span><span>Independent browser prototype · Not affiliated with GlobalQuake or USGS.</span></div><span>For monitoring & education only — not an early-warning system. <button onClick={() => setAboutOpen(true)}>Read the architecture notes <ArrowUpRight size={12} /></button></span></footer>

      {selectedEvent && <EventDetail event={selectedEvent} core={core} wasmActive={wasmMode === 'wasm'} onClose={closeEvent} />}
      {aboutOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setAboutOpen(false); }}><section className="about-modal" role="dialog" aria-modal="true" aria-labelledby="about-title"><button className="modal-close icon-button" onClick={() => setAboutOpen(false)} aria-label="Close about dialog"><X size={19} /></button><div className="section-kicker"><Info size={14} /> ARCHITECTURE NOTES</div><h2 id="about-title">A browser-native seismic monitor.</h2><p>WebQuake is an independent MVP inspired by GlobalQuake. It uses the public USGS GeoJSON catalog, an interactive canvas globe, and a small AssemblyScript core compiled to WebAssembly.</p><div className="about-grid"><div><strong>What runs in WASM?</strong><p>Great-circle distance, magnitude/depth classification, event age, and display normalization. The UI and network layer remain TypeScript.</p></div><div><strong>Why not the whole Java app?</strong><p>The archived GlobalQuake v0.11 code is a Java 17 desktop application with Swing, SeedLink, waveform processing, and native/GPU dependencies. It cannot be dropped into a static Pages site as-is.</p></div><div><strong>Live data & limitations</strong><p>The browser polls USGS every 60 seconds. Raw SeedLink TCP streams need a WebSocket/HTTP backend. This prototype does not provide GlobalQuake early warnings or waveform detection.</p></div><div><strong>GitHub Pages</strong><p>The production build is static and includes the checked-in WASM asset. Actions deploys <code>dist</code> after merging to <code>main</code>; no server runtime is required.</p></div></div><div className="about-links"><a href="https://github.com/xspanger3770/GlobalQuake" target="_blank" rel="noreferrer">GlobalQuake source <ArrowUpRight size={14} /></a><a href="https://earthquake.usgs.gov/earthquakes/feed/v1.0/" target="_blank" rel="noreferrer">USGS feeds <ArrowUpRight size={14} /></a></div></section></div>}
    </div>
  );
}

export default App;
