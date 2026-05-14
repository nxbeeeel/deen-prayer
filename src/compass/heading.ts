// ---------------------------------------------------------------------------
// Compass Heading Utilities
//
// The Qibla bearing from `qiblaDirection()` is given in degrees from **true
// north**. A phone's magnetometer reports degrees from **magnetic north**.
// The two differ by the local magnetic declination, which varies from 0° in
// some regions to >20° near the poles.
//
// Without correction, a compass-based Qibla feature can be off by:
//   - 2–5°  in most temperate regions
//   - 8–17° near the US east/west coasts
//   - >20° at high latitudes
//
// These helpers let you convert between magnetic and true headings (given a
// declination from any source — NOAA's World Magnetic Model is the standard;
// the `geomagnetism` npm package or a local WMM bundle both work), classify
// raw magnetometer readings to detect interference (steel beams, magnetic
// phone cases, AC ducts), and tilt-compensate using accelerometer fusion
// (Freescale AN4248 — the standard mobile-compass algorithm).
//
// These are pure-math utilities — no sensor or platform code. You feed in
// readings, you get back numbers. Wire them up however your runtime exposes
// the magnetometer/accelerometer.
// ---------------------------------------------------------------------------

import { degreesToRadians, radiansToDegrees, normalizeAngle } from '../astronomy/math';

/**
 * Earth's magnetic field strength at the surface ranges roughly 25–65 μT
 * (microteslas) depending on latitude. We widen the band slightly to
 * 20–70 μT to account for sensor variance and avoid false positives.
 *
 * Readings outside this band typically indicate either:
 *   - low: sensor uncalibrated, or device inside a magnetic shield
 *   - high: nearby ferromagnetic interference (steel beams, AC units,
 *           speakers, magnetic phone cases)
 */
export const EARTH_FIELD_MIN_UT = 20;
export const EARTH_FIELD_MAX_UT = 70;

/**
 * 3-axis sensor sample (accelerometer or magnetometer).
 * Units don't matter for headings (any consistent linear unit works) but
 * magnetometer field-magnitude classification expects microteslas (μT).
 */
export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

/** Field-magnitude classification result. */
export type FieldStatus = 'ok' | 'low' | 'interference';

/**
 * Convert a magnetic-north heading to a true-north heading by adding the
 * local magnetic declination.
 *
 *   trueHeading = (magneticHeading + declination + 360) mod 360
 *
 * Declination convention: east-positive (NOAA / WMM standard). A positive
 * declination means magnetic north sits east of true north.
 *
 * @param magneticHeading - Heading from the magnetometer (degrees, 0..360)
 * @param declination     - Local magnetic declination (degrees, east-positive)
 * @returns True-north heading (degrees, 0..360)
 *
 * @example
 * ```ts
 * // In San Francisco the declination is roughly +12.9° E
 * const heading = magneticToTrue(45, 12.9);  // 57.9° (NE → ENE)
 * ```
 */
export function magneticToTrue(magneticHeading: number, declination: number): number {
  return normalizeAngle(magneticHeading + declination);
}

/**
 * Inverse of `magneticToTrue` — convert a true-north bearing (e.g. the Qibla
 * bearing from `qiblaDirection()`) into a magnetic-north bearing suitable
 * for comparison with raw magnetometer readings.
 *
 *   magneticHeading = (trueHeading - declination + 360) mod 360
 *
 * @param trueHeading - True-north bearing (degrees, 0..360)
 * @param declination - Local magnetic declination (degrees, east-positive)
 * @returns Magnetic-north heading (degrees, 0..360)
 */
export function trueToMagnetic(trueHeading: number, declination: number): number {
  return normalizeAngle(trueHeading - declination);
}

/**
 * Compute the field magnitude from raw x/y/z magnetometer samples.
 *
 *   ||B|| = sqrt(x² + y² + z²)
 *
 * @param sample - Raw 3-axis magnetometer reading in microteslas (μT)
 * @returns Field magnitude in microteslas
 */
export function magneticFieldMagnitude(sample: Vector3): number {
  return Math.sqrt(sample.x * sample.x + sample.y * sample.y + sample.z * sample.z);
}

/**
 * Classify a magnetometer field-magnitude reading against Earth's normal
 * surface field range. Use this to decide whether to trust a compass
 * heading, or to surface a "move away from metal / recalibrate" hint to
 * the user.
 *
 * Three buckets:
 *   - 'ok'           — magnitude within Earth's normal range (~25–65 μT)
 *   - 'low'          — magnitude below normal; sensor likely uncalibrated
 *                      or device inside a magnetically-shielded enclosure
 *   - 'interference' — magnitude above normal; nearby ferromagnetic object
 *                      (steel beam, AC duct, speaker magnet, metal case)
 *
 * @param magnitudeUT - Field magnitude in microteslas
 * @returns Classification bucket
 */
export function classifyFieldMagnitude(magnitudeUT: number): FieldStatus {
  if (magnitudeUT < EARTH_FIELD_MIN_UT) return 'low';
  if (magnitudeUT > EARTH_FIELD_MAX_UT) return 'interference';
  return 'ok';
}

