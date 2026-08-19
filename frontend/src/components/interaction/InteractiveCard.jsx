/**
 * SURGIFLOW AI — INTERACTIVE CARD
 *
 * Reusable dark glass card with:
 * - Persistent CircularAIIndicator (always visible)
 * - Hover: card rises + border brightens + indicator glows
 * - Click: indicator ripple + border flash
 * - Focus: cyan focus ring
 */

import React, { useState } from "react";
import CircularAIIndicator from "./CircularAIIndicator";
import { useClickPulse } from "../../hooks/useMouseInteraction";

export default function InteractiveCard({
  children,
  onClick,
  className = "",
  style = {},
  indicatorSize = 32,
  indicatorStyle = {},
  showIndicator = false,
  as: Tag = "div",
  ariaLabel,
  disabled = false,
}) {
  const [hovered, setHovered] = useState(false);
  const { isPulsing, triggerPulse } = useClickPulse(440);

  const handleClick = (e) => {
    if (disabled) return;
    triggerPulse();
    onClick?.(e);
  };

  const cardStyle = {
    position: "relative",
    background: "rgba(11,16,32,0.85)",
    border: `1px solid ${hovered ? "rgba(34,211,238,0.35)" : "rgba(34,211,238,0.12)"}`,
    borderRadius: 14,
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
    boxShadow: hovered
      ? "0 8px 32px rgba(34,211,238,0.12), 0 2px 8px rgba(0,0,0,0.4)"
      : "0 2px 12px rgba(0,0,0,0.35)",
    transform: hovered ? "translateY(-3px)" : "translateY(0)",
    transition: "transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease",
    cursor: onClick && !disabled ? "pointer" : "default",
    outline: "none",
    ...style,
  };

  const indicatorWrapStyle = {
    position: "absolute",
    top: 12,
    right: 12,
    zIndex: 2,
    ...indicatorStyle,
  };

  const isActive = isPulsing;

  return (
    <Tag
      className={className}
      style={cardStyle}
      onClick={handleClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      tabIndex={onClick && !disabled ? 0 : undefined}
      role={onClick ? "button" : undefined}
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          handleClick(e);
        }
      }}
    >
      {showIndicator && (
        <div style={indicatorWrapStyle}>
          <CircularAIIndicator
            size={indicatorSize}
            hovered={hovered}
            active={isActive}
          />
        </div>
      )}
      {children}
    </Tag>
  );
}
