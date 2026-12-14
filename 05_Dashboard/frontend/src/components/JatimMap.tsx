import L from "leaflet";
import { useEffect, useRef } from "react";

export interface MapValue {
  color: string;
  label: string;
}

interface Props {
  values: Map<string, MapValue>;
  selectedId: string;
  onSelect: (regionId: string) => void;
  heightClass?: string;
}

let geojsonPromise: Promise<GeoJSON.FeatureCollection> | null = null;

function loadGeojson() {
  if (!geojsonPromise) {
    geojsonPromise = fetch("/data/jatim.geojson").then((res) => res.json()) as Promise<GeoJSON.FeatureCollection>;
  }
  return geojsonPromise;
}

export function JatimMap({ values, selectedId, onSelect, heightClass = "h-[420px]" }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.GeoJSON | null>(null);

  const latestRef = useRef({ values, selectedId, onSelect });
  latestRef.current = { values, selectedId, onSelect };

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, { scrollWheelZoom: false, attributionControl: false });
    mapRef.current = map;
    L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", { maxZoom: 10 }).addTo(map);

    let cancelled = false;
    loadGeojson().then((data) => {
      if (cancelled || !mapRef.current) return;

      const styleFor = (feature?: GeoJSON.Feature): L.PathOptions => {
        const regionId = String(feature?.properties?.region_id ?? "");
        const { values: current, selectedId: selected } = latestRef.current;
        const value = current.get(regionId);
        return {
          color: regionId === selected ? "#2F5DA8" : "#475569",
          weight: regionId === selected ? 3 : 0.8,
          fillColor: value?.color ?? "#cbd5e1",
          fillOpacity: 0.75,
        };
      };

      const layer = L.geoJSON(data, {
        style: styleFor,
        onEachFeature: (feature, leafletLayer) => {
          const regionId = String(feature.properties?.region_id ?? "");
          const name = String(feature.properties?.region_name ?? regionId);
          leafletLayer.on("click", () => latestRef.current.onSelect(regionId));
          leafletLayer.bindTooltip(() => {
            const value = latestRef.current.values.get(regionId);
            return `<strong>${name}</strong>${value ? `<br/>${value.label}` : ""}`;
          });
        },
      }).addTo(map);

      layerRef.current = layer;
      map.fitBounds(layer.getBounds(), { padding: [8, 8] });
    });

    return () => {
      cancelled = true;
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    layer.eachLayer((child) => {
      if (child instanceof L.Polygon || child instanceof L.Path) {
        const feature = (child as L.Layer & { feature?: GeoJSON.Feature }).feature;
        const regionId = String(feature?.properties?.region_id ?? "");
        const value = values.get(regionId);
        child.setStyle({
          color: regionId === selectedId ? "#2F5DA8" : "#475569",
          weight: regionId === selectedId ? 3 : 0.8,
          fillColor: value?.color ?? "#cbd5e1",
          fillOpacity: 0.75,
        });
      }
    });
  }, [values, selectedId]);

  // Leaflet needs a size fix when its tab becomes visible.
  useEffect(() => {
    const timer = window.setTimeout(() => mapRef.current?.invalidateSize(), 60);
    return () => window.clearTimeout(timer);
  }, [values]);

  return <div ref={containerRef} className={`z-0 w-full ${heightClass}`} aria-label="Peta Jawa Timur" />;
}
