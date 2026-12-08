"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Globe, { type GlobeMethods } from "react-globe.gl";
import * as THREE from "three";
import { feature } from "topojson-client";
import type { Topology } from "topojson-specification";
import countries110m from "world-atlas/countries-110m.json";
import type { VesselType } from "@/lib/data/types";
import { LAYER_BY_ID } from "@/lib/globe/layers";
import type { GlobePath, GlobePoint } from "@/lib/globe/types";
import { CHOKEPOINTS, LANES, TYPE_COLORS } from "@/lib/shipping/routes";
import { GLYPH_INDEX, makeFeatureMaterial } from "./featurePoints";
import type { FleetSim } from "@/lib/shipping/sim";
import { colors } from "@/lib/theme";

type Props = {
  sim: FleetSim;
  /** Returns simulated hours since the reference time. */
  clock: () => number;
  visibleTypes: Set<VesselType>;
  selected: number | null;
  onSelect: (index: number | null) => void;
  alertChokepoints: Set<string>;
  focus: { lat: number; lng: number; altitude?: number } | null;
  /** Hide the simulated fleet and lanes (for example when only live AIS is wanted). */
  showSim: boolean;
  /** Markers from the data layers, live ships included. */
  features: GlobePoint[];
  paths: GlobePath[];
  selectedFeature: GlobePoint | null;
  onSelectFeature: (p: GlobePoint | null) => void;
  /** Satellite image URL draped over the globe, or null. */
  backdrop: string | null;
};

const SHIP_TONE: Record<string, string> = { tanker: "#F5F5F5", cargo: "#8A8A8A" };
const RED = new THREE.Color(colors.signalRed);

function featureStyle(p: GlobePoint) {
  if (p.layer === "ships") return { color: new THREE.Color(p.kind.startsWith("Tanker") ? SHIP_TONE.tanker : SHIP_TONE.cargo), glyph: GLYPH_INDEX.square, size: 4 };
  const def = LAYER_BY_ID[p.layer];
  const color = p.alert ? RED : new THREE.Color(def.tone);
  const w = p.weight ?? 0.5;
  const base = p.layer === "air" ? 2.5 : p.layer === "satellite" && p.kind.startsWith("Wildfire") ? 2.5 + 3 * w : 6 + 8 * w;
  return { color, glyph: GLYPH_INDEX[def.glyph], size: base };
}

type Geo = { type: string; coordinates: number[][][] | number[][][][] };
const rawLand = feature(countries110m as unknown as Topology, (countries110m as unknown as Topology).objects.countries) as unknown as {
  features: { geometry: Geo; properties: { name: string } }[];
};
// Drop degenerate polygons (every point identical); the hex-dot library throws on them.
const validRing = (ring: number[][]) => new Set(ring.map((p) => `${p[0]},${p[1]}`)).size >= 3;
const land = {
  features: rawLand.features
    .map((f) => {
      if (f.geometry.type !== "MultiPolygon") return f;
      const polys = (f.geometry.coordinates as number[][][][]).filter((poly) => validRing(poly[0]));
      return { ...f, geometry: { ...f.geometry, coordinates: polys } };
    })
    .filter((f) => f.geometry.type !== "MultiPolygon" || f.geometry.coordinates.length > 0),
};
// Antarctica's main polygon wraps the pole and makes the hex library throw at finer
// resolutions, so it gets only an outline, no dots.
const landDots = { features: land.features.filter((f) => f.properties.name !== "Antarctica") };

/**
 * 3D globe in the MATRIX style: dot-matrix land, no atmosphere glow, square ship markers.
 * All ships are one THREE.Points object (one draw call), updated every animation frame.
 */
