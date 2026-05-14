// ---------------------------------------------------------------------------
// Compass utility tests
// ---------------------------------------------------------------------------

import {
  magneticToTrue,
  trueToMagnetic,
  magneticFieldMagnitude,
  classifyFieldMagnitude,
  tiltCompensatedHeading,
  angleDelta,
  EARTH_FIELD_MIN_UT,
  EARTH_FIELD_MAX_UT,
} from '../src/compass';

describe('magneticToTrue / trueToMagnetic', () => {
  test('adds positive declination correctly', () => {
    // San Francisco-ish: declination ~ +12.9° E
    expect(magneticToTrue(45, 12.9)).toBeCloseTo(57.9, 5);
  });

  test('handles negative declination (W)', () => {
    // New York-ish: declination ~ -12.5° W
    expect(magneticToTrue(60, -12.5)).toBeCloseTo(47.5, 5);
  });

  test('wraps past 360 cleanly', () => {
    expect(magneticToTrue(355, 10)).toBeCloseTo(5, 5);
  });

  test('wraps past 0 cleanly', () => {
    expect(magneticToTrue(5, -10)).toBeCloseTo(355, 5);
  });

  test('trueToMagnetic is the exact inverse of magneticToTrue', () => {
    for (const heading of [0, 45, 90, 180, 270, 359.5]) {
      for (const decl of [-20, -5, 0, 5, 20]) {
        const round = trueToMagnetic(magneticToTrue(heading, decl), decl);
        expect(round).toBeCloseTo(heading, 6);
      }
    }
  });
});

describe('magneticFieldMagnitude', () => {
  test('computes 3D vector magnitude', () => {
    expect(magneticFieldMagnitude({ x: 3, y: 4, z: 0 })).toBeCloseTo(5, 6);
    expect(magneticFieldMagnitude({ x: 0, y: 0, z: 0 })).toBe(0);
    expect(magneticFieldMagnitude({ x: 1, y: 1, z: 1 })).toBeCloseTo(Math.sqrt(3), 6);
  });

  test('typical Earth field strength falls in normal range', () => {
    // Around 45° latitude the field is ~50 μT total
    const sample = { x: 25, y: 18, z: 38 };
    const mag = magneticFieldMagnitude(sample);
    expect(mag).toBeGreaterThan(EARTH_FIELD_MIN_UT);
    expect(mag).toBeLessThan(EARTH_FIELD_MAX_UT);
  });
});

describe('classifyFieldMagnitude', () => {
  test('flags values below earth-normal as low', () => {
    expect(classifyFieldMagnitude(5)).toBe('low');
    expect(classifyFieldMagnitude(EARTH_FIELD_MIN_UT - 0.1)).toBe('low');
  });

  test('flags values above earth-normal as interference', () => {
    expect(classifyFieldMagnitude(EARTH_FIELD_MAX_UT + 0.1)).toBe('interference');
    expect(classifyFieldMagnitude(150)).toBe('interference');
  });

  test('accepts values in earth-normal range as ok', () => {
    expect(classifyFieldMagnitude(EARTH_FIELD_MIN_UT)).toBe('ok');
    expect(classifyFieldMagnitude(45)).toBe('ok');
    expect(classifyFieldMagnitude(EARTH_FIELD_MAX_UT)).toBe('ok');
  });
});

describe('tiltCompensatedHeading', () => {
  // For a phone lying perfectly flat (gravity = -z, i.e. accel z is +g
  // because the accelerometer measures the reaction force) and a
  // magnetometer pointed at magnetic north (y-axis), the heading should
  // be 0°.
  test('flat phone pointing at magnetic north reads ~0°', () => {
    const accel = { x: 0, y: 0, z: 9.81 };           // flat, screen up
    const mag = { x: 0, y: 30, z: -40 };             // y-axis = magnetic north
    const heading = tiltCompensatedHeading(accel, mag);
    expect(heading).toBeCloseTo(0, 1);
  });

  test('flat phone rotated 90° clockwise reads ~90°', () => {
    const accel = { x: 0, y: 0, z: 9.81 };
    // Device rotated 90° CW (top edge swung right). World north now
    // sits along the device's -x axis — magnetic projection onto
    // device-x is therefore -Bh = -30. (Device-y now points east, so
    // no field component along it.)
    const mag = { x: -30, y: 0, z: -40 };
    const heading = tiltCompensatedHeading(accel, mag);
    expect(heading).toBeCloseTo(90, 1);
  });

  test('tilted phone still computes correct heading', () => {
    // Phone tilted 30° forward (top edge dipped). Without tilt
    // compensation a naive atan2(my, mx) would drift; with AN4248 the
    // heading should remain ~0° because the device still points north.
    const tiltRad = Math.PI / 6; // 30°
    const accel = {
      x: 0,
      y: -9.81 * Math.sin(tiltRad),
      z: 9.81 * Math.cos(tiltRad),
    };
    // Magnetic vector pointing toward north (y-axis in world frame),
    // expressed in the tilted device frame:
    //   m_device = R_x(-tilt) * m_world
    // For m_world = (0, 30, -40):
    //   my_device = 30*cos(tilt) - (-40)*sin(tilt) = 30 cos + 40 sin
    //   mz_device = 30*sin(tilt) + (-40)*cos(tilt) = 30 sin - 40 cos
    const my = 30 * Math.cos(tiltRad) + 40 * Math.sin(tiltRad);
    const mz = 30 * Math.sin(tiltRad) - 40 * Math.cos(tiltRad);
    const mag = { x: 0, y: my, z: mz };

    const heading = tiltCompensatedHeading(accel, mag);
    expect(heading).toBeCloseTo(0, 1);
  });

  test('output is always within [0, 360)', () => {
    for (let i = 0; i < 20; i++) {
      const accel = { x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: 9.81 + Math.random() };
      const mag = { x: Math.random() * 60 - 30, y: Math.random() * 60 - 30, z: Math.random() * 60 - 30 };
      const heading = tiltCompensatedHeading(accel, mag);
      expect(heading).toBeGreaterThanOrEqual(0);
      expect(heading).toBeLessThan(360);
    }
  });
});

describe('angleDelta', () => {
  test('returns 0 for identical headings', () => {
    expect(angleDelta(45, 45)).toBe(0);
  });

  test('returns positive for clockwise difference', () => {
    expect(angleDelta(0, 10)).toBe(10);
    expect(angleDelta(355, 5)).toBe(10);
  });

  test('returns negative for counter-clockwise difference', () => {
    expect(angleDelta(10, 0)).toBe(-10);
    expect(angleDelta(5, 355)).toBe(-10);
  });

  test('handles 180° boundary symmetrically', () => {
    expect(Math.abs(angleDelta(0, 180))).toBe(180);
  });

  test('result is always in (-180, 180]', () => {
    for (let a = 0; a < 360; a += 23) {
      for (let b = 0; b < 360; b += 19) {
        const d = angleDelta(a, b);
        expect(d).toBeGreaterThan(-180);
        expect(d).toBeLessThanOrEqual(180);
      }
    }
  });
});
