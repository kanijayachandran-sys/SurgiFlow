/**
 * SURGIFLOW AI — Page Header
 * Consistent top section for every page.
 * No emojis. Lucide icons only.
 */

import React from "react";
import { Circle } from "lucide-react";

export default function PageHeader({
  eyebrow,          // "OPERATIONS" | "INTELLIGENCE" etc.
  title,
  subtitle,
  actions,          // React node — buttons etc.
  live = false,
}) {
  return (
    <div style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "flex-start",
      gap: 16,
      marginBottom: 20,
      flexWrap: "wrap",
    }}>
      <div>
        {eyebrow && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
            {live && (
              <Circle size={5} fill="var(--status-ok)" stroke="none"
                style={{ animation: "sfDotBlink 1.8s ease-in-out infinite" }}
              />
            )}
            <span className="sf-eyebrow">{eyebrow}</span>
          </div>
        )}
        <h1 className="sf-page-title">{title}</h1>
        {subtitle && <p className="sf-page-subtitle">{subtitle}</p>}
      </div>
      {actions && (
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", flexShrink: 0 }}>
          {actions}
        </div>
      )}
    </div>
  );
}
