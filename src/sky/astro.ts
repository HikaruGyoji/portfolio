import { Vector3 } from 'three';

const RAD = Math.PI / 180;

/**
 * The view from Canada Place, Vancouver, just after 6 p.m. on 26 December 2026.
 * At that moment the Big Dipper stands right above the North Shore mountains.
 */
export const OBSERVER = {
  latitude: 49.2888,
  longitude: -123.1111,
  time: Date.UTC(2026, 11, 27, 2, 14),
};

/** Local sidereal time, in radians. */
export function siderealTime(time: number, longitude: number) {
  const daysSinceJ2000 = time / 86_400_000 - 10_957.5;
  const degrees = (280.46061837 + 360.98564736629 * daysSinceJ2000 + longitude) % 360;
  return (degrees < 0 ? degrees + 360 : degrees) * RAD;
}

const LST = siderealTime(OBSERVER.time, OBSERVER.longitude);
const SIN_LAT = Math.sin(OBSERVER.latitude * RAD);
const COS_LAT = Math.cos(OBSERVER.latitude * RAD);

/** The axis the whole sky turns around. Polaris is less than a degree away from it. */
export const POLE = new Vector3(0, SIN_LAT, -COS_LAT);

/** Right ascension and declination, in degrees, to a unit vector: x east, y up, z south. */
export function fromEquatorial(ra: number, dec: number, target = new Vector3()) {
  const hourAngle = LST - ra * RAD;
  const sinDec = Math.sin(dec * RAD);
  const cosDec = Math.cos(dec * RAD);
  const cosHour = Math.cos(hourAngle);
  return target.set(
    -cosDec * Math.sin(hourAngle),
    SIN_LAT * sinDec + COS_LAT * cosDec * cosHour,
    SIN_LAT * cosDec * cosHour - COS_LAT * sinDec,
  );
}

/** Azimuth (from north, clockwise) and altitude, in degrees, to the same frame. */
export function fromHorizontal(azimuth: number, altitude: number, target = new Vector3()) {
  const cosAlt = Math.cos(altitude * RAD);
  return target.set(cosAlt * Math.sin(azimuth * RAD), Math.sin(altitude * RAD), -cosAlt * Math.cos(azimuth * RAD));
}

/** Angle between the focus and a point so many pixels away from it, in degrees. */
export const above = (pixels: number, focal: number) => Math.atan(pixels / focal) / RAD;

/** Colour index (B-V) to display RGB, softened towards white the way eyes see stars. */
export function starColor(bv: number): [number, number, number] {
  const kelvin = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));
  const t = Math.min(Math.max(kelvin, 2500), 30_000) / 100;
  const r = t <= 66 ? 1 : 1.292936 * (t - 60) ** -0.1332047592;
  const g = t <= 66 ? 0.3900815788 * Math.log(t) - 0.6318414438 : 1.129890861 * (t - 60) ** -0.0755148492;
  const b = t >= 66 ? 1 : t <= 19 ? 0 : 0.5432067891 * Math.log(t - 10) - 1.19625408914;
  const soften = (v: number) => 0.35 + 0.65 * Math.min(Math.max(v, 0), 1);
  return [soften(r), soften(g), soften(b)];
}