// Scene mutations live outside the component so React's compiler treats them as external updates.
function writeFeatures(obj: THREE.Points, features: GlobePoint[], g: GlobeMethods) {
  const n = features.length;
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const size = new Float32Array(n);
  const glyph = new Float32Array(n);
  features.forEach((p, i) => {
    const st = featureStyle(p);
    const c = g.getCoords(p.lat, p.lng, p.layer === "air" ? 0.02 : 0.005);
    pos.set([c.x, c.y, c.z], i * 3);
    col.set([st.color.r, st.color.g, st.color.b], i * 3);
    size[i] = st.size;
    glyph[i] = st.glyph;
  });
  const geom = obj.geometry;
  geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geom.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geom.setAttribute("size", new THREE.BufferAttribute(size, 1));
  geom.setAttribute("glyph", new THREE.BufferAttribute(glyph, 1));
  geom.computeBoundingSphere();
}

function placeMarker(obj: THREE.Points, at: THREE.Vector3Like | null) {
  obj.visible = at !== null;
  if (!at) return;
  const attr = obj.geometry.getAttribute("position") as THREE.BufferAttribute;
  attr.setXYZ(0, at.x, at.y, at.z);
  attr.needsUpdate = true;
}

function setVisible(obj: THREE.Object3D, visible: boolean) {
  obj.visible = visible;
}

function applyBackdrop(mat: THREE.MeshBasicMaterial, tex: THREE.Texture | null) {
  if (mat.map && mat.map !== tex) mat.map.dispose();
  mat.map = tex;
  // Dim the image a little so markers stay readable.
  mat.color.set(tex ? "#b0b0b0" : colors.background);
  mat.needsUpdate = true;
}

