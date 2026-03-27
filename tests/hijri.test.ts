// ---------------------------------------------------------------------------
// Hijri Calendar Tests
// ---------------------------------------------------------------------------

import { toHijri, getHijriMonthName, isHijriLeapYear } from '../src/hijri/converter';
import { getTodaysEvents, getUpcomingEvents } from '../src/hijri/events';

describe('Hijri Converter', () => {
  test('converts a known date (Jan 1, 2024 ≈ 19 Jumada al-Thani 1445)', () => {
    const hijri = toHijri(new Date(2024, 0, 1));
    expect(hijri.year).toBe(1445);
    expect(hijri.month).toBeGreaterThanOrEqual(6);
    expect(hijri.month).toBeLessThanOrEqual(7);
  });

  test('Ramadan 2024 starts around March 11-12', () => {
    const hijri = toHijri(new Date(2024, 2, 12)); // March 12
    expect(hijri.month).toBe(9); // Ramadan
    expect(hijri.year).toBe(1445);
  });

  test('month names are populated', () => {
    const hijri = toHijri(new Date(2024, 0, 1));
    expect(hijri.monthName.length).toBeGreaterThan(0);
    expect(hijri.monthNameArabic.length).toBeGreaterThan(0);
  });

  test('getHijriMonthName returns correct names', () => {
    expect(getHijriMonthName(9).en).toBe('Ramadan');
    expect(getHijriMonthName(9).ar).toBe('رمضان');
    expect(getHijriMonthName(1).en).toBe('Muharram');
  });

  test('leap year check', () => {
    // Year 2 in the 30-year cycle is a leap year
    expect(isHijriLeapYear(1442)).toBe(true);  // 1442 % 30 = 2
    expect(isHijriLeapYear(1443)).toBe(false); // 1443 % 30 = 3
  });
});

describe('Islamic Events', () => {
  test('getTodaysEvents returns array', () => {
    const events = getTodaysEvents();
    expect(Array.isArray(events)).toBe(true);
  });

  test('getUpcomingEvents returns events within 365 days', () => {
    const events = getUpcomingEvents(365);
    expect(events.length).toBeGreaterThan(5); // Should find at least Eid, Ramadan, etc.
  });

  test('each event has required fields', () => {
    const events = getUpcomingEvents(365);
    for (const { event } of events) {
      expect(event.name).toBeTruthy();
      expect(event.nameArabic).toBeTruthy();
      expect(event.hijriMonth).toBeGreaterThanOrEqual(1);
      expect(event.hijriMonth).toBeLessThanOrEqual(12);
      expect(event.hijriDay).toBeGreaterThanOrEqual(1);
      expect(event.hijriDay).toBeLessThanOrEqual(30);
    }
  });
});
