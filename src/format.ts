// ---------------------------------------------------------------------------
// Formatting utilities
// ---------------------------------------------------------------------------

import type { HijriDate } from './types';

/**
 * Format a prayer time Date to a human-readable string.
 *
 * @param date     - The prayer time
 * @param use24Hour - Use 24-hour format (default: false = 12-hour with AM/PM)
 */
export function formatPrayerTime(date: Date, use24Hour: boolean = false): string {
  if (isNaN(date.getTime())) return '--:--';

  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: !use24Hour,
  });
}

/**
 * Format duration until a prayer time.
 *
 * @param targetTime - The prayer time to count down to
 * @param fromTime   - Current time (default: now)
 * @returns Formatted string like "2h 15m" or "45m"
 */
export function formatTimeUntil(targetTime: Date, fromTime: Date = new Date()): string {
  const diffMs = Math.max(0, targetTime.getTime() - fromTime.getTime());
  const totalSeconds = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);

  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return 'now';
}

/**
 * Format a Hijri date to a readable string.
 *
 * @param hijriDate - The Hijri date
 * @param lang      - 'en' for English, 'ar' for Arabic (default: 'en')
 */
export function formatHijriDate(hijriDate: HijriDate, lang: 'en' | 'ar' = 'en'): string {
  const monthName = lang === 'ar' ? hijriDate.monthNameArabic : hijriDate.monthName;
  return `${hijriDate.day} ${monthName} ${hijriDate.year} AH`;
}
