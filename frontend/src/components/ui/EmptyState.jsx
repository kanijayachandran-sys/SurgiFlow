/**
 * SURGIFLOW AI — Empty State
 * Professional, no emojis.
 */

import React from "react";
import { CheckCircle2 } from "lucide-react";

export default function EmptyState({ icon: Icon = CheckCircle2, title, description, action }) {
  return (
    <div style={{
      display: "flex", flexDirection: "column", alignItems: "center",
      justifyContent: "center", padding: "48px 24px", textAlign: "center",
    }}>
      <div style={{
        width: 44, height: 44, borderRadius: "50%",
        background: "var(--bg-elevated)", border: "1px solid var(--border)",
        display: "flex", alignItems: "center", justifyContent: "center",
        marginBottom: 14,
      }}>
        <Icon size={20} color="var(--text-muted)" strokeWidth={1.5} />
      </div>
      {title && (
        <div style={{ color: "var(--text-primary)", fontSize: 14, fontWeight: 600, marginBottom: 5 }}>
          {title}
        </div>
      )}
      {description && (
        <div style={{ color: "var(--text-muted)", fontSize: 12, lineHeight: 1.6, maxWidth: 280 }}>
          {description}
        </div>
      )}
      {action && <div style={{ marginTop: 14 }}>{action}</div>}
    </div>
  );
}
