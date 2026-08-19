/**
 * SURGIFLOW AI — AI Operations Alert Center
 * WHAT / WHY / IMPACT / ACTION for every alert. No emojis.
 */

import React, { useMemo, useState } from "react";
import {
  Bell, RefreshCw, CheckCircle2, OctagonAlert, TriangleAlert,
  Info, Circle, ChevronDown, ChevronUp
} from "lucide-react";
import { useHospital } from "../store/hospitalStore";
import SectionCard from "../components/ui/SectionCard";
import StatusBadge from "../components/ui/StatusBadge";
import PageHeader from "../components/ui/PageHeader";
import EmptyState from "../components/ui/EmptyState";

function fmtDate(v) {
  if (!v) return "Recently";
  try { const d=new Date(v); return isNaN(d.getTime())?"Recently":d.toLocaleString(); } catch { return "Recently"; }
}

const SEV = {
  critical: { Icon:OctagonAlert,  color:"var(--status-risk)", bg:"rgba(239,68,68,0.06)",  border:"rgba(239,68,68,0.2)",  label:"Critical", badge:"critical" },
  warning:  { Icon:TriangleAlert, color:"var(--status-warn)", bg:"rgba(245,158,11,0.06)", border:"rgba(245,158,11,0.2)", label:"Warning",  badge:"warn"     },
  warn:     { Icon:TriangleAlert, color:"var(--status-warn)", bg:"rgba(245,158,11,0.06)", border:"rgba(245,158,11,0.2)", label:"Warning",  badge:"warn"     },
  info:     { Icon:Info,          color:"var(--status-info)", bg:"rgba(59,130,246,0.06)",  border:"rgba(59,130,246,0.2)", label:"Info",     badge:"info"     },
};

