/**
 * SURGIFLOW AI — Workflow Intelligence
 * Hospital flow monitoring. No emojis. Lucide icons.
 */

import React, { useMemo, useState } from "react";
import {
  Users, CheckCircle2, OctagonAlert, TriangleAlert, RefreshCw,
  Circle, ChevronRight, ArrowRight, Stethoscope, Microscope,
  FileCheck2, Package, Activity, Clock, AlertCircle
} from "lucide-react";
import { useHospital } from "../store/hospitalStore";
import { evaluateWorkflow } from "../utils/workflowEngine";
import { calcPatientReadiness, buildDependencyChain, generatePredictions } from "../utils/readinessEngine";
import GlassCard from "../components/ui/GlassCard";
import SectionCard from "../components/ui/SectionCard";
import StatusBadge from "../components/ui/StatusBadge";
import ReadinessScore from "../components/ui/ReadinessScore";
import PageHeader from "../components/ui/PageHeader";
import EmptyState from "../components/ui/EmptyState";

const PATHWAYS = [
  { name: "General Consultation", Icon: Stethoscope,  color: "var(--status-info)"   },
  { name: "Emergency",            Icon: TriangleAlert, color: "var(--status-risk)"   },
  { name: "Inpatient Admission",  Icon: Users,         color: "var(--status-ok)"     },
  { name: "Diagnostic Tests",     Icon: Microscope,    color: "var(--status-purple)" },
  { name: "Treatment / Medication",Icon: Activity,     color: "var(--status-warn)"   },
  { name: "Ward / ICU",           Icon: Clock,         color: "var(--accent)"        },
  { name: "Outpatient Visit",     Icon: CheckCircle2,  color: "var(--status-ok)"     },
  { name: "Planned Surgery",      Icon: FileCheck2,    color: "var(--status-risk)"   },
];

const PIPELINE = [
  "Registration","Assessment","Diagnostics","Pre-Op","OT","Recovery","Discharge"
];

function getStatus(patient) {
  if (patient.care_pathway === "Planned Surgery" && patient.workflow)
    return evaluateWorkflow(patient.workflow).status;
  if (!patient.documents) return "Blocked";
  if (!patient.consent || !patient.tests) return "At Risk";
  return "Ready";
}

function getStage(patient) {
  if (patient.current_stage) return patient.current_stage;
  switch (patient.care_pathway) {
    case "Emergency": return "Emergency Assessment";
    case "Inpatient Admission": return "Admission";
    case "Diagnostic Tests": return "Diagnostics";
    case "Treatment / Medication": return "Treatment";
    case "Ward / ICU": return "Ward / ICU";
    case "Outpatient Visit": return "OP Visit";
    case "Planned Surgery": return "Pre-Op";
    default: return "Consultation";
  }
}

function getNextAction(patient) {
  if (patient.care_pathway === "Planned Surgery" && patient.workflow)
    return evaluateWorkflow(patient.workflow).nextAction;
  if (!patient.documents) return "Complete patient documents";
  if (!patient.consent)   return "Obtain surgical consent";
  if (!patient.tests)     return "Complete required tests";
  return "Continue care pathway";
}

