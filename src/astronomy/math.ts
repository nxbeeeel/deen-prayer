// ---------------------------------------------------------------------------
// Core math utilities for astronomical calculations
// ---------------------------------------------------------------------------

/** Convert degrees to radians */
export function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Convert radians to degrees */
export function radiansToDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

/** Normalize angle to [0, 360) range */
export function normalizeAngle(angle: number): number {
  return angle - 360 * Math.floor(angle / 360);
}

/** Normalize value to [0, scale) range */
export function normalizeToScale(value: number, scale: number): number {
  return value - scale * Math.floor(value / scale);
}

/**
 * Shift angle to [-180, 180) range.
 * Used for hour angle calculations where we need the quadrant-aware result.
 */
export function quadrantShiftAngle(angle: number): number {
  if (angle >= -180 && angle <= 180) return angle;
  return angle - 360 * Math.round(angle / 360);
}