export default function ShippingGlobe({ sim, clock, visibleTypes, selected, onSelect, alertChokepoints, focus, showSim, features, paths, selectedFeature, onSelectFeature, backdrop }: Props) {
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });

  // Resize with the container.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Ship point cloud.
  const ships = useMemo(() => {
    const n = sim.vessels.length;
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const col = new Float32Array(n * 3);
    sim.vessels.forEach((v, i) => {
      const c = new THREE.Color(TYPE_COLORS[v.type]);
      col.set([c.r, c.g, c.b], i * 3);
    });
    geom.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, vertexColors: true });
    const points = new THREE.Points(geom, mat);
    points.frustumCulled = false;
    const selGeom = new THREE.BufferGeometry();
    selGeom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(3), 3));
    const selPoint = new THREE.Points(selGeom, new THREE.PointsMaterial({ size: 9, sizeAttenuation: false, color: colors.surfaceInverted }));
    selPoint.frustumCulled = false;
    const group = new THREE.Group();
    group.add(points, selPoint);
    return { group, points, selPoint };
  }, [sim]);

  // Layer markers: rebuilt when the set of points changes (at most once a minute or on toggle).
  const featureObj = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const points = new THREE.Points(geom, makeFeatureMaterial());
    points.frustumCulled = false;
    points.renderOrder = 2;
    return points;
  }, []);
  const [globeReady, setGlobeReady] = useState(false);
  useEffect(() => {
    const g = globeRef.current;
    if (!g || !globeReady) return;
    writeFeatures(featureObj, features, g);
  }, [features, featureObj, globeReady]);

  // Outline around the selected layer marker.
  const featureSel = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(3), 3));
    geom.setAttribute("color", new THREE.BufferAttribute(new Float32Array([0.96, 0.96, 0.96]), 3));
    geom.setAttribute("size", new THREE.BufferAttribute(new Float32Array([18]), 1));
    geom.setAttribute("glyph", new THREE.BufferAttribute(new Float32Array([GLYPH_INDEX.ring]), 1));
    const pts = new THREE.Points(geom, makeFeatureMaterial());
    pts.frustumCulled = false;
    pts.renderOrder = 3;
    return pts;
  }, []);
  useEffect(() => {
    const g = globeRef.current;
    if (!g) return;
    placeMarker(featureSel, selectedFeature ? g.getCoords(selectedFeature.lat, selectedFeature.lng, 0.008) : null);
  }, [selectedFeature, featureSel, globeReady]);

  useEffect(() => {
    setVisible(ships.group, showSim);
  }, [showSim, ships]);

  const layer = useMemo(() => [{ id: "fleet" }, { id: "features" }, { id: "featureSel" }], []);
  const visibleRef = useRef(visibleTypes);
  const selectedRef = useRef(selected);
  useEffect(() => {
    visibleRef.current = visibleTypes;
    selectedRef.current = selected;
  }, [visibleTypes, selected]);

  // Animation loop: move ships every frame.
  useEffect(() => {
    let raf = 0;
    const pos = ships.points.geometry.getAttribute("position") as THREE.BufferAttribute;
    const selPos = ships.selPoint.geometry.getAttribute("position") as THREE.BufferAttribute;
    const frame = () => {
      const g = globeRef.current;
      if (g) {
        sim.update(clock());
        const arr = pos.array as Float32Array;
        const vis = visibleRef.current;
        for (let i = 0; i < sim.vessels.length; i++) {
          if (!vis.has(sim.vessels[i].type)) {
            arr[i * 3] = arr[i * 3 + 1] = arr[i * 3 + 2] = 0; // hidden at the globe's center
            continue;
          }
          const c = g.getCoords(sim.lat[i], sim.lng[i], 0.004);
          arr[i * 3] = c.x;
          arr[i * 3 + 1] = c.y;
          arr[i * 3 + 2] = c.z;
        }
        pos.needsUpdate = true;
        const s = selectedRef.current;
        ships.selPoint.visible = s !== null;
        if (s !== null) {
          const c = g.getCoords(sim.lat[s], sim.lng[s], 0.006);
          selPos.setXYZ(0, c.x, c.y, c.z);
          selPos.needsUpdate = true;
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [ships, sim, clock]);

  // Initial view and controls.
  const onReady = () => {
    const g = globeRef.current;
    if (!g) return;
    setGlobeReady(true);
    g.pointOfView({ lat: 20, lng: 60, altitude: 2.3 }, 0);
    const controls = g.controls();
    controls.autoRotate = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.15;
  };

  useEffect(() => {
    if (focus) globeRef.current?.pointOfView({ lat: focus.lat, lng: focus.lng, altitude: focus.altitude ?? 0.9 }, 800);
  }, [focus]);

  const globeMaterial = useMemo(() => new THREE.MeshBasicMaterial({ color: colors.background }), []);

  // Satellite backdrop: drape the image on the globe material itself so it lines up exactly.
  const [loaded, setLoaded] = useState<{ url: string; ok: boolean } | null>(null);
  useEffect(() => {
    if (!backdrop) return applyBackdrop(globeMaterial, null);
    let cancelled = false;
    new THREE.TextureLoader().load(
      backdrop,
      (tex) => {
        if (cancelled) return tex.dispose();
        tex.colorSpace = THREE.SRGBColorSpace;
        applyBackdrop(globeMaterial, tex);
        setLoaded({ url: backdrop, ok: true });
      },
      undefined,
      () => !cancelled && setLoaded({ url: backdrop, ok: false }),
    );
    return () => {
      cancelled = true;
    };
  }, [backdrop, globeMaterial]);
  const backdropState = !backdrop ? "none" : loaded?.url !== backdrop ? "loading" : loaded.ok ? "ok" : "error";

  const lanes = useMemo(
    () => [
      ...(showSim ? LANES.map((l) => ({ id: l.id, coords: l.path, color: "rgba(85,85,85,0.55)", dash: true })) : []),
      ...paths.map((p) => ({ id: p.id, coords: p.coords, color: p.alert ? "rgba(227,43,43,0.8)" : p.layer === "energy" ? "rgba(232,232,232,0.75)" : "rgba(153,153,153,0.7)", dash: p.layer === "freight" })),
    ],
    [paths, showSim],
  );
  const choke = useMemo(() => CHOKEPOINTS.map((c) => ({ ...c, alert: alertChokepoints.has(c.id) })), [alertChokepoints]);

  // Pick the nearest ship or layer marker to a click.
  const handleClick = ({ lat, lng }: { lat: number; lng: number }) => {
    const alt = globeRef.current?.pointOfView().altitude ?? 2;
    const maxDeg = 1.2 * alt;
    const dist = (la: number, ln: number) => {
      let dLng = Math.abs(ln - lng);
      if (dLng > 180) dLng = 360 - dLng;
      return Math.hypot(la - lat, dLng * Math.cos((lat * Math.PI) / 180));
    };
    let best = -1;
    let bestD = Infinity;
    if (showSim) {
      for (let i = 0; i < sim.vessels.length; i++) {
        if (!visibleTypes.has(sim.vessels[i].type)) continue;
        const d = dist(sim.lat[i], sim.lng[i]);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
    }
    let bestF: GlobePoint | null = null;
    let bestFD = Infinity;
    for (const p of features) {
      // Small markers (ships, aircraft) need a closer click than big reference markers.
      const d = dist(p.lat, p.lng) * (p.layer === "air" || p.layer === "ships" ? 1.3 : 0.8);
      if (d < bestFD) {
        bestFD = d;
        bestF = p;
      }
    }
    if (bestF && bestFD <= maxDeg && bestFD < bestD) {
      onSelect(null);
      onSelectFeature(bestF);
    } else {
      onSelectFeature(null);
      onSelect(bestD <= maxDeg ? best : null);
    }
  };

  return (
    <div ref={wrapRef} className="absolute inset-0">
      <Globe
        ref={globeRef}
        width={size.w}
        height={size.h}
        backgroundColor={colors.background}
        showAtmosphere={false}
        showGraticules
        globeMaterial={globeMaterial}
        onGlobeReady={onReady}
        onGlobeClick={handleClick}
        onPolygonClick={(_p: object, _e: MouseEvent, c: { lat: number; lng: number }) => handleClick(c)}
        onHexPolygonClick={(_p: object, _e: MouseEvent, c: { lat: number; lng: number }) => handleClick(c)}
        hexPolygonsData={landDots.features}
        hexPolygonResolution={4}
        hexPolygonMargin={0.55}
        hexPolygonUseDots
        hexPolygonColor={() => "#4a4a4a"}
        hexPolygonAltitude={0.002}
        polygonsData={land.features}
        polygonCapColor={() => "rgba(0,0,0,0)"}
        polygonSideColor={() => "rgba(0,0,0,0)"}
        polygonStrokeColor={() => "#4a4a4a"}
        polygonAltitude={0.003}
        polygonsTransitionDuration={0}
        pathsData={lanes}
        pathPoints="coords"
        pathPointLat={(p: unknown) => (p as [number, number])[0]}
        pathPointLng={(p: unknown) => (p as [number, number])[1]}
        pathColor={(d: object) => (d as { color: string }).color}
        pathStroke={null}
        pathDashLength={(d: object) => ((d as { dash: boolean }).dash ? 0.01 : 1)}
        pathDashGap={(d: object) => ((d as { dash: boolean }).dash ? 0.006 : 0)}
        pathTransitionDuration={0}
        labelsData={choke}
        labelLat="lat"
        labelLng="lng"
        labelText={(d: object) => (d as { name: string }).name.toUpperCase()}
        labelSize={0.55}
        labelDotRadius={0.45}
        labelColor={(d: object) => ((d as { alert: boolean }).alert ? colors.signalRed : colors.textSecondary)}
        labelResolution={2}
        labelAltitude={0.006}
        customLayerData={layer}
        customThreeObject={(d: object) => {
          const id = (d as { id: string }).id;
          return id === "fleet" ? ships.group : id === "features" ? featureObj : featureSel;
        }}
      />
      {backdropState === "loading" && <p className="label pointer-events-none absolute bottom-9 left-3">Loading satellite image</p>}
      {backdropState === "error" && <p className="label pointer-events-none absolute bottom-9 left-3 text-signal">Satellite image unavailable right now</p>}
    </div>
  );
}
