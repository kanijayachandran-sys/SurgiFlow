/**
 * SURGIFLOW AI — Hospital Command Center
 * Primary demo screen. Palantir-grade clinical ops dashboard.
 * No emojis. All icons via lucide-react.
 */

import React, { useMemo } from "react";
import {
  Users, TriangleAlert, OctagonAlert, Activity, Package, Bell,
  CheckCircle2, Circle, ChevronRight, RefreshCw, Zap,
  ArrowRight, ShieldCheck, Clock, AlertCircle
} from "lucide-react";
import { useHospital, ACTIONS } from "../store/hospitalStore";
import { calcPatientReadiness, calcOTReadiness, generatePredictions } from "../utils/readinessEngine";
import MetricCard from "../components/ui/MetricCard";
import GlassCard from "../components/ui/GlassCard";
import SectionCard from "../components/ui/SectionCard";
import StatusBadge from "../components/ui/StatusBadge";
import ReadinessScore from "../components/ui/ReadinessScore";
import PageHeader from "../components/ui/PageHeader";

// ─── helpers ──────────────────────────────────────────────────────
function ts(t) {
  if (!t) return "";
  const d = new Date(t);
  return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
}

// ─── Pipeline flow data ───────────────────────────────────────────
const FLOW_STAGES = [
  { id: "emergency", label: "Emergency",   Icon: TriangleAlert  },
  { id: "admission", label: "Admission",   Icon: Users          },
  { id: "diag",      label: "Diagnostics", Icon: Activity       },
  { id: "preop",     label: "Pre-Op",      Icon: Clock          },
  { id: "ot",        label: "OT",          Icon: Activity       },
  { id: "recovery",  label: "Recovery",    Icon: CheckCircle2   },
];

