// ---------------------------------------------------------------------------
// Solar Position Calculations
// Reference: Jean Meeus, "Astronomical Algorithms", 2nd ed.
//
// These equations provide arc-second level accuracy for solar position,
// which translates to sub-second timing accuracy for prayer times.
// ---------------------------------------------------------------------------

import { degreesToRadians, radiansToDegrees, normalizeAngle, normalizeToScale, quadrantShiftAngle } from './math';
import { julianDay, julianCentury, dayOfYear, daysSinceSolstice } from './julian';

// ---------------------------------------------------------------------------
// Low-level astronomical functions
// ---------------------------------------------------------------------------

/** Mean solar longitude in degrees (Meeus p.163) */
export function meanSolarLongitude(T: number): number {
  return normalizeAngle(280.4664567 + 36000.76983 * T + 0.0003032 * T * T);
}

/** Mean lunar longitude in degrees (Meeus p.144) */
export function meanLunarLongitude(T: number): number {
  return normalizeAngle(218.3165 + 481267.8813 * T);
}

/** Ascending lunar node longitude in degrees (Meeus p.144) */
export function ascendingLunarNodeLongitude(T: number): number {
  return normalizeAngle(125.04452 - 1934.136261 * T + 0.0020708 * T * T + T * T * T / 450000);
}

/** Mean solar anomaly in degrees (Meeus p.163) */
export function meanSolarAnomaly(T: number): number {
  return normalizeAngle(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
}

/** Sun's equation of the center in degrees (Meeus p.164) */
export function solarEquationOfCenter(T: number, M: number): number {
  const Mrad = degreesToRadians(M);
  return (
    (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Mrad) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * Mrad) +
    0.000289 * Math.sin(3 * Mrad)
  );
}

/** Apparent solar longitude in degrees (Meeus p.164) */
export function apparentSolarLongitude(T: number, L0: number): number {
  const longitude = L0 + solarEquationOfCenter(T, meanSolarAnomaly(T));
  const Omega = 125.04 - 1934.136 * T;
  return normalizeAngle(longitude - 0.00569 - 0.00478 * Math.sin(degreesToRadians(Omega)));
}

/** Mean obliquity of the ecliptic in degrees (Meeus p.147) */
export function meanObliquityOfEcliptic(T: number): number {
  return 23.439291 - 0.013004167 * T - 0.0000001639 * T * T + 0.0000005036 * T * T * T;
}

/** Apparent obliquity of the ecliptic in degrees (Meeus p.165) */
export function apparentObliquityOfEcliptic(T: number, Epsilon0: number): number {
  const O = 125.04 - 1934.136 * T;
  return Epsilon0 + 0.00256 * Math.cos(degreesToRadians(O));
}

/** Mean sidereal time at Greenwich in degrees (Meeus p.88) */
export function meanSiderealTime(T: number): number {
  const JD = T * 36525 + 2451545.0;
  return normalizeAngle(
    280.46061837 + 360.98564736629 * (JD - 2451545) + 0.000387933 * T * T - T * T * T / 38710000
  );
}

/** Nutation in longitude in degrees (Meeus p.144) */
export function nutationInLongitude(T: number, L0: number, Lp: number, Omega: number): number {
  return (
    (-17.2 / 3600) * Math.sin(degreesToRadians(Omega)) +
    (-1.32 / 3600) * Math.sin(2 * degreesToRadians(L0)) +
    (-0.23 / 3600) * Math.sin(2 * degreesToRadians(Lp)) +
    (0.21 / 3600) * Math.sin(2 * degreesToRadians(Omega))
  );
}

/** Nutation in obliquity in degrees (Meeus p.144) */
export function nutationInObliquity(T: number, L0: number, Lp: number, Omega: number): number {
  return (
    (9.2 / 3600) * Math.cos(degreesToRadians(Omega)) +
    (0.57 / 3600) * Math.cos(2 * degreesToRadians(L0)) +
    (0.1 / 3600) * Math.cos(2 * degreesToRadians(Lp)) +
    (-0.09 / 3600) * Math.cos(2 * degreesToRadians(Omega))
  );
}

