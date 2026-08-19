/**
 * SURGIFLOW AI — Enterprise Navigation Rail
 * Lucide icons throughout. No emojis.
 */

import React, { useState } from "react";
import {
  LayoutDashboard, GitBranch, Users, Hospital,
  Package, Bell, Sparkles, BrainCircuit,
  FlaskConical, BarChart3, Search, Menu, X,
  Activity, ChevronRight, Circle
} from "lucide-react";
import { useHospital } from "../store/hospitalStore";

const NAV_PRIMARY = [
  { id: "command",   label: "Command Center",    Icon: LayoutDashboard },
  { id: "workflow",  label: "Workflow",           Icon: GitBranch       },
  { id: "patients",  label: "Patients",           Icon: Users           },
  { id: "operating", label: "Operating Theatres", Icon: Hospital        },
  { id: "cssd",      label: "CSSD",              Icon: Package         },
  { id: "alerts",    label: "Alerts",             Icon: Bell            },
];

const NAV_INTELLIGENCE = [
  { id: "copilot",      label: "AI Copilot",   Icon: Sparkles     },
  { id: "predictions",  label: "Predictions",  Icon: BrainCircuit  },
  { id: "simulation",   label: "Simulation",   Icon: FlaskConical  },
  { id: "analytics",    label: "Analytics",    Icon: BarChart3     },
];

