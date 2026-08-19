/**
 * SURGIFLOW AI — MOUSE INTERACTION HOOK
 * Tracks global mouse position for the spotlight effect.
 */

import { useEffect, useRef, useState } from "react";

export function useMouseInteraction() {
  const [pos, setPos] = useState({ x: -9999, y: -9999 });
  const rafRef = useRef(null);

  useEffect(() => {
    const handleMove = (e) => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        setPos({ x: e.clientX, y: e.clientY });
      });
    };

    window.addEventListener("mousemove", handleMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", handleMove);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return pos;
}

/**
 * Hook for click ripple / pulse effect on a single element.
 * Returns: { isPulsing, triggerPulse }
 */
export function useClickPulse(duration = 420) {
  const [isPulsing, setIsPulsing] = useState(false);
  const timerRef = useRef(null);

  const triggerPulse = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setIsPulsing(true);
    timerRef.current = setTimeout(() => setIsPulsing(false), duration);
  };

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  return { isPulsing, triggerPulse };
}
