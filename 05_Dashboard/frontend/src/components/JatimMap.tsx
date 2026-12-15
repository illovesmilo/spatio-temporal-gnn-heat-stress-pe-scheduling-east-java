import L from "leaflet";
import { useEffect, useRef } from "react";
import { useText } from "../i18n";
import { mapText } from "../i18n/map";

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

const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services";
const tile = (service: string) => `${ESRI}/${service}/MapServer/tile/{z}/{y}/{x}`;
const BASE = { light: tile("Ocean/World_Ocean_Base"), dark: tile("Canvas/World_Dark_Gray_Base") };
const RELIEF = tile("World_Shaded_Relief");

const isDark = () => document.documentElement.classList.contains("dark");

let geojsonPromise: Promise<GeoJSON.FeatureCollection> | null = null;

function loadGeojson() {
  if (!geojsonPromise) {
    geojsonPromise = fetch("/jawa_timur_35_batas_kabkota.geojson").then((res) => res.json()) as Promise<GeoJSON.FeatureCollection>;
  }
  return geojsonPromise;
}

function getRegionId(feature?: GeoJSON.Feature): string {
  return String(feature?.properties?.region_id ?? feature?.properties?.code ?? "").replace(".", "");
}

function styleFor(regionId: string, values: Map<string, MapValue>, selectedId: string): L.PathOptions {
  const selected = regionId === selectedId;
  return {
    color: selected ? "#0ea5e9" : "#ffffff",
    weight: selected ? 3 : 1,
    opacity: selected ? 1 : 0.8,
    fillColor: values.get(regionId)?.color ?? "#cbd5e1",
    fillOpacity: 0.72,
  };
}

export function JatimMap({ values, selectedId, onSelect, heightClass = "h-[420px]" }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.GeoJSON | null>(null);
  const s = useText(mapText);

  const latestRef = useRef({ values, selectedId, onSelect });
  latestRef.current = { values, selectedId, onSelect };

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, { scrollWheelZoom: false, zoomSnap: 0.25, minZoom: 6, maxZoom: 11 });
    map.attributionControl.setPrefix(false);
    mapRef.current = map;

    // Land and sea, with hillshade blended on top in dark mode.
    map.createPane("relief").classList.add("map-relief");
    L.tileLayer(RELIEF, { pane: "relief", maxNativeZoom: 13 }).addTo(map);

    // Swap the layer on theme change: Leaflet 1.9 setUrl() redraws at a fractional zoom and breaks tile URLs.
    let dark = isDark();
    const baseLayer = () => L.tileLayer(BASE[dark ? "dark" : "light"], { maxNativeZoom: 10 }).addTo(map);
    let base = baseLayer();

    const themeObserver = new MutationObserver(() => {
      if (isDark() === dark) return;
      dark = isDark();
      base.remove();
      base = baseLayer();
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    let cancelled = false;
    loadGeojson().then((data) => {
      if (cancelled || !mapRef.current) return;

      const layer = L.geoJSON(data, {
        style: (feature) => {
          const { values: current, selectedId: selected } = latestRef.current;
          return styleFor(getRegionId(feature), current, selected);
        },
        onEachFeature: (feature, leafletLayer) => {
          const regionId = getRegionId(feature);
          const name = String(feature.properties?.region_name ?? feature.properties?.name ?? regionId);
          leafletLayer.on("click", () => latestRef.current.onSelect(regionId));
          leafletLayer.bindTooltip(() => {
            const value = latestRef.current.values.get(regionId);
            return value ? value.label : `<strong>${name}</strong>`;
          }, { sticky: true });
        },
      }).addTo(map);

      layerRef.current = layer;
      map.invalidateSize();
      map.fitBounds(layer.getBounds(), { padding: [16, 16] });
      map.setMaxBounds(layer.getBounds().pad(0.6));
    });

    return () => {
      cancelled = true;
      themeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  // Attribution lives on the control so it can follow the language.
  useEffect(() => {
    const control = mapRef.current?.attributionControl;
    control?.addAttribution(s.attribution);
    return () => {
      control?.removeAttribution(s.attribution);
    };
  }, [s.attribution]);

  useEffect(() => {
    layerRef.current?.eachLayer((child) => {
      if (!(child instanceof L.Path)) return;
      const regionId = getRegionId((child as L.Path & { feature?: GeoJSON.Feature }).feature);
      child.setStyle(styleFor(regionId, values, selectedId));
      if (regionId === selectedId) child.bringToFront();
    });
  }, [values, selectedId]);

  return <div ref={containerRef} className={`z-0 w-full ${heightClass}`} aria-label={s.mapAria} />;
}
