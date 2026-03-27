// ---------------------------------------------------------------------------
// Makruh (Forbidden/Disliked) Prayer Times
//
// Five periods when voluntary (nafl) prayer should be avoided:
//
// 1. After Fajr prayer until sunrise begins
// 2. During sunrise (~15 min while sun is rising)
// 3. When sun is at zenith (istiwaa) until it passes (~5-10 min before Dhuhr)
// 4. After Asr prayer until sunset begins
// 5. During sunset (~15 min while sun is setting)
//
// Note: Obligatory prayers, missed prayers (qada), and specific Sunnah prayers
// (e.g., Tahiyyat al-Masjid) may be exempt from this restriction based on
// the madhab followed.
//
// References:
//   - Sahih Muslim, Book of Prayer
//   - Uqbah ibn Amir narrated three times the Prophet ﷺ forbade prayer
// ---------------------------------------------------------------------------

import type { PrayerTimesResult, MakruhTimes } from '../types';

/** Default duration for sunrise/sunset makruh period in minutes */
const SUNRISE_SUNSET_DURATION = 15;

/** Default duration for zenith (istiwaa) period in minutes */
const ZENITH_DURATION = 10;

/**
 * Calculate makruh (forbidden/disliked) prayer times.
 *
 * @param prayerTimes - Prayer times for the day
 * @returns MakruhTimes with start/end for each forbidden period
 */
export function calculateMakruhTimes(prayerTimes: PrayerTimesResult): MakruhTimes {
  return {
    // After Fajr prayer until sunrise
    afterFajr: {
      start: prayerTimes.fajr,
      end: prayerTimes.sunrise,
    },

    // During sunrise (from sunrise for ~15 minutes)
    sunrise: {
      start: prayerTimes.sunrise,
      end: new Date(prayerTimes.sunrise.getTime() + SUNRISE_SUNSET_DURATION * 60000),
    },

    // At zenith — approximately 10 minutes before Dhuhr
    zenith: {
      start: new Date(prayerTimes.dhuhr.getTime() - ZENITH_DURATION * 60000),
      end: prayerTimes.dhuhr,
    },

    // After Asr until sunset
    afterAsr: {
      start: prayerTimes.asr,
      end: prayerTimes.sunset,
    },

    // During sunset (for ~15 minutes)
    sunset: {
      start: new Date(prayerTimes.sunset.getTime() - SUNRISE_SUNSET_DURATION * 60000),
      end: prayerTimes.sunset,
    },
  };
}

/**
 * Check if a given time falls within a makruh period.
 *
 * @param time        - The time to check
 * @param makruhTimes - Makruh times for the day
 * @returns The name of the makruh period, or null if not in a makruh time
 */
export function isMakruhTime(time: Date, makruhTimes: MakruhTimes): string | null {
  const t = time.getTime();

  if (t >= makruhTimes.sunrise.start.getTime() && t <= makruhTimes.sunrise.end.getTime()) {
    return 'sunrise';
  }
  if (t >= makruhTimes.zenith.start.getTime() && t <= makruhTimes.zenith.end.getTime()) {
    return 'zenith';
  }
  if (t >= makruhTimes.sunset.start.getTime() && t <= makruhTimes.sunset.end.getTime()) {
    return 'sunset';
  }

  return null;
}