/** Altitude of a celestial body in degrees (Meeus p.93) */
export function altitudeOfCelestialBody(lat: number, dec: number, H: number): number {
  return radiansToDegrees(
    Math.asin(
      Math.sin(degreesToRadians(lat)) * Math.sin(degreesToRadians(dec)) +
      Math.cos(degreesToRadians(lat)) * Math.cos(degreesToRadians(dec)) * Math.cos(degreesToRadians(H))
    )
  );
}

/** Interpolation (Meeus p.24) */
export function interpolate(y2: number, y1: number, y3: number, n: number): number {
  const a = y2 - y1;
  const b = y3 - y2;
  const c = b - a;
  return y2 + (n / 2) * (a + b + n * c);
}

/** Angle-aware interpolation (Meeus p.24) */
export function interpolateAngles(y2: number, y1: number, y3: number, n: number): number {
  const a = normalizeAngle(y2 - y1);
  const b = normalizeAngle(y3 - y2);
  const c = b - a;
  return y2 + (n / 2) * (a + b + n * c);
}

// ---------------------------------------------------------------------------
// Solar Coordinates — declination, right ascension, sidereal time
// ---------------------------------------------------------------------------

export interface SolarCoordinates {
  declination: number;
  rightAscension: number;
  apparentSiderealTime: number;
}

export function solarCoordinates(jd: number): SolarCoordinates {
  const T = julianCentury(jd);
  const L0 = meanSolarLongitude(T);
  const Lp = meanLunarLongitude(T);
  const Omega = ascendingLunarNodeLongitude(T);
  const Lambda = degreesToRadians(apparentSolarLongitude(T, L0));
  const Theta0 = meanSiderealTime(T);
  const dPsi = nutationInLongitude(T, L0, Lp, Omega);
  const dEpsilon = nutationInObliquity(T, L0, Lp, Omega);
  const Epsilon0 = meanObliquityOfEcliptic(T);
  const EpsilonApparent = degreesToRadians(apparentObliquityOfEcliptic(T, Epsilon0));

  // Declination (Meeus p.165)
  const declination = radiansToDegrees(Math.asin(Math.sin(EpsilonApparent) * Math.sin(Lambda)));

  // Right ascension (Meeus p.165)
  const rightAscension = normalizeAngle(
    radiansToDegrees(Math.atan2(Math.cos(EpsilonApparent) * Math.sin(Lambda), Math.cos(Lambda)))
  );

  // Apparent sidereal time (Meeus p.88)
  const apparentSiderealTime = Theta0 + (dPsi * 3600 * Math.cos(degreesToRadians(Epsilon0 + dEpsilon))) / 3600;

  return { declination, rightAscension, apparentSiderealTime };
}

// ---------------------------------------------------------------------------
// Solar Time — transit, sunrise, sunset, hour angles
// ---------------------------------------------------------------------------

/** Approximate transit (Meeus p.102) */
export function approximateTransit(longitude: number, siderealTime: number, rightAscension: number): number {
  const Lw = longitude * -1;
  return normalizeToScale((rightAscension + Lw - siderealTime) / 360, 1);
}

/** Corrected transit — sun's highest point in hours UT (Meeus p.102) */
export function correctedTransit(
  m0: number, longitude: number, siderealTime: number,
  ra: number, prevRA: number, nextRA: number
): number {
  const Lw = longitude * -1;
  const Theta = normalizeAngle(siderealTime + 360.985647 * m0);
  const a = normalizeAngle(interpolateAngles(ra, prevRA, nextRA, m0));
  const H = quadrantShiftAngle(Theta - Lw - a);
  const dm = H / -360;
  return (m0 + dm) * 24;
}

