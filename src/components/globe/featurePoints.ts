/**
 * One THREE.Points object for every layer marker, with a glyph per point drawn in the
 * fragment shader. Shapes, not hues, tell layers apart, per the MATRIX spec.
 */
import * as THREE from "three";
import type { Glyph } from "@/lib/globe/types";

export const GLYPH_INDEX: Record<Glyph, number> = { square: 0, ring: 1, cross: 2, diamond: 3, triangle: 4, dot: 5 };

const vertex = /* glsl */ `
  attribute vec3 color;
  attribute float size;
  attribute float glyph;
  varying vec3 vColor;
  varying float vGlyph;
  uniform float pixelRatio;
  void main() {
    vColor = color;
    vGlyph = glyph;
    gl_PointSize = size * pixelRatio;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragment = /* glsl */ `
  varying vec3 vColor;
  varying float vGlyph;
  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float g = floor(vGlyph + 0.5);
    bool on;
    if (g < 0.5) on = max(abs(p.x), abs(p.y)) <= 0.8;                       // square
    else if (g < 1.5) { float r = length(p); on = r <= 0.95 && r >= 0.62; } // ring
    else if (g < 2.5) on = (abs(p.x) < 0.22 || abs(p.y) < 0.22) && max(abs(p.x), abs(p.y)) < 0.95; // cross
    else if (g < 3.5) on = abs(p.x) + abs(p.y) <= 0.9;                        // diamond
    else if (g < 4.5) on = p.y <= 0.75 && p.y >= -0.85 && abs(p.x) <= (p.y + 0.85) * 0.6; // triangle, apex up (gl_PointCoord y runs down)
    else on = length(p) <= 0.75;                                              // dot
    if (!on) discard;
    gl_FragColor = vec4(vColor, 1.0);
  }
`;

export function makeFeatureMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: { pixelRatio: { value: typeof window === "undefined" ? 1 : Math.min(2, window.devicePixelRatio || 1) } },
    transparent: false,
  });
}
