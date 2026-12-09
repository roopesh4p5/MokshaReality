"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { MapPin, ArrowUpRight, Layers, ShieldCheck } from "lucide-react";
import { safeJsonParse, PROJECT_STATUS_META } from "@/lib/constants";
import { ProjectImagePlaceholder } from "./ProjectImagePlaceholder";

export interface MapProjectPin {
  id: string;
  title: string;
  slug: string;
  latitude: number;
  longitude: number;
  priceDisplay: string;
  priceQualifier: string;
  configurations: string;
  status: string;
  reraStatus: string;
  images: string;
  city: { name: string; slug: string };
  locality: { name: string; slug: string };
  builder: { name: string };
}

const OPENFREEMAP_STYLES = {
  positron: "https://tiles.openfreemap.org/styles/positron",
  liberty: "https://tiles.openfreemap.org/styles/liberty",
} as const;

const BENGALURU_ZONES = [
  {
    key: "ALL",
    label: "All Bengaluru",
    center: [77.615, 13.005] as [number, number],
    zoom: 10.2,
    slugs: null as string[] | null,
  },
  {
    key: "EAST",
    label: "East (Whitefield / Sarjapur)",
    center: [77.725, 12.945] as [number, number],
    zoom: 11.7,
    slugs: ["whitefield", "sarjapur-road", "varthur"],
  },
  {
    key: "NORTH",
    label: "North (Hebbal / Devanahalli)",
    center: [77.625, 13.115] as [number, number],
    zoom: 11.2,
    slugs: ["hebbal", "devanahalli", "yelahanka", "thanisandra", "hennur"],
  },
  {
    key: "SOUTH",
    label: "South (Kanakapura / E-City)",
    center: [77.565, 12.865] as [number, number],
    zoom: 11.6,
    slugs: ["kanakapura-road", "electronic-city", "bannerghatta-road"],
  },
];

