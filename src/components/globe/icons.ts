/**
 * Marker icons for the globe's data layers, drawn once into a small canvas atlas and
 * shown as point sprites (one draw call for every marker). Icons are white masks,
 * tinted per point; aircraft are turned to their track.
 */
import * as THREE from "three";
import type { GlobePoint } from "@/lib/globe/types";

export const ICONS = ["plane", "cyclone", "storm", "flood", "volcano", "fire", "quake", "station", "alert", "strike", "economy", "snow", "haze", "heat", "drought", "dot"] as const;
export type IconId = (typeof ICONS)[number];
export const ICON_INDEX = Object.fromEntries(ICONS.map((id, i) => [id, i])) as Record<IconId, number>;

/** Which icon a marker gets, from its layer and kind. */
export function iconFor(p: GlobePoint): IconId {
  const k = p.kind.toLowerCase();
  if (p.layer === "air") return "plane";
  if (p.layer === "geopolitics") return "alert";
  if (p.layer === "labor") return "strike";
  if (p.layer === "economy") return "economy";
  if (k.includes("wildfire") || k.includes("thermal")) return "fire";
  if (k.includes("earthquake")) return "quake";
  if (k.includes("cyclone") || k.includes("hurricane") || k.includes("severe storm")) return "cyclone";
  if (k.includes("flood")) return "flood";
  if (k.includes("volcano")) return "volcano";
  if (k.includes("snow") || k.includes("frost")) return "snow";
  if (k.includes("dust") || k.includes("haze")) return "haze";
  if (k.includes("temperature") || k.includes("heat")) return "heat";
  if (k.includes("drought")) return "drought";
  if (k.includes("weather")) return p.alert ? "storm" : "station";
  return "dot";
}

const CELL = 64;
const COLS = 4;

function draw(ctx: CanvasRenderingContext2D, id: IconId) {
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const P = (d: string, fill = true) => (fill ? ctx.fill(new Path2D(d)) : ctx.stroke(new Path2D(d)));
  switch (id) {
    case "plane": // nose up
      P("M32 4 L36 24 L58 36 L58 41 L36 35 L35 50 L43 56 L43 60 L32 57 L21 60 L21 56 L29 50 L28 35 L6 41 L6 36 L28 24 Z");
      break;
    case "cyclone":
      P("M32 32 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0");
      P("M32 14 C46 14 54 22 54 32 M32 50 C18 50 10 42 10 32 M14 20 C18 12 26 8 34 8 M50 44 C46 52 38 56 30 56", false);
      break;
    case "storm": // cloud with bolt
      P("M18 38 a10 10 0 0 1 2 -19 a14 14 0 0 1 26 2 a9 9 0 0 1 0 17 Z");
      P("M34 40 L26 52 L32 52 L28 62 L40 48 L34 48 L38 40 Z");
      break;
    case "flood":
      for (const y of [22, 34, 46]) P(`M8 ${y} q6 -7 12 0 t12 0 t12 0 t12 0`, false);
      break;
    case "volcano":
      P("M6 56 L24 24 L40 24 L58 56 Z");
      P("M28 18 L26 8 M32 18 L32 6 M36 18 L38 8", false);
      break;
    case "fire":
      P("M32 4 C36 16 48 22 48 38 C48 50 40 58 32 58 C24 58 16 50 16 38 C16 30 21 25 24 20 C25 28 28 31 31 31 C29 22 28 12 32 4 Z");
      break;
    case "quake":
      P("M32 32 m-5 0 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0");
      P("M32 32 m-15 0 a15 15 0 1 0 30 0 a15 15 0 1 0 -30 0", false);
      ctx.lineWidth = 3;
      P("M32 32 m-26 0 a26 26 0 1 0 52 0 a26 26 0 1 0 -52 0", false);
      break;
    case "station": // thermometer
      P("M28 8 a4 4 0 0 1 8 0 L36 38 a10 10 0 1 1 -8 0 Z", false);
      P("M32 48 m-5 0 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0");
      break;
    case "alert": // warning triangle
      P("M32 6 L60 56 L4 56 Z M29 22 L35 22 L34 40 L30 40 Z M32 44 m-3 0 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0");
      ctx.globalCompositeOperation = "destination-out";
      P("M29 22 L35 22 L34 40 L30 40 Z M32 47 m-3 0 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0");
      ctx.globalCompositeOperation = "source-over";
      break;
    case "strike": // gear (industry)
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.save();
        ctx.translate(32, 32);
        ctx.rotate(a);
        ctx.fillRect(-5, -28, 10, 12);
        ctx.restore();
      }
      P("M32 32 m-19 0 a19 19 0 1 0 38 0 a19 19 0 1 0 -38 0");
      ctx.globalCompositeOperation = "destination-out";
      P("M32 32 m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0");
      ctx.globalCompositeOperation = "source-over";
      break;
    case "economy": // bar chart
      ctx.fillRect(8, 38, 12, 20);
      ctx.fillRect(26, 24, 12, 34);
      ctx.fillRect(44, 8, 12, 50);
      break;
    case "snow":
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        const dx = Math.sin(a) * 26;
        const dy = Math.cos(a) * 26;
        P(`M${32 - dx} ${32 - dy} L${32 + dx} ${32 + dy}`, false);
      }
      break;
    case "haze":
      for (const [y, x0, x1] of [[16, 10, 50], [28, 16, 56], [40, 8, 46], [52, 18, 54]]) P(`M${x0} ${y} L${x1} ${y}`, false);
      break;
    case "heat": // sun
      P("M32 32 m-11 0 a11 11 0 1 0 22 0 a11 11 0 1 0 -22 0");
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        P(`M${32 + Math.cos(a) * 18} ${32 + Math.sin(a) * 18} L${32 + Math.cos(a) * 27} ${32 + Math.sin(a) * 27}`, false);
      }
      break;
    case "drought": // cracked ground
      P("M6 50 L58 50 M14 50 L20 40 L16 30 M34 50 L30 38 L38 28 M50 50 L46 42", false);
      break;
    default:
      P("M32 32 m-14 0 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0");
  }
}

