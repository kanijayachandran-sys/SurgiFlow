/**
 * SURGIFLOW AI — GLOBAL MOUSE SPOTLIGHT
 *
 * Ambient lighting that follows the cursor.
 * Purely decorative — does NOT replace CircularAIIndicator.
 */

import React from "react";
import { useMouseInteraction } from "../../hooks/useMouseInteraction";

export default function MouseSpotlight() {
  const { x, y } = useMouseInteraction();

  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        zIndex: 0,
        background: `radial-gradient(circle 380px at ${x}px ${y}px, rgba(34,211,238,0.055), transparent 70%)`,
        transition: "background 0.08s linear",
      }}
    />
  );
}