export function BengaluruMapLibre({
  projects,
  singleProjectMode = false,
}: {
  projects: MapProjectPin[];
  singleProjectMode?: boolean;
}) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);

  const [zoneKey, setZoneKey] = useState("ALL");
  const [mapStyle, setMapStyle] = useState<"positron" | "liberty">("positron");
  const [selectedId, setSelectedId] = useState<string | null>(projects[0]?.id || null);
  const [zoomLevel, setZoomLevel] = useState(singleProjectMode ? 13.4 : 10.2);

  const visibleProjects = useMemo(() => {
    const zone = BENGALURU_ZONES.find((z) => z.key === zoneKey);
    if (!zone || !zone.slugs) return projects;
    return projects.filter((p) => zone.slugs!.includes(p.locality.slug));
  }, [projects, zoneKey]);

  const activeProject =
    visibleProjects.find((p) => p.id === selectedId) || visibleProjects[0] || null;

  // Build GeoJSON FeatureCollection for clustering
  const geoJsonData = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: visibleProjects.map((p) => ({
        type: "Feature" as const,
        properties: {
          id: p.id,
          title: p.title,
          shortPrice: p.priceDisplay.split("–")[0].split("(")[0].trim(),
        },
        geometry: {
          type: "Point" as const,
          coordinates: [p.longitude, p.latitude],
        },
      })),
    }),
    [visibleProjects]
  );

  // Initialize MapLibre instance
  useEffect(() => {
    if (!mapContainerRef.current) return;

    maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");

    const first = projects[0];
    const initialCenter: [number, number] =
      singleProjectMode && first
        ? [first.longitude, first.latitude]
        : [77.615, 13.005];
    const initialZoom = singleProjectMode ? 13.4 : 10.2;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: OPENFREEMAP_STYLES[mapStyle],
      center: initialCenter,
      zoom: initialZoom,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), "top-right");
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");

    map.on("zoomend", () => {
      setZoomLevel(map.getZoom());
    });

    map.on("load", () => {
      if (!singleProjectMode) {
        map.addSource("bengaluru-projects", {
          type: "geojson",
          data: geoJsonData,
          cluster: true,
          clusterMaxZoom: 10.7,
          clusterRadius: 48,
        });

        // Cluster circles
        map.addLayer({
          id: "clusters",
          type: "circle",
          source: "bengaluru-projects",
          filter: ["has", "point_count"],
          paint: {
            "circle-color": "#121216",
            "circle-radius": ["step", ["get", "point_count"], 18, 5, 24],
            "circle-stroke-width": 2,
            "circle-stroke-color": "#C8A46B",
          },
        });

        // Cluster count label
        map.addLayer({
          id: "cluster-count",
          type: "symbol",
          source: "bengaluru-projects",
          filter: ["has", "point_count"],
          layout: {
            "text-field": "{point_count_abbreviated}",
            "text-size": 12,
          },
          paint: {
            "text-color": "#E7CFA4",
          },
        });

        // Unclustered dot (when zoomed out < 10.8)
        map.addLayer({
          id: "unclustered-point",
          type: "circle",
          source: "bengaluru-projects",
          filter: ["!", ["has", "point_count"]],
          maxzoom: 10.8,
          paint: {
            "circle-color": "#C8A46B",
            "circle-radius": 8,
            "circle-stroke-width": 2,
            "circle-stroke-color": "#121216",
          },
        });

        map.on("click", "unclustered-point", (e: maplibregl.MapLayerMouseEvent) => {
          const props = e.features?.[0]?.properties;
          const coords = (e.features?.[0]?.geometry as unknown as { coordinates: [number, number] })?.coordinates;
          if (props?.id) setSelectedId(String(props.id));
          if (coords) map.flyTo({ center: coords, zoom: 12.6, duration: 600 });
        });

        map.on("click", "clusters", async (e: maplibregl.MapLayerMouseEvent) => {
          const features = map.queryRenderedFeatures(e.point, { layers: ["clusters"] });
          const clusterId = features[0]?.properties?.cluster_id;
          const source = map.getSource("bengaluru-projects") as maplibregl.GeoJSONSource | undefined;
          if (!source || clusterId === undefined) return;
          const zoom = await source.getClusterExpansionZoom(clusterId);
          const coords = (features[0].geometry as unknown as { coordinates: [number, number] }).coordinates;
          map.easeTo({ center: coords, zoom: Math.max(zoom + 0.6, 11.2), duration: 500 });
        });

        map.on("mouseenter", "clusters", () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", "clusters", () => {
          map.getCanvas().style.cursor = "";
        });
        map.on("mouseenter", "unclustered-point", () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", "unclustered-point", () => {
          map.getCanvas().style.cursor = "";
        });
      }
    });

    mapInstanceRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapInstanceRef.current = null;
    };
    // Re-create cleanly when style changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapStyle, singleProjectMode]);

  // Sync GeoJSON data + custom HTML price-pill markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const source = map.getSource("bengaluru-projects") as maplibregl.GeoJSONSource | undefined;
    if (source) {
      source.setData(geoJsonData);
    }

    // Clear old HTML markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    // Show individual price pills when zoomed in (>= 10.8) or in singleProjectMode;
    // when zoomed out, GeoJSON clustering handles groups cleanly without overlap.
    if (!singleProjectMode && zoomLevel < 10.8) {
      return;
    }

    visibleProjects.forEach((project) => {
      const shortPrice = project.priceDisplay.split("–")[0].split("(")[0].trim();
      const isSelected = activeProject?.id === project.id;

      // Outer wrapper belongs exclusively to MapLibre's inline `transform: translate(...)`
      // so hover/active `scale-*` transforms on the inner button never overwrite coordinates.
      const wrapper = document.createElement("div");
      wrapper.style.zIndex = isSelected ? "20" : "1";

      const el = document.createElement("button");
      el.type = "button";
      el.className = `px-2.5 py-1 rounded-full text-[11px] font-semibold shadow-lg transition-transform duration-150 cursor-pointer border whitespace-nowrap ${
        isSelected
          ? "bg-[#C8A46B] text-[#121216] border-[#121216] scale-110"
          : "bg-[#121216] text-[#FAF8F5] border-[#C8A46B]/80 hover:scale-105"
      }`;
      el.textContent = shortPrice;
      el.title = `${project.title} · ${project.locality.name}`;

      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        setSelectedId(project.id);
        map.flyTo({
          center: [project.longitude, project.latitude],
          zoom: Math.max(map.getZoom(), 12.6),
          duration: 650,
        });
      });

      wrapper.appendChild(el);

      const marker = new maplibregl.Marker({ element: wrapper, anchor: "bottom" })
        .setLngLat([project.longitude, project.latitude])
        .addTo(map);

      markersRef.current.push(marker);
    });
  }, [visibleProjects, activeProject?.id, geoJsonData, zoomLevel, singleProjectMode]);

  function handleZoneChange(key: string) {
    setZoneKey(key);
    const zone = BENGALURU_ZONES.find((z) => z.key === key);
    const map = mapInstanceRef.current;
    if (zone && map) {
      map.flyTo({ center: zone.center, zoom: zone.zoom, duration: 700 });
    }
  }

  if (singleProjectMode && projects[0]) {
    return (
      <div className="rounded-2xl overflow-hidden border border-[#E6DFD3] bg-[#F3EFE8]">
        <div className="px-4 py-2.5 bg-[#121216] text-[#FAF8F5] flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <MapPin className="w-3.5 h-3.5 text-[#C8A46B]" />
            {projects[0].locality.name}, Bengaluru · OpenFreeMap (MapLibre)
          </span>
          <button
            type="button"
            onClick={() => setMapStyle((s) => (s === "positron" ? "liberty" : "positron"))}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1F1F26] text-[#E7CFA4] hover:bg-[#2B2B34]"
          >
            <Layers className="w-3 h-3" />
            {mapStyle === "positron" ? "Detailed View" : "Minimal View"}
          </button>
        </div>
        <div ref={mapContainerRef} className="w-full h-[300px] sm:h-[340px]" />
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#E6DFD3] rounded-2xl overflow-hidden shadow-sm">
      {/* Map Header */}
      <div className="px-4 sm:px-5 py-3.5 bg-[#121216] text-[#FAF8F5] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#C8A46B]" />
          <span className="text-sm font-semibold">Bengaluru Interactive Map</span>
          <span className="text-xs text-[#9E978B]">
            ({visibleProjects.length} projects · OpenFreeMap)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {BENGALURU_ZONES.map((z) => (
            <button
              key={z.key}
              type="button"
              onClick={() => handleZoneChange(z.key)}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold transition ${
                zoneKey === z.key
                  ? "bg-[#C8A46B] text-[#121216]"
                  : "bg-[#1F1F26] text-[#D7D1C7] hover:bg-[#2B2B34]"
              }`}
            >
              {z.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setMapStyle((s) => (s === "positron" ? "liberty" : "positron"))}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-[#32323D] text-[11px] text-[#E7CFA4] hover:border-[#C8A46B]"
          >
            <Layers className="w-3 h-3" />
            {mapStyle === "positron" ? "Street" : "Minimal"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3">
        {/* MapLibre WebGL Container */}
        <div className="lg:col-span-2 relative h-[380px] sm:h-[460px] bg-[#EDE9E0]">
          <div ref={mapContainerRef} className="w-full h-full" />
        </div>

        {/* Selected Project Preview */}
        <div className="p-5 bg-[#FAF8F5] border-t lg:border-t-0 lg:border-l border-[#E6DFD3] flex flex-col justify-between">
          {activeProject ? (
            <div className="space-y-4">
              <div className="relative h-44 rounded-xl overflow-hidden bg-[#1C1C22]">
                {safeJsonParse<string[]>(activeProject.images, [])[0] ? (
                  <Image
                    src={safeJsonParse<string[]>(activeProject.images, [])[0]}
                    alt={activeProject.title}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <ProjectImagePlaceholder title={activeProject.title} />
                )}
                <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#121216]/85 text-[#E7CFA4]">
                  {PROJECT_STATUS_META[activeProject.status]?.label || activeProject.status}
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8A6D3B]">
                    {activeProject.builder.name}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[10px] text-[#5D5850]">
                    <ShieldCheck className="w-3 h-3 text-[#C8A46B]" />
                    {activeProject.reraStatus === "VERIFIED" ? "RERA Verified" : "RERA Pending"}
                  </span>
                </div>
                <h4 className="font-display text-2xl font-semibold text-[#141418] mt-0.5">
                  {activeProject.title}
                </h4>
                <p className="text-xs text-[#5D5850] mt-1">
                  {activeProject.locality.name}, {activeProject.city.name}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-white border border-[#E6DFD3] rounded-xl p-3 text-xs">
                <div>
                  <span className="text-[#8A8377] block">
                    {activeProject.priceQualifier === "INDICATIVE" ? "Indicative Price" : "Price Range"}
                  </span>
                  <span className="font-semibold text-[#141418]">
                    {activeProject.priceDisplay}
                  </span>
                </div>
                <div>
                  <span className="text-[#8A8377] block">Configurations</span>
                  <span className="font-semibold text-[#141418]">
                    {activeProject.configurations}
                  </span>
                </div>
              </div>

              <Link
                href={`/projects/${activeProject.slug}`}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-[#121216] text-[#FAF8F5] text-xs font-semibold hover:bg-[#26262E] transition"
              >
                Open Project Dossier
                <ArrowUpRight className="w-3.5 h-3.5 text-[#C8A46B]" />
              </Link>
            </div>
          ) : (
            <p className="text-sm text-[#5D5850]">
              Select a price marker on the map to inspect project details.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
