/**
 * SURGIFLOW AI — Section Card
 * Consistent panel with optional header row.
 */

import React from "react";

export default function SectionCard({
  title,
  subtitle,
  badge,
  actions,
  children,
  noPad = false,
  style = {},
}) {
  const hasHeader = title || badge || actions;
  return (
    <div style={{
      background: "var(--bg-surface)",
      border: "1px solid var(--border)",
      borderRadius: "var(--r-xl)",
      overflow: "hidden",
      ...style,
    }}>
      {hasHeader && (
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          padding: "13px 18px",
          borderBottom: "1px solid var(--border-subtle)",
          flexWrap: "wrap",
        }}>
          <div>
            {title && (
              <div style={{ color: "var(--text-primary)", fontSize: 13, fontWeight: 600 }}>{title}</div>
            )}
            {subtitle && (
              <div style={{ color: "var(--text-muted)", fontSize: 11, marginTop: 2 }}>{subtitle}</div>
            )}
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0, flexWrap: "wrap" }}>
            {badge}
            {actions}
          </div>
        </div>
      )}
      <div style={noPad ? {} : { padding: "14px 18px" }}>
        {children}
      </div>
    </div>
  );
}