/**
 * Compute a tilt-compensated compass heading from raw accelerometer and
 * magnetometer samples using the cross-product rotation-matrix method
 * (mathematically equivalent to Freescale AN4248, but with cleaner sign
 * handling and no `atan` quadrant edge cases).
 *
 * Why tilt compensation matters: a raw `atan2(mx, my)` heading is only
 * correct when the device is held perfectly flat. Holding the phone
 * tilted (the natural position for reading a Qibla compass) introduces
 * heading errors of 5–30° depending on pitch and roll.
 *
 * Algorithm:
 *   1. East unit vector  E = M × A  (then normalize)
 *   2. North unit vector N = A × E
 *   3. Heading = atan2(device-y · E, device-y · N)
 *
 * Since device-y in the device frame is just (0, 1, 0), the dot products
 * collapse to `Ey` and `Ny` — the y-components of the East and North
 * basis vectors. The result is the rotation from world-north to the
 * device's forward axis, measured clockwise looking down at the device
 * (standard compass convention).
 *
 * **Coordinate frame:** standard mobile-device frame —
 *   - x: right edge of screen
 *   - y: top edge of screen
 *   - z: out of screen (toward user)
 *
 * **World frame:** local-tangent (E, N, Up).
 *
 * Both Android's `Sensor.TYPE_ACCELEROMETER` /
 * `Sensor.TYPE_MAGNETIC_FIELD` and iOS Core Motion's
 * `CMDeviceMotion.gravity` / `magneticField` follow the device-frame
 * convention above.
 *
 * **Note on the accelerometer reading:** at rest the accelerometer
 * reports the **reaction force** opposing gravity, so a phone lying
 * flat reports approximately `(0, 0, +g)`. If your runtime instead
 * gives you raw acceleration (gravity-dominated, sign-flipped), negate
 * all three components before passing them in.
 *
 * @param accel - Accelerometer sample (any consistent unit; gravity-dominated)
 * @param mag   - Magnetometer sample (microteslas, but units cancel out)
 * @returns Heading in degrees from magnetic north (0..360). Apply
 *          `magneticToTrue()` afterward to convert to true north.
 *
 * @example
 * ```ts
 * // Inside a Qibla screen:
 * const accel = await Accelerometer.getCurrentReading();
 * const mag = await Magnetometer.getCurrentReading();
 * const magneticHeading = tiltCompensatedHeading(accel, mag);
 * const trueHeading = magneticToTrue(magneticHeading, declination);
 * const qibla = qiblaDirection(userCoords);
 * const arrowAngle = (qibla - trueHeading + 360) % 360;
 * ```
 *
 * @see https://www.nxp.com/docs/en/application-note/AN4248.pdf (the
 *      equivalent paper-form algorithm with explicit roll/pitch angles)
 */
export function tiltCompensatedHeading(accel: Vector3, mag: Vector3): number {
  // Normalise the gravity vector so the cross products produce a clean
  // orthonormal basis. Bail out if accel is zero-length (free-fall) to
  // avoid NaN — caller should treat 0 as "heading unavailable".
  const aMag = Math.sqrt(accel.x * accel.x + accel.y * accel.y + accel.z * accel.z);
  if (aMag === 0) return 0;
  const Ax = accel.x / aMag;
  const Ay = accel.y / aMag;
  const Az = accel.z / aMag;

  // East = M × A  (right-handed cross product). This is the direction
  // perpendicular to both the magnetic vector and gravity — i.e. due
  // magnetic east in the local horizontal plane.
  let Ex = mag.y * Az - mag.z * Ay;
  let Ey = mag.z * Ax - mag.x * Az;
  let Ez = mag.x * Ay - mag.y * Ax;

  const eMag = Math.sqrt(Ex * Ex + Ey * Ey + Ez * Ez);
  if (eMag === 0) return 0; // mag parallel to gravity → indeterminate
  Ex /= eMag;
  Ey /= eMag;
  Ez /= eMag;

  // North = A × E  (no need to normalise since A and E are already
  // unit-length and orthogonal). We only need Ny for the heading.
  const Ny = Az * Ex - Ax * Ez;

  // Heading is the angle of the device's forward (+y) axis in the
  // horizontal (East, North) plane. Device-y in the device frame is
  // (0, 1, 0), so its East-component is Ey and its North-component is
  // Ny. atan2(east, north) gives compass heading (0° at N, increasing
  // clockwise).
  return normalizeAngle(radiansToDegrees(Math.atan2(Ey, Ny)));
}

/**
 * Smallest signed angular difference between two headings, in degrees.
 * Range: [-180, 180]. Positive = `b` is clockwise of `a`.
 *
 * Useful for "how far off Qibla am I?" UI logic — you want the shortest
 * rotation, not the raw subtraction (which can be 359° when the answer
 * should be -1°).
 *
 * @example
 * ```ts
 * angleDelta(355, 5);   //  10
 * angleDelta(5, 355);   // -10
 * angleDelta(0, 180);   //  180  (could equally be -180)
 * ```
 */
export function angleDelta(a: number, b: number): number {
  let diff = normalizeAngle(b) - normalizeAngle(a);
  if (diff > 180) diff -= 360;
  if (diff <= -180) diff += 360;
  return diff;
}

// Keep degreesToRadians import lint-quiet for tree-shaking; re-export the
// math helpers callers most often need alongside compass code.
void degreesToRadians;
