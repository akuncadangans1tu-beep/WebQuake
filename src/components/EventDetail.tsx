import { useEffect, useState } from 'react';
import { Activity, Clock3, ExternalLink, Layers3, MapPin, Navigation, ShieldCheck, X } from 'lucide-react';
import type { Earthquake, WasmCore } from '../types';
import { formatDateTime, formatDepth, formatMagnitude, formatUtc } from '../lib/format';

interface EventDetailProps {
  event: Earthquake;
  core: WasmCore;
  wasmActive: boolean;
  onClose: () => void;
}

const magnitudeLabels = ['Micro', 'Minor', 'Moderate', 'Strong', 'Major'];
const depthLabels = ['Shallow', 'Intermediate', 'Deep'];

export default function EventDetail({ event, core, wasmActive, onClose }: EventDetailProps) {
  const [distance, setDistance] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');

  useEffect(() => {
    setDistance(null);
    setLocationError('');
    const onKeyDown = (keyboardEvent: KeyboardEvent) => {
      if (keyboardEvent.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [event.id, onClose]);

  const calculateDistance = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by this browser.');
      return;
    }
    setLocating(true);
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const value = core.haversineKm(
          position.coords.latitude,
          position.coords.longitude,
          event.latitude,
          event.longitude,
        );
        setDistance(value);
        setLocating(false);
      },
      () => {
        setLocationError('Location permission was not granted. You can allow it and try again.');
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  };

  const magnitude = event.magnitude ?? 0;
  const band = core.magnitudeBand(magnitude);

  return (
    <div className="modal-backdrop" onMouseDown={(mouseEvent) => {
      if (mouseEvent.target === mouseEvent.currentTarget) onClose();
    }}>
      <section className="event-modal" role="dialog" aria-modal="true" aria-labelledby="event-title">
        <button className="modal-close icon-button" onClick={onClose} aria-label="Close event details"><X size={19} /></button>
        <div className="event-modal-topline">
          <span className="section-kicker"><span className="status-dot" /> EVENT DETAIL</span>
          <span className="event-id">{event.id}</span>
        </div>
        <div className="event-modal-hero">
          <div className={`magnitude-orb band-${band}`}>{formatMagnitude(event.magnitude)}</div>
          <div>
            <div className="event-band-label">{magnitudeLabels[band]} earthquake</div>
            <h2 id="event-title">{event.place}</h2>
            <div className="event-modal-time"><Clock3 size={14} /> {formatDateTime(event.time)} UTC</div>
          </div>
        </div>

        <div className="event-fact-grid">
          <div className="event-fact"><MapPin size={17} /><span>Coordinates</span><strong>{event.latitude.toFixed(3)}°, {event.longitude.toFixed(3)}°</strong></div>
          <div className="event-fact"><Layers3 size={17} /><span>Depth</span><strong>{formatDepth(event.depth)}</strong></div>
          <div className="event-fact"><Activity size={17} /><span>Magnitude type</span><strong>{event.magType || 'Not reported'}</strong></div>
          <div className="event-fact"><ShieldCheck size={17} /><span>Significance</span><strong>{event.significance} / 1000</strong></div>
        </div>

        <div className="wasm-callout">
          <div className="wasm-callout-heading"><span className="wasm-chip">WASM</span><strong>Geospatial core</strong><span className={`core-online ${wasmActive ? '' : 'fallback'}`}>{wasmActive ? '● online' : '● JS fallback'}</span></div>
          <div className="wasm-facts">
            <span>Magnitude class <b>{magnitudeLabels[band]}</b></span>
            <span>Depth class <b>{depthLabels[core.depthBand(event.depth)]}</b></span>
            <span>Event age <b>{core.ageMinutes(event.time, Date.now()) < 60 ? `${Math.round(core.ageMinutes(event.time, Date.now()))} min` : `${(core.ageMinutes(event.time, Date.now()) / 60).toFixed(1)} hr`}</b></span>
          </div>
          <div className="distance-tool">
            <button className="text-button" onClick={calculateDistance} disabled={locating}>
              <Navigation size={14} /> {locating ? 'Locating…' : distance == null ? 'Distance from my device' : 'Recalculate distance'}
            </button>
            {distance != null && <strong>{distance < 1000 ? `${Math.round(distance)} km` : `${(distance / 1000).toFixed(1)}k km`}</strong>}
          </div>
          {locationError && <p className="location-error">{locationError}</p>}
        </div>

        <div className="event-modal-footer">
          <span>Catalog status: <b>{event.status}</b>{event.tsunami ? ' · Tsunami flag' : ''}</span>
          <a href={event.url} target="_blank" rel="noreferrer" className="primary-button small">Open USGS event <ExternalLink size={14} /></a>
        </div>
        <div className="modal-utc">Origin time (UTC): {formatUtc(event.time, true)}</div>
      </section>
    </div>
  );
}
