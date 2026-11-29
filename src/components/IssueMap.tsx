import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM, STATUS_MAP } from '../lib/constants';
import type { Issue, IssueStatus } from '../types/issue';

interface IssueMapProps {
  issues?: Issue[];
  center?: [number, number];
  zoom?: number;
  selectedPosition?: [number, number] | null;
  onSelectPosition?: (lat: number, lng: number) => void;
  onSelectIssue?: (issueId: string) => void;
  heightClassName?: string;
  ariaLabel?: string;
}

const STATUS_HEX: Record<IssueStatus, string> = {
  reported: '#d97706',
  acknowledged: '#0284c7',
  in_progress: '#4f46e5',
  resolved: '#059669',
  reopened: '#e11d48',
};

function createPinIcon(color: string, isPicker = false): L.DivIcon {
  const size = isPicker ? 22 : 16;
  return L.divIcon({
    className: 'nammafix-map-pin',
    html: `<span style="
      display:block;
      width:${size}px;
      height:${size}px;
      border-radius:9999px;
      background:${color};
      border:2.5px solid #ffffff;
      box-shadow:0 2px 6px rgba(15,23,42,0.35);
    "></span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function IssueMap({
  issues = [],
  center = DEFAULT_MAP_CENTER,
  zoom = DEFAULT_MAP_ZOOM,
  selectedPosition = null,
  onSelectPosition,
  onSelectIssue,
  heightClassName = 'h-80',
  ariaLabel = 'Community issues map',
}: IssueMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const issueLayerRef = useRef<L.LayerGroup | null>(null);
  const pickerMarkerRef = useRef<L.Marker | null>(null);
  const onSelectPositionRef = useRef(onSelectPosition);
  const onSelectIssueRef = useRef(onSelectIssue);

  onSelectPositionRef.current = onSelectPosition;
  onSelectIssueRef.current = onSelectIssue;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const issueLayer = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (onSelectPositionRef.current) {
        onSelectPositionRef.current(
          Number(e.latlng.lat.toFixed(6)),
          Number(e.latlng.lng.toFixed(6)),
        );
      }
    });

    mapRef.current = map;
    issueLayerRef.current = issueLayer;

    return () => {
      map.remove();
      mapRef.current = null;
      issueLayerRef.current = null;
      pickerMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update map center when explicit center prop changes significantly
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView(center, map.getZoom());
  }, [center]);

  // Render issue markers
  useEffect(() => {
    const layer = issueLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    for (const issue of issues) {
      const marker = L.marker([issue.latitude, issue.longitude], {
        icon: createPinIcon(STATUS_HEX[issue.status]),
        title: issue.title,
      });

      const statusLabel = STATUS_MAP[issue.status].label;
      const safeTitle = escapeHtml(issue.title);
      const safeLoc = escapeHtml(issue.location_label || 'Approximate location');

      const popupEl = document.createElement('div');
      popupEl.className = 'text-xs space-y-1 min-w-[180px]';
      popupEl.innerHTML = `
        <div class="font-semibold text-slate-900">${safeTitle}</div>
        <div class="text-slate-600">${safeLoc}</div>
        <div class="text-slate-700">Status: <strong>${escapeHtml(statusLabel)}</strong> · ${issue.confirmation_count} confirmations</div>
      `;

      if (onSelectIssueRef.current) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = 'Open issue details';
        btn.className =
          'mt-1.5 inline-block text-teal-700 font-medium underline cursor-pointer';
        btn.onclick = () => onSelectIssueRef.current?.(issue.id);
        popupEl.appendChild(btn);
      }

      marker.bindPopup(popupEl);
      marker.addTo(layer);
    }
  }, [issues]);

  // Render/update selected location picker marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!selectedPosition) {
      if (pickerMarkerRef.current) {
        pickerMarkerRef.current.remove();
        pickerMarkerRef.current = null;
      }
      return;
    }

    if (!pickerMarkerRef.current) {
      const marker = L.marker(selectedPosition, {
        icon: createPinIcon('#0f766e', true),
        draggable: Boolean(onSelectPosition),
        title: 'Selected issue location',
      }).addTo(map);

      if (onSelectPosition) {
        marker.on('dragend', () => {
          const pos = marker.getLatLng();
          onSelectPositionRef.current?.(
            Number(pos.lat.toFixed(6)),
            Number(pos.lng.toFixed(6)),
          );
        });
      }
      pickerMarkerRef.current = marker;
    } else {
      pickerMarkerRef.current.setLatLng(selectedPosition);
    }
  }, [selectedPosition, onSelectPosition]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={ariaLabel}
      className={`w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 ${heightClassName}`}
    />
  );
}
