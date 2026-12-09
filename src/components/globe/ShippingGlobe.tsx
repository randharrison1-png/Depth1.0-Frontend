"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Globe, { type GlobeMethods } from "react-globe.gl";
import * as THREE from "three";
import { feature } from "topojson-client";
import type { Topology } from "topojson-specification";
import countries110m from "world-atlas/countries-110m.json";
import type { LiveShip } from "@/lib/globe/feeds";
import { LAYER_BY_ID } from "@/lib/globe/layers";
import type { GlobePoint } from "@/lib/globe/types";
import { colors } from "@/lib/theme";
import { GLYPH_INDEX, makeFeatureMaterial } from "./featurePoints";
import { ICON_INDEX, iconFor, makeIconMaterial } from "./icons";
import { makeLandDots, makeLanes, makeOutlines, type LandFeature } from "./landLayer";
import { deadReckon, destination, drawHeading, makeShipMaterial, shipSize } from "./shipMarkers";

export type ShipCategory = LiveShip["category"];
export type GlobePathLine = { id: string; coords: [number, number][]; color: string; dash: boolean };

type Props = {
  ships: LiveShip[];
  visibleCats: Set<ShipCategory>;
  selectedShip: string | null;
  onSelectShip: (mmsi: string | null) => void;
  /** Markers from the other live layers. */
  features: GlobePoint[];
  selectedFeature: GlobePoint | null;
  onSelectFeature: (p: GlobePoint | null) => void;
  /** Lines such as the selected ship's track and projected course. */
  paths: GlobePathLine[];
  /** Satellite image URL draped over the globe, or null. */
  backdrop: string | null;
  focus: { lat: number; lng: number; altitude?: number } | null;
  /** Draw the main shipping lanes. */
  showLanes: boolean;
};

// Stable accessors: new functions on every render would make react-globe.gl rebuild the layer.
const pathLat = (p: unknown) => (p as [number, number])[0];
const pathLng = (p: unknown) => (p as [number, number])[1];
const pathColor = (d: object) => (d as GlobePathLine).color;
const pathDash = (d: object) => ((d as GlobePathLine).dash ? 0.02 : 1);
const pathGap = (d: object) => ((d as GlobePathLine).dash ? 0.015 : 0);

export const SHIP_TONE: Record<ShipCategory, string> = { tanker: "#F5F5F5", cargo: "#9A9A9A", other: "#5E5E5E" };
/** Raw sRGB triple: our shaders write colours straight out, with no colour-space conversion. */
function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function featureStyle(p: GlobePoint) {
  const def = LAYER_BY_ID[p.layer];
  const color = rgb(p.alert ? colors.signalRed : def.tone);
  const w = p.weight ?? 0.5;
  const icon = iconFor(p);
  const size = icon === "plane" ? 11 : icon === "fire" ? 9 + 4 * w : 15 + 7 * w;
  return { color, icon: ICON_INDEX[icon], size };
}

/** Marker height above the globe: aircraft fly a little higher. */
const featureAlt = (p: GlobePoint) => (p.layer === "air" ? 0.02 : 0.005);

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

/** Below this camera altitude the dot grid gives way to detailed 1:50m coastlines. */
const CLOSE_ALT = 0.3;

type Land = {
  group: THREE.Group;
  dots: THREE.Points | null;
  coarse: THREE.LineSegments | null;
  fine: THREE.LineSegments | null;
  fineRequested: boolean;
  lanes: THREE.LineSegments | null;
  lanesRequested: boolean;
  showLanes: boolean;
};

function setShowLanes(land_: Land, on: boolean) {
  land_.showLanes = on;
}

