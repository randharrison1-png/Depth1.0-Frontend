/**
 * Fleet movement. Each vessel travels its lane out and back at its speed.
 * With live AIS this module is used only to glide ships between position reports
 * (dead reckoning) and to estimate positions in open-ocean coverage gaps.
 */
import { geoDistance, geoInterpolate } from "d3-geo";
import type { Vessel } from "../data/types";
import { LANES, type LatLng } from "./routes";

const EARTH_NM = 3440.065;

type BuiltLane = { lat: Float64Array; lng: Float64Array; cum: Float64Array; lengthNm: number };

function buildLane(path: LatLng[]): BuiltLane {
  // Round trip: out to the destination and back, so every lane is a loop.
  const loop = [...path, ...path.slice(0, -1).reverse()];
  const lat: number[] = [];
  const lng: number[] = [];
  const cum: number[] = [];
  let total = 0;
  for (let i = 0; i < loop.length - 1; i++) {
    const a: [number, number] = [loop[i][1], loop[i][0]];
    const b: [number, number] = [loop[i + 1][1], loop[i + 1][0]];
    const d = geoDistance(a, b) * EARTH_NM;
    const steps = Math.max(1, Math.ceil(d / 40));
    const interp = geoInterpolate(a, b);
    for (let s = 0; s < steps; s++) {
      const [x, y] = interp(s / steps);
      lat.push(y);
      lng.push(x);
      cum.push(total + (d * s) / steps);
    }
    total += d;
  }
  lat.push(loop[0][0]);
  lng.push(loop[0][1]);
  cum.push(total);
  return { lat: Float64Array.from(lat), lng: Float64Array.from(lng), cum: Float64Array.from(cum), lengthNm: total };
}

export type ShipState = { lat: number; lng: number; heading: number; laden: boolean; legProgress: number };

export class FleetSim {
  readonly lanes: BuiltLane[];
  readonly vessels: Vessel[];
  readonly lat: Float32Array;
  readonly lng: Float32Array;

  constructor(vessels: Vessel[]) {
    this.lanes = LANES.map((l) => buildLane(l.path));
    this.vessels = vessels;
    this.lat = new Float32Array(vessels.length);
    this.lng = new Float32Array(vessels.length);
  }

  private locate(lane: BuiltLane, dist: number) {
    const { cum } = lane;
    let lo = 0;
    let hi = cum.length - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] <= dist) lo = mid;
      else hi = mid;
    }
    const t = (dist - cum[lo]) / (cum[hi] - cum[lo] || 1);
    let dLng = lane.lng[hi] - lane.lng[lo];
    if (dLng > 180) dLng -= 360;
    if (dLng < -180) dLng += 360;
    return { i: lo, j: hi, lat: lane.lat[lo] + (lane.lat[hi] - lane.lat[lo]) * t, lng: lane.lng[lo] + dLng * t };
  }

  private distance(v: Vessel, elapsedHours: number) {
    const lane = this.lanes[v.route];
    return (((v.progress * lane.lengthNm + v.speedKn * elapsedHours) % lane.lengthNm) + lane.lengthNm) % lane.lengthNm;
  }

  /** Update every vessel position for the given simulated elapsed time (hours since reference). */
  update(elapsedHours: number) {
    for (let k = 0; k < this.vessels.length; k++) {
      const v = this.vessels[k];
      const p = this.locate(this.lanes[v.route], this.distance(v, elapsedHours));
      this.lat[k] = p.lat;
      let lng = p.lng;
      if (lng > 180) lng -= 360;
      if (lng < -180) lng += 360;
      this.lng[k] = lng;
    }
  }

  /** Full state for one vessel, including heading and whether it is on the laden leg. */
  state(index: number, elapsedHours: number): ShipState {
    const v = this.vessels[index];
    const lane = this.lanes[v.route];
    const dist = this.distance(v, elapsedHours);
    const p = this.locate(lane, dist);
    const y = Math.sin(((lane.lng[p.j] - lane.lng[p.i]) * Math.PI) / 180) * Math.cos((lane.lat[p.j] * Math.PI) / 180);
    const x =
      Math.cos((lane.lat[p.i] * Math.PI) / 180) * Math.sin((lane.lat[p.j] * Math.PI) / 180) -
      Math.sin((lane.lat[p.i] * Math.PI) / 180) * Math.cos((lane.lat[p.j] * Math.PI) / 180) * Math.cos(((lane.lng[p.j] - lane.lng[p.i]) * Math.PI) / 180);
    const heading = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
    const half = lane.lengthNm / 2;
    return { lat: p.lat, lng: ((p.lng + 540) % 360) - 180, heading, laden: dist < half, legProgress: dist < half ? dist / half : (dist - half) / half };
  }
}

/** Great-circle distance in km. */
export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  return geoDistance([lng1, lat1], [lng2, lat2]) * 6371;
}