let atlas: THREE.Texture | null = null;
function iconAtlas() {
  if (atlas) return atlas;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = CELL * COLS;
  const ctx = canvas.getContext("2d")!;
  ICONS.forEach((id, i) => {
    ctx.save();
    ctx.translate((i % COLS) * CELL, Math.floor(i / COLS) * CELL);
    draw(ctx, id);
    ctx.restore();
  });
  atlas = new THREE.CanvasTexture(canvas);
  atlas.flipY = false;
  atlas.generateMipmaps = true;
  atlas.minFilter = THREE.LinearMipmapLinearFilter;
  return atlas;
}

const vertex = /* glsl */ `
  attribute vec3 color;
  attribute float size;
  attribute float icon;
  attribute float angle;
  varying vec3 vColor;
  varying float vIcon;
  varying float vAngle;
  uniform float pixelRatio;
  void main() {
    vColor = color;
    vIcon = icon;
    vAngle = angle;
    gl_PointSize = size * pixelRatio;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D atlas;
  varying vec3 vColor;
  varying float vIcon;
  varying float vAngle;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float c = cos(vAngle), s = sin(vAngle);
    vec2 q = vec2(c * p.x + s * p.y, -s * p.x + c * p.y) + 0.5;
    if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) discard;
    float i = floor(vIcon + 0.5);
    vec2 cell = vec2(mod(i, ${COLS}.0), floor(i / ${COLS}.0));
    float a = texture2D(atlas, (cell + q * 0.94 + 0.03) / ${COLS}.0).a;
    if (a < 0.35) discard;
    gl_FragColor = vec4(vColor, 1.0);
  }
`;

export function makeIconMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: {
      atlas: { value: iconAtlas() },
      pixelRatio: { value: typeof window === "undefined" ? 1 : Math.min(2, window.devicePixelRatio || 1) },
    },
  });
}