/** Builds the land on first use, and shows dots and outlines to suit the zoom. */
function frameLand(land_: Land, g: GlobeMethods, alt: number, height: number) {
  const coords = (lat: number, lng: number, a: number) => g.getCoords(lat, lng, a);
  if (!land_.dots) {
    land_.dots = makeLandDots(land.features as LandFeature[], coords, "#4a4a4a");
    land_.coarse = makeOutlines(land.features as LandFeature[], coords, "#4a4a4a");
    land_.group.add(land_.dots, land_.coarse);
  }
  const close = alt < CLOSE_ALT;
  if (land_.showLanes && !land_.lanesRequested) {
    land_.lanesRequested = true;
    import("@/lib/globe/data/marnet.json").then((m) => {
      land_.lanes = makeLanes((m.default ?? m) as unknown as [number, number][][], coords, "#3a3a3a");
      land_.group.add(land_.lanes);
    });
  }
  if (land_.lanes) land_.lanes.visible = land_.showLanes;
  if (alt < CLOSE_ALT * 1.7 && !land_.fineRequested) {
    land_.fineRequested = true;
    import("world-atlas/countries-50m.json").then((m) => {
      const topo = (m.default ?? m) as unknown as Topology;
      const fc = feature(topo, topo.objects.countries) as unknown as { features: LandFeature[] };
      land_.fine = makeOutlines(fc.features, coords, "#777777");
      land_.group.add(land_.fine);
    });
  }
  const cam = g.camera() as THREE.PerspectiveCamera;
  (land_.dots.material as THREE.ShaderMaterial).uniforms.uScale.value = (height * Math.min(2, window.devicePixelRatio || 1)) / (2 * Math.tan((cam.fov * Math.PI) / 360));
  land_.dots.visible = !close;
  if (land_.coarse) land_.coarse.visible = !(close && land_.fine);
  if (land_.fine) land_.fine.visible = close;
  return close;
}

// Scene mutations live outside the component so React's compiler treats them as external updates.
function writeFeatures(obj: THREE.Points, features: GlobePoint[], g: GlobeMethods) {
  const n = features.length;
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const size = new Float32Array(n);
  const icon = new Float32Array(n);
  features.forEach((p, i) => {
    const st = featureStyle(p);
    const c = g.getCoords(p.lat, p.lng, featureAlt(p));
    pos.set([c.x, c.y, c.z], i * 3);
    col.set(st.color, i * 3);
    size[i] = st.size;
    icon[i] = st.icon;
  });
  const geom = obj.geometry;
  geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geom.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geom.setAttribute("size", new THREE.BufferAttribute(size, 1));
  geom.setAttribute("icon", new THREE.BufferAttribute(icon, 1));
  geom.setAttribute("angle", new THREE.BufferAttribute(new Float32Array(n), 1));
  geom.computeBoundingSphere();
  lastFeatureFrame.delete(obj);
}

const lastFeatureFrame = new WeakMap<THREE.Points, number>();

/** Turns aircraft icons to their track as seen on screen, a few times a second. */
function frameFeatures(obj: THREE.Points, features: GlobePoint[], g: GlobeMethods) {
  const ang = obj.geometry.getAttribute("angle") as THREE.BufferAttribute | undefined;
  if (!ang || ang.count !== features.length) return;
  const now = performance.now();
  if (now - (lastFeatureFrame.get(obj) ?? 0) < 200) return;
  lastFeatureFrame.set(obj, now);
  const cam = g.camera().position;
  const camLen = cam.length();
  features.forEach((p, i) => {
    if (p.heading === undefined) return;
    const alt = featureAlt(p);
    const c = g.getCoords(p.lat, p.lng, alt);
    if ((c.x * cam.x + c.y * cam.y + c.z * cam.z) / (Math.hypot(c.x, c.y, c.z) * camLen) < 0.2) return;
    const [lat2, lng2] = destination(p.lat, p.lng, p.heading, 5);
    const a = g.getScreenCoords(p.lat, p.lng, alt);
    const b = g.getScreenCoords(lat2, lng2, alt);
    ang.setX(i, Math.atan2(b.x - a.x, -(b.y - a.y)));
  });
  ang.needsUpdate = true;
}

/** Rebuilds the ship buffers when the ship list changes; positions are filled per frame. */
function writeShipAttributes(obj: THREE.Points, ships: LiveShip[]) {
  const n = ships.length;
  const col = new Float32Array(n * 3);
  const kind = new Float32Array(n);
  ships.forEach((s, i) => {
    col.set(rgb(SHIP_TONE[s.category]), i * 3);
    kind[i] = s.category === "tanker" ? 0 : s.category === "cargo" ? 1 : 2;
  });
  const geom = obj.geometry;
  geom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geom.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geom.setAttribute("kind", new THREE.BufferAttribute(kind, 1));
  geom.setAttribute("angle", new THREE.BufferAttribute(new Float32Array(n), 1));
}

type Live = { ships: LiveShip[]; lat: Float32Array; lng: Float32Array; visible: Set<ShipCategory>; selected: string | null };