/** Corrected hour angle in hours UT (Meeus p.102) */
export function correctedHourAngle(
  m0: number, angle: number, lat: number, lng: number,
  afterTransit: boolean, siderealTime: number,
  ra: number, prevRA: number, nextRA: number,
  dec: number, prevDec: number, nextDec: number
): number {
  const Lw = lng * -1;
  const term1 = Math.sin(degreesToRadians(angle)) - Math.sin(degreesToRadians(lat)) * Math.sin(degreesToRadians(dec));
  const term2 = Math.cos(degreesToRadians(lat)) * Math.cos(degreesToRadians(dec));
  const cosH0 = term1 / term2;

  // Sun never reaches this angle at this latitude (polar regions)
  if (Math.abs(cosH0) > 1) return NaN;

  const H0 = radiansToDegrees(Math.acos(cosH0));
  const m = afterTransit ? m0 + H0 / 360 : m0 - H0 / 360;
  const Theta = normalizeAngle(siderealTime + 360.985647 * m);
  const a = normalizeAngle(interpolateAngles(ra, prevRA, nextRA, m));
  const delta = interpolate(dec, prevDec, nextDec, m);
  const H = Theta - Lw - a;
  const h = altitudeOfCelestialBody(lat, delta, H);
  const dm = (h - angle) / (360 * Math.cos(degreesToRadians(delta)) * Math.cos(degreesToRadians(lat)) * Math.sin(degreesToRadians(H)));

  return (m + dm) * 24;
}

// ---------------------------------------------------------------------------
// SolarTime — full computation for a given date + coordinates
// ---------------------------------------------------------------------------

export interface SolarTimeResult {
  transit: number;   // Solar noon in hours UT
  sunrise: number;   // Sunrise in hours UT
  sunset: number;    // Sunset in hours UT
  solar: SolarCoordinates;
  prevSolar: SolarCoordinates;
  nextSolar: SolarCoordinates;
  approxTransit: number;
  latitude: number;
  longitude: number;

  /** Get hour angle for a given angle (degrees). afterTransit=true for PM events. */
  hourAngle(angle: number, afterTransit: boolean): number;

  /** Get Asr time for given shadow length multiplier */
  afternoon(shadowLength: number): number;
}

/**
 * Compute solar time data for a given date and location.
 *
 * @param date      - The date to compute for
 * @param latitude  - Observer's latitude in degrees
 * @param longitude - Observer's longitude in degrees
 * @param elevation - Observer's elevation in meters (default 0)
 */
export function computeSolarTime(date: Date, latitude: number, longitude: number, elevation: number = 0): SolarTimeResult {
  const jd = julianDay(date.getFullYear(), date.getMonth() + 1, date.getDate(), 0);

  const solar = solarCoordinates(jd);
  const prevSolar = solarCoordinates(jd - 1);
  const nextSolar = solarCoordinates(jd + 1);

  const m0 = approximateTransit(longitude, solar.apparentSiderealTime, solar.rightAscension);

  // Standard solar altitude at sunrise/sunset: -0.8333 degrees
  // This accounts for atmospheric refraction (34') and solar semi-diameter (16')
  // With elevation correction: subtract 2.076 * sqrt(elevation) / 60 degrees
  const solarAltitude = -50.0 / 60.0 - (elevation > 0 ? (2.076 * Math.sqrt(elevation)) / 60.0 : 0);

  const transit = correctedTransit(m0, longitude, solar.apparentSiderealTime, solar.rightAscension, prevSolar.rightAscension, nextSolar.rightAscension);

  const sunrise = correctedHourAngle(m0, solarAltitude, latitude, longitude, false, solar.apparentSiderealTime, solar.rightAscension, prevSolar.rightAscension, nextSolar.rightAscension, solar.declination, prevSolar.declination, nextSolar.declination);

  const sunset = correctedHourAngle(m0, solarAltitude, latitude, longitude, true, solar.apparentSiderealTime, solar.rightAscension, prevSolar.rightAscension, nextSolar.rightAscension, solar.declination, prevSolar.declination, nextSolar.declination);

  return {
    transit,
    sunrise,
    sunset,
    solar,
    prevSolar,
    nextSolar,
    approxTransit: m0,
    latitude,
    longitude,

    hourAngle(angle: number, afterTransit: boolean): number {
      return correctedHourAngle(m0, angle, latitude, longitude, afterTransit, solar.apparentSiderealTime, solar.rightAscension, prevSolar.rightAscension, nextSolar.rightAscension, solar.declination, prevSolar.declination, nextSolar.declination);
    },

    afternoon(shadowLength: number): number {
      const tangent = Math.abs(latitude - solar.declination);
      const inverse = shadowLength + Math.tan(degreesToRadians(tangent));
      const angle = radiansToDegrees(Math.atan(1.0 / inverse));
      return this.hourAngle(angle, true);
    },
  };
}

