"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import type {
  NationalOverviewResult,
  PuVerificationState,
  StateCoverageRollup,
} from "@/lib/results-repo";
import { NIGERIA_STATE_CENTROIDS } from "@/data/nigeria-states-centroids";
import { NIGERIA_STATES_GEOJSON } from "@/data/nigeria-states-geojson";
import { StatusPill } from "@/components/status-pill";
import { useLocale } from "@/lib/locale-context";
import { ArrowRight } from "lucide-react";

const DEFAULT_RASTER_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "OpenStreetMap contributors | INEC Nigeria Reference Data",
    },
  },
  layers: [
    {
      id: "osm-tiles",
      type: "raster",
      source: "osm",
      paint: {
        "raster-saturation": -0.2,
        "raster-brightness-max": 0.98,
      },
    },
  ],
};

const STATE_COLOR: Record<PuVerificationState, string> = {
  CORROBORATED_EVIDENCE: "#008751",
  CONFLICTING_SUBMISSIONS: "#EA580C",
  UNDER_VERIFICATION: "#D97706",
  SUBMISSION_RECEIVED: "#111827",
  NO_SUBMISSIONS: "#6B7280",
};

interface NigeriaMapClientProps {
  overview: NationalOverviewResult;
}

function supportsWebGL2(): boolean {
  if (typeof document === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function NigeriaMapClient({ overview }: NigeriaMapClientProps) {
  const { t } = useLocale();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [selectedState, setSelectedState] =
    useState<StateCoverageRollup | null>(
      overview.states.find((s) => s.reportingPuCount > 0) ??
        overview.states[23] ??
        null
    );
  const [hoveredState, setHoveredState] = useState<StateCoverageRollup | null>(null);
  const [showPolygons, setShowPolygons] = useState(true);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const selectedIdRef = useRef<number | null>(selectedState?.stateId ?? null);
  selectedIdRef.current = selectedState?.stateId ?? null;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    if (!supportsWebGL2()) {
      setWebglUnavailable(true);
      return;
    }

    const configuredStyleUrl = process.env.NEXT_PUBLIC_MAP_STYLE_URL?.trim();
    let fellBackToRaster = false;

    maplibregl.setWorkerUrl("/maplibre-gl-worker.js");

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: configuredStyleUrl || DEFAULT_RASTER_STYLE,
        center: [8.6753, 9.082],
        zoom: 5.3,
        minZoom: 4.5,
        maxZoom: 15,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    map.addControl(new maplibregl.NavigationControl(), "top-right");

    const addDataLayers = () => {
      if (map.getSource("nigeria-state-polygons")) return;

      const stateLookup = new Map(overview.states.map((s) => [s.stateId, s]));

      const polygonFeatures = NIGERIA_STATES_GEOJSON.features.map((feat) => {
        const st = stateLookup.get(feat.properties.stateId);
        const dominant = st?.dominantState ?? "NO_SUBMISSIONS";
        const reporting = st?.reportingPuCount ?? 0;
        const official = st?.officialPuCount ?? 0;
        return {
          ...feat,
          properties: {
            ...feat.properties,
            reportingPuCount: reporting,
            officialPuCount: official,
            submissionCount: st?.submissionCount ?? 0,
            color: STATE_COLOR[dominant],
            fillOpacity: reporting > 0 ? 0.36 : 0.14,
          },
        };
      });

      map.addSource("nigeria-state-polygons", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: polygonFeatures,
        },
      });

      map.addLayer({
        id: "state-choropleth-fill",
        type: "fill",
        source: "nigeria-state-polygons",
        paint: {
          "fill-color": ["get", "color"],
          "fill-opacity": ["get", "fillOpacity"],
        },
      });

      map.addLayer({
        id: "state-choropleth-border",
        type: "line",
        source: "nigeria-state-polygons",
        paint: {
          "line-color": "#4A4A4A",
          "line-width": 1.2,
          "line-opacity": 0.85,
        },
      });

      const features = overview.states
        .map((st) => {
          const coords = NIGERIA_STATE_CENTROIDS[st.stateId];
          if (!coords) return null;
          return {
            type: "Feature" as const,
            geometry: {
              type: "Point" as const,
              coordinates: coords,
            },
            properties: {
              stateId: st.stateId,
              name: st.name,
              reportingPuCount: st.reportingPuCount,
              officialPuCount: st.officialPuCount,
              submissionCount: st.submissionCount,
              color: STATE_COLOR[st.dominantState],
              radius: st.reportingPuCount > 0 ? 13 : 8,
            },
          };
        })
        .filter((f): f is NonNullable<typeof f> => f !== null);

      map.addSource("nigeria-states", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features,
        },
      });

      map.addLayer({
        id: "state-circles",
        type: "circle",
        source: "nigeria-states",
        paint: {
          "circle-radius": ["get", "radius"],
          "circle-color": ["get", "color"],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#131313",
          "circle-opacity": 0.92,
        },
      });

      const handleSelect = (e: maplibregl.MapLayerMouseEvent) => {
        const sid = e.features?.[0]?.properties?.stateId;
        const found = overview.states.find((s) => s.stateId === Number(sid));
        if (found) setSelectedState(found);
      };

      const handleHover = (e: maplibregl.MapLayerMouseEvent) => {
        map.getCanvas().style.cursor = "pointer";
        const sid = e.features?.[0]?.properties?.stateId;
        const found = overview.states.find((s) => s.stateId === Number(sid));
        if (found) setHoveredState(found);
      };

      const handleLeave = () => {
        map.getCanvas().style.cursor = "";
        setHoveredState(null);
      };

      for (const layerId of ["state-circles", "state-choropleth-fill"]) {
        map.on("click", layerId, handleSelect);
        map.on("mousemove", layerId, handleHover);
        map.on("mouseleave", layerId, handleLeave);
      }
    };

    map.on("load", addDataLayers);
    map.on("style.load", addDataLayers);
    map.on("error", () => {
      if (configuredStyleUrl && !fellBackToRaster) {
        fellBackToRaster = true;
        map.setStyle(DEFAULT_RASTER_STYLE);
      }
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [overview]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    const vis = showPolygons ? "visible" : "none";
    if (map.getLayer("state-choropleth-fill")) {
      map.setLayoutProperty("state-choropleth-fill", "visibility", vis);
    }
    if (map.getLayer("state-choropleth-border")) {
      map.setLayoutProperty("state-choropleth-border", "visibility", vis);
    }
  }, [showPolygons]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded() || !map.getLayer("state-choropleth-border")) return;
    const activeId = selectedState?.stateId ?? -1;
    map.setPaintProperty("state-choropleth-border", "line-color", [
      "case",
      ["==", ["get", "stateId"], activeId],
      "#FFFFFF",
      "#4A4A4A",
    ]);
    map.setPaintProperty("state-choropleth-border", "line-width", [
      "case",
      ["==", ["get", "stateId"], activeId],
      2.6,
      1.2,
    ]);
  }, [selectedState]);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Interactive Map Canvas (or 37-State Accessible Fallback if WebGL2 is unavailable) */}
      <div className="rounded-feature border border-vt-frame bg-white p-3 shadow-sm sm:p-4 lg:col-span-8">
        {webglUnavailable ? (
          <div className="rounded-tile border border-vt-frame bg-vt-canvas p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-vt-frame pb-3">
              <div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-[1.2px] text-vt-green">
                  Lite 37-State Directory Mode
                </p>
                <p className="mt-1 font-sans text-xs text-vt-muted">
                  Your browser does not enable 3D WebGL2 maps. Tap any state below to inspect its live polling-unit coverage.
                </p>
              </div>
              <Link
                href="/elections"
                className="rounded-full border border-vt-green px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[1.1px] text-vt-green transition hover:bg-vt-green hover:text-white"
              >
                All 774 LGAs
              </Link>
            </div>
            <div className="grid max-h-[460px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
              {overview.states.map((st) => {
                const isSelected = selectedState?.stateId === st.stateId;
                return (
                  <button
                    key={st.stateId}
                    type="button"
                    onClick={() => setSelectedState(st)}
                    className={`flex flex-col items-start rounded-tile border p-2.5 text-left transition ${
                      isSelected
                        ? "border-vt-green bg-emerald-50 ring-1 ring-vt-green"
                        : "border-vt-frame bg-white hover:border-vt-green"
                    }`}
                  >
                    <span className="flex w-full items-center justify-between gap-1">
                      <span className="font-sans text-xs font-bold text-vt-white truncate">
                        {st.name}
                      </span>
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: STATE_COLOR[st.dominantState] }}
                      />
                    </span>
                    <span className="mt-1 font-mono text-[10px] text-vt-secondary tabular-nums">
                      {st.officialPuCount.toLocaleString()} PUs
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="relative">
            <div
              ref={containerRef}
              className="h-[360px] w-full overflow-hidden rounded-tile border border-vt-frame sm:h-[460px] lg:h-[560px]"
            />

            {/* Top-Left Layer Toggle & Live Hover Readout */}
            <div className="pointer-events-auto absolute left-3 top-3 z-10 flex flex-wrap items-center gap-2 pr-12">
              <button
                type="button"
                onClick={() => setShowPolygons((v) => !v)}
                className="min-h-[36px] rounded-full border border-vt-frame bg-white/95 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[1.2px] text-vt-white shadow-sm transition hover:border-vt-green hover:text-vt-green"
              >
                {showPolygons ? t.mapToggleBoth : t.mapToggleMarkers}
              </button>
              {hoveredState ? (
                <div className="rounded-full border border-vt-green/50 bg-white/95 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[1.2px] text-vt-white shadow-sm">
                  {hoveredState.name}:{" "}
                  <span className="font-bold text-vt-green tabular-nums">
                    {hoveredState.reportingPuCount.toLocaleString()} /{" "}
                    {hoveredState.officialPuCount.toLocaleString()} PUs
                  </span>
                </div>
              ) : null}
            </div>
          </div>
        )}

        {/* 5-State Accessible Legend */}
        <div className="mt-4 flex flex-wrap items-center gap-4 font-mono text-[11px] uppercase tracking-[1.3px] text-vt-muted">
          {(
            [
              ["CORROBORATED_EVIDENCE", t.mapLegendCorroborated],
              ["UNDER_VERIFICATION", t.mapLegendVerification],
              ["CONFLICTING_SUBMISSIONS", t.mapLegendConflicting],
              ["SUBMISSION_RECEIVED", t.mapLegendReceived],
              ["NO_SUBMISSIONS", t.mapLegendEmpty],
            ] as const
          ).map(([key, label]) => (
            <span key={key} className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-3 w-3 rounded-full border border-[#111827]/40"
                style={{ backgroundColor: STATE_COLOR[key] }}
              />
              <span>{label}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Selected State Drawer */}
      <aside className="rounded-feature border border-vt-frame bg-white p-5 shadow-sm sm:p-6 lg:col-span-4">
        {selectedState ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="vt-mono-label text-vt-green">
                {selectedState.inecCode} · {selectedState.geopoliticalZone}
              </span>
              <StatusPill variant={selectedState.dominantState} />
            </div>

            <h2 className="font-display text-4xl uppercase tracking-[1px] text-vt-white">
              {selectedState.name}
            </h2>

            <dl className="grid grid-cols-2 gap-3 border-y border-vt-frame py-4 font-mono text-xs">
              <div>
                <dt className="text-vt-secondary">LGAS</dt>
                <dd className="mt-1 text-lg font-bold text-vt-white tabular-nums">
                  {selectedState.officialLgaCount}
                </dd>
              </div>
              <div>
                <dt className="text-vt-secondary">WARDS</dt>
                <dd className="mt-1 text-lg font-bold text-vt-white tabular-nums">
                  {selectedState.officialWardCount}
                </dd>
              </div>
              <div>
                <dt className="text-vt-secondary">{t.mapDrawerTotalPus}</dt>
                <dd className="mt-1 text-lg font-bold text-vt-white tabular-nums">
                  {selectedState.officialPuCount.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-vt-secondary">{t.mapDrawerReportingPus}</dt>
                <dd className="mt-1 text-lg font-bold text-vt-green tabular-nums">
                  {selectedState.reportingPuCount.toLocaleString()} (
                  {selectedState.submissionCount})
                </dd>
              </div>
            </dl>

            <div className="space-y-2.5 pt-2">
              <Link
                href={`/dashboard?state_id=${selectedState.stateId}`}
                className="flex min-h-[44px] w-full items-center justify-between rounded-full bg-vt-green px-5 py-3 font-mono text-xs font-bold uppercase tracking-[1.4px] text-white transition hover:bg-vt-rail"
              >
                <span>{t.mapDrawerOpenState}: {selectedState.name}</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
              <Link
                href={`/polling-units?state_id=${selectedState.stateId}`}
                className="flex min-h-[44px] w-full items-center justify-between rounded-full border-2 border-vt-frame px-5 py-3 font-mono text-xs font-bold uppercase tracking-[1.4px] text-vt-white transition hover:border-vt-green hover:text-vt-green"
              >
                <span>{t.navPollingUnits}: {selectedState.name}</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
            </div>
          </div>
        ) : (
          <p className="font-sans text-sm text-vt-muted">
            {t.mapDrawerNoState}
          </p>
        )}
      </aside>
    </div>
  );
}