const lastFrame = new WeakMap<THREE.Points, { t: number; key: string; n: number }>();

type Hit = { kind: "ship"; ship: LiveShip } | { kind: "feature"; feature: GlobePoint };

/** The ship or layer marker drawn nearest to a screen point, within a finger-sized radius. */
function pickNearest(g: GlobeMethods, live: Live, features: GlobePoint[], x: number, y: number): Hit | null {
  const cam = g.camera().position;
  const alt = g.pointOfView().altitude;
  const shipR = Math.max(12, shipSize(alt) / 2 + 6);
  let best: Hit | null = null;
  let bestD = Infinity;
  const consider = (lat: number, lng: number, alt0: number, radius: number, hit: () => Hit, weight = 1) => {
    const c = g.getCoords(lat, lng, alt0);
    // Skip points on the far side of the globe.
    if (c.x * cam.x + c.y * cam.y + c.z * cam.z < 100 * 100) return;
    const sc = g.getScreenCoords(lat, lng, alt0);
    const d = Math.hypot(sc.x - x, sc.y - y) * weight;
    if (d <= radius && d < bestD) {
      bestD = d;
      best = hit();
    }
  };
  live.ships.forEach((s, i) => {
    if (!live.visible.has(s.category)) return;
    consider(live.lat[i] || s.lat, live.lng[i] || s.lng, 0.004, shipR, () => ({ kind: "ship", ship: s }));
  });
  for (const p of features) {
    const st = featureStyle(p);
    // Layer markers win ties against ships under them.
    consider(p.lat, p.lng, featureAlt(p), Math.max(12, st.size / 2 + 6), () => ({ kind: "feature", feature: p }), 0.8);
  }
  return best;
}

/** Moves every ship to its dead-reckoned position and, up close, turns it to its heading. */
function frameShips(obj: THREE.Points, sel: THREE.Points, live: Live, g: GlobeMethods, alt: number) {
  const mat = obj.material as THREE.ShaderMaterial;
  const size = shipSize(alt);
  const detail = size >= 9;
  mat.uniforms.size.value = size;
  mat.uniforms.detail.value = detail ? 1 : 0;
  const pos = obj.geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
  const ang = obj.geometry.getAttribute("angle") as THREE.BufferAttribute | undefined;
  if (!pos || !ang || pos.count !== live.ships.length) return;
  const now = Date.now();
  // With thousands of ships, recompute positions and headings 5 times a second, not every frame.
  const key = `${detail}|${live.selected}|${live.visible.size}`;
  const last = lastFrame.get(obj);
  if (last && now - last.t < 200 && last.key === key && last.n === live.ships.length) return;
  lastFrame.set(obj, { t: now, key, n: live.ships.length });
  const cam = g.camera().position;
  const camLen = cam.length();
  let selIdx = -1;
  for (let i = 0; i < live.ships.length; i++) {
    const s = live.ships[i];
    if (s.mmsi === live.selected) selIdx = i;
    if (!live.visible.has(s.category)) {
      pos.setXYZ(i, 0, 0, 0); // hidden at the globe's centre
      continue;
    }
    const [lat, lng] = deadReckon(s, now);
    live.lat[i] = lat;
    live.lng[i] = lng;
    const c = g.getCoords(lat, lng, 0.004);
    pos.setXYZ(i, c.x, c.y, c.z);
    // Up close only a few ships are on screen, so only those get turned to their heading.
    if (detail && (c.x * cam.x + c.y * cam.y + c.z * cam.z) / (Math.hypot(c.x, c.y, c.z) * camLen) > 0.97) {
      const h = drawHeading(s);
      const [lat2, lng2] = destination(lat, lng, h, 0.5);
      const a = g.getScreenCoords(lat, lng, 0.004);
      const b = g.getScreenCoords(lat2, lng2, 0.004);
      ang.setX(i, Math.atan2(b.x - a.x, -(b.y - a.y)));
    }
  }
  pos.needsUpdate = true;
  ang.needsUpdate = true;
  sel.visible = selIdx >= 0;
  if (selIdx >= 0) {
    // Same height as the ship, so the ring sits on it from any viewing angle.
    const c = g.getCoords(live.lat[selIdx], live.lng[selIdx], 0.004);
    const sp = sel.geometry.getAttribute("position") as THREE.BufferAttribute;
    sp.setXYZ(0, c.x, c.y, c.z);
    sp.needsUpdate = true;
    (sel.geometry.getAttribute("size") as THREE.BufferAttribute).setX(0, Math.max(16, size * 2.2));
    sel.geometry.getAttribute("size").needsUpdate = true;
  }
}

