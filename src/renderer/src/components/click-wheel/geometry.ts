export interface Point2D {
  x: number;
  y: number;
}

const STEP_DEGREES = 18;

export function normalizeAngle(angle: number): number {
  return ((angle % 360) + 360) % 360;
}

export function angleFromPoint(point: Point2D, center: Point2D): number {
  const deltaX = point.x - center.x;
  const deltaY = point.y - center.y;
  const radians = Math.atan2(deltaX, -deltaY);
  return normalizeAngle((radians * 180) / Math.PI);
}

export function signedAngleDelta(
  previous: number,
  current: number,
): number {
  const delta = normalizeAngle(current - previous);
  return delta > 180 ? delta - 360 : delta;
}

export function stepsFromAngleDelta(delta: number): number {
  return Math.trunc(delta / STEP_DEGREES);
}

export function coastStepsFromVelocity(
  velocityDegreesPerMs: number,
  damping: number,
): number {
  const magnitude = Math.min(
    3,
    Math.round(Math.abs(velocityDegreesPerMs) * damping),
  );
  return Math.sign(velocityDegreesPerMs) * magnitude;
}
