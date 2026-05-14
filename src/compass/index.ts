// ---------------------------------------------------------------------------
// Compass module — utilities for translating raw magnetometer / accelerometer
// readings into Qibla-ready true-north headings.
//
// All functions are pure math with no dependencies on platform sensor APIs.
// Wire them up to whatever sensor source your runtime exposes (Android
// SensorManager, Core Motion, expo-sensors, web Generic Sensor API, etc.).
// ---------------------------------------------------------------------------

export {
  magneticToTrue,
  trueToMagnetic,
  magneticFieldMagnitude,
  classifyFieldMagnitude,
  tiltCompensatedHeading,
  angleDelta,
  EARTH_FIELD_MIN_UT,
  EARTH_FIELD_MAX_UT,
  type Vector3,
  type FieldStatus,
} from './heading';