function placeMarker(obj: THREE.Points, at: THREE.Vector3Like | null) {
  obj.visible = at !== null;
  if (!at) return;
  const attr = obj.geometry.getAttribute("position") as THREE.BufferAttribute;
  attr.setXYZ(0, at.x, at.y, at.z);
  attr.needsUpdate = true;
}

function applyBackdrop(mat: THREE.MeshBasicMaterial, tex: THREE.Texture | null) {
  if (mat.map && mat.map !== tex) mat.map.dispose();
  mat.map = tex;
  // Dim the image a little so markers stay readable.
  mat.color.set(tex ? "#b0b0b0" : colors.background);
  mat.needsUpdate = true;
}

function ringMarker(size: number) {
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(3), 3));
  geom.setAttribute("color", new THREE.BufferAttribute(new Float32Array([0.96, 0.96, 0.96]), 3));
  geom.setAttribute("size", new THREE.BufferAttribute(new Float32Array([size]), 1));
  geom.setAttribute("glyph", new THREE.BufferAttribute(new Float32Array([GLYPH_INDEX.ring]), 1));
  const mat = makeFeatureMaterial();
  mat.depthTest = false; // always drawn on top of the thing it marks
  const pts = new THREE.Points(geom, mat);
  pts.raycast = () => {};
  pts.frustumCulled = false;
  pts.renderOrder = 3;
  pts.visible = false;
  return pts;
}

/**
 * 3D globe in the MATRIX style: dot-matrix land with country outlines, no atmosphere glow.
 * Live AIS ships are one THREE.Points object (one draw call) moved every frame.
 */
