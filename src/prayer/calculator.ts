// ---------------------------------------------------------------------------
// Prayer Time Calculator
//
// Core engine that computes all prayer times for a given date and location.
// 27 method presets, elevation correction, high latitude rules, and an
// estimate, marked as one, where the day has no sunrise or sunset. A time that
// cannot be worked out is null.
//
// Based on Jean Meeus "Astronomical Algorithms".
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
  EstimateRule,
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
// High latitudes
// ---------------------------------------------------------------------------

// The high latitude rules, with their reasons.
//
// Above 48 degrees, astronomical twilight can last all night in summer. With the
// middle-of-the-night cap, Isha and Fajr then land on the same instant, so one
// seventh of the night is used there. The distance from the equator decides, so
// that the far south gets the same rule as the north at the same latitude.
const SEVENTH_OF_THE_NIGHT_ABOVE = 48;

// Only where the sun does not rise or set at the place, the whole day is taken
// from the same longitude at 45 degrees in the same hemisphere, on the same
// date, with the same method. This is a choice made for this library, not yet
// reviewed by a scholar. It is not a council ruling.
//
// Everywhere else the sun's own times are kept. A Fajr, Asr or Isha that cannot
// be worked out, or comes out of order, is null. No other time is borrowed.
const POLAR_REFERENCE_LATITUDE = 45;

function recommendedHighLatitudeRule(latitude: number): HighLatitudeRule {
  return Math.abs(latitude) > SEVENTH_OF_THE_NIGHT_ABOVE ? 'seventh-of-the-night' : 'middle-of-the-night';
}

/** Noon on the caller's calendar day, `offset` days later. Time of day and clock changes drop out here. */
function calendarDay(date: Date, offset = 0): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset, 12);
}

// ---------------------------------------------------------------------------
// One day at one place
// ---------------------------------------------------------------------------

type Estimates = Partial<Record<PrayerName, EstimateRule>>;

interface SolvedDay {
  /** Times with the method's own minute adjustments, before the user's and before rounding */
  times: Record<PrayerName, Date>;
  estimated: Estimates;
}

/** `day` must come from `calendarDay`. Times that cannot be worked out are invalid Dates. */
function solveDay(
  coords: Coordinates,
  day: Date,
  params: CalculationParameters,
  rule: HighLatitudeRule
): SolvedDay {
  const elevation = coords.elevation ?? 0;
  const year = day.getFullYear();
  const month = day.getMonth();
  const dayOfMonth = day.getDate();
  const ruled: CalculationParameters = { ...params, highLatitudeRule: rule };
  const estimated: Estimates = {};

  const solarTime = computeSolarTime(day, coords.latitude, coords.longitude, elevation);

  const dhuhrTime = hoursToDate(solarTime.transit, year, month, dayOfMonth);
  const sunriseTime = hoursToDate(solarTime.sunrise, year, month, dayOfMonth);
  const sunsetTime = hoursToDate(solarTime.sunset, year, month, dayOfMonth);
  const asrTime = hoursToDate(solarTime.afternoon(shadowLength(params.madhab)), year, month, dayOfMonth);

  // Tomorrow's sunrise (needed for night duration)
  const tomorrow = calendarDay(day, 1);
  const tomorrowSolar = computeSolarTime(tomorrow, coords.latitude, coords.longitude, elevation);
  const tomorrowSunrise = hoursToDate(tomorrowSolar.sunrise, tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate());

  // Night duration in seconds
  const night = (tomorrowSunrise.getTime() - sunsetTime.getTime()) / 1000;
  const moonsighting = params.method === 'MoonsightingCommittee';

  // --- Fajr ---
  let fajrTime = hoursToDate(solarTime.hourAngle(-1 * params.fajrAngle, false), year, month, dayOfMonth);
  const fajrAngleReached = isValidDate(fajrTime);

  // MoonsightingCommittee high latitude special case
  if (moonsighting && coords.latitude >= 55) {
    fajrTime = addSeconds(sunriseTime, -night / 7);
    if (!fajrAngleReached) estimated.fajr = 'seventh-of-the-night';
  }

  // Safe Fajr bound (high latitude protection)
  const safeFajr = moonsighting
    ? seasonAdjustedMorningTwilight(coords.latitude, dayOfYear(day), year, sunriseTime)
    : addSeconds(sunriseTime, -(nightPortions(ruled).fajr * night));

  if (!isValidDate(fajrTime) || safeFajr > fajrTime) {
    fajrTime = safeFajr;
    // The season bound is part of the Moonsighting Committee method at every
    // latitude, so it is only an estimate when the angle is never reached.
    if (!moonsighting) estimated.fajr = rule;
    else if (!fajrAngleReached) estimated.fajr = 'season-adjusted-twilight';
  }

  // --- Isha ---
  let ishaTime: Date;
  if (params.ishaInterval > 0) {
    ishaTime = addMinutes(sunsetTime, params.ishaInterval);
  } else {
    ishaTime = hoursToDate(solarTime.hourAngle(-1 * params.ishaAngle, true), year, month, dayOfMonth);
    const ishaAngleReached = isValidDate(ishaTime);

    // MoonsightingCommittee high latitude special case
    if (moonsighting && coords.latitude >= 55) {
      ishaTime = addSeconds(sunsetTime, night / 7);
      if (!ishaAngleReached) estimated.isha = 'seventh-of-the-night';
    }

    // Safe Isha bound
    const safeIsha = moonsighting
      ? seasonAdjustedEveningTwilight(coords.latitude, dayOfYear(day), year, sunsetTime, params.shafaq)
      : addSeconds(sunsetTime, nightPortions(ruled).isha * night);

    if (!isValidDate(ishaTime) || safeIsha < ishaTime) {
      ishaTime = safeIsha;
      if (!moonsighting) estimated.isha = rule;
      else if (!ishaAngleReached) estimated.isha = 'season-adjusted-twilight';
    }
  }

  // --- Maghrib ---
  let maghribTime = sunsetTime;
  if (params.maghribAngle > 0) {
    const angleBasedMaghrib = hoursToDate(solarTime.hourAngle(-1 * params.maghribAngle, true), year, month, dayOfMonth);
    if (isValidDate(angleBasedMaghrib) && sunsetTime < angleBasedMaghrib && ishaTime > angleBasedMaghrib) {
      maghribTime = angleBasedMaghrib;
    }
  }

  const own = params.methodAdjustments;
  return {
    times: {
      fajr: addMinutes(fajrTime, own.fajr),
      sunrise: addMinutes(sunriseTime, own.sunrise),
      dhuhr: addMinutes(dhuhrTime, own.dhuhr),
      asr: addMinutes(asrTime, own.asr),
      sunset: sunsetTime,
      maghrib: addMinutes(maghribTime, own.maghrib),
      isha: addMinutes(ishaTime, own.isha),
    },
    estimated,
  };
}

