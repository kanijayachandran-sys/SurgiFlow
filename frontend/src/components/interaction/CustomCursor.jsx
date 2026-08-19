/**
 * SURGIFLOW AI — CUSTOM CURSOR
 *
 * Replaces the native browser arrow cursor with a circular
 * cyan/blue cursor that matches the reference design.
 *
 * Architecture:
 *   - position: fixed, pointer-events: none  → never blocks clicks
 *   - transform: translate(x, y)             → follows real mouse position
 *   - cursor: none on <html>                 → hides the native arrow
 *
 * States:
 *   idle    → 36px ring, small center dot, subtle glow, breathing opacity
 *   hover   → 44px ring, brighter dot, stronger glow
 *   click   → scale(0.82), intensified glow, 150ms return
 *
 * Only shown on pointer-capable (non-touch) devices:
 *   @media (hover: hover) and (pointer: fine)
 *
 * Respects prefers-reduced-motion: removes animations.
 */

import React, { useCallback, useEffect, useRef, useState } from "react";

// Selectors that trigger the hover state
const INTERACTIVE_SELECTORS = [
  "a", "button", "input", "select", "textarea", "label",
  "[role='button']", "[role='link']", "[role='menuitem']",
  "[role='option']", "[role='tab']", "[tabindex]",
  ".sf-btn", ".sf-input", ".sf-select",
  ".nav-item", ".primary-button", ".secondary-button",
  ".resolve-button",
].join(", ");

function isInteractive(el) {
  if (!el || el === document.documentElement || el === document.body) return false;
  try {
    return el.matches(INTERACTIVE_SELECTORS) || el.closest(INTERACTIVE_SELECTORS) !== null;
  } catch {
    return false;
  }
}

export default function CustomCursor() {
  const cursorRef   = useRef(null);
  const posRef      = useRef({ x: -200, y: -200 });
  const rafRef      = useRef(null);
  const hoveredRef  = useRef(false);
  const clickedRef  = useRef(false);
  const [visible, setVisible]   = useState(false);
  const [hovered, setHovered]   = useState(false);
  const [clicked, setClicked]   = useState(false);

  // Reduced-motion detection
  const reducedMotion = useRef(
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  const updateCursor = useCallback(() => {
    const el = cursorRef.current;
    if (!el) return;
    const { x, y } = posRef.current;
    const size    = clickedRef.current ? 36 : hoveredRef.current ? 44 : 36;
    const scale   = clickedRef.current ? 0.82 : 1;
    el.style.transform = `translate(${x - size / 2}px, ${y - size / 2}px) scale(${scale})`;
    el.style.width  = `${size}px`;
    el.style.height = `${size}px`;
  }, []);

  useEffect(() => {
    // Don't run on touch-only devices — checked via CSS media query too,
    // but guard here as well.
    const isPointerFine =
      typeof window !== "undefined" &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!isPointerFine) return;

    const onMove = (e) => {
      posRef.current = { x: e.clientX, y: e.clientY };
      if (!visible) setVisible(true);

      const isHov = isInteractive(e.target);
      if (isHov !== hoveredRef.current) {
        hoveredRef.current = isHov;
        setHovered(isHov);
      }

      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(updateCursor);
    };

    const onDown = () => {
      clickedRef.current = true;
      setClicked(true);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(updateCursor);
    };

    const onUp = () => {
      clickedRef.current = false;
      setClicked(false);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(updateCursor);
    };

    const onLeave = () => setVisible(false);
    const onEnter = () => setVisible(true);

    window.addEventListener("mousemove",  onMove,  { passive: true });
    window.addEventListener("mousedown",  onDown,  { passive: true });
    window.addEventListener("mouseup",    onUp,    { passive: true });
    document.addEventListener("mouseleave", onLeave);
    document.addEventListener("mouseenter", onEnter);

    return () => {
      window.removeEventListener("mousemove",  onMove);
      window.removeEventListener("mousedown",  onDown);
      window.removeEventListener("mouseup",    onUp);
      document.removeEventListener("mouseleave", onLeave);
      document.removeEventListener("mouseenter", onEnter);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [visible, updateCursor]);

  // Size derived from state
  const size     = clicked ? 36 : hovered ? 44 : 36;
  const dotSize  = clicked ? 5 : hovered ? 7 : 5;
  const scale    = clicked ? 0.82 : 1;

  const ringColor = hovered || clicked
    ? "#22D3EE"
    : "rgba(34,211,238,0.75)";

  const ringGlow = clicked
    ? "0 0 16px rgba(34,211,238,0.7), 0 0 6px rgba(34,211,238,0.4)"
    : hovered
    ? "0 0 12px rgba(34,211,238,0.5), 0 0 4px rgba(34,211,238,0.25)"
    : "0 0 6px rgba(34,211,238,0.2)";

  const dotColor = hovered || clicked ? "#22D3EE" : "rgba(34,211,238,0.9)";
  const dotGlow  = hovered || clicked
    ? `0 0 ${clicked ? 10 : 7}px rgba(34,211,238,${clicked ? 0.95 : 0.75})`
    : "0 0 4px rgba(34,211,238,0.5)";

  const transitionDuration = reducedMotion.current ? "0ms" : clicked ? "150ms" : "160ms";

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      style={{
        // Layout — never affects document flow
        position: "fixed",
        top: 0,
        left: 0,
        zIndex: 99999,
        pointerEvents: "none",
        userSelect: "none",

        // Size / position applied via JS transform
        width: size,
        height: size,

        // Visibility
        opacity: visible ? 1 : 0,

        // Shape
        borderRadius: "50%",
        border: `1.5px solid ${ringColor}`,
        background: "rgba(34,211,238,0.03)",
        boxShadow: ringGlow,

        // Center-align inner dot
        display: "flex",
        alignItems: "center",
        justifyContent: "center",

        // Smooth transitions (but NOT transform — that is raw RAF)
        transition: reducedMotion.current
          ? "none"
          : `opacity 0.2s ease, border-color ${transitionDuration} ease, box-shadow ${transitionDuration} ease, width 0.15s ease, height 0.15s ease`,

        // Scale handled via transform in updateCursor() for click
        transform: `translate(${posRef.current.x - size / 2}px, ${posRef.current.y - size / 2}px) scale(${scale})`,
      }}
    >
      {/* Center dot */}
      <div
        style={{
          width: dotSize,
          height: dotSize,
          borderRadius: "50%",
          background: dotColor,
          boxShadow: dotGlow,
          flexShrink: 0,
          transition: reducedMotion.current
            ? "none"
            : `width 0.15s ease, height 0.15s ease, background ${transitionDuration} ease, box-shadow ${transitionDuration} ease`,
        }}
      />
    </div>
  );
}
