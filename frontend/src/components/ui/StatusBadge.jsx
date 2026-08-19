/**
 * SURGIFLOW AI — Status Badge
 * Consistent status across all pages. Never color-only.
 */

import React from "react";

const PRESETS = {
  // Patient / workflow
  "Ready":        { bg: "rgba(34,197,94,0.1)",   color: "#22c55e", border: "rgba(34,197,94,0.2)",   dot: "#22c55e",  label: "Ready"       },
  "At Risk":      { bg: "rgba(245,158,11,0.1)",  color: "#f59e0b", border: "rgba(245,158,11,0.22)", dot: "#f59e0b",  label: "At Risk"     },
  "Blocked":      { bg: "rgba(239,68,68,0.1)",   color: "#ef4444", border: "rgba(239,68,68,0.22)",  dot: "#ef4444",  label: "Blocked"     },
  "Critical":     { bg: "rgba(239,68,68,0.12)",  color: "#ef4444", border: "rgba(239,68,68,0.28)",  dot: "#ef4444",  label: "Critical"    },
  // OT
  "Available":    { bg: "rgba(34,197,94,0.1)",   color: "#22c55e", border: "rgba(34,197,94,0.2)",   dot: "#22c55e",  label: "Available"   },
  "Scheduled":    { bg: "rgba(245,158,11,0.1)",  color: "#f59e0b", border: "rgba(245,158,11,0.22)", dot: "#f59e0b",  label: "Scheduled"   },
  "In Surgery":   { bg: "rgba(239,68,68,0.1)",   color: "#ef4444", border: "rgba(239,68,68,0.22)",  dot: "#ef4444",  label: "In Surgery"  },
  "At Risk":      { bg: "rgba(245,158,11,0.1)",  color: "#f59e0b", border: "rgba(245,158,11,0.22)", dot: "#f59e0b",  label: "At Risk"     },
  "Maintenance":  { bg: "rgba(148,163,184,0.1)", color: "#94a3b8", border: "rgba(148,163,184,0.2)", dot: "#94a3b8",  label: "Maintenance" },
  "Cleaning":     { bg: "rgba(14,165,233,0.1)",  color: "#0ea5e9", border: "rgba(14,165,233,0.2)",  dot: "#0ea5e9",  label: "Cleaning"    },
  // CSSD
  "Sterilizing":  { bg: "rgba(245,158,11,0.1)",  color: "#f59e0b", border: "rgba(245,158,11,0.22)", dot: "#f59e0b",  label: "Sterilizing" },
  "Delivered":    { bg: "rgba(59,130,246,0.1)",  color: "#3b82f6", border: "rgba(59,130,246,0.2)",  dot: "#3b82f6",  label: "Delivered"   },
  "Returned":     { bg: "rgba(139,92,246,0.1)",  color: "#8b5cf6", border: "rgba(139,92,246,0.2)",  dot: "#8b5cf6",  label: "Returned"    },
  "Expired":      { bg: "rgba(239,68,68,0.15)",  color: "#ef4444", border: "rgba(239,68,68,0.3)",   dot: "#ef4444",  label: "EXPIRED"     },
  // Alerts
  "critical":     { bg: "rgba(239,68,68,0.1)",   color: "#ef4444", border: "rgba(239,68,68,0.22)",  dot: "#ef4444",  label: "Critical"    },
  "warning":      { bg: "rgba(245,158,11,0.1)",  color: "#f59e0b", border: "rgba(245,158,11,0.22)", dot: "#f59e0b",  label: "Warning"     },
  "warn":         { bg: "rgba(245,158,11,0.1)",  color: "#f59e0b", border: "rgba(245,158,11,0.22)", dot: "#f59e0b",  label: "Warning"     },
  "info":         { bg: "rgba(59,130,246,0.1)",  color: "#3b82f6", border: "rgba(59,130,246,0.2)",  dot: "#3b82f6",  label: "Info"        },
  "resolved":     { bg: "rgba(34,197,94,0.1)",   color: "#22c55e", border: "rgba(34,197,94,0.2)",   dot: "#22c55e",  label: "Resolved"    },
  "live":         { bg: "rgba(34,197,94,0.1)",   color: "#22c55e", border: "rgba(34,197,94,0.2)",   dot: "#22c55e",  label: "LIVE"        },
  "degraded":     { bg: "rgba(245,158,11,0.1)",  color: "#f59e0b", border: "rgba(245,158,11,0.22)", dot: "#f59e0b",  label: "Degraded"    },
  "active":       { bg: "rgba(14,165,233,0.1)",  color: "#0ea5e9", border: "rgba(14,165,233,0.2)",  dot: "#0ea5e9",  label: "Active"      },
};

export default function StatusBadge({ status, label, size = "sm", style = {} }) {
  const key  = status || "info";
  const pre  = PRESETS[key] || PRESETS["info"];
  const text = label || pre.label || key;

  const pad  = size === "xs" ? "2px 7px" : size === "sm" ? "3px 8px" : "4px 10px";
  const fs   = size === "xs" ? 10 : size === "sm" ? 11 : 12;
  const ds   = size === "xs" ? 5  : 6;

  return (
    <span
      aria-label={`Status: ${text}`}
      style={{
        display: "inline-flex", alignItems: "center", gap: 5,
        padding: pad,
        borderRadius: 4,
        background: pre.bg,
        color: pre.color,
        border: `1px solid ${pre.border}`,
        fontSize: fs,
        fontWeight: 600,
        letterSpacing: "0.02em",
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      <span aria-hidden="true" style={{ width: ds, height: ds, borderRadius: "50%", background: pre.dot, flexShrink: 0 }} />
      {text}
    </span>
  );
}
