// ---------------------------------------------------------------------------
// Qibla Direction Calculator
//
// Calculates the bearing from any point on Earth to the Kaaba in Makkah.
// Uses the great circle (spherical trigonometry) formula for maximum accuracy.
//
// Kaaba coordinates: 21.4225241°N, 39.8261818°E
//   (WGS84 datum — satellite-verified to sub-meter accuracy)
//
// Reference: "Spherical Trigonometry For the use of colleges and schools"
// ---------------------------------------------------------------------------

import { degreesToRadians, radiansToDegrees, normalizeAngle } from '../astronomy/math';
import type { Coordinates } from '../types';

/** Kaaba coordinates (WGS84) */
const KAABA = {
  latitude: 21.4225241,
  longitude: 39.8261818,
};

/**
 * Calculate the Qibla direction (bearing to Kaaba) from a given location.
 *
 * @param coords - Observer's coordinates
 * @returns Bearing in degrees from True North (0° = North, 90° = East, etc.)
 *
 * @example
 * ```ts
 * // From New York
 * const bearing = qiblaDirection({ latitude: 40.7128, longitude: -74.0060 });
 * // → ~58.5° (roughly ENE)
 * ```
 */
export function qiblaDirection(coords: Coordinates): number {
  const lat1 = degreesToRadians(coords.latitude);
  const lng1 = degreesToRadians(coords.longitude);
  const lat2 = degreesToRadians(KAABA.latitude);
  const lng2 = degreesToRadians(KAABA.longitude);

  const dLng = lng2 - lng1;

  const x = Math.sin(dLng) * Math.cos(lat2);
  const y = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);

  const bearing = radiansToDegrees(Math.atan2(x, y));
  return normalizeAngle(bearing);
}

/**
 * Calculate the great-circle distance from a location to the Kaaba.
 *
 * Uses the Haversine formula for numerical stability.
 *
 * @param coords - Observer's coordinates
 * @returns Distance in kilometers
 */
export function distanceToKaaba(coords: Coordinates): number {
  const R = 6371; // Earth's mean radius in km

  const lat1 = degreesToRadians(coords.latitude);
  const lng1 = degreesToRadians(coords.longitude);
  const lat2 = degreesToRadians(KAABA.latitude);
  const lng2 = degreesToRadians(KAABA.longitude);

  const dLat = lat2 - lat1;
  const dLng = lng2 - lng1;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Get a compass-friendly description of the Qibla direction.
 *
 * @param bearing - Qibla bearing in degrees
 * @returns Cardinal/intercardinal direction string
 */
export function qiblaCompassDirection(bearing: number): string {
  const directions = [
    'North', 'North-Northeast', 'Northeast', 'East-Northeast',
    'East', 'East-Southeast', 'Southeast', 'South-Southeast',
    'South', 'South-Southwest', 'Southwest', 'West-Southwest',
    'West', 'West-Northwest', 'Northwest', 'North-Northwest',
  ];

  const index = Math.round(normalizeAngle(bearing) / 22.5) % 16;
  return directions[index];
}

/**
 * Check if a given compass heading (from device magnetometer) is roughly
 * aligned with the Qibla direction.
 *
 * @param compassHeading - Current device compass heading (degrees from north)
 * @param qiblaBearing   - Qibla bearing from qiblaDirection()
 * @param tolerance       - Acceptable deviation in degrees (default 5°)
 * @returns true if compass is pointing within tolerance of Qibla
 */
export function isAlignedWithQibla(compassHeading: number, qiblaBearing: number, tolerance: number = 5): boolean {
  let diff = Math.abs(normalizeAngle(compassHeading) - normalizeAngle(qiblaBearing));
  if (diff > 180) diff = 360 - diff;
  return diff <= tolerance;
}