export default function Workflow() {
  const { state, loadPatients, addEvent, addAIActivity } = useHospital();
  const { patients, packs, events } = state;

  const [selectedPatient, setSelectedPatient] = useState(null);
  const [expandedInsight, setExpandedInsight] = useState(null);

  const ready   = patients.filter((p) => getStatus(p) === "Ready").length;
  const atRisk  = patients.filter((p) => getStatus(p) === "At Risk").length;
  const blocked = patients.filter((p) => getStatus(p) === "Blocked").length;

  const predictions = useMemo(() => generatePredictions(state), [state]);

  const aiInsights = useMemo(() => patients
    .map((p) => {
      const rd = calcPatientReadiness(p, packs);
      const riskScore = 100 - rd.score;
      if (riskScore < 10) return null;
      const priority = riskScore >= 70 ? "Critical" : riskScore >= 35 ? "High" : "Medium";
      return {
        patientId: p.patient_id, patientName: p.name, riskScore, priority,
        recommendation: rd.critical.length > 0 ? `Resolve: ${rd.critical[0].label}` : getNextAction(p),
        reasons: rd.items.filter((i) => !i.passed).map((i) => i.label),
        chain: buildDependencyChain("patient", p.patient_id, state),
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.riskScore - a.riskScore)
    .slice(0, 4),
  [patients, packs, state]);

  const handleRefresh = () => { loadPatients(); addAIActivity("Workflow refreshed", "info"); };

  return (
    <div className="sf-page" style={{ animation: "sfFadeIn 0.22s ease" }}>
      <PageHeader
        eyebrow="OPERATIONS"
        title="Workflow"
        subtitle="Real-time monitoring of the complete hospital care journey."
        live
        actions={
          <>
            <StatusBadge status="live" label="LIVE" size="xs" />
            <button className="sf-btn sf-btn-ghost sf-btn-sm" onClick={handleRefresh}>
              <RefreshCw size={12} /> Refresh
            </button>
          </>
        }
      />

      {/* KPI Row */}
      <div className="sf-grid-4" style={{ marginBottom: 16 }}>
        {[
          { label: "Ready",         value: ready,           severity: "ok",   Icon: CheckCircle2 },
          { label: "At Risk",       value: atRisk,          severity: atRisk > 0 ? "warn" : "ok", Icon: TriangleAlert },
          { label: "Blocked",       value: blocked,         severity: blocked > 0 ? "risk" : "ok", Icon: OctagonAlert },
          { label: "Total Patients",value: patients.length, severity: "info", Icon: Users },
        ].map((m) => (
          <div key={m.label} style={{
            background: "var(--bg-surface)", border: "1px solid var(--border)",
            borderRadius: "var(--r-xl)", padding: "13px 15px",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 7 }}>
              <m.Icon size={12} color="var(--text-faint)" strokeWidth={1.75} />
              <span style={{ fontSize: 10, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em" }}>{m.label}</span>
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, color: m.severity === "ok" ? "var(--text-primary)" : m.severity === "warn" ? "var(--status-warn)" : m.severity === "risk" ? "var(--status-risk)" : "var(--status-info)" }}>
              {m.value}
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: 12 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

          {/* Pipeline */}
          <SectionCard title="Hospital Workflow Pipeline" subtitle="Patient progression through care stages" noPad>
            <div style={{ padding: "16px 18px", overflowX: "auto" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 0, minWidth: 500 }}>
                {PIPELINE.map((stage, i) => {
                  const count = patients.filter((p) => getStage(p).toLowerCase().includes(stage.toLowerCase())).length;
                  const active = count > 0;
                  return (
                    <React.Fragment key={stage}>
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, minWidth: 72 }}>
                        <div style={{ width: 8, height: 8, borderRadius: "50%", background: active ? "var(--accent)" : "var(--border)", border: active ? "none" : "1px solid var(--border)" }} />
                        <span style={{ color: active ? "var(--text-secondary)" : "var(--text-faint)", fontSize: 10, fontWeight: 500, textAlign: "center", lineHeight: 1.3 }}>{stage}</span>
                        {active && <span style={{ color: "var(--accent)", fontSize: 12, fontWeight: 700 }}>{count}</span>}
                      </div>
                      {i < PIPELINE.length - 1 && (
                        <div style={{ flex: 1, height: 1, background: "var(--border-subtle)", margin: "0 3px", marginBottom: 18, minWidth: 8 }} />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          </SectionCard>

          {/* Patient Workflow Table */}
          <SectionCard
            title="Patient Workflow"
            subtitle="Current stage, pathway and next required action"
            badge={<span className="count-badge">{patients.length}</span>}
            noPad
          >
            {patients.length === 0 ? (
              <EmptyState icon={Users} title="No patients" description="Add patients via the Patients module to begin workflow monitoring." />
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="sf-table" style={{ minWidth: 600 }}>
                  <thead>
                    <tr>
                      <th>Patient</th>
                      <th>Pathway</th>
                      <th>Stage</th>
                      <th>Next Action</th>
                      <th>Readiness</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {patients.map((p) => {
                      const pw = PATHWAYS.find((x) => x.name === (p.care_pathway || p.carePathway));
                      const rd = calcPatientReadiness(p, packs);
                      const barC = rd.score >= 80 ? "var(--status-ok)" : rd.score >= 60 ? "var(--status-warn)" : "var(--status-risk)";
                      const isSelected = selectedPatient?.patient_id === p.patient_id;
                      return (
                        <tr key={p.patient_id || p.id}
                          onClick={() => setSelectedPatient(isSelected ? null : p)}
                          style={{ cursor: "pointer", background: isSelected ? "var(--bg-elevated)" : undefined }}
                        >
                          <td>
                            <div style={{ color: "var(--text-primary)", fontSize: 12, fontWeight: 600 }}>{p.name}</div>
                            <div style={{ color: "var(--text-faint)", fontSize: 10 }}>{p.patient_id}</div>
                          </td>
                          <td>
                            {pw ? (
                              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                                <pw.Icon size={11} color={pw.color} strokeWidth={1.75} />
                                <span style={{ color: pw.color, fontSize: 11, fontWeight: 500 }}>{p.care_pathway}</span>
                              </div>
                            ) : (
                              <span style={{ color: "var(--text-muted)", fontSize: 11 }}>{p.care_pathway || "—"}</span>
                            )}
                          </td>
                          <td style={{ color: "var(--text-secondary)", fontSize: 11 }}>{getStage(p)}</td>
                          <td style={{ color: "var(--text-muted)", fontSize: 11, maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {getNextAction(p)}
                          </td>
                          <td>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <div style={{ width: 44, height: 3, background: "var(--bg-overlay)", borderRadius: 2, overflow: "hidden" }}>
                                <div style={{ height: "100%", width: `${rd.score}%`, background: barC, borderRadius: 2 }} />
                              </div>
                              <span style={{ color: "var(--text-muted)", fontSize: 10, fontWeight: 600 }}>{rd.score}%</span>
                            </div>
                          </td>
                          <td><StatusBadge status={getStatus(p)} size="xs" /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>

          {/* Care Pathways */}
          <SectionCard title="Hospital Care Pathways" badge={<span className="count-badge">{PATHWAYS.length}</span>} noPad>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 0 }}>
              {PATHWAYS.map((pw, i) => {
                const count = patients.filter((p) => (p.care_pathway || p.carePathway) === pw.name).length;
                return (
                  <div key={pw.name} style={{
                    padding: "12px 14px",
                    borderRight: (i + 1) % 4 !== 0 ? "1px solid var(--border-subtle)" : "none",
                    borderBottom: i < 4 ? "1px solid var(--border-subtle)" : "none",
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                      <pw.Icon size={12} color={pw.color} strokeWidth={1.75} />
                      <span style={{ color: pw.color, fontSize: 10, fontWeight: 600 }}>{pw.name}</span>
                    </div>
                    <div style={{ color: "var(--text-primary)", fontSize: 18, fontWeight: 700 }}>{count}</div>
                    <div style={{ color: "var(--text-faint)", fontSize: 10 }}>patient{count !== 1 ? "s" : ""}</div>
                  </div>
                );
              })}
            </div>
          </SectionCard>
        </div>

        {/* RIGHT RAIL */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

          {/* AI Bottleneck Insights */}
          <SectionCard
            title="AI Insights"
            badge={<span style={{ color: "var(--text-faint)", fontSize: 10 }}>{aiInsights.length}</span>}
            noPad
          >
            <div style={{ padding: "6px 12px 10px", display: "flex", flexDirection: "column", gap: 7 }}>
              {aiInsights.length === 0 ? (
                <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "12px 0", color: "var(--status-ok)", fontSize: 11 }}>
                  <CheckCircle2 size={13} /> No bottlenecks detected
                </div>
              ) : aiInsights.map((ins) => {
                const c = ins.priority === "Critical" ? "var(--status-risk)" : ins.priority === "High" ? "var(--status-warn)" : "var(--accent)";
                const isExp = expandedInsight === ins.patientId;
                return (
                  <div key={ins.patientId}
                    onClick={() => setExpandedInsight(isExp ? null : ins.patientId)}
                    style={{ padding: "9px 10px", background: "var(--bg-elevated)", border: "1px solid var(--border)", borderRadius: "var(--r-md)", cursor: "pointer" }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 6, marginBottom: 5 }}>
                      <span style={{ color: "var(--text-primary)", fontSize: 11, fontWeight: 600 }}>{ins.patientName}</span>
                      <StatusBadge status={ins.priority === "Critical" ? "Critical" : ins.priority === "High" ? "At Risk" : "Scheduled"} label={ins.priority} size="xs" />
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 5 }}>
                      <div style={{ flex: 1, height: 3, background: "var(--bg-overlay)", borderRadius: 2, overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${ins.riskScore}%`, background: c, borderRadius: 2 }} />
                      </div>
                      <span style={{ color: c, fontSize: 10, fontWeight: 700, flexShrink: 0 }}>{ins.riskScore}</span>
                    </div>
                    <div style={{ color: "var(--text-muted)", fontSize: 10, lineHeight: 1.4 }}>{ins.recommendation}</div>
                    {isExp && ins.chain.length > 0 && (
                      <div style={{ marginTop: 7, paddingTop: 7, borderTop: "1px solid var(--border-subtle)" }}>
                        {ins.chain.slice(0, 2).map((link, i) => (
                          <div key={i} style={{ marginBottom: 4 }}>
                            <div style={{ color: "var(--status-warn)", fontSize: 10, fontWeight: 600 }}>{link.what}</div>
                            <div style={{ color: "var(--text-faint)", fontSize: 10 }}>{link.action}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </SectionCard>

          {/* Patient detail */}
          {selectedPatient && (
            <SectionCard
              title="Patient Journey"
              actions={<button style={{ background: "none", border: "none", color: "var(--text-muted)", padding: 2, fontSize: 14 }} onClick={() => setSelectedPatient(null)}>×</button>}
              noPad
            >
              <div style={{ padding: "10px 14px" }}>
                <div style={{ color: "var(--text-primary)", fontSize: 12, fontWeight: 600, marginBottom: 1 }}>{selectedPatient.name}</div>
                <div style={{ color: "var(--text-faint)", fontSize: 10, marginBottom: 10 }}>{selectedPatient.patient_id} · {selectedPatient.care_pathway}</div>
                <ReadinessScore score={calcPatientReadiness(selectedPatient, packs).score} label="Readiness" compact />
                <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 4 }}>
                  {[
                    { label: "Documents", done: selectedPatient.documents },
                    { label: "Consent",   done: selectedPatient.consent },
                    { label: "Diagnostics",done: selectedPatient.tests },
                  ].map((step) => (
                    <div key={step.label} style={{ display: "flex", alignItems: "center", gap: 7 }}>
                      {step.done ? <CheckCircle2 size={12} color="var(--status-ok)" /> : <OctagonAlert size={12} color="var(--status-risk)" />}
                      <span style={{ color: step.done ? "var(--text-muted)" : "var(--text-secondary)", fontSize: 11 }}>{step.label}</span>
                    </div>
                  ))}
                </div>
                {/* CSSD dep */}
                {(() => {
                  const pack = packs.find((p) => p.patient_id === selectedPatient.patient_id);
                  return pack ? (
                    <div style={{ marginTop: 9, padding: "7px 9px", background: "var(--bg-elevated)", border: "1px solid var(--border)", borderRadius: "var(--r-md)" }}>
                      <div style={{ color: "var(--text-muted)", fontSize: 9, fontWeight: 700, marginBottom: 3, textTransform: "uppercase" }}>CSSD Dependency</div>
                      <div style={{ color: "var(--text-primary)", fontSize: 11, fontWeight: 600 }}>{pack.pack_id}</div>
                      <StatusBadge status={pack.status} size="xs" style={{ marginTop: 4 }} />
                    </div>
                  ) : null;
                })()}
              </div>
            </SectionCard>
          )}

          {/* Predictions mini */}
          {predictions.length > 0 && (
            <SectionCard title="Active Predictions" noPad>
              <div style={{ padding: "8px 12px 10px", display: "flex", flexDirection: "column", gap: 7 }}>
                {predictions.slice(0, 2).map((pred) => (
                  <div key={pred.id} style={{ padding: "8px 9px", background: "var(--bg-elevated)", border: "1px solid rgba(245,158,11,0.2)", borderRadius: "var(--r-md)" }}>
                    <div style={{ color: "var(--status-warn)", fontSize: 11, fontWeight: 600, marginBottom: 2 }}>{pred.title}</div>
                    <div style={{ color: "var(--text-muted)", fontSize: 10 }}>{pred.probability}% · {pred.expectedDelayMin} min</div>
                  </div>
                ))}
              </div>
            </SectionCard>
          )}
        </div>
      </div>
    </div>
  );
}