export default function ShippingGlobe({ ships, visibleCats, selectedShip, onSelectShip, features, selectedFeature, onSelectFeature, paths, backdrop, focus, showLanes }: Props) {
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });
  const [globeReady, setGlobeReady] = useState(false);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Scene objects, created once.
  const scene = useMemo(() => {
    const shipPts = new THREE.Points(new THREE.BufferGeometry(), makeShipMaterial());
    shipPts.frustumCulled = false;
    shipPts.raycast = () => {}; // ships are picked by onGlobeClick, not by raycasting thousands of points
    shipPts.renderOrder = 2;
    const featurePts = new THREE.Points(new THREE.BufferGeometry(), makeIconMaterial());
    featurePts.frustumCulled = false;
    featurePts.raycast = () => {};
    featurePts.renderOrder = 2;
    const landGroup = new THREE.Group();
    const land_: Land = { group: landGroup, dots: null, coarse: null, fine: null, fineRequested: false, lanes: null, lanesRequested: false, showLanes: true };
    return { shipPts, featurePts, shipSel: ringMarker(16), featureSel: ringMarker(18), land: land_ };
  }, []);

  // Latest ship state for the animation loop.
  const liveRef = useRef<Live>({ ships: [], lat: new Float32Array(0), lng: new Float32Array(0), visible: visibleCats, selected: selectedShip });
  useEffect(() => {
    writeShipAttributes(scene.shipPts, ships);
    liveRef.current = { ...liveRef.current, ships, lat: new Float32Array(ships.length), lng: new Float32Array(ships.length) };
  }, [ships, scene]);
  useEffect(() => {
    liveRef.current = { ...liveRef.current, visible: visibleCats, selected: selectedShip };
  }, [visibleCats, selectedShip]);

  useEffect(() => {
    setShowLanes(scene.land, showLanes);
  }, [scene, showLanes]);
  const featuresRef = useRef<GlobePoint[]>([]);
  const heightRef = useRef(600);
  useEffect(() => {
    heightRef.current = size.h;
  }, [size.h]);
  useEffect(() => {
    if (!globeReady) return;
    let raf = 0;
    const frame = () => {
      const g = globeRef.current;
      if (g) {
        const alt = g.pointOfView().altitude;
        frameLand(scene.land, g, alt, heightRef.current);
        frameShips(scene.shipPts, scene.shipSel, liveRef.current, g, alt);
        frameFeatures(scene.featurePts, featuresRef.current, g);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [scene, globeReady]);

  useEffect(() => {
    const g = globeRef.current;
    if (g && globeReady) {
      writeFeatures(scene.featurePts, features, g);
      featuresRef.current = features;
    }
  }, [features, scene, globeReady]);

  useEffect(() => {
    const g = globeRef.current;
    if (!g) return;
    placeMarker(scene.featureSel, selectedFeature ? g.getCoords(selectedFeature.lat, selectedFeature.lng, featureAlt(selectedFeature)) : null);
  }, [selectedFeature, scene, globeReady]);

  const layer = useMemo(() => [{ id: "land" }, { id: "ships" }, { id: "shipSel" }, { id: "features" }, { id: "featureSel" }], []);

  const onReady = () => {
    const g = globeRef.current;
    if (!g) return;
    setGlobeReady(true);
    // Start over Europe, Suez and the Gulf, the busiest tanker routes in view.
    g.pointOfView({ lat: 35, lng: 35, altitude: 2.2 }, 0);
    const controls = g.controls();
    controls.autoRotate = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.15;
    controls.minDistance = 101; // allow zooming down to harbour level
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

  // Picking happens in screen pixels, so a click lands on what you see at any zoom.
  const pickAt = (x: number, y: number) => {
    const g = globeRef.current;
    return g ? pickNearest(g, liveRef.current, features, x, y) : null;
  };
  const [hover, setHover] = useState<{ x: number; y: number; label: string } | null>(null);
  const down = useRef<{ x: number; y: number; t: number } | null>(null);
  const lastHover = useRef(0);
  const local = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onPointerDown = (e: React.PointerEvent) => {
    down.current = { ...local(e), t: e.timeStamp };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = down.current;
    down.current = null;
    if (!d) return;
    const p = local(e);
    // A drag rotates the globe; only a short, still press counts as a click.
    if (Math.hypot(p.x - d.x, p.y - d.y) > 6 || e.timeStamp - d.t > 600) return;
    const hit = pickAt(p.x, p.y);
    if (hit?.kind === "ship") {
      onSelectFeature(null);
      onSelectShip(hit.ship.mmsi);
    } else if (hit?.kind === "feature") {
      onSelectShip(null);
      onSelectFeature(hit.feature);
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (down.current || e.timeStamp - lastHover.current < 80) return;
    lastHover.current = e.timeStamp;
    const p = local(e);
    const hit = pickAt(p.x, p.y);
    setHover(hit ? { ...p, label: hit.kind === "ship" ? hit.ship.name : hit.feature.name } : null);
  };

  const threeObject = useMemo(
    () => (d: object) => {
      const id = (d as { id: string }).id;
      return id === "land" ? scene.land.group : id === "ships" ? scene.shipPts : id === "shipSel" ? scene.shipSel : id === "features" ? scene.featurePts : scene.featureSel;
    },
    [scene],
  );

  return (
    <div
      ref={wrapRef}
      className={`absolute inset-0 ${hover ? "cursor-pointer" : ""}`}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerMove={onPointerMove}
      onPointerLeave={() => setHover(null)}
    >
      <Globe
        ref={globeRef}
        width={size.w}
        height={size.h}
        backgroundColor={colors.background}
        showAtmosphere={false}
        showGraticules
        globeMaterial={globeMaterial}
        onGlobeReady={onReady}
        enablePointerInteraction={false}
        pathsData={paths}
        pathPoints="coords"
        pathPointLat={pathLat}
        pathPointLng={pathLng}
        pathPointAlt={0.004}
        pathColor={pathColor}
        pathStroke={null}
        pathDashLength={pathDash}
        pathDashGap={pathGap}
        pathTransitionDuration={0}
        customLayerData={layer}
        customThreeObject={threeObject}
      />
      {hover && (
        <p className="label pointer-events-none absolute z-10 border border-border bg-background px-2 py-1 text-primary!" style={{ left: hover.x + 14, top: hover.y + 10 }}>
          {hover.label}
        </p>
      )}
      {backdropState === "loading" && <p className="label pointer-events-none absolute bottom-9 left-3">Loading satellite image</p>}
      {backdropState === "error" && <p className="label pointer-events-none absolute bottom-9 left-3 text-signal">Satellite image unavailable right now</p>}
    </div>
  );
}
