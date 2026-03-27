// ---------------------------------------------------------------------------
// Jumu'ah (Friday Prayer) Utilities
// ---------------------------------------------------------------------------

import type { JumuahInfo } from '../types';

/**
 * Check if a date is Friday and return appropriate labels.
 * On Fridays, Dhuhr is replaced with Jumu'ah in display.
 */
export function getJumuahInfo(date: Date = new Date()): JumuahInfo {
  const isFriday = date.getDay() === 5;
  return {
    isFriday,
    label: isFriday ? "Jumu'ah" : 'Dhuhr',
    labelArabic: isFriday ? 'الجمعة' : 'الظهر',
  };
}
