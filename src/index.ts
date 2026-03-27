// ---------------------------------------------------------------------------
// deen-prayer — The most comprehensive Islamic prayer time library
//
// Zero dependencies. TypeScript-first. 22+ calculation methods.
// Elevation correction. Hijri calendar. Qibla. And much more.
//
// https://github.com/deenin/deen-prayer
// ---------------------------------------------------------------------------

// Core prayer time calculation
export { calculatePrayerTimes, type CalculateOptions } from './prayer/calculator';
export { getMethodParameters, listMethods, shadowLength, type MethodInfo } from './prayer/methods';

// Qibla direction
export { qiblaDirection, distanceToKaaba, qiblaCompassDirection, isAlignedWithQibla } from './qibla/direction';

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