/** A day after the checks: Fajr, Asr and Isha may be blank. */
interface CheckedDay {
  fajr: Date | null;
  sunrise: Date;
  dhuhr: Date;
  asr: Date | null;
  sunset: Date;
  maghrib: Date;
  isha: Date | null;
  estimated: Estimates;
}

/**
 * The place's own day, or latitude 45 where the sun does not rise or set there.
 * Fajr, Asr and Isha are null when they cannot be worked out or are out of
 * order.
 */
function checkedDay(
  coords: Coordinates,
  day: Date,
  params: CalculationParameters,
  override: HighLatitudeRule | undefined
): CheckedDay {
  let solved = solveDay(coords, day, params, override ?? recommendedHighLatitudeRule(coords.latitude));

  if (!isValidDate(solved.times.sunrise) || !isValidDate(solved.times.sunset)) {
    const latitude = coords.latitude < 0 ? -POLAR_REFERENCE_LATITUDE : POLAR_REFERENCE_LATITUDE;
    const borrowed = solveDay(
      { latitude, longitude: coords.longitude },
      day,
      params,
      override ?? recommendedHighLatitudeRule(latitude)
    );
    const estimated: Estimates = {};
    for (const name of Object.keys(borrowed.times) as PrayerName[]) estimated[name] = 'latitude-45';
    solved = { times: borrowed.times, estimated };
  }

  const round = (date: Date) => roundMinute(date, params.rounding);
  const { times } = solved;
  const [fajr, sunrise, dhuhr, asr, sunset, maghrib, isha] = [
    times.fajr, times.sunrise, times.dhuhr, times.asr, times.sunset, times.maghrib, times.isha,
  ].map(round);

  // Comparisons with an invalid Date are false, so each test says what is right.
  const checked: CheckedDay = {
    fajr: fajr < sunrise && fajr < dhuhr ? times.fajr : null,
    sunrise: times.sunrise,
    dhuhr: times.dhuhr,
    asr: asr > dhuhr && asr < maghrib ? times.asr : null,
    sunset: times.sunset,
    maghrib: times.maghrib,
    isha: isha > maghrib && isha > dhuhr && isValidDate(sunset) ? times.isha : null,
    estimated: { ...solved.estimated },
  };
  return checked;
}

/**
 * The day as published. A fixed Isha interval, or a night rule, can put Isha at
 * or after the next Fajr where the summer night is very short. Then that Isha
 * is null. Fajr stays: it does not depend on Isha, and a fast starts at it.
 */
