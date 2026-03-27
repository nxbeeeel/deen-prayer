// ---------------------------------------------------------------------------
// Sunnah Times — Night portions based on prayer times
// ---------------------------------------------------------------------------

import type { PrayerTimesResult, SunnahTimes } from '../types';
import { calculatePrayerTimes, type CalculateOptions } from '../prayer/calculator';
import type { Coordinates } from '../types';

/**
 * Calculate Sunnah times (middle of night, last third, tahajjud start).
 *
 * Night = sunset to tomorrow's fajr (or sunrise).
 * Middle of the night = sunset + (night duration / 2)
 * Last third = sunset + (night duration * 2/3)
 *
 * @param coords  - Location coordinates
 * @param date    - Date to calculate for
 * @param options - Same options as calculatePrayerTimes
 */
export function calculateSunnahTimes(
  coords: Coordinates,
  date: Date,
  options?: CalculateOptions
): SunnahTimes {
  const today = calculatePrayerTimes(coords, date, options);

  const tomorrow = new Date(date.getTime() + 86400000);
  const tomorrowTimes = calculatePrayerTimes(coords, tomorrow, options);

  // Night duration: sunset to tomorrow's sunrise
  const nightMs = tomorrowTimes.sunrise.getTime() - today.sunset.getTime();

  return {
    middleOfTheNight: new Date(today.sunset.getTime() + nightMs / 2),
    lastThirdOfTheNight: new Date(today.sunset.getTime() + (nightMs * 2) / 3),
    tahajjudStart: new Date(today.sunset.getTime() + (nightMs * 2) / 3),
  };
}
