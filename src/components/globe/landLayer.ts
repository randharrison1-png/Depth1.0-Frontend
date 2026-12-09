/**
 * The globe's land, drawn as two cheap THREE objects instead of react-globe.gl polygon
 * layers: one THREE.Points for the dot-matrix land and one THREE.LineSegments per
 * outline resolution. Each is a single draw call and none of them take part in mouse
 * picking, so zooming and panning stay smooth.
 */
import { cellToLatLng, polygonToCells } from "h3-js";
import * as THREE from "three";

export type LandFeature = { geometry: { type: string; coordinates: number[][][] | number[][][][] }; properties: { name: string } };
type Coords = (lat: number, lng: number, alt: number) => { x: number; y: number; z: number };

const noRaycast = () => {};

/** Raw sRGB values: a ShaderMaterial writes its colour straight out, with no conversion. */
function srgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

function polygons(f: LandFeature): number[][][][] {
  return f.geometry.type === "Polygon" ? [f.geometry.coordinates as number[][][]] : (f.geometry.coordinates as number[][][][]);
}

const dotVertex = /* glsl */ `
  uniform float uScale;   // pixels per world unit at distance 1
  uniform float uWorldSize;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(uWorldSize * uScale / -mv.z, 1.5, 6.0);
    gl_Position = projectionMatrix * mv;
  }
`;
const dotFragment = /* glsl */ `
  uniform vec3 uColor;
  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    if (dot(p, p) > 1.0) discard;
    gl_FragColor = vec4(uColor, 1.0);
  }
`;

/** One dot per H3 resolution-4 cell over land (Antarctica excluded). */
export function makeLandDots(features: LandFeature[], coords: Coords, color: string) {
  const pos: number[] = [];
  for (const f of features) {
    if (f.properties.name === "Antarctica") continue;
    for (const poly of polygons(f)) {
      let cells: string[] = [];
      try {
        cells = polygonToCells(poly, 4, true);
      } catch {
        continue;
      }
      for (const cell of cells) {
        const [lat, lng] = cellToLatLng(cell);
        const c = coords(lat, lng, 0.002);
        pos.push(c.x, c.y, c.z);
      }
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const mat = new THREE.ShaderMaterial({
    vertexShader: dotVertex,
    fragmentShader: dotFragment,
    uniforms: { uScale: { value: 500 }, uWorldSize: { value: 0.3 }, uColor: { value: srgb(color) } },
  });
  const pts = new THREE.Points(geom, mat);
  pts.raycast = noRaycast;
  pts.frustumCulled = false;
  return pts;
}

/** Country and coast outlines; long edges are split so they follow the curve of the globe. */
export function makeOutlines(features: LandFeature[], coords: Coords, color: string) {
  const pos: number[] = [];
  const push = (lat: number, lng: number) => {
    const c = coords(lat, lng, 0.003);
    pos.push(c.x, c.y, c.z);
  };
  for (const f of features) {
    for (const poly of polygons(f)) {
      for (const ring of poly) {
        for (let i = 1; i < ring.length; i++) {
          const [lng0, lat0] = ring[i - 1];
          const [lng1, lat1] = ring[i];
          if (Math.abs(lng1 - lng0) > 180) continue; // antimeridian jump
          const steps = Math.max(1, Math.ceil(Math.max(Math.abs(lat1 - lat0), Math.abs(lng1 - lng0)) / 2));
          for (let k = 0; k < steps; k++) {
            const a = k / steps;
            const b = (k + 1) / steps;
            push(lat0 + (lat1 - lat0) * a, lng0 + (lng1 - lng0) * a);
            push(lat0 + (lat1 - lat0) * b, lng0 + (lng1 - lng0) * b);
          }
        }
      }
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const lines = new THREE.LineSegments(geom, new THREE.LineBasicMaterial({ color }));
  lines.raycast = noRaycast;
  lines.frustumCulled = false;
  return lines;
}

/** The main shipping lanes, from a list of [lng, lat] polylines. */
export function makeLanes(lines: [number, number][][], coords: Coords, color: string) {
  const pos: number[] = [];
  for (const line of lines) {
    for (let i = 1; i < line.length; i++) {
      const [lng0, lat0] = line[i - 1];
      const [lng1, lat1] = line[i];
      if (Math.abs(lng1 - lng0) > 180) continue;
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(lat1 - lat0), Math.abs(lng1 - lng0)) / 2));
      for (let k = 0; k < steps; k++) {
        const a = coords(lat0 + ((lat1 - lat0) * k) / steps, lng0 + ((lng1 - lng0) * k) / steps, 0.0025);
        const b = coords(lat0 + ((lat1 - lat0) * (k + 1)) / steps, lng0 + ((lng1 - lng0) * (k + 1)) / steps, 0.0025);
        pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const lines_ = new THREE.LineSegments(geom, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 }));
  lines_.raycast = noRaycast;
  lines_.frustumCulled = false;
  return lines_;
}
