import { useEffect, useRef, useState } from 'react';
import { geoDistance, geoGraticule10, geoOrthographic, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import worldData from 'world-atlas/land-110m.json';
import { Minus, Plus, RotateCcw, RotateCw } from 'lucide-react';
import type { Earthquake, WasmCore } from '../types';

interface GlobeProps {
  events: Earthquake[];
  selectedId: string | null;
  onSelect: (event: Earthquake) => void;
  core: WasmCore;
}

const landFeature = feature(
  worldData as never,
  (worldData as unknown as { objects: { land: never } }).objects.land,
);

const bandColors = ['#78929b', '#78e6c3', '#f2c56b', '#ff9866', '#ff6473'];

function eventColor(event: Earthquake, core: WasmCore): string {
  return bandColors[core.magnitudeBand(event.magnitude ?? 0)] ?? bandColors[0];
}

function isVisible(event: Earthquake, rotation: [number, number]): boolean {
  return geoDistance(
    [event.longitude, event.latitude],
    [-rotation[0], -rotation[1]],
  ) <= Math.PI / 2 + 0.015;
}

export default function Globe({ events, selectedId, onSelect, core }: GlobeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const projectionRef = useRef<ReturnType<typeof geoOrthographic> | null>(null);
  const rotationRef = useRef<[number, number]>([15, -18]);
  const eventsRef = useRef(events);
  const selectedRef = useRef(selectedId);
  const coreRef = useRef(core);
  const dragRef = useRef({ active: false, x: 0, y: 0, moved: false });
  const [size, setSize] = useState({ width: 720, height: 460 });
  const [rotation, setRotation] = useState<[number, number]>([15, -18]);
  const [zoom, setZoom] = useState(1);
  const [autoRotate, setAutoRotate] = useState(false);

  useEffect(() => {
    eventsRef.current = events;
    selectedRef.current = selectedId;
    coreRef.current = core;
  }, [events, selectedId, core]);

  useEffect(() => {
    rotationRef.current = rotation;
  }, [rotation]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const updateSize = () => {
      const rect = element.getBoundingClientRect();
      setSize({
        width: Math.max(280, rect.width),
        height: Math.max(280, rect.height),
      });
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!autoRotate) return;
    const timer = window.setInterval(() => {
      setRotation((current) => [(current[0] - 0.35 + 360) % 360, current[1]]);
    }, 50);
    return () => window.clearInterval(timer);
  }, [autoRotate]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size.width * ratio);
    canvas.height = Math.round(size.height * ratio);
    const context = canvas.getContext('2d');
    if (!context) return;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, size.width, size.height);

    const radius = Math.min(size.width, size.height) * 0.405 * zoom;
    const projection = geoOrthographic()
      .translate([size.width / 2, size.height / 2])
      .scale(radius)
      .rotate([rotation[0], rotation[1], 0])
      .clipAngle(90)
      .precision(0.4);
    projectionRef.current = projection;
    const path = geoPath(projection, context);

    // Ocean sphere with a subtle radial light source.
    const ocean = context.createRadialGradient(
      size.width * 0.38,
      size.height * 0.28,
      radius * 0.05,
      size.width / 2,
      size.height / 2,
      radius * 1.15,
    );
    ocean.addColorStop(0, '#173b47');
    ocean.addColorStop(0.55, '#102b37');
    ocean.addColorStop(1, '#091b25');
    context.beginPath();
    path({ type: 'Sphere' } as never);
    context.fillStyle = ocean;
    context.fill();
    context.lineWidth = 1;
    context.strokeStyle = '#35616a';
    context.stroke();

    // Graticule makes rotation and the spherical projection legible.
    context.beginPath();
    path(geoGraticule10() as never);
    context.strokeStyle = 'rgba(112, 175, 181, 0.16)';
    context.lineWidth = 0.7;
    context.stroke();

    context.beginPath();
    path(landFeature as never);
    context.fillStyle = '#24505a';
    context.fill();
    context.strokeStyle = '#3b7078';
    context.lineWidth = 0.65;
    context.stroke();

    // Draw back-to-front by magnitude so large events remain easy to find.
    const visibleEvents = events
      .filter((event) => isVisible(event, rotation))
      .sort((a, b) => (a.magnitude ?? 0) - (b.magnitude ?? 0));
    for (const event of visibleEvents) {
      const point = projection([event.longitude, event.latitude]);
      if (!point) continue;
      const [x, y] = point;
      const magnitude = event.magnitude ?? 0;
      const color = eventColor(event, core);
      const dotRadius = 2.4 + Math.max(0, magnitude) * 1.25;
      const selected = event.id === selectedId;

      context.save();
      context.shadowColor = color;
      context.shadowBlur = magnitude >= 4.5 ? 15 : 7;
      context.beginPath();
      context.arc(x, y, dotRadius, 0, Math.PI * 2);
      context.fillStyle = color;
      context.fill();
      context.restore();

      context.beginPath();
      context.arc(x, y, dotRadius + 2.5, 0, Math.PI * 2);
      context.strokeStyle = selected ? '#f4fffc' : `${color}66`;
      context.lineWidth = selected ? 1.8 : 1;
      context.stroke();

      if (selected || magnitude >= 6) {
        const label = event.place.length > 32 ? `${event.place.slice(0, 31)}…` : event.place;
        context.font = '600 11px "DM Sans", sans-serif';
        const labelWidth = context.measureText(label).width;
        const labelX = Math.min(x + dotRadius + 8, size.width - labelWidth - 12);
        const labelY = Math.max(y - dotRadius - 8, 16);
        context.fillStyle = 'rgba(5, 18, 25, 0.88)';
        context.fillRect(labelX - 5, labelY - 12, labelWidth + 10, 18);
        context.fillStyle = '#e5f5f1';
        context.fillText(label, labelX, labelY);
      }
    }
  }, [core, events, rotation, selectedId, size, zoom]);

  const selectAtPointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const projection = projectionRef.current;
    if (!canvas || !projection) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let nearest: Earthquake | undefined;
    let nearestDistance = 18;
    for (const event of eventsRef.current) {
      if (!isVisible(event, rotationRef.current)) continue;
      const point = projection([event.longitude, event.latitude]);
      if (!point) continue;
      const distance = Math.hypot(point[0] - x, point[1] - y);
      if (distance < nearestDistance) {
        nearest = event;
        nearestDistance = distance;
      }
    }
    if (nearest) onSelect(nearest);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, x: event.clientX, y: event.clientY, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag.active) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
    drag.x = event.clientX;
    drag.y = event.clientY;
    setRotation((current) => {
      const next: [number, number] = [
        (current[0] + dx * 0.35 + 360) % 360,
        Math.max(-80, Math.min(80, current[1] - dy * 0.35)),
      ];
      rotationRef.current = next;
      return next;
    });
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (!wasMoved) selectAtPointer(event.clientX, event.clientY);
  };

  const resetView = () => {
    setRotation([15, -18]);
    setZoom(1);
    setAutoRotate(false);
  };

  return (
    <section className="globe-card panel" aria-label="Interactive earthquake globe">
      <div className="panel-heading globe-heading">
        <div>
          <div className="section-kicker"><span className="status-dot" /> LIVE GLOBE</div>
          <h2>Global activity</h2>
        </div>
        <div className="globe-tools">
          <button className={`icon-button ${autoRotate ? 'active' : ''}`} onClick={() => setAutoRotate((value) => !value)} title={autoRotate ? 'Stop rotation' : 'Auto rotate'} aria-label={autoRotate ? 'Stop rotation' : 'Auto rotate'}>
            <RotateCw size={16} />
          </button>
          <button className="icon-button" onClick={() => setZoom((value) => Math.min(1.8, value + 0.15))} title="Zoom in" aria-label="Zoom in"><Plus size={16} /></button>
          <button className="icon-button" onClick={() => setZoom((value) => Math.max(0.65, value - 0.15))} title="Zoom out" aria-label="Zoom out"><Minus size={16} /></button>
          <button className="icon-button" onClick={resetView} title="Reset view" aria-label="Reset view"><RotateCcw size={16} /></button>
        </div>
      </div>
      <div className="globe-canvas-wrap" ref={containerRef}>
        <canvas
          ref={canvasRef}
          className="globe-canvas"
          style={{ width: size.width, height: size.height }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => { dragRef.current.active = false; }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft') setRotation((current) => [current[0] - 5, current[1]]);
            if (event.key === 'ArrowRight') setRotation((current) => [current[0] + 5, current[1]]);
            if (event.key === 'ArrowUp') setRotation((current) => [current[0], Math.min(80, current[1] + 5)]);
            if (event.key === 'ArrowDown') setRotation((current) => [current[0], Math.max(-80, current[1] - 5)]);
          }}
          tabIndex={0}
          aria-label="Drag to rotate the globe. Select a earthquake marker to view details."
        />
        <div className="globe-hint"><span className="mouse-icon">↔</span> DRAG TO ROTATE <span className="hint-divider">/</span> SCROLL TO EXPLORE</div>
        <div className="globe-coordinate">90°N <span>·</span> 0° <span>·</span> 90°S</div>
      </div>
      <div className="globe-footer">
        <div className="magnitude-legend">
          <span>MAGNITUDE</span>
          {['&lt; 2', '2–3.9', '4–4.9', '5–5.9', '6+'].map((label, index) => (
            <span className="legend-item" key={label}><i style={{ background: bandColors[index] }} />{label}</span>
          ))}
        </div>
        <span className="globe-count">{events.length} markers</span>
      </div>
    </section>
  );
}
