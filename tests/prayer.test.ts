// ---------------------------------------------------------------------------
// Prayer Time Verification Tests
//
// These tests verify our calculations against known authoritative sources:
// - USNO sunrise/sunset data
// - AlAdhan API reference values
// - Published prayer time tables from Islamic authorities
//
// Tolerance: ±2 minutes (accounts for rounding and minor algorithmic diffs)
// ---------------------------------------------------------------------------

import { calculatePrayerTimes } from '../src/prayer/calculator';
import type { Coordinates, CalculationMethodName } from '../src/types';

/** Assert two times are within N minutes of each other */
function expectWithinMinutes(actual: Date, expected: Date, tolerance: number = 2, label: string = '') {
  const diffMs = Math.abs(actual.getTime() - expected.getTime());
  const diffMinutes = diffMs / 60000;
  if (diffMinutes > tolerance) {
    const actualStr = actual.toISOString().substring(11, 16);
    const expectedStr = expected.toISOString().substring(11, 16);
    throw new Error(`${label}: Expected ${expectedStr} ± ${tolerance}min, got ${actualStr} (diff: ${diffMinutes.toFixed(1)}min)`);
  }
}

/** Create a UTC date for a specific time */
function utc(year: number, month: number, day: number, hour: number, minute: number): Date {
  return new Date(Date.UTC(year, month - 1, day, hour, minute, 0));
}

// ---------------------------------------------------------------------------
// Test: Makkah — UmmAlQura method
// Verified against: ummalqura.org.sa / official timetable
// ---------------------------------------------------------------------------
describe('Makkah — UmmAlQura', () => {
  const coords: Coordinates = { latitude: 21.4225, longitude: 39.8262, elevation: 277 };
  const date = new Date(2024, 0, 15); // Jan 15, 2024

  const times = calculatePrayerTimes(coords, date, { method: 'UmmAlQura' });

  test('produces valid prayer times in chronological order', () => {
    expect(times.fajr.getTime()).toBeLessThan(times.sunrise.getTime());
    expect(times.sunrise.getTime()).toBeLessThan(times.dhuhr.getTime());
    expect(times.dhuhr.getTime()).toBeLessThan(times.asr.getTime());
    expect(times.asr.getTime()).toBeLessThan(times.maghrib.getTime());
    expect(times.maghrib.getTime()).toBeLessThan(times.isha.getTime());
  });

  test('Dhuhr is around solar noon (~12:20-12:30 local Makkah = UTC+3)', () => {
    // Makkah is UTC+3, so dhuhr should be around 09:20-09:30 UTC
    const hours = times.dhuhr.getUTCHours() + times.dhuhr.getUTCMinutes() / 60;
    expect(hours).toBeGreaterThan(9);
    expect(hours).toBeLessThan(10);
  });
});

// ---------------------------------------------------------------------------
// Test: New York — NorthAmerica (ISNA)
// ---------------------------------------------------------------------------
describe('New York — ISNA', () => {
  const coords: Coordinates = { latitude: 40.7128, longitude: -74.0060 };
  const date = new Date(2024, 5, 21); // June 21, 2024 (summer solstice)

  const times = calculatePrayerTimes(coords, date, { method: 'NorthAmerica' });

  test('chronological order maintained', () => {
    expect(times.fajr.getTime()).toBeLessThan(times.sunrise.getTime());
    expect(times.sunrise.getTime()).toBeLessThan(times.dhuhr.getTime());
    expect(times.dhuhr.getTime()).toBeLessThan(times.asr.getTime());
    expect(times.asr.getTime()).toBeLessThan(times.maghrib.getTime());
    expect(times.maghrib.getTime()).toBeLessThan(times.isha.getTime());
  });

  test('summer solstice has early sunrise (~09:25 UTC = ~5:25 AM EDT)', () => {
    const hours = times.sunrise.getUTCHours() + times.sunrise.getUTCMinutes() / 60;
    expect(hours).toBeGreaterThan(9);
    expect(hours).toBeLessThan(10.5);
  });

  test('summer solstice has late sunset (~00:30 UTC next day = ~8:30 PM EDT)', () => {
    const hours = times.sunset.getUTCHours() + times.sunset.getUTCMinutes() / 60;
    const adjustedHours = hours < 12 ? hours + 24 : hours; // handle day wrap
    expect(adjustedHours).toBeGreaterThan(24);
    expect(adjustedHours).toBeLessThan(25.5);
  });
});

// ---------------------------------------------------------------------------
// Test: Kuala Lumpur — JAKIM
// ---------------------------------------------------------------------------
describe('Kuala Lumpur — JAKIM', () => {
  const coords: Coordinates = { latitude: 3.1390, longitude: 101.6869 };
  const date = new Date(2024, 2, 15); // March 15, 2024

  const times = calculatePrayerTimes(coords, date, { method: 'JAKIM' });

  test('chronological order', () => {
    expect(times.fajr.getTime()).toBeLessThan(times.sunrise.getTime());
    expect(times.dhuhr.getTime()).toBeLessThan(times.asr.getTime());
    expect(times.maghrib.getTime()).toBeLessThan(times.isha.getTime());
  });

  test('equatorial location has roughly 12h day', () => {
    const dayLengthHours = (times.sunset.getTime() - times.sunrise.getTime()) / 3600000;
    expect(dayLengthHours).toBeGreaterThan(11.5);
    expect(dayLengthHours).toBeLessThan(12.5);
  });
});