function dayFor(
  coords: Coordinates,
  day: Date,
  params: CalculationParameters,
  override: HighLatitudeRule | undefined
): CheckedDay {
  const on = (offset: number) => checkedDay(coords, calendarDay(day, offset), params, override);
  const reaches = (isha: Date | null, fajr: Date | null) =>
    !!isha && !!fajr && roundMinute(isha, params.rounding) >= roundMinute(fajr, params.rounding);

  const today = on(0);
  const isha = reaches(today.isha, on(1).fajr) ? null : today.isha;
  const result: CheckedDay = { ...today, isha, estimated: { ...today.estimated } };
  if (!result.fajr) delete result.estimated.fajr;
  if (!result.asr) delete result.estimated.asr;
  if (!isha) delete result.estimated.isha;
  return result;
}

// ---------------------------------------------------------------------------
// Main calculation function
// ---------------------------------------------------------------------------

export interface CalculateOptions {
  /** Calculation method */
  method?: CalculationMethodName;
  /** Madhab for Asr (default: 'shafi') */
  madhab?: Madhab;
  /**
   * High latitude rule. Default: 'seventh-of-the-night' more than 48 degrees
   * from the equator, north or south, otherwise 'middle-of-the-night'.
   */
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
 * @param coords  - Latitude, longitude, and optional elevation: height in meters
 *                  above the surrounding horizon, NOT above sea level
 * @param date    - The date to calculate for
 * @param options - Calculation method, madhab, adjustments, etc.
 * @returns PrayerTimesResult with all prayer times and helper methods
 *
 * @example
 * ```ts
 * import { calculatePrayerTimes } from 'prayer-times-kit';
 *
 * const times = calculatePrayerTimes(
 *   { latitude: 21.4225, longitude: 39.8262 },
 *   new Date(),
 *   { method: 'UmmAlQura' }
 * );
 *
 * console.log(times.fajr);    // Date, or null if it cannot be worked out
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

  // The result depends on the caller's calendar day only, never on the time of day.
  const solved = dayFor(coords, calendarDay(date), params, options.highLatitudeRule);

  // --- User adjustments, then rounding ---
  const adjust = params.adjustments;
  const rnd = params.rounding;
  const { estimated } = solved;
  const publish = (time: Date, minutes: number) => roundMinute(addMinutes(time, minutes), rnd);

  const fajr = solved.fajr && publish(solved.fajr, adjust.fajr);
  const sunrise = publish(solved.sunrise, adjust.sunrise);
  const dhuhr = publish(solved.dhuhr, adjust.dhuhr);
  const asr = solved.asr && publish(solved.asr, adjust.asr);
  const sunset = roundMinute(solved.sunset, rnd);
  const maghrib = publish(solved.maghrib, adjust.maghrib);
  const isha = solved.isha && publish(solved.isha, adjust.isha);

  // A null time is never current and never next. Sunrise is not a prayer, so it
  // is never the next one.
  const passed: [PrayerName, Date | null][] = [
    ['isha', isha], ['maghrib', maghrib], ['asr', asr], ['dhuhr', dhuhr], ['sunrise', sunrise], ['fajr', fajr],
  ];
  const prayers: [PrayerName, Date | null][] = [
    ['fajr', fajr], ['dhuhr', dhuhr], ['asr', asr], ['maghrib', maghrib], ['isha', isha],
  ];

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
    estimated,

    currentPrayer(now: Date = new Date()): PrayerName | 'none' {
      return passed.find(([, time]) => time && now >= time)?.[0] ?? 'none';
    },

    nextPrayer(now: Date = new Date()): PrayerName | 'none' {
      return prayers.find(([, time]) => time && now < time)?.[0] ?? 'none';
    },

    timeForPrayer(prayer: PrayerName): Date | null {
      const map: Record<PrayerName, Date | null> = { fajr, sunrise, dhuhr, asr, sunset, maghrib, isha };
      return map[prayer];
    },
  };
}

/** Options shared by every method in {@link compareCalculationMethods}. */
export type CompareCalculationMethodsOptions = Omit<CalculateOptions, 'method'>;

/**
 * Calculate one place and day with several methods, side by side.
 *
 * Returns one full `PrayerTimesResult` per method name, in the order given,
 * so the `estimated` marks and any `null` times are kept exactly as
 * `calculatePrayerTimes` returns them for that method. The shared options
 * (madhab, adjustments, and so on) apply to every method. An empty list
 * returns an empty array.
 *
 * @example
 * ```ts
 * import { compareCalculationMethods } from 'prayer-times-kit';
 *
 * const results = compareCalculationMethods(
 *   { latitude: 51.5074, longitude: -0.1278 },
 *   new Date(2026, 5, 21),
 *   ['MuslimWorldLeague', 'NorthAmerica']
 * );
 * for (const result of results) {
 *   console.log(result.method, result.fajr, result.isha, result.estimated);
 * }
 * ```
 */
export function compareCalculationMethods(
  coords: Coordinates,
  date: Date,
  methods: readonly CalculationMethodName[],
  options: CompareCalculationMethodsOptions = {}
): PrayerTimesResult[] {
  return methods.map((method) => calculatePrayerTimes(coords, date, { ...options, method }));
}