export default function Navigation({ currentPage, onNavigate }) {
  const { state } = useHospital();
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeAlerts   = state.alerts.filter((a) => !a.resolved).length;
  const criticalAlerts = state.alerts.filter((a) => !a.resolved && (a.severity || "").toLowerCase() === "critical").length;

  function NavItem({ item }) {
    const isActive = currentPage === item.id;
    const badge = item.id === "alerts" && activeAlerts > 0 ? activeAlerts : null;

    return (
      <button
        onClick={() => { onNavigate(item.id); setMobileOpen(false); }}
        aria-current={isActive ? "page" : undefined}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 9,
          width: "100%",
          padding: "8px 10px",
          background: isActive ? "rgba(14,165,233,0.1)" : "transparent",
          border: "none",
          borderLeft: `2px solid ${isActive ? "var(--accent)" : "transparent"}`,
          borderRadius: "0 6px 6px 0",
          color: isActive ? "var(--accent)" : "var(--text-muted)",
          fontSize: 13,
          fontWeight: isActive ? 600 : 500,
          textAlign: "left",
          transition: "all 120ms ease",
          marginBottom: 1,
          position: "relative",
        }}
        onMouseEnter={(e) => { if (!isActive) { e.currentTarget.style.background = "rgba(255,255,255,0.04)"; e.currentTarget.style.color = "var(--text-secondary)"; } }}
        onMouseLeave={(e) => { if (!isActive) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--text-muted)"; } }}
      >
        <item.Icon size={15} strokeWidth={isActive ? 2 : 1.75} style={{ flexShrink: 0, opacity: isActive ? 1 : 0.7 }} />
        <span style={{ flex: 1 }}>{item.label}</span>
        {badge && (
          <span style={{
            background: criticalAlerts > 0 ? "rgba(239,68,68,0.15)" : "rgba(245,158,11,0.15)",
            color: criticalAlerts > 0 ? "var(--status-risk)" : "var(--status-warn)",
            border: `1px solid ${criticalAlerts > 0 ? "rgba(239,68,68,0.3)" : "rgba(245,158,11,0.3)"}`,
            padding: "1px 6px",
            borderRadius: 4,
            fontSize: 10,
            fontWeight: 700,
            minWidth: 18,
            textAlign: "center",
          }}>
            {badge}
          </span>
        )}
      </button>
    );
  }

  const SidebarContent = () => (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>

      {/* Logo */}
      <div style={{ padding: "18px 14px 16px", borderBottom: "1px solid var(--border-subtle)", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <div style={{
            width: 30, height: 30, borderRadius: 7,
            background: "linear-gradient(135deg, rgba(14,165,233,0.2) 0%, rgba(59,130,246,0.2) 100%)",
            border: "1px solid rgba(14,165,233,0.3)",
            display: "flex", alignItems: "center", justifyContent: "center",
            flexShrink: 0,
          }}>
            <Activity size={15} color="var(--accent)" strokeWidth={2} />
          </div>
          <div>
            <div style={{ color: "var(--text-primary)", fontSize: 13, fontWeight: 700, letterSpacing: "-0.2px" }}>SurgiFlow AI</div>
            <div style={{ color: "var(--text-faint)", fontSize: 10, fontWeight: 500, letterSpacing: "0.04em" }}>COMMAND CENTER</div>
          </div>
        </div>

        {/* Degraded mode badge */}
        {state.cssdDegraded && (
          <div style={{
            marginTop: 10,
            padding: "5px 8px",
            background: "rgba(245,158,11,0.08)",
            border: "1px solid rgba(245,158,11,0.2)",
            borderRadius: 6,
            display: "flex", gap: 6, alignItems: "center",
          }}>
            <Circle size={5} fill="var(--status-warn)" stroke="none" />
            <div>
              <div style={{ color: "var(--status-warn)", fontSize: 9, fontWeight: 700 }}>CSSD DEGRADED</div>
              <div style={{ color: "var(--text-muted)", fontSize: 9 }}>Last sync {state.cssdLastSync}</div>
            </div>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav style={{ padding: "10px 4px", flex: 1, overflowY: "auto" }}>
        <div style={{ color: "var(--text-faint)", fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", padding: "6px 10px 4px", textTransform: "uppercase" }}>
          Operations
        </div>
        {NAV_PRIMARY.map((item) => <NavItem key={item.id} item={item} />)}

        <div style={{ height: 1, background: "var(--border-subtle)", margin: "10px 8px" }} />

        <div style={{ color: "var(--text-faint)", fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", padding: "6px 10px 4px", textTransform: "uppercase" }}>
          Intelligence
        </div>
        {NAV_INTELLIGENCE.map((item) => <NavItem key={item.id} item={item} />)}
      </nav>

      {/* Footer */}
      <div style={{ padding: "10px 10px 14px", borderTop: "1px solid var(--border-subtle)", flexShrink: 0 }}>
        {/* Search hint */}
        <button
          style={{
            display: "flex", alignItems: "center", gap: 7,
            width: "100%", padding: "7px 9px",
            background: "var(--bg-elevated)", border: "1px solid var(--border)",
            borderRadius: 7, color: "var(--text-faint)", fontSize: 11, textAlign: "left",
          }}
          onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { ctrlKey: true, key: "k", bubbles: true }))}
        >
          <Search size={12} style={{ flexShrink: 0 }} />
          <span style={{ flex: 1 }}>Search</span>
          <span style={{ background: "var(--bg-overlay)", padding: "1px 5px", borderRadius: 4, fontSize: 10, fontFamily: "monospace" }}>⌃K</span>
        </button>

        {/* System status */}
        <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 8, padding: "0 2px" }}>
          <div style={{
            width: 5, height: 5, borderRadius: "50%",
            background: state.cssdDegraded ? "var(--status-warn)" : "var(--status-ok)",
            boxShadow: `0 0 5px ${state.cssdDegraded ? "var(--status-warn)" : "var(--status-ok)"}`,
          }} />
          <span style={{ color: "var(--text-faint)", fontSize: 10 }}>
            {state.cssdDegraded ? "Degraded mode" : "All systems operational"}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        aria-label="Sidebar navigation"
        style={{
          position: "fixed", top: 0, left: 0, bottom: 0,
          width: "var(--sidebar-w)",
          background: "rgba(9,13,24,0.98)",
          backdropFilter: "blur(12px)",
          borderRight: "1px solid var(--border-subtle)",
          zIndex: 100,
          display: "flex", flexDirection: "column",
        }}
      >
        <SidebarContent />
      </aside>

      {/* Mobile hamburger */}
      <button
        className="sf-mobile-menu-btn"
        onClick={() => setMobileOpen(true)}
        aria-label="Open navigation"
        style={{
          display: "none",
          position: "fixed", top: 10, left: 10, zIndex: 200,
          background: "var(--bg-elevated)", border: "1px solid var(--border)",
          borderRadius: 7, padding: "7px 9px", color: "var(--text-secondary)",
        }}
      >
        <Menu size={16} />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          style={{ position: "fixed", inset: 0, zIndex: 150, background: "rgba(0,0,0,0.6)" }}
          onClick={() => setMobileOpen(false)}
        >
          <aside
            style={{
              position: "absolute", top: 0, left: 0, bottom: 0, width: 240,
              background: "rgba(9,13,24,0.99)",
              borderRight: "1px solid var(--border)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setMobileOpen(false)}
              style={{ position: "absolute", top: 12, right: 12, background: "none", border: "none", color: "var(--text-muted)", padding: 4 }}
            >
              <X size={16} />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}
    </>
  );
}