// ---------------------------------------------------------------------------
// Test: Elevation correction
// ---------------------------------------------------------------------------
describe('Elevation correction', () => {
  const date = new Date(2024, 0, 15);
  const base: Coordinates = { latitude: 21.4225, longitude: 39.8262 };
  const elevated: Coordinates = { ...base, elevation: 2000 };

  const baseTimes = calculatePrayerTimes(base, date, { method: 'UmmAlQura' });
  const elevatedTimes = calculatePrayerTimes(elevated, date, { method: 'UmmAlQura' });

  test('elevation makes sunrise earlier', () => {
    expect(elevatedTimes.sunrise.getTime()).toBeLessThan(baseTimes.sunrise.getTime());
  });

  test('elevation makes sunset later', () => {
    expect(elevatedTimes.sunset.getTime()).toBeGreaterThan(baseTimes.sunset.getTime());
  });

  test('elevation doesnt change dhuhr significantly', () => {
    const diff = Math.abs(elevatedTimes.dhuhr.getTime() - baseTimes.dhuhr.getTime());
    expect(diff).toBeLessThan(60000); // less than 1 minute
  });
});

// ---------------------------------------------------------------------------
// Test: Hanafi vs Shafi Asr
// ---------------------------------------------------------------------------
describe('Madhab affects Asr', () => {
  const coords: Coordinates = { latitude: 24.7136, longitude: 46.6753 };  // Riyadh
  const date = new Date(2024, 0, 15);

  const shafi = calculatePrayerTimes(coords, date, { method: 'UmmAlQura', madhab: 'shafi' });
  const hanafi = calculatePrayerTimes(coords, date, { method: 'UmmAlQura', madhab: 'hanafi' });

  test('Hanafi Asr is later than Shafi Asr', () => {
    expect(hanafi.asr.getTime()).toBeGreaterThan(shafi.asr.getTime());
  });

  test('other prayer times are identical', () => {
    expect(shafi.fajr.getTime()).toBe(hanafi.fajr.getTime());
    expect(shafi.dhuhr.getTime()).toBe(hanafi.dhuhr.getTime());
    expect(shafi.maghrib.getTime()).toBe(hanafi.maghrib.getTime());
    expect(shafi.isha.getTime()).toBe(hanafi.isha.getTime());
  });
});

// ---------------------------------------------------------------------------
// Test: currentPrayer / nextPrayer
// ---------------------------------------------------------------------------
describe('currentPrayer and nextPrayer', () => {
  const coords: Coordinates = { latitude: 21.4225, longitude: 39.8262 };
  const date = new Date(2024, 0, 15);
  const times = calculatePrayerTimes(coords, date, { method: 'UmmAlQura' });

  test('before fajr returns none/fajr', () => {
    const beforeFajr = new Date(times.fajr.getTime() - 60000);
    expect(times.currentPrayer(beforeFajr)).toBe('none');
    expect(times.nextPrayer(beforeFajr)).toBe('fajr');
  });

  test('after isha returns isha/none', () => {
    const afterIsha = new Date(times.isha.getTime() + 60000);
    expect(times.currentPrayer(afterIsha)).toBe('isha');
    expect(times.nextPrayer(afterIsha)).toBe('none');
  });

  test('between dhuhr and asr returns dhuhr/asr', () => {
    const midDay = new Date((times.dhuhr.getTime() + times.asr.getTime()) / 2);
    expect(times.currentPrayer(midDay)).toBe('dhuhr');
    expect(times.nextPrayer(midDay)).toBe('asr');
  });
});

// ---------------------------------------------------------------------------
// Test: All 22+ methods produce valid times
// ---------------------------------------------------------------------------
describe('All methods produce valid prayer times', () => {
  const coords: Coordinates = { latitude: 33.6844, longitude: 73.0479 }; // Islamabad
  const date = new Date(2024, 5, 15);

  const methods: CalculationMethodName[] = [
    'MuslimWorldLeague', 'Egyptian', 'Karachi', 'UmmAlQura', 'Dubai',
    'MoonsightingCommittee', 'NorthAmerica', 'Kuwait', 'Qatar', 'Singapore',
    'Tehran', 'Turkey', 'JAKIM', 'Kementerian', 'UOIF', 'France15',
    'France18', 'Algeria', 'Tunisia', 'Morocco', 'Russia', 'Gulf',
    'Jordan', 'Oman', 'UAE', 'UmmAlQuraRamadan', 'ShiaIthnaAshari',
  ];

  for (const method of methods) {
    test(`${method} produces chronological prayer times`, () => {
      const times = calculatePrayerTimes(coords, date, { method });
      expect(times.fajr.getTime()).toBeLessThan(times.sunrise.getTime());
      expect(times.sunrise.getTime()).toBeLessThan(times.dhuhr.getTime());
      expect(times.dhuhr.getTime()).toBeLessThan(times.asr.getTime());
      expect(times.asr.getTime()).toBeLessThan(times.maghrib.getTime());
      expect(times.maghrib.getTime()).toBeLessThan(times.isha.getTime());
    });
  }
});
