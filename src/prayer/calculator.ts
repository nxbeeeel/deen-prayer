// ---------------------------------------------------------------------------
// Prayer Time Calculator
//
// Core engine that computes all prayer times for a given date and location.
// Supports 22+ calculation methods, elevation correction, high latitude
// rules, and polar circle resolution.
//
// Based on Jean Meeus "Astronomical Algorithms" with improvements:
//   - Elevation-based sunrise/sunset correction
//   - More calculation methods than any other library
//   - Clean TypeScript types
// ---------------------------------------------------------------------------

import type {
  Coordinates,
  CalculationParameters,
  CalculationMethodName,
  PrayerTimesResult,
  PrayerName,
  Madhab,
  HighLatitudeRule,
  PrayerAdjustments,
  Rounding,
} from '../types';
import { computeSolarTime, seasonAdjustedMorningTwilight, seasonAdjustedEveningTwilight } from '../astronomy/solar';
import { dayOfYear } from '../astronomy/julian';
import { getMethodParameters, nightPortions, shadowLength } from './methods';

// ---------------------------------------------------------------------------
// Time component utilities
// ---------------------------------------------------------------------------

/** Convert hours (decimal, UT) to a Date in the given year/month/day */
function hoursToDate(hours: number, year: number, month: number, day: number): Date {
  if (isNaN(hours)) return new Date(NaN);

  // hours is in UT — convert to components
  const h = Math.floor(hours);
  const remainMinutes = (hours - h) * 60;
  const m = Math.floor(remainMinutes);
  const remainSeconds = (remainMinutes - m) * 60;
  const s = Math.floor(remainSeconds);

  return new Date(Date.UTC(year, month, day, h, m, s));
}

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

function addSeconds(date: Date, seconds: number): Date {
  return new Date(date.getTime() + seconds * 1000);
}

function isValidDate(date: Date): boolean {
  return date instanceof Date && !isNaN(date.getTime());
}

/** Round a Date to the nearest minute, up, or not at all */
function roundMinute(date: Date, rounding: Rounding): Date {
  if (!isValidDate(date)) return date;
  if (rounding === 'none') return date;

  const seconds = date.getUTCSeconds();
  const ms = date.getUTCMilliseconds();
  const d = new Date(date.getTime() - seconds * 1000 - ms);

  if (rounding === 'up' && (seconds > 0 || ms > 0)) {
    return new Date(d.getTime() + 60000);
  }
  // nearest
  if (seconds >= 30) {
    return new Date(d.getTime() + 60000);
  }
  return d;
}

// ---------------------------------------------------------------------------
// Main calculation function
// ---------------------------------------------------------------------------

export interface CalculateOptions {
  /** Calculation method */
  method?: CalculationMethodName;
  /** Madhab for Asr (default: 'shafi') */
  madhab?: Madhab;
  /** High latitude rule (default: 'middle-of-the-night') */
  highLatitudeRule?: HighLatitudeRule;
  /** Manual minute adjustments per prayer */
  adjustments?: Partial<PrayerAdjustments>;
  /** Rounding mode (default: 'nearest') */
  rounding?: Rounding;
  /** Custom Fajr angle (only used with 'Custom' method) */
  fajrAngle?: number;
  /** Custom Isha angle (only used with 'Custom' method) */
  ishaAngle?: number;
  /** Custom Isha interval in minutes (only used with 'Custom' method) */
  ishaInterval?: number;
}

/**
 * Calculate all prayer times for a given date and location.
 *
 * @param coords  - Latitude, longitude, and optional elevation in meters
 * @param date    - The date to calculate for
 * @param options - Calculation method, madhab, adjustments, etc.
 * @returns PrayerTimesResult with all prayer times and helper methods
 *
 * @example
 * ```ts
 * import { calculatePrayerTimes } from 'deen-prayer';
 *
 * const times = calculatePrayerTimes(
 *   { latitude: 21.4225, longitude: 39.8262, elevation: 277 },
 *   new Date(),
 *   { method: 'UmmAlQura' }
 * );
 *
 * console.log(times.fajr);    // Date
 * console.log(times.dhuhr);   // Date
 * console.log(times.nextPrayer()); // 'asr'
 * ```
 */
