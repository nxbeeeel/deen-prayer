// ---------------------------------------------------------------------------
// Qibla Direction Tests
//
// Verified against: qiblafinder.withgoogle.com and various Islamic apps
// ---------------------------------------------------------------------------

import { qiblaDirection, distanceToKaaba, qiblaCompassDirection } from '../src/qibla/direction';

describe('Qibla Direction', () => {
  test('from New York (~58-59° ENE)', () => {
    const bearing = qiblaDirection({ latitude: 40.7128, longitude: -74.0060 });
    expect(bearing).toBeGreaterThan(57);
    expect(bearing).toBeLessThan(60);
  });

  test('from London (~119° ESE)', () => {
    const bearing = qiblaDirection({ latitude: 51.5074, longitude: -0.1278 });
    expect(bearing).toBeGreaterThan(118);
    expect(bearing).toBeLessThan(121);
  });

  test('from Tokyo (~293° WNW)', () => {
    const bearing = qiblaDirection({ latitude: 35.6762, longitude: 139.6503 });
    expect(bearing).toBeGreaterThan(292);
    expect(bearing).toBeLessThan(295);
  });

  test('from Islamabad (~256° WSW)', () => {
    const bearing = qiblaDirection({ latitude: 33.6844, longitude: 73.0479 });
    expect(bearing).toBeGreaterThan(254);
    expect(bearing).toBeLessThan(258);
  });

  test('from Makkah (should be ~0 or ~360 — already at Kaaba)', () => {
    const bearing = qiblaDirection({ latitude: 21.4225, longitude: 39.8262 });
    // At the Kaaba itself, direction is undefined/very small
    // The bearing should be some value but distance is ~0
    const distance = distanceToKaaba({ latitude: 21.4225, longitude: 39.8262 });
    expect(distance).toBeLessThan(1); // Less than 1 km
  });

  test('from Sydney (~277° W)', () => {
    const bearing = qiblaDirection({ latitude: -33.8688, longitude: 151.2093 });
    expect(bearing).toBeGreaterThan(275);
    expect(bearing).toBeLessThan(280);
  });
});

describe('Distance to Kaaba', () => {
  test('from Madinah (~340 km)', () => {
    const dist = distanceToKaaba({ latitude: 24.4672, longitude: 39.6024 });
    expect(dist).toBeGreaterThan(330);
    expect(dist).toBeLessThan(350);
  });

  test('from New York (~10,000 km)', () => {
    const dist = distanceToKaaba({ latitude: 40.7128, longitude: -74.0060 });
    expect(dist).toBeGreaterThan(9500);
    expect(dist).toBeLessThan(10500);
  });
});

describe('Compass Direction', () => {
  test('0° = North', () => {
    expect(qiblaCompassDirection(0)).toBe('North');
  });

  test('90° = East', () => {
    expect(qiblaCompassDirection(90)).toBe('East');
  });

  test('45° = Northeast', () => {
    expect(qiblaCompassDirection(45)).toBe('Northeast');
  });
});
