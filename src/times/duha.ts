// ---------------------------------------------------------------------------
// Duha (Forenoon) & Ishraq Prayer Times
//
// Ishraq: ~15-20 minutes after sunrise (when the sun has fully risen)
// Duha window: from Ishraq until ~10-15 minutes before Dhuhr
//
// The Prophet ﷺ said: "The prayer of the penitent (Awwabin) is when
// the young camels feel the heat of the sun." (Muslim)
// This indicates the optimal time is mid-morning.
//
// References:
//   - IslamQA #22389 — Duha prayer time
//   - Sahih Muslim 748
// ---------------------------------------------------------------------------

import type { PrayerTimesResult, DuhaTimes } from '../types';

/** Minutes after sunrise for Ishraq */
const ISHRAQ_OFFSET = 20;

/** Minutes before Dhuhr for end of Duha */
const DUHA_END_OFFSET = 15;

/**
 * Calculate Duha (Ishraq) prayer time window.
 *
 * @param prayerTimes - Prayer times for the day
 * @returns DuhaTimes with ishraqStart and duhaEnd
 */
export function calculateDuhaTimes(prayerTimes: PrayerTimesResult): DuhaTimes {
  return {
    ishraqStart: new Date(prayerTimes.sunrise.getTime() + ISHRAQ_OFFSET * 60000),
    duhaEnd: new Date(prayerTimes.dhuhr.getTime() - DUHA_END_OFFSET * 60000),
  };
}