export function calculatePrayerTimes(
  coords: Coordinates,
  date: Date,
  options: CalculateOptions = {}
): PrayerTimesResult {
  const methodName = options.method ?? 'MuslimWorldLeague';
  const params = getMethodParameters(methodName);

  // Apply user overrides
  if (options.madhab) params.madhab = options.madhab;
  if (options.highLatitudeRule) params.highLatitudeRule = options.highLatitudeRule;
  if (options.rounding) params.rounding = options.rounding;

  // Custom method angles
  if (methodName === 'Custom') {
    if (options.fajrAngle !== undefined) params.fajrAngle = options.fajrAngle;
    if (options.ishaAngle !== undefined) params.ishaAngle = options.ishaAngle;
    if (options.ishaInterval !== undefined) params.ishaInterval = options.ishaInterval;
  }

  // Merge user adjustments
  if (options.adjustments) {
    for (const key of Object.keys(options.adjustments) as (keyof PrayerAdjustments)[]) {
      if (options.adjustments[key] !== undefined) {
        params.adjustments[key] = options.adjustments[key]!;
      }
    }
  }

  const elevation = coords.elevation ?? 0;
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();

  // Compute solar data for today
  let solarTime = computeSolarTime(date, coords.latitude, coords.longitude, elevation);

  // Compute times in hours UT
  let dhuhrTime = hoursToDate(solarTime.transit, year, month, day);
  let sunriseTime = hoursToDate(solarTime.sunrise, year, month, day);
  let sunsetTime = hoursToDate(solarTime.sunset, year, month, day);

  // Polar circle handling — if sunrise/sunset is invalid
  if ((!isValidDate(sunriseTime) || !isValidDate(sunsetTime)) && params.polarCircleResolution !== 'unresolved') {
    // Try closest previous/next day with valid sunrise/sunset
    for (let offset = 1; offset <= 180; offset++) {
      const tryDate = new Date(date.getTime() + offset * 86400000);
      const trySolar = computeSolarTime(tryDate, coords.latitude, coords.longitude, elevation);
      const trySunrise = hoursToDate(trySolar.sunrise, year, month, day);
      const trySunset = hoursToDate(trySolar.sunset, year, month, day);

      if (isValidDate(trySunrise) && isValidDate(trySunset)) {
        solarTime = trySolar;
        sunriseTime = trySunrise;
        sunsetTime = trySunset;
        dhuhrTime = hoursToDate(trySolar.transit, year, month, day);
        break;
      }
    }
  }

  // Asr
  const asrTime = hoursToDate(solarTime.afternoon(shadowLength(params.madhab)), year, month, day);

  // Tomorrow's sunrise (needed for night duration)
  const tomorrow = new Date(date.getTime() + 86400000);
  const tomorrowSolar = computeSolarTime(tomorrow, coords.latitude, coords.longitude, elevation);
  const tomorrowSunrise = hoursToDate(tomorrowSolar.sunrise, tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate());

  // Night duration in seconds
  const night = (tomorrowSunrise.getTime() - sunsetTime.getTime()) / 1000;

  // --- Fajr ---
  let fajrTime = hoursToDate(solarTime.hourAngle(-1 * params.fajrAngle, false), year, month, day);

  // MoonsightingCommittee high latitude special case
  if (params.method === 'MoonsightingCommittee' && coords.latitude >= 55) {
    const nightFraction = night / 7;
    fajrTime = addSeconds(sunriseTime, -nightFraction);
  }

  // Safe Fajr bound (high latitude protection)
  const safeFajr = params.method === 'MoonsightingCommittee'
    ? seasonAdjustedMorningTwilight(coords.latitude, dayOfYear(date), year, sunriseTime)
    : addSeconds(sunriseTime, -(nightPortions(params).fajr * night));

  if (!isValidDate(fajrTime) || safeFajr > fajrTime) {
    fajrTime = safeFajr;
  }

  // --- Isha ---
  let ishaTime: Date;
  if (params.ishaInterval > 0) {
    ishaTime = addMinutes(sunsetTime, params.ishaInterval);
  } else {
    ishaTime = hoursToDate(solarTime.hourAngle(-1 * params.ishaAngle, true), year, month, day);

    // MoonsightingCommittee high latitude special case
    if (params.method === 'MoonsightingCommittee' && coords.latitude >= 55) {
      const nightFraction = night / 7;
      ishaTime = addSeconds(sunsetTime, nightFraction);
    }

    // Safe Isha bound
    const safeIsha = params.method === 'MoonsightingCommittee'
      ? seasonAdjustedEveningTwilight(coords.latitude, dayOfYear(date), year, sunsetTime, params.shafaq)
      : addSeconds(sunsetTime, nightPortions(params).isha * night);

    if (!isValidDate(ishaTime) || safeIsha < ishaTime) {
      ishaTime = safeIsha;
    }
  }

  // --- Maghrib ---
  let maghribTime = sunsetTime;
  if (params.maghribAngle > 0) {
    const angleBasedMaghrib = hoursToDate(solarTime.hourAngle(-1 * params.maghribAngle, true), year, month, day);
    if (isValidDate(angleBasedMaghrib) && sunsetTime < angleBasedMaghrib && ishaTime > angleBasedMaghrib) {
      maghribTime = angleBasedMaghrib;
    }
  }

  // --- Apply adjustments ---
  const fajrAdj = (params.adjustments.fajr) + (params.methodAdjustments.fajr);
  const sunriseAdj = (params.adjustments.sunrise) + (params.methodAdjustments.sunrise);
  const dhuhrAdj = (params.adjustments.dhuhr) + (params.methodAdjustments.dhuhr);
  const asrAdj = (params.adjustments.asr) + (params.methodAdjustments.asr);
  const maghribAdj = (params.adjustments.maghrib) + (params.methodAdjustments.maghrib);
  const ishaAdj = (params.adjustments.isha) + (params.methodAdjustments.isha);

  const rnd = params.rounding;

  const fajr = roundMinute(addMinutes(fajrTime, fajrAdj), rnd);
  const sunrise = roundMinute(addMinutes(sunriseTime, sunriseAdj), rnd);
  const dhuhr = roundMinute(addMinutes(dhuhrTime, dhuhrAdj), rnd);
  const asr = roundMinute(addMinutes(asrTime, asrAdj), rnd);
  const sunset = roundMinute(sunsetTime, rnd);
  const maghrib = roundMinute(addMinutes(maghribTime, maghribAdj), rnd);
  const isha = roundMinute(addMinutes(ishaTime, ishaAdj), rnd);

  return {
    date,
    coordinates: coords,
    method: methodName,
    fajr,
    sunrise,
    dhuhr,
    asr,
    sunset,
    maghrib,
    isha,

    currentPrayer(now: Date = new Date()): PrayerName | 'none' {
      if (now >= isha) return 'isha';
      if (now >= maghrib) return 'maghrib';
      if (now >= asr) return 'asr';
      if (now >= dhuhr) return 'dhuhr';
      if (now >= sunrise) return 'sunrise';
      if (now >= fajr) return 'fajr';
      return 'none';
    },

    nextPrayer(now: Date = new Date()): PrayerName | 'none' {
      if (now >= isha) return 'none';
      if (now >= maghrib) return 'isha';
      if (now >= asr) return 'maghrib';
      if (now >= dhuhr) return 'asr';
      if (now >= sunrise) return 'dhuhr';
      if (now >= fajr) return 'sunrise';
      return 'fajr';
    },

    timeForPrayer(prayer: PrayerName): Date {
      const map: Record<PrayerName, Date> = { fajr, sunrise, dhuhr, asr, sunset, maghrib, isha };
      return map[prayer];
    },
  };
}
