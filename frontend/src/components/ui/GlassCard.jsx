/**
 * SURGIFLOW AI — Surface Card
 * The base panel. No glassmorphism — clean dark surfaces.
 */

import React from "react";

export default function GlassCard({ children, style = {}, className = "", noPad = false }) {
  return (
    <div
      className={className}
      style={{
        background: "var(--bg-surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--r-xl)",
        overflow: "hidden",
        ...(noPad ? {} : { padding: "16px 18px" }),
        ...style,
      }}
    >
      {children}
    </div>
  );
}
