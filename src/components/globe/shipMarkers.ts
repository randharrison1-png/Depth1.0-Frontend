/**
 * Live ship markers: a dot when zoomed out, a ship silhouette pointed along its heading
 * when zoomed in. Positions are dead-reckoned from the last AIS report along course and
 * speed, so ships keep moving between the one-minute updates.
 */
import * as THREE from "three";
import type { LiveShip } from "@/lib/globe/feeds";

const EARTH_NM = 3440.065;
/** Never project further than this past the last report. */
const MAX_PROJECT_H = 0.5;

/** Position now, projected from the last report. Ships at anchor or moored stay put. */
export function deadReckon(s: LiveShip, nowMs: number): [number, number] {
  const hours = Math.min(MAX_PROJECT_H, Math.max(0, (nowMs - s.time) / 3_600_000));
  if (s.sog < 0.5 || s.navStat === 1 || s.navStat === 5 || hours === 0) return [s.lat, s.lng];
  return destination(s.lat, s.lng, s.cog, s.sog * hours);
}

/** Great-circle destination from a start point, bearing (deg) and distance (NM). */
export function destination(lat: number, lng: number, bearingDeg: number, nm: number): [number, number] {
  const d = nm / EARTH_NM;
  const b = (bearingDeg * Math.PI) / 180;
  const p1 = (lat * Math.PI) / 180;
  const l1 = (lng * Math.PI) / 180;
  const p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(b));
  const l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2));
  return [(p2 * 180) / Math.PI, ((((l2 * 180) / Math.PI + 540) % 360) - 180)];
}

/** Heading to draw: true heading when the ship reports one, else course over ground. */
export function drawHeading(s: LiveShip) {
  return s.heading >= 0 && s.heading < 360 ? s.heading : s.cog;
}

const vertex = /* glsl */ `
  attribute vec3 color;
  attribute float angle;
  attribute float kind;
  uniform float size;
  uniform float pixelRatio;
  varying vec3 vColor;
  varying float vAngle;
  varying float vKind;
  void main() {
    vColor = color;
    vAngle = angle;
    vKind = kind;
    gl_PointSize = size * pixelRatio;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Point sprite coordinates: x right, y down. The hull is drawn bow-up, then rotated.
const fragment = /* glsl */ `
  uniform float detail; // 0 = dot, 1 = ship silhouette
  varying vec3 vColor;
  varying float vAngle;
  varying float vKind; // 0 tanker, 1 cargo, 2 type not yet known (plain hull)
  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    if (detail < 0.5) {
      if (max(abs(p.x), abs(p.y)) > 0.8) discard;
      gl_FragColor = vec4(vColor, 1.0);
      return;
    }
    float c = cos(vAngle), s = sin(vAngle);
    vec2 q = vec2(c * p.x + s * p.y, -s * p.x + c * p.y);
    float halfW = 0.24;
    // Hull: pointed bow at the top (y = -0.96), squared stern at y = 0.9.
    bool hull = q.y < 0.9 && q.y > -0.96 && abs(q.x) < halfW * clamp((q.y + 0.96) / 0.42, 0.0, 1.0);
    if (!hull) discard;
    vec3 col = vColor;
    // Bridge block near the stern.
    if (q.y > 0.5 && q.y < 0.72 && abs(q.x) < halfW * 0.8) col *= 0.45;
    if (vKind < 0.5) {
      // Tanker: pipe rail down the centre line and a manifold across midships.
      if (abs(q.x) < 0.035 && q.y > -0.5 && q.y < 0.45) col *= 0.5;
      if (abs(q.y + 0.02) < 0.03 && abs(q.x) < halfW * 0.8) col *= 0.5;
    } else if (vKind < 1.5) {
      // Cargo: rows of hatch covers.
      if (q.y > -0.55 && q.y < 0.45 && fract((q.y + 0.55) * 5.0) < 0.18) col *= 0.5;
    }
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function makeShipMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: {
      size: { value: 3 },
      detail: { value: 0 },
      pixelRatio: { value: typeof window === "undefined" ? 1 : Math.min(2, window.devicePixelRatio || 1) },
    },
  });
}

/** Marker size in CSS px for a camera altitude (globe radii above the surface). */
export function shipSize(altitude: number) {
  return Math.max(3, Math.min(40, 1.6 / altitude));
}
