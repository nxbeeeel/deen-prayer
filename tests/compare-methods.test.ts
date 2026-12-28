// compareCalculationMethods: one place and day, several methods side by side.
// Each entry must be the full result calculatePrayerTimes gives for that
// method, with its estimated marks and null times kept as they are.

import { calculatePrayerTimes, compareCalculationMethods } from '../src/prayer/calculator';
import type { CalculationMethodName, Coordinates, PrayerTimesResult } from '../src/types';

const LONDON: Coordinates = { latitude: 51.5074, longitude: -0.1278 };
const MAKKAH: Coordinates = { latitude: 21.4225, longitude: 39.8262 };
const NAMES = ['fajr', 'sunrise', 'dhuhr', 'asr', 'sunset', 'maghrib', 'isha'] as const;

function expectSameDay(actual: PrayerTimesResult, expected: PrayerTimesResult) {
  expect(actual.method).toBe(expected.method);
  for (const name of NAMES) {
    const time = expected[name];
    if (time === null) {
      expect(actual[name]).toBeNull();
    } else {
      expect(actual[name]?.getTime()).toBe(time.getTime());
    }
  }
  expect(actual.estimated).toEqual(expected.estimated);
}

describe('compareCalculationMethods', () => {
  test('returns one result per method, in the order given', () => {
    const methods: CalculationMethodName[] = ['Karachi', 'MuslimWorldLeague', 'UmmAlQura'];
    const date = new Date(2026, 11, 21);
    const results = compareCalculationMethods(MAKKAH, date, methods);

    expect(results.map((result) => result.method)).toEqual(methods);
    results.forEach((result, index) => {
      expectSameDay(result, calculatePrayerTimes(MAKKAH, date, { method: methods[index] }));
    });
  });

  test('keeps the estimated marks for a high latitude day', () => {
    const date = new Date(2026, 5, 21);
    const [mwl, northAmerica] = compareCalculationMethods(LONDON, date, [
      'MuslimWorldLeague',
      'NorthAmerica',
    ]);

    expect(mwl.estimated).toEqual({
      fajr: 'seventh-of-the-night',
      isha: 'seventh-of-the-night',
    });
    expectSameDay(mwl, calculatePrayerTimes(LONDON, date, { method: 'MuslimWorldLeague' }));
    expectSameDay(northAmerica, calculatePrayerTimes(LONDON, date, { method: 'NorthAmerica' }));
  });

  test('shared options apply to every method', () => {
    const date = new Date(2026, 0, 15);
    const results = compareCalculationMethods(MAKKAH, date, ['Karachi', 'Egyptian'], {
      madhab: 'hanafi',
    });

    expectSameDay(
      results[0],
      calculatePrayerTimes(MAKKAH, date, { method: 'Karachi', madhab: 'hanafi' })
    );
    expectSameDay(
      results[1],
      calculatePrayerTimes(MAKKAH, date, { method: 'Egyptian', madhab: 'hanafi' })
    );
  });

  test('an empty method list returns an empty array', () => {
    expect(compareCalculationMethods(MAKKAH, new Date(2026, 0, 15), [])).toEqual([]);
  });
});
