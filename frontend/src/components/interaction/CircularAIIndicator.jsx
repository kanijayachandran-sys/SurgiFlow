/**
 * SURGIFLOW AI — CIRCULAR AI INDICATOR
 *
 * ALWAYS rendered. Never hidden. Never hover-only.
 * States: idle → hover → click-ripple → focus
 *
 * Visual:
 *   ◯  (thin cyan border, small glowing center dot)
 *   •
 */

import React, { useEffect, useRef, useState } from "react";

export default function CircularAIIndicator({
  size = 36,
  hovered = false,
  active = false,
  className = "",
  style = {},
  ariaLabel = "AI intelligence active",
}) {
  const [ripple, setRipple] = useState(false);
  const [breathPhase, setBreathPhase] = useState(0);
  const rippleTimer = useRef(null);
  const breathTimer = useRef(null);

  // Breathing animation (idle)
  useEffect(() => {
    const PERIOD = 3000;
    let start = null;
    let raf;

    function tick(timestamp) {
      if (!start) start = timestamp;
      const elapsed = (timestamp - start) % PERIOD;
      setBreathPhase(elapsed / PERIOD);
      raf = requestAnimationFrame(tick);
    }

    // Only breathe when not hovered/active
    if (!hovered && !active) {
      raf = requestAnimationFrame(tick);
    }
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [hovered, active]);

  // Ripple on activation
  useEffect(() => {
    if (active) {
      setRipple(true);
      rippleTimer.current = setTimeout(() => setRipple(false), 480);
    }
    return () => clearTimeout(rippleTimer.current);
  }, [active]);

  // Breathing opacity — subtle sine wave between 0.65 and 0.85
  const breathOpacity = hovered || active
    ? 1
    : 0.65 + 0.20 * Math.sin(breathPhase * 2 * Math.PI);

  // Scale
  const scale = active ? 1.12 : hovered ? 1.1 : 1;

  // Border color / glow
  const borderColor = hovered || active ? "#22D3EE" : "rgba(34,211,238,0.65)";
  const dotColor = hovered || active ? "#22D3EE" : "rgba(34,211,238,0.8)";

  const outerGlow = hovered || active
    ? `0 0 ${active ? 14 : 10}px rgba(34,211,238,${active ? 0.55 : 0.4})`
    : `0 0 6px rgba(34,211,238,0.18)`;

  const dotGlow = hovered || active
    ? `0 0 ${active ? 10 : 7}px rgba(34,211,238,${active ? 0.9 : 0.7})`
    : `0 0 4px rgba(34,211,238,0.45)`;

  const dotSize = size * 0.18;

  const containerStyle = {
    position: "relative",
    width: size,
    height: size,
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    opacity: breathOpacity,
    transform: `scale(${scale})`,
    transition: "transform 0.18s ease, opacity 0.18s ease",
    ...style,
  };

  const ringStyle = {
    position: "absolute",
    inset: 0,
    borderRadius: "50%",
    border: `1.5px solid ${borderColor}`,
    boxShadow: outerGlow,
    background: "rgba(34,211,238,0.04)",
    transition: "border-color 0.18s ease, box-shadow 0.18s ease",
  };

  const dotStyle = {
    width: dotSize,
    height: dotSize,
    borderRadius: "50%",
    background: dotColor,
    boxShadow: dotGlow,
    transition: "background 0.18s ease, box-shadow 0.18s ease",
    flexShrink: 0,
  };

  return (
    <div
      className={className}
      style={containerStyle}
      role="img"
      aria-label={ariaLabel}
    >
      {/* Ring */}
      <div style={ringStyle} />

      {/* Center dot */}
      <div style={dotStyle} />

      {/* Click ripple */}
      {ripple && (
        <div
          style={{
            position: "absolute",
            inset: -6,
            borderRadius: "50%",
            border: "1.5px solid rgba(34,211,238,0.5)",
            animation: "sfRippleExpand 0.48s ease-out forwards",
            pointerEvents: "none",
          }}
        />
      )}
    </div>
  );
}
