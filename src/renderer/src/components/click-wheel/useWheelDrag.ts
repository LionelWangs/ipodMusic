import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import {
  angleFromPoint,
  coastStepsFromVelocity,
  signedAngleDelta,
  stepsFromAngleDelta,
} from "./geometry";

interface WheelDragOptions {
  onStep(delta: number): void;
  damping: number;
}

export function useWheelDrag({ onStep, damping }: WheelDragOptions) {
  const [isDragging, setIsDragging] = useState(false);
  const [rotation, setRotation] = useState(0);
  const activePointer = useRef<number | null>(null);
  const previousAngle = useRef<number | null>(null);
  const angleRemainder = useRef(0);
  const lastTimestamp = useRef(0);
  const velocity = useRef(0);
  const coastTimers = useRef<number[]>([]);

  const clearCoastTimers = () => {
    coastTimers.current.forEach((timer) => window.clearTimeout(timer));
    coastTimers.current = [];
  };

  useEffect(() => clearCoastTimers, []);

  const getAngle = (event: ReactPointerEvent<HTMLElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    return angleFromPoint(
      { x: event.clientX, y: event.clientY },
      {
        x: bounds.left + bounds.width / 2,
        y: bounds.top + bounds.height / 2,
      },
    );
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    event.preventDefault();
    activePointer.current = event.pointerId;
    previousAngle.current = getAngle(event);
    angleRemainder.current = 0;
    lastTimestamp.current = event.timeStamp;
    velocity.current = 0;
    clearCoastTimers();
    setIsDragging(true);
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (
      activePointer.current !== event.pointerId ||
      previousAngle.current === null
    ) {
      return;
    }

    const currentAngle = getAngle(event);
    const delta = signedAngleDelta(previousAngle.current, currentAngle);
    setRotation((current) => current + delta);
    const elapsed = Math.max(event.timeStamp - lastTimestamp.current, 8);
    const instantaneousVelocity = delta / elapsed;
    velocity.current =
      velocity.current * 0.7 + instantaneousVelocity * 0.3;
    previousAngle.current = currentAngle;
    lastTimestamp.current = event.timeStamp;
    const accumulatedAngle = angleRemainder.current + delta;
    const wholeSteps = stepsFromAngleDelta(accumulatedAngle);

    if (wholeSteps !== 0) {
      onStep(wholeSteps);
      angleRemainder.current =
        accumulatedAngle - wholeSteps * 18;
    } else {
      angleRemainder.current = accumulatedAngle;
    }
  };

  const endDrag = (
    event: ReactPointerEvent<HTMLElement>,
    allowCoast: boolean,
  ) => {
    if (activePointer.current !== event.pointerId) {
      return;
    }

    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    const coastSteps = allowCoast
      ? coastStepsFromVelocity(velocity.current, damping)
      : 0;
    const coastDirection = Math.sign(coastSteps);

    for (let index = 1; index <= Math.abs(coastSteps); index += 1) {
      const timer = window.setTimeout(() => {
        onStep(coastDirection);
      }, index * 55);
      coastTimers.current.push(timer);
    }

    activePointer.current = null;
    previousAngle.current = null;
    angleRemainder.current = 0;
    velocity.current = 0;
    setIsDragging(false);
  };

  return {
    isDragging,
    rotation,
    dragHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: (event: ReactPointerEvent<HTMLElement>) =>
        endDrag(event, true),
      onPointerCancel: (event: ReactPointerEvent<HTMLElement>) =>
        endDrag(event, false),
    },
  };
}

