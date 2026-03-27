// ---------------------------------------------------------------------------
// Julian Day calculations
// Reference: Jean Meeus, "Astronomical Algorithms", 2nd ed., Chapter 7
// ---------------------------------------------------------------------------

/**
 * Calculate Julian Day Number for a given Gregorian date.
 * Accurate for any date from 4713 BC onwards.
 *
 * @param year  - Gregorian year
 * @param month - Month (1-12)
 * @param day   - Day of month (can include fractional hours as day + hours/24)
 */
export function julianDay(year: number, month: number, day: number, hours: number = 0): number {
  const Y = month > 2 ? year : year - 1;
  const M = month > 2 ? month : month + 12;
  const D = day + hours / 24;

  const A = Math.trunc(Y / 100);
  const B = 2 - A + Math.trunc(A / 4);

  return Math.trunc(365.25 * (Y + 4716)) + Math.trunc(30.6001 * (M + 1)) + D + B - 1524.5;
}

/**
 * Julian Century from J2000.0 epoch.
 * T is the number of centuries since J2000.0 (January 1.5, 2000 TT).
 */
export function julianCentury(jd: number): number {
  return (jd - 2451545.0) / 36525;
}

/** Whether a Gregorian year is a leap year */
export function isLeapYear(year: number): boolean {
  if (year % 4 !== 0) return false;
  if (year % 100 === 0 && year % 400 !== 0) return false;
  return true;
}

/** Day of year (1-366) for a given date */
export function dayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  return Math.floor(diff / 86400000);
}

/**
 * Days since December solstice.
 * Used for seasonal twilight adjustments (MoonsightingCommittee method).
 */
export function daysSinceSolstice(dayOfYear: number, year: number, latitude: number): number {
  const daysInYear = isLeapYear(year) ? 366 : 365;
  const northernOffset = 10;
  const southernOffset = isLeapYear(year) ? 173 : 172;

  if (latitude >= 0) {
    let days = dayOfYear + northernOffset;
    if (days >= daysInYear) days -= daysInYear;
    return days;
  } else {
    let days = dayOfYear - southernOffset;
    if (days < 0) days += daysInYear;
    return days;
  }
}