export default function Alerts() {
  const { state, loadAlerts, resolveAlert, addEvent, addAIActivity } = useHospital();
  const { alerts, loading } = state;

  const [filter, setFilter]       = useState("all");
  const [expandedId, setExpanded] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => { setRefreshing(true); await loadAlerts(); setRefreshing(false); };

  const handleResolve = async (alert) => {
    const id = alert.id||alert.backendId;
    await resolveAlert(id);
    addEvent(`Alert resolved: ${alert.title}`, "success");
    addAIActivity(`Alert "${alert.title}" resolved`, "success");
  };

  const active   = useMemo(()=>alerts.filter((a)=>!a.resolved),[alerts]);
  const resolved = useMemo(()=>alerts.filter((a)=>a.resolved), [alerts]);
  const critC    = useMemo(()=>active.filter((a)=>(a.severity||"").toLowerCase()==="critical").length,[active]);
  const warnC    = useMemo(()=>active.filter((a)=>["warning","warn"].includes((a.severity||"").toLowerCase())).length,[active]);
  const infoC    = useMemo(()=>active.filter((a)=>["info","information"].includes((a.severity||"").toLowerCase())).length,[active]);

  const displayed = useMemo(()=>{
    let list = filter==="resolved"?resolved:active;
    if (filter==="critical") list=list.filter((a)=>(a.severity||"").toLowerCase()==="critical");
    if (filter==="warning")  list=list.filter((a)=>["warning","warn"].includes((a.severity||"").toLowerCase()));
    if (filter==="info")     list=list.filter((a)=>["info","information"].includes((a.severity||"").toLowerCase()));
    return list;
  },[filter,active,resolved]);

  return (
    <div className="sf-page" style={{ animation:"sfFadeIn 0.22s ease" }}>
      <PageHeader
        eyebrow="OPERATIONS"
        title="Alerts"
        subtitle="Every alert includes root-cause explanation and recommended action."
        actions={
          <>
            {active.length>0 && <StatusBadge status="critical" label={`${active.length} Active`} size="sm" />}
            <button className="sf-btn sf-btn-ghost sf-btn-sm" onClick={handleRefresh} disabled={refreshing}>
              <RefreshCw size={12} className={refreshing?"sf-live-dot":""} /> Refresh
            </button>
          </>
        }
      />

      {/* KPIs */}
      <div className="sf-grid-4" style={{ marginBottom:14 }}>
        {[
          { label:"Critical",  value:critC,          sev:"risk",    Icon:OctagonAlert,  flt:"critical" },
          { label:"Warning",   value:warnC,           sev:"warn",    Icon:TriangleAlert, flt:"warning"  },
          { label:"Info",      value:infoC,           sev:"info",    Icon:Info,          flt:"info"     },
          { label:"Resolved",  value:resolved.length, sev:"ok",      Icon:CheckCircle2,  flt:"resolved" },
        ].map((m)=>(
          <div key={m.label}
            onClick={() => setFilter(filter===m.flt?"all":m.flt)}
            style={{
              background:"var(--bg-surface)",
              border:`1px solid ${filter===m.flt?"var(--border-accent)":"var(--border)"}`,
              borderRadius:"var(--r-xl)",padding:"13px 15px",cursor:"pointer",
              transition:"border-color 120ms",
            }}>
            <div style={{ display:"flex",alignItems:"center",gap:5,marginBottom:7 }}>
              <m.Icon size={12} color="var(--text-faint)" strokeWidth={1.75} />
              <span style={{ fontSize:10,fontWeight:600,color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.07em" }}>{m.label}</span>
            </div>
            <div style={{ fontSize:26,fontWeight:700,color:m.sev==="risk"?"var(--status-risk)":m.sev==="warn"?"var(--status-warn)":m.sev==="ok"?"var(--status-ok)":"var(--status-info)" }}>
              {m.value}
            </div>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div style={{ display:"flex",gap:5,marginBottom:14,flexWrap:"wrap" }}>
        {[{key:"all",label:"All Active"},{key:"critical",label:"Critical"},{key:"warning",label:"Warning"},{key:"info",label:"Info"},{key:"resolved",label:"Resolved"}].map((f)=>(
          <button key={f.key} className={`sf-btn sf-btn-sm ${filter===f.key?"sf-btn-primary":"sf-btn-ghost"}`} onClick={()=>setFilter(f.key)}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Intelligence banner */}
      <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",background:"var(--bg-surface)",border:"1px solid var(--border)",borderRadius:"var(--r-lg)",marginBottom:14,flexWrap:"wrap",gap:8 }}>
        <div>
          <div style={{ color:"var(--text-primary)",fontSize:12,fontWeight:600,marginBottom:2 }}>AI Workflow Intelligence</div>
          <div style={{ color:"var(--text-muted)",fontSize:11 }}>Alerts auto-generated from patient, OT, and CSSD workflow conditions.</div>
        </div>
        <span className="count-badge">{alerts.length} automated</span>
      </div>

      {/* Loading */}
      {loading?.alerts && <div style={{ padding:"30px",textAlign:"center",color:"var(--text-muted)",fontSize:12 }}>Loading alerts…</div>}

      {/* Empty */}
      {!loading?.alerts && displayed.length===0 && (
        <div style={{ background:"var(--bg-surface)",border:"1px solid var(--border)",borderRadius:"var(--r-xl)" }}>
          <EmptyState icon={CheckCircle2} title={filter==="resolved"?"No resolved alerts":"No active alerts"} description="All monitored workflows are operating within expected parameters." />
        </div>
      )}

      {/* Alert list */}
      {!loading?.alerts && displayed.length>0 && (
        <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
          {displayed.map((alert)=>{
            const sev = (alert.severity||"info").toLowerCase();
            const cfg = SEV[sev]||SEV["info"];
            const id  = alert.id||alert.backendId;
            const isExp = expandedId===id;
            const isRes = alert.resolved;

            return (
              <div key={id} style={{
                background:isRes?"var(--bg-surface)":cfg.bg,
                border:`1px solid ${isRes?"var(--border)":cfg.border}`,
                borderLeft:`3px solid ${isRes?"var(--status-ok)":cfg.color}`,
                borderRadius:"var(--r-lg)",
                overflow:"hidden",
              }}>
                <div style={{ padding:"14px 16px" }}>
                  {/* Header */}
                  <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:12,marginBottom:8 }}>
                    <div style={{ display:"flex",alignItems:"center",gap:8,flex:1 }}>
                      {isRes ? <CheckCircle2 size={14} color="var(--status-ok)" /> : <cfg.Icon size={14} color={cfg.color} strokeWidth={2} />}
                      <div style={{ flex:1 }}>
                        <div style={{ display:"flex",alignItems:"center",gap:7,flexWrap:"wrap",marginBottom:2 }}>
                          <span style={{ color:"var(--text-primary)",fontSize:13,fontWeight:600 }}>{alert.title}</span>
                          <StatusBadge status={isRes?"resolved":sev} label={isRes?"Resolved":cfg.label} size="xs" />
                          {alert.source&&alert.source!=="Automated"&&(
                            <span style={{ color:"var(--text-faint)",fontSize:10,background:"var(--bg-elevated)",padding:"1px 6px",borderRadius:3 }}>{alert.source}</span>
                          )}
                        </div>
                        <span style={{ color:"var(--text-faint)",fontSize:11 }}>{fmtDate(alert.created_at)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Message */}
                  <p style={{ color:"var(--text-muted)",fontSize:12,lineHeight:1.6,marginBottom:10 }}>{alert.message}</p>

                  {/* WHAT / WHY / IMPACT / ACTION */}
                  {(alert.why||alert.impact||alert.recommendation) && (
                    <div style={{ display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:8,marginBottom:10 }}>
                      {alert.why && (
                        <div style={{ background:"var(--bg-elevated)",borderRadius:"var(--r-md)",padding:"7px 10px" }}>
                          <div style={{ color:"var(--text-faint)",fontSize:9,fontWeight:700,marginBottom:3,textTransform:"uppercase" }}>Why?</div>
                          <div style={{ color:"var(--text-secondary)",fontSize:11 }}>{alert.why}</div>
                        </div>
                      )}
                      {alert.impact && (
                        <div style={{ background:"var(--bg-elevated)",borderRadius:"var(--r-md)",padding:"7px 10px" }}>
                          <div style={{ color:"var(--text-faint)",fontSize:9,fontWeight:700,marginBottom:3,textTransform:"uppercase" }}>Impact?</div>
                          <div style={{ color:"var(--text-secondary)",fontSize:11 }}>{alert.impact}</div>
                        </div>
                      )}
                      {alert.recommendation && (
                        <div style={{ background:"var(--accent-faint)",border:"1px solid var(--border-accent)",borderRadius:"var(--r-md)",padding:"7px 10px",gridColumn:"1/-1" }}>
                          <div style={{ color:"var(--accent)",fontSize:9,fontWeight:700,marginBottom:3,textTransform:"uppercase" }}>Recommended Action</div>
                          <div style={{ color:"var(--text-secondary)",fontSize:11 }}>{alert.recommendation}</div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Expand for simple backend alerts */}
                  {!alert.why && (
                    <button className="sf-btn sf-btn-ghost sf-btn-sm" style={{ marginBottom:8,fontSize:10 }} onClick={()=>setExpanded(isExp?null:id)}>
                      {isExp ? <><ChevronUp size={10}/> Hide details</> : <><ChevronDown size={10}/> Why is this delayed?</>}
                    </button>
                  )}
                  {isExp && !alert.why && (
                    <div style={{ marginBottom:10,padding:"8px 11px",background:"var(--bg-elevated)",borderRadius:"var(--r-md)" }}>
                      <div style={{ color:"var(--text-faint)",fontSize:10,fontWeight:700,marginBottom:3 }}>Root Cause Analysis</div>
                      <div style={{ color:"var(--text-muted)",fontSize:11 }}>
                        Generated from department: <strong style={{ color:"var(--text-secondary)" }}>{alert.department||"System"}</strong>. Source: {alert.source||"Automated"}.
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8 }}>
                    <div style={{ display:"flex",gap:14,color:"var(--text-faint)",fontSize:11,flexWrap:"wrap" }}>
                      <span>Dept: {alert.department||"—"}</span>
                      <span>Source: {alert.source||"Automated"}</span>
                    </div>
                    {!isRes ? (
                      <div style={{ display:"flex",gap:6 }}>
                        <button className="sf-btn sf-btn-ghost sf-btn-xs" onClick={()=>setExpanded(isExp?null:id)}>
                          {isExp?"Collapse":"Simulate"}
                        </button>
                        <button className="sf-btn sf-btn-success sf-btn-xs" onClick={()=>handleResolve(alert)}>
                          <CheckCircle2 size={10} /> Resolve
                        </button>
                      </div>
                    ) : (
                      <span style={{ color:"var(--status-ok)",fontSize:11,fontWeight:600,display:"flex",alignItems:"center",gap:4 }}>
                        <CheckCircle2 size={11} /> Resolved
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Info cards */}
      <div style={{ marginTop:16,display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10 }}>
        {[
          { Icon:Bell,title:"Patient Workflow",text:"Documents, consent, and tests can generate workflow alerts." },
          { Icon:TriangleAlert,title:"Operating Theatre",text:"OT availability, readiness gaps, and scheduling are monitored." },
          { Icon:CheckCircle2,title:"CSSD Intelligence",text:"Instrument pack readiness and guard violations create alerts." },
        ].map((card)=>(
          <div key={card.title} style={{ background:"var(--bg-surface)",border:"1px solid var(--border)",borderRadius:"var(--r-lg)",padding:"13px 14px" }}>
            <card.Icon size={14} color="var(--text-faint)" strokeWidth={1.75} style={{ marginBottom:8 }} />
            <div style={{ color:"var(--accent)",fontSize:11,fontWeight:700,marginBottom:4 }}>{card.title}</div>
            <div style={{ color:"var(--text-muted)",fontSize:11,lineHeight:1.5 }}>{card.text}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