// ---------------------------------------------------------------------------
// Seasonal twilight adjustments (MoonsightingCommittee)
// ---------------------------------------------------------------------------

export function seasonAdjustedMorningTwilight(
  latitude: number, day: number, year: number, sunriseDate: Date
): Date {
  const a = 75 + (28.65 / 55) * Math.abs(latitude);
  const b = 75 + (19.44 / 55) * Math.abs(latitude);
  const c = 75 + (32.74 / 55) * Math.abs(latitude);
  const d = 75 + (48.1 / 55) * Math.abs(latitude);

  const dyy = daysSinceSolstice(day, year, latitude);
  let adjustment: number;

  if (dyy < 91) adjustment = a + ((b - a) / 91) * dyy;
  else if (dyy < 137) adjustment = b + ((c - b) / 46) * (dyy - 91);
  else if (dyy < 183) adjustment = c + ((d - c) / 46) * (dyy - 137);
  else if (dyy < 229) adjustment = d + ((c - d) / 46) * (dyy - 183);
  else if (dyy < 275) adjustment = c + ((b - c) / 46) * (dyy - 229);
  else adjustment = b + ((a - b) / 91) * (dyy - 275);

  return new Date(sunriseDate.getTime() - Math.round(adjustment * 60) * 1000);
}

export function seasonAdjustedEveningTwilight(
  latitude: number, day: number, year: number, sunsetDate: Date,
  shafaq: 'general' | 'ahmer' | 'abyad' = 'general'
): Date {
  let a: number, b: number, c: number, d: number;

  if (shafaq === 'ahmer') {
    a = 62 + (17.4 / 55) * Math.abs(latitude);
    b = 62 - (7.16 / 55) * Math.abs(latitude);
    c = 62 + (5.12 / 55) * Math.abs(latitude);
    d = 62 + (19.44 / 55) * Math.abs(latitude);
  } else if (shafaq === 'abyad') {
    a = 75 + (25.6 / 55) * Math.abs(latitude);
    b = 75 + (7.16 / 55) * Math.abs(latitude);
    c = 75 + (36.84 / 55) * Math.abs(latitude);
    d = 75 + (81.84 / 55) * Math.abs(latitude);
  } else {
    a = 75 + (25.6 / 55) * Math.abs(latitude);
    b = 75 + (2.05 / 55) * Math.abs(latitude);
    c = 75 - (9.21 / 55) * Math.abs(latitude);
    d = 75 + (6.14 / 55) * Math.abs(latitude);
  }

  const dyy = daysSinceSolstice(day, year, latitude);
  let adjustment: number;

  if (dyy < 91) adjustment = a + ((b - a) / 91) * dyy;
  else if (dyy < 137) adjustment = b + ((c - b) / 46) * (dyy - 91);
  else if (dyy < 183) adjustment = c + ((d - c) / 46) * (dyy - 137);
  else if (dyy < 229) adjustment = d + ((c - d) / 46) * (dyy - 183);
  else if (dyy < 275) adjustment = c + ((b - c) / 46) * (dyy - 229);
  else adjustment = b + ((a - b) / 91) * (dyy - 275);

  return new Date(sunsetDate.getTime() + Math.round(adjustment * 60) * 1000);
}
