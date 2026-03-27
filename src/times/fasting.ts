// ---------------------------------------------------------------------------
// Fasting Times (Imsak & Iftar)
//
// Imsak: precautionary time to stop eating before Fajr
//        Typically 10-15 minutes before Fajr adhan
//
// Iftar: time to break fast = Maghrib time
//
// Reference: Most Islamic authorities recommend stopping eating
// 10 minutes before Fajr as a precaution (ihtiyat).
// ---------------------------------------------------------------------------

import type { PrayerTimesResult, FastingTimes } from '../types';

/** Default Imsak offset: minutes before Fajr */
const DEFAULT_IMSAK_OFFSET = 10;

/**
 * Calculate fasting times (Imsak and Iftar).
 *
 * @param prayerTimes   - Prayer times for the day
 * @param imsakOffset   - Minutes before Fajr for Imsak (default 10)
 * @returns FastingTimes with imsak and iftar
 */
export function calculateFastingTimes(
  prayerTimes: PrayerTimesResult,
  imsakOffset: number = DEFAULT_IMSAK_OFFSET
): FastingTimes {
  return {
    imsak: new Date(prayerTimes.fajr.getTime() - imsakOffset * 60000),
    iftar: prayerTimes.maghrib,
  };
}

/**
 * Get fasting duration for the day in hours and minutes.
 */
export function fastingDuration(fastingTimes: FastingTimes): { hours: number; minutes: number; totalMinutes: number } {
  const totalMs = fastingTimes.iftar.getTime() - fastingTimes.imsak.getTime();
  const totalMinutes = Math.floor(totalMs / 60000);
  return {
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
    totalMinutes,
  };
}