export default function CommandCenter({ onNavigate }) {
  const { state, dispatch } = useHospital();
  const { patients, theatres, packs, alerts, aiActivity, events } = state;

  // ── Derived metrics ──────────────────────────────────────────────
  const totalPt      = patients.length;
  const atRisk       = patients.filter((p) => !p.documents || !p.consent || !p.tests).length;
  const activeAlerts = alerts.filter((a) => !a.resolved).length;
  const critAlerts   = alerts.filter((a) => !a.resolved && (a.severity||"").toLowerCase() === "critical").length;
  const availOTs     = theatres.filter((t) => t.status === "Available").length;
  const inSurgery    = theatres.filter((t) => t.status === "In Surgery").length;
  const otUtil       = theatres.length > 0 ? Math.round(((theatres.length - availOTs) / theatres.length) * 100) : 0;
  const sterilizing  = packs.filter((p) => p.status === "Sterilizing").length;
  const cssdLoad     = packs.length > 0 ? Math.round((sterilizing / packs.length) * 100) : 0;
  const blockedPt    = patients.filter((p) => !p.documents).length;
  const flowEff      = totalPt > 0 ? Math.max(0, Math.round(100 - (blockedPt/totalPt)*40 - (atRisk/totalPt)*20)) : 88;

  const predictions = useMemo(() => generatePredictions(state), [state]);

  const otReadiness = useMemo(() =>
    theatres.map((t) => ({ ...t, rd: calcOTReadiness(t, patients, packs) })),
  [theatres, patients, packs]);

  const ptReadiness = useMemo(() =>
    patients.slice(0, 4).map((p) => ({ ...p, rd: calcPatientReadiness(p, packs) })),
  [patients, packs]);

  // ── Demo triggers ────────────────────────────────────────────────
  const D = ACTIONS;
  const demo = {
    otDelay:   () => dispatch({ type: D.TRIGGER_OT_DELAY,        payload: { otId: "OT-2" } }),
    cssdDelay: () => dispatch({ type: D.TRIGGER_CSSD_DELAY }),
    emergency: () => dispatch({ type: D.ADD_EMERGENCY_PATIENT }),
    expireTray:() => dispatch({ type: D.EXPIRE_TRAY }),
    diagPend:  () => dispatch({ type: D.MAKE_DIAGNOSTIC_PENDING }),
    disableCSSD:()=> dispatch({ type: D.DISABLE_CSSD_SERVICE }),
    restoreCSSD:()=> dispatch({ type: D.RESTORE_CSSD_SERVICE }),
  };

  // ── Flow stage counts ────────────────────────────────────────────
  const stageCount = {
    emergency: patients.filter((p) => p.care_pathway === "Emergency").length,
    admission:  patients.filter((p) => p.care_pathway === "Inpatient Admission").length,
    diag:       patients.filter((p) => !p.tests && p.care_pathway !== "Emergency").length,
    preop:      patients.filter((p) => (p.current_stage || "").includes("Pre-Op")).length,
    ot:         inSurgery,
    recovery:   2,
  };

  return (
    <div className="sf-page-full" style={{ animation: "sfFadeIn 0.22s ease" }}>

      {/* ── Header ─────────────────────────────────────────────── */}
      <PageHeader
        eyebrow="OPERATIONS"
        title="Hospital Command Center"
        subtitle="Real-time orchestration of the complete patient care journey."
        live
        actions={
          <>
            {/* DEMO MODE */}
            <div style={{
              display: "flex", flexWrap: "wrap", gap: 5, alignItems: "center",
              padding: "6px 10px",
              background: "var(--bg-elevated)", border: "1px solid var(--border)",
              borderRadius: "var(--r-lg)",
            }}>
              <span className="sf-demo-banner" style={{ marginRight: 4 }}>
                <Zap size={10} /> DEMO
              </span>
              <button className="sf-btn sf-btn-danger sf-btn-xs" onClick={demo.otDelay}>OT Delay</button>
              <button className="sf-btn sf-btn-warning sf-btn-xs" onClick={demo.cssdDelay}>CSSD Delay</button>
              <button className="sf-btn sf-btn-danger sf-btn-xs" onClick={demo.emergency}>Emergency</button>
              <button className="sf-btn sf-btn-warning sf-btn-xs" onClick={demo.expireTray}>Expire Tray</button>
              <button className="sf-btn sf-btn-secondary sf-btn-xs" onClick={demo.diagPend}>Diag Pending</button>
              {state.cssdDegraded
                ? <button className="sf-btn sf-btn-success sf-btn-xs" onClick={demo.restoreCSSD}>Restore CSSD</button>
                : <button className="sf-btn sf-btn-danger sf-btn-xs" onClick={demo.disableCSSD}>Disable CSSD</button>
              }
            </div>
          </>
        }
      />

      {/* ── KPI Row ─────────────────────────────────────────────── */}
      <div className="sf-grid-4" style={{ marginBottom: 14 }}>
        <MetricCard label="Total Patients" value={totalPt} sub="Active in system" icon={Users}
          color="var(--text-primary)" onClick={() => onNavigate("patients")} />
        <MetricCard label="At Risk" value={atRisk} sub="Require attention"
          severity={atRisk > 0 ? "risk" : "ok"} icon={TriangleAlert}
          trend={atRisk > 2 ? "up" : "down"} onClick={() => onNavigate("patients")} />
        <MetricCard label="Active Bottlenecks" value={predictions.length}
          sub="Predicted delays" severity={predictions.length > 0 ? "warn" : "ok"} icon={AlertCircle}
          onClick={() => onNavigate("predictions")} />
        <MetricCard label="OT Utilization" value={`${otUtil}%`}
          sub={`${inSurgery} in surgery`} severity="info" icon={Activity}
          onClick={() => onNavigate("operating")} />
      </div>
      <div className="sf-grid-4" style={{ marginBottom: 18 }}>
        <MetricCard label="CSSD Load" value={`${cssdLoad}%`}
          sub={`${sterilizing} sterilizing`} severity={cssdLoad > 60 ? "warn" : "ok"} icon={Package}
          onClick={() => onNavigate("cssd")} />
        <MetricCard label="Active Alerts" value={activeAlerts}
          sub={critAlerts > 0 ? `${critAlerts} critical` : "No critical"}
          severity={critAlerts > 0 ? "risk" : activeAlerts > 0 ? "warn" : "ok"} icon={Bell}
          onClick={() => onNavigate("alerts")} />
        <MetricCard label="Flow Efficiency" value={`${flowEff}%`}
          sub="Overall workflow" severity={flowEff >= 80 ? "ok" : "warn"}
          trend={flowEff >= 80 ? "up" : "down"} />
        <MetricCard label="OTs Available" value={`${availOTs} / ${theatres.length}`}
          sub="Ready for surgery" severity={availOTs > 0 ? "ok" : "risk"} icon={Activity}
          onClick={() => onNavigate("operating")} />
      </div>

      {/* ── CSSD degraded banner ─────────────────────────────────── */}
      {state.cssdDegraded && (
        <div style={{
          marginBottom: 14, padding: "10px 14px",
          background: "rgba(245,158,11,0.06)", border: "1px solid rgba(245,158,11,0.2)",
          borderRadius: "var(--r-lg)", display: "flex", justifyContent: "space-between",
          alignItems: "center", flexWrap: "wrap", gap: 8,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <StatusBadge status="degraded" label="CSSD DEGRADED" />
            <span style={{ color: "var(--text-muted)", fontSize: 12 }}>
              Last synchronized: {state.cssdLastSync} · Queued events: {state.cssdQueuedEvents}
            </span>
          </div>
          <div style={{ display: "flex", gap: 7 }}>
            <button className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => onNavigate("cssd")}>View CSSD</button>
            <button className="sf-btn sf-btn-success sf-btn-sm" onClick={demo.restoreCSSD}>Restore Service</button>
          </div>
        </div>
      )}

      {/* ── Main two-column grid ──────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 12 }}>

        {/* LEFT */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

          {/* Hospital Flow Pipeline */}
          <SectionCard
            title="Live Hospital Flow"
            subtitle="Patient progression across all care stages"
            badge={<StatusBadge status="live" label="LIVE" size="xs" />}
            actions={<button className="sf-btn sf-btn-ghost sf-btn-sm" onClick={() => onNavigate("workflow")}>View Workflow <ChevronRight size={12} /></button>}
            noPad
          >
            <div style={{ padding: "16px 18px", overflowX: "auto" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 0, minWidth: 480 }}>
                {FLOW_STAGES.map((stage, i) => {
                  const count = stageCount[stage.id] || 0;
                  const active = count > 0;
                  return (
                    <React.Fragment key={stage.id}>
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5, minWidth: 74 }}>
                        <div style={{
                          width: 38, height: 38, borderRadius: "50%",
                          border: `1.5px solid ${active ? "var(--accent)" : "var(--border)"}`,
                          background: active ? "var(--accent-faint)" : "var(--bg-elevated)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          transition: "all 0.2s",
                        }}>
                          <stage.Icon size={15} color={active ? "var(--accent)" : "var(--text-faint)"} strokeWidth={1.75} />
                        </div>
                        <span style={{ color: active ? "var(--text-secondary)" : "var(--text-faint)", fontSize: 10, fontWeight: 500, textAlign: "center" }}>
                          {stage.label}
                        </span>
                        <span style={{ color: active ? "var(--accent)" : "var(--text-faint)", fontSize: 13, fontWeight: 700 }}>
                          {count}
                        </span>
                      </div>
                      {i < FLOW_STAGES.length - 1 && (
                        <div style={{ flex: 1, height: 1, background: "var(--border-subtle)", margin: "0 4px", marginBottom: 16, flexShrink: 0, minWidth: 12 }} />
                      )}
                    </React.Fragment>
                  );
                })}
                {/* CSSD connection */}
                <div style={{ marginLeft: 8, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                  <div style={{ width: 1, height: 16, background: "var(--border)" }} />
                  <div style={{
                    padding: "5px 10px", background: "var(--bg-elevated)",
                    border: `1px solid ${sterilizing > 0 ? "rgba(245,158,11,0.3)" : "var(--border)"}`,
                    borderRadius: "var(--r-md)", cursor: "pointer",
                  }} onClick={() => onNavigate("cssd")}>
                    <div style={{ color: "var(--accent)", fontSize: 9, fontWeight: 700, marginBottom: 3 }}>CSSD</div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <span style={{ color: "var(--status-warn)", fontSize: 10, fontWeight: 600 }}>{sterilizing} sterilizing</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* OT Readiness Matrix */}
          <SectionCard
            title="OT Readiness Matrix"
            subtitle="Check-by-check readiness across all operating theatres"
            actions={<button className="sf-btn sf-btn-ghost sf-btn-sm" onClick={() => onNavigate("operating")}>View OTs <ChevronRight size={12} /></button>}
            noPad
          >
            <div style={{ overflowX: "auto" }}>
              <table className="sf-matrix-table" style={{ minWidth: 420 }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left", paddingLeft: 18, width: 120 }}>Check</th>
                    {otReadiness.map((ot) => <th key={ot.ot_id}>{ot.ot_id}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {["Patient","Consent","Diagnostics","Surgeon","CSSD","Anaesthesia"].map((row) => (
                    <tr key={row}>
                      <td style={{ paddingLeft: 18, fontWeight: 500, fontSize: 12, color: "var(--text-secondary)" }}>{row}</td>
                      {otReadiness.map((ot) => {
                        const items = ot.rd?.items || [];
                        const map = { Patient:"Patient ready",Consent:"Consent verified",Diagnostics:"Diagnostics complete",CSSD:"CSSD tray ready" };
                        const val = map[row] ? (items.find((i) => i.label === map[row])?.passed ?? true) : true;
                        return (
                          <td key={ot.ot_id} style={{ textAlign: "center" }}>
                            {val
                              ? <CheckCircle2 size={13} color="var(--status-ok)" />
                              : <OctagonAlert  size={13} color="var(--status-risk)" />
                            }
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  <tr style={{ borderTop: "1px solid var(--border)" }}>
                    <td style={{ paddingLeft: 18, fontWeight: 600, fontSize: 12 }}>Overall</td>
                    {otReadiness.map((ot) => {
                      const s = ot.rd?.score || 0;
                      const c = s >= 85 ? "var(--status-ok)" : s >= 60 ? "var(--status-warn)" : "var(--status-risk)";
                      return <td key={ot.ot_id} style={{ textAlign: "center", color: c, fontWeight: 700, fontSize: 13 }}>{s}%</td>;
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          </SectionCard>

          {/* Patient Readiness */}
          <SectionCard
            title="Patient Readiness"
            subtitle="OT readiness scores for scheduled patients"
            actions={<button className="sf-btn sf-btn-ghost sf-btn-sm" onClick={() => onNavigate("patients")}>All Patients <ChevronRight size={12} /></button>}
            noPad
          >
            <div style={{ padding: "8px 0 4px" }}>
              {ptReadiness.length === 0
                ? <div style={{ padding: "20px 18px", color: "var(--text-muted)", fontSize: 12, textAlign: "center" }}>No patients loaded</div>
                : ptReadiness.map((p) => <PatientReadinessRow key={p.patient_id} patient={p} onClick={() => onNavigate("patients")} />)
              }
            </div>
          </SectionCard>
        </div>

        {/* RIGHT RAIL */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

          {/* AI Activity */}
          <SectionCard title="AI Activity" badge={<span style={{ color: "var(--text-faint)", fontSize: 10 }}>{aiActivity.length}</span>} noPad>
            <div style={{ maxHeight: 220, overflowY: "auto", padding: "4px 0" }}>
              {aiActivity.slice(0, 8).map((a) => (
                <div key={a.id} className="sf-event" style={{ padding: "6px 14px" }}>
                  <Circle size={5}
                    fill={a.type === "critical" ? "var(--status-risk)" : a.type === "warning" ? "var(--status-warn)" : a.type === "success" ? "var(--status-ok)" : "var(--accent)"}
                    stroke="none" style={{ flexShrink: 0, marginTop: 5 }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ color: "var(--text-secondary)", fontSize: 11, lineHeight: 1.4 }}>{a.text}</div>
                    <div style={{ color: "var(--text-faint)", fontSize: 10, marginTop: 1 }}>{ts(a.ts)}</div>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          {/* Event Stream */}
          <SectionCard title="Event Stream" noPad>
            <div style={{ maxHeight: 180, overflowY: "auto", padding: "4px 0" }}>
              {events.length === 0
                ? <div style={{ padding: "14px", color: "var(--text-faint)", fontSize: 11, textAlign: "center" }}>Awaiting events…</div>
                : events.slice(0, 8).map((ev) => (
                  <div key={ev.id} className="sf-event" style={{ padding: "5px 14px" }}>
                    <Circle size={4}
                      fill={ev.type === "critical" ? "var(--status-risk)" : ev.type === "warning" ? "var(--status-warn)" : ev.type === "success" ? "var(--status-ok)" : "var(--accent)"}
                      stroke="none" style={{ flexShrink: 0, marginTop: 5 }}
                    />
                    <div style={{ color: "var(--text-muted)", fontSize: 10, lineHeight: 1.4, flex: 1 }}>{ev.text}</div>
                  </div>
                ))
              }
            </div>
          </SectionCard>

          {/* Active Predictions */}
          <SectionCard
            title="Active Predictions"
            badge={predictions.length > 0 && <span style={{ color: "var(--status-warn)", fontSize: 11, fontWeight: 600 }}>{predictions.length}</span>}
            actions={<button className="sf-btn sf-btn-ghost sf-btn-sm" onClick={() => onNavigate("predictions")}>All <ChevronRight size={11} /></button>}
            noPad
          >
            <div style={{ padding: "8px 12px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
              {predictions.length === 0
                ? <div style={{ color: "var(--text-faint)", fontSize: 11, textAlign: "center", padding: "10px 0" }}>No active predictions</div>
                : predictions.slice(0, 3).map((pred) => <PredictionMiniCard key={pred.id} pred={pred} onNavigate={onNavigate} />)
              }
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

// ─── Patient Readiness Row ────────────────────────────────────────
function PatientReadinessRow({ patient, onClick }) {
  const { score, critical } = patient.rd || { score: 0, critical: [] };
  const barColor = score >= 85 ? "var(--status-ok)" : score >= 60 ? "var(--status-warn)" : "var(--status-risk)";
  return (
    <div
      onClick={onClick}
      style={{
        display: "flex", alignItems: "center", gap: 12,
        padding: "9px 18px", borderBottom: "1px solid var(--border-subtle)",
        cursor: "pointer", transition: "background 100ms",
      }}
      onMouseEnter={(e) => e.currentTarget.style.background = "var(--bg-elevated)"}
      onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 2 }}>
          <span style={{ color: "var(--text-primary)", fontSize: 12, fontWeight: 600 }}>{patient.name}</span>
          <span style={{ color: "var(--text-faint)", fontSize: 10 }}>{patient.patient_id}</span>
        </div>
        <div style={{ color: "var(--text-muted)", fontSize: 10 }}>{patient.care_pathway} · {patient.current_stage}</div>
        {critical.length > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 3, color: "var(--status-risk)", fontSize: 10 }}>
            <OctagonAlert size={10} />
            {critical[0].label}
          </div>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
        <div>
          <div style={{ width: 52, height: 4, background: "var(--bg-overlay)", borderRadius: 2, overflow: "hidden", marginBottom: 2 }}>
            <div style={{ height: "100%", width: `${score}%`, background: barColor, borderRadius: 2, transition: "width 0.4s ease" }} />
          </div>
          <div style={{ color: barColor, fontSize: 10, fontWeight: 700, textAlign: "right" }}>{score}%</div>
        </div>
        <StatusBadge status={patient.status || "At Risk"} size="xs" />
      </div>
    </div>
  );
}

// ─── Prediction Mini Card ─────────────────────────────────────────
function PredictionMiniCard({ pred, onNavigate }) {
  const color = pred.probability >= 75 ? "var(--status-risk)" : "var(--status-warn)";
  return (
    <div
      onClick={() => onNavigate("predictions")}
      style={{
        padding: "9px 10px", borderRadius: "var(--r-md)", cursor: "pointer",
        background: "var(--bg-elevated)", border: "1px solid var(--border)",
        transition: "border-color 120ms",
      }}
      onMouseEnter={(e) => e.currentTarget.style.borderColor = "rgba(148,163,184,0.2)"}
      onMouseLeave={(e) => e.currentTarget.style.borderColor = "var(--border)"}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <span style={{ color: "var(--text-primary)", fontSize: 11, fontWeight: 600 }}>{pred.title}</span>
        <span style={{ color, fontSize: 11, fontWeight: 700 }}>{pred.probability}%</span>
      </div>
      <div style={{ color: "var(--text-muted)", fontSize: 10, lineHeight: 1.4 }}>{pred.rootCause}</div>
      <div style={{ marginTop: 4, display: "flex", gap: 6 }}>
        <span style={{ color: color, fontSize: 10 }}>{pred.expectedDelayMin} min delay</span>
        {pred.affectedOT && <span style={{ color: "var(--text-faint)", fontSize: 10 }}>· {pred.affectedOT}</span>}
      </div>
    </div>
  );
}
