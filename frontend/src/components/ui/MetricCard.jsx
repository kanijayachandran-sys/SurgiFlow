/**
 * SURGIFLOW AI — Metric Card
 * KPI card. Clean hierarchy: label → value → context.
 * No decorative circles — just data.
 */

import React, { useState } from "react";
import { useClickPulse } from "../../hooks/useMouseInteraction";

export default function MetricCard({
  label,
  value,
  sub,
  trend,
  color,
  onClick,
  style = {},
  icon: Icon,
  severity,   // "ok" | "warn" | "risk" | "info" | undefined
}) {
  const [hovered, setHovered] = useState(false);
  const { triggerPulse } = useClickPulse();

  // Derive color from severity if not explicit
  const valueColor = color || (
    severity === "ok"   ? "var(--status-ok)"   :
    severity === "warn" ? "var(--status-warn)"  :
    severity === "risk" ? "var(--status-risk)"  :
    severity === "info" ? "var(--status-info)"  :
    "var(--text-primary)"
  );

  const trendColor = trend === "up" ? "var(--status-ok)" : trend === "down" ? "var(--status-risk)" : "var(--text-muted)";
  const trendGlyph = trend === "up" ? "↑" : trend === "down" ? "↓" : null;

  const handleClick = () => { triggerPulse(); onClick?.(); };

  return (
    <div
      onClick={onClick ? handleClick : undefined}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); handleClick(); } } : undefined}
      style={{
        background: hovered ? "var(--bg-elevated)" : "var(--bg-surface)",
        border: `1px solid ${hovered ? "rgba(148,163,184,0.2)" : "var(--border)"}`,
        borderRadius: "var(--r-xl)",
        padding: "14px 16px",
        transition: "background 120ms ease, border-color 120ms ease, transform 150ms ease, box-shadow 150ms ease",
        transform: hovered && onClick ? "translateY(-1px)" : "none",
        boxShadow: hovered && onClick ? "var(--shadow-md)" : "none",
        cursor: onClick ? "pointer" : "default",
        outline: "none",
        ...style,
      }}
    >
      {/* Label row */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
        {Icon && <Icon size={13} color="var(--text-faint)" strokeWidth={1.75} />}
        <span style={{
          fontSize: 11,
          fontWeight: 600,
          color: "var(--text-muted)",
          textTransform: "uppercase",
          letterSpacing: "0.07em",
        }}>
          {label}
        </span>
      </div>

      {/* Value */}
      <div style={{
        fontSize: 28,
        fontWeight: 700,
        color: valueColor,
        letterSpacing: "-0.5px",
        lineHeight: 1,
        marginBottom: 6,
      }}>
        {value}
      </div>

      {/* Sub / trend */}
      {(sub || trendGlyph) && (
        <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
          {trendGlyph && (
            <span style={{ color: trendColor, fontSize: 11, fontWeight: 700 }}>{trendGlyph}</span>
          )}
          {sub && (
            <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{sub}</span>
          )}
        </div>
      )}
    </div>
  );
}
