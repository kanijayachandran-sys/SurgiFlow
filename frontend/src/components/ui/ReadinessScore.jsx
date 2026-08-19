/**
 * SURGIFLOW AI — Readiness Score Ring
 */

import React from "react";

export default function ReadinessScore({ score, items = [], label = "Readiness", compact = false }) {
  const color = score >= 85 ? "#22c55e" : score >= 60 ? "#f59e0b" : "#ef4444";
  const r  = compact ? 18 : 26;
  const cx = compact ? 22 : 32;
  const cy = compact ? 22 : 32;
  const sz = compact ? 44 : 64;
  const sw = compact ? 3 : 3.5;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: compact ? 6 : 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <svg width={sz} height={sz} style={{ flexShrink: 0 }}>
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={sw} />
          <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={sw}
            strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset}
            transform={`rotate(-90 ${cx} ${cy})`}
            style={{ transition: "stroke-dashoffset 0.5s ease, stroke 0.3s ease" }}
          />
          <text x={cx} y={cy + 1} textAnchor="middle" dominantBaseline="middle"
            fill={color} fontSize={compact ? 9 : 11} fontWeight="700" fontFamily="Inter,sans-serif">
            {score}%
          </text>
        </svg>
        <div>
          <div style={{ color: "var(--text-muted)", fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 2 }}>
            {label}
          </div>
          <div style={{ color, fontSize: compact ? 16 : 20, fontWeight: 700 }}>{score}%</div>
        </div>
      </div>
      {!compact && items.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          {items.map((item, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11 }}>
              <span style={{ color: item.passed ? "#22c55e" : (item.critical ? "#ef4444" : "#f59e0b"), fontSize: 10, flexShrink: 0 }}>
                {item.passed ? "✓" : "!"}
              </span>
              <span style={{ color: item.passed ? "var(--text-muted)" : "var(--text-secondary)" }}>{item.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
