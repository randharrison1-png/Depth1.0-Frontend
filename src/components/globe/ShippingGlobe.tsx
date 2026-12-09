"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Globe, { type GlobeMethods } from "react-globe.gl";
import * as THREE from "three";
import { feature } from "topojson-client";
import type { Topology } from "topojson-specification";
import countries110m from "world-atlas/countries-110m.json";
import type { VesselType } from "@/lib/data/types";
import { CHOKEPOINTS, LANES, TYPE_COLORS } from "@/lib/shipping/routes";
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
};

type Geo = { type: string; coordinates: number[][][] | number[][][][] };
const rawLand = feature(countries110m as unknown as Topology, (countries110m as unknown as Topology).objects.countries) as unknown as {
  features: { geometry: Geo }[];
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

/**
 * 3D globe in the MATRIX style: dot-matrix land, no atmosphere glow, square ship markers.
 * All ships are one THREE.Points object (one draw call), updated every animation frame.
 */
export default function ShippingGlobe({ sim, clock, visibleTypes, selected, onSelect, alertChokepoints, focus }: Props) {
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

  const layer = useMemo(() => [{ id: "fleet" }], []);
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
  const lanes = useMemo(() => LANES.map((l) => ({ id: l.id, coords: l.path })), []);
  const choke = useMemo(() => CHOKEPOINTS.map((c) => ({ ...c, alert: alertChokepoints.has(c.id) })), [alertChokepoints]);

  // Pick the nearest visible ship to a click.
  const handleClick = ({ lat, lng }: { lat: number; lng: number }) => {
    let best = -1;
    let bestD = Infinity;
    const alt = globeRef.current?.pointOfView().altitude ?? 2;
    const maxDeg = 1.2 * alt;
    for (let i = 0; i < sim.vessels.length; i++) {
      if (!visibleTypes.has(sim.vessels[i].type)) continue;
      let dLng = Math.abs(sim.lng[i] - lng);
      if (dLng > 180) dLng = 360 - dLng;
      const d = Math.hypot(sim.lat[i] - lat, dLng * Math.cos((lat * Math.PI) / 180));
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    onSelect(bestD <= maxDeg ? best : null);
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
        hexPolygonsData={land.features}
        hexPolygonResolution={3}
        hexPolygonMargin={0.45}
        hexPolygonUseDots
        hexPolygonColor={() => "#3a3a3a"}
        hexPolygonAltitude={0.002}
        pathsData={lanes}
        pathPoints="coords"
        pathPointLat={(p: unknown) => (p as [number, number])[0]}
        pathPointLng={(p: unknown) => (p as [number, number])[1]}
        pathColor={() => "rgba(85,85,85,0.55)"}
        pathStroke={null}
        pathDashLength={0.01}
        pathDashGap={0.006}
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
        customThreeObject={() => ships.group}
      />
    </div>
  );
}
