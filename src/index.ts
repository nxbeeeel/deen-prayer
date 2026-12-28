// ---------------------------------------------------------------------------
// prayer-times-kit — Islamic prayer times, Qibla direction and Hijri dates
//
// Zero runtime dependencies. TypeScript. 27 method presets.
//
// https://github.com/nxbeeeel/prayer-times-kit
// ---------------------------------------------------------------------------

// Core prayer time calculation
export {
  calculatePrayerTimes,
  compareCalculationMethods,
  type CalculateOptions,
  type CompareCalculationMethodsOptions,
} from './prayer/calculator';
export { getMethodParameters, listMethods, shadowLength, type MethodInfo } from './prayer/methods';

// Qibla direction
export { qiblaDirection, distanceToKaaba, qiblaCompassDirection, isAlignedWithQibla } from './qibla/direction';

// Compass utilities — magnetic↔true conversion, interference detection,
// tilt-compensated heading (Freescale AN4248). Use these to wire a real
// magnetometer into a Qibla compass UI.
export {
  magneticToTrue,
  trueToMagnetic,
  magneticFieldMagnitude,
  classifyFieldMagnitude,
  tiltCompensatedHeading,
  angleDelta,
  EARTH_FIELD_MIN_UT,
  EARTH_FIELD_MAX_UT,
  type Vector3,
  type FieldStatus,
} from './compass';

// Hijri calendar
export { toHijri, toGregorian, getHijriMonthName, getHijriMonths, isHijriLeapYear, hijriMonthDays } from './hijri/converter';
export { getAllEvents, getEventsForMonth, getEventsForDate, getTodaysEvents, getUpcomingEvents, getRecommendedFastingDays } from './hijri/events';

// Extended Islamic times
export { calculateSunnahTimes } from './times/sunnah';
export { calculateMakruhTimes, isMakruhTime } from './times/makruh';
export { calculateDuhaTimes } from './times/duha';
export { calculateFastingTimes, fastingDuration } from './times/fasting';
export { getJumuahInfo } from './times/jumuah';

// Types
export type {
  Coordinates,
  PrayerName,
  PrayerTime,
  PrayerTimesResult,
  Madhab,
  HighLatitudeRule,
  PolarCircleResolution,
  EstimateRule,
  Rounding,
  Shafaq,
  CalculationMethodName,
  CalculationParameters,
  PrayerAdjustments,
  HijriDate,
  IslamicEvent,
  SunnahTimes,
  MakruhTimes,
  DuhaTimes,
  FastingTimes,
  JumuahInfo,
} from './types';

// Formatting utilities
export { formatPrayerTime, formatTimeUntil, formatHijriDate } from './format';
