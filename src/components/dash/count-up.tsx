"use client";

import { useEffect, useRef, useState } from "react";

/** Nombre qui défile jusqu'à sa nouvelle valeur. */
export function CountUp({ value, format = (n) => String(Math.round(n)) }: { value: number; format?: (n: number) => string }) {
  const [shown, setShown] = useState(value);
  const from = useRef(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      return;
    }
    const start = from.current;
    const t0 = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const k = Math.min(1, (now - t0) / 900);
      from.current = start + (value - start) * (1 - (1 - k) ** 3);
      setShown(from.current);
      if (k < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{format(shown)}</>;
}
