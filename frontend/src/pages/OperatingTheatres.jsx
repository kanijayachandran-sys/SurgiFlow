/**
 * SURGIFLOW AI — Operating Theatre Command Center
 * No emojis. Lucide icons. Full backend CRUD preserved.
 */

import React, { useMemo, useState } from "react";
import {
  Hospital, Plus, RefreshCw, CheckCircle2, OctagonAlert,
  TriangleAlert, Clock, Package, X, ShieldCheck, AlertCircle
} from "lucide-react";
import { useHospital, ACTIONS } from "../store/hospitalStore";
import { calcOTReadiness, buildDependencyChain } from "../utils/readinessEngine";
import SectionCard from "../components/ui/SectionCard";
import StatusBadge from "../components/ui/StatusBadge";
import ReadinessScore from "../components/ui/ReadinessScore";
import PageHeader from "../components/ui/PageHeader";
import EmptyState from "../components/ui/EmptyState";

const API_BASE = "http://127.0.0.1:8000";

// OT status visual config
const OT_STATUS_CFG = {
  "Available":  { color: "var(--status-ok)",   label: "Available",   badge: "ok"   },
  "Scheduled":  { color: "var(--status-warn)",  label: "Scheduled",   badge: "warn" },
  "In Surgery": { color: "var(--status-risk)",  label: "In Surgery",  badge: "risk" },
  "At Risk":    { color: "var(--status-warn)",  label: "At Risk",     badge: "warn" },
  "Cleaning":   { color: "var(--accent)",       label: "Cleaning",    badge: "info" },
  "Maintenance":{ color: "var(--text-muted)",   label: "Maintenance", badge: "neutral" },
};

export default function OperatingTheatres() {
  const { state, loadTheatres, patchTheatre, addEvent, addAIActivity } = useHospital();
  const { theatres, patients, packs } = state;

  const [showSchedule, setShowSchedule] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState("");
  const [okMsg, setOkMsg]   = useState("");
  const [selectedOT, setSelectedOT] = useState(null);
  const [schedule, setSchedule] = useState({ patient:"",surgery:"",doctor:"",theatre:"",startTime:"",endTime:"" });

  const inSurgery  = theatres.filter((t) => t.status==="In Surgery").length;
  const available  = theatres.filter((t) => t.status==="Available").length;
  const scheduled  = theatres.filter((t) => t.status==="Scheduled").length;

  const surgPts = useMemo(() => patients.filter((p) => p.care_pathway==="Planned Surgery"), [patients]);

  const otWithRd = useMemo(() =>
    theatres.map((t) => ({ ...t, rd: calcOTReadiness(t, patients, packs) })),
  [theatres, patients, packs]);

  const handleSchedule = async (e) => {
    e.preventDefault();
    if (!schedule.patient||!schedule.surgery||!schedule.doctor||!schedule.theatre||!schedule.startTime||!schedule.endTime) { alert("Complete all fields."); return; }
    const ot = theatres.find((t) => t.ot_id===schedule.theatre);
    if (!ot || ot.status!=="Available") { alert("Select an available OT."); return; }
    setSaving(true); setErrMsg(""); setOkMsg("");
    try {
      await patchTheatre(schedule.theatre, { status:"Scheduled", next_surgery:schedule.surgery });
      setOkMsg(`Surgery scheduled in ${schedule.theatre}`);
      addEvent(`Surgery scheduled: ${schedule.surgery} in ${schedule.theatre}`, "success");
      setSchedule({ patient:"",surgery:"",doctor:"",theatre:"",startTime:"",endTime:"" });
      setShowSchedule(false);
    } catch(err) { setErrMsg(err.message||"Failed to schedule"); }
    finally { setSaving(false); setTimeout(() => setOkMsg(""), 4000); }
  };

  const setOTStatus = async (otId, status) => {
    setSaving(true);
    try {
      await patchTheatre(otId, { status });
      addEvent(`${otId} → ${status}`, "info");
    } catch(err) { setErrMsg(err.message); }
    finally { setSaving(false); }
  };

  const selOTData = selectedOT ? otWithRd.find((o) => o.ot_id===selectedOT) : null;
  const selChain  = selectedOT ? buildDependencyChain("ot", selectedOT, state) : [];

  const MATRIX_ROWS = ["Patient","Consent","Diagnostics","Surgeon","CSSD","Anaesthesia"];
  const getCell = (ot, row) => {
    const items = ot.rd?.items||[];
    const map = { Patient:"Patient ready",Consent:"Consent verified",Diagnostics:"Diagnostics complete",CSSD:"CSSD tray ready" };
    return map[row] ? (items.find((i) => i.label===map[row])?.passed ?? true) : true;
  };

  return (
    <div className="sf-page" style={{ animation:"sfFadeIn 0.22s ease" }}>
      <PageHeader
        eyebrow="OPERATIONS"
        title="Operating Theatres"
        subtitle="Real-time OT status, readiness scoring, and surgical scheduling."
        actions={
          <>
            {okMsg && <span style={{ color:"var(--status-ok)",fontSize:11,fontWeight:600 }}>{okMsg}</span>}
            {errMsg && <span style={{ color:"var(--status-risk)",fontSize:11,fontWeight:600 }}>{errMsg}</span>}
            <button className="sf-btn sf-btn-ghost sf-btn-sm" onClick={loadTheatres}><RefreshCw size={12} /> Refresh</button>
            <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={() => setShowSchedule(true)}><Plus size={12} /> Schedule Surgery</button>
          </>
        }
      />

      {/* KPIs */}
      <div className="sf-grid-4" style={{ marginBottom:14 }}>
        {[
          { label:"Total OTs",  value:theatres.length, color:"var(--text-primary)", Icon:Hospital },
          { label:"In Surgery", value:inSurgery,  severity:"risk", Icon:AlertCircle },
          { label:"Available",  value:available,  severity:"ok",   Icon:CheckCircle2 },
          { label:"Scheduled",  value:scheduled,  severity:"warn", Icon:Clock },
        ].map((m) => (
          <div key={m.label} style={{ background:"var(--bg-surface)",border:"1px solid var(--border)",borderRadius:"var(--r-xl)",padding:"13px 15px" }}>
            <div style={{ display:"flex",alignItems:"center",gap:5,marginBottom:7 }}>
              <m.Icon size={12} color="var(--text-faint)" strokeWidth={1.75} />
              <span style={{ fontSize:10,fontWeight:600,color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.07em" }}>{m.label}</span>
            </div>
            <div style={{ fontSize:26,fontWeight:700,color:m.color||(m.severity==="risk"?"var(--status-risk)":m.severity==="warn"?"var(--status-warn)":"var(--status-ok)") }}>
              {m.value}
            </div>
          </div>
        ))}
      </div>

      <div style={{ display:"grid",gridTemplateColumns:selectedOT?"1fr 300px":"1fr",gap:12 }}>
        <div style={{ display:"flex",flexDirection:"column",gap:12 }}>

          {/* OT Cards */}
          <div style={{ display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:10 }}>
            {state.loading?.theatres && theatres.length===0 ? (
              <div style={{ gridColumn:"1/-1",padding:28,textAlign:"center",color:"var(--text-muted)",fontSize:12 }}>Loading…</div>
            ) : otWithRd.map((ot) => {
              const cfg = OT_STATUS_CFG[ot.status] || OT_STATUS_CFG["Available"];
              const lp = packs.find((p) => ot.ot_id==="OT-2"?p.pack_id==="TRAY-27":p.patient_id && patients.find((pt) => pt.patient_id===p.patient_id && pt.care_pathway==="Planned Surgery"));
              const isSel = selectedOT===ot.ot_id;
              return (
                <div key={ot.ot_id}
                  onClick={() => setSelectedOT(isSel?null:ot.ot_id)}
                  style={{
                    background:"var(--bg-surface)",
                    border:`1px solid ${isSel?"var(--border-accent)":ot.status==="At Risk"?"rgba(245,158,11,0.25)":"var(--border)"}`,
                    borderRadius:"var(--r-xl)",padding:"14px 16px",cursor:"pointer",
                    transition:"border-color 150ms, transform 150ms",
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.transform="translateY(-1px)"; e.currentTarget.style.boxShadow="var(--shadow-md)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.transform="none"; e.currentTarget.style.boxShadow="none"; }}
                >
                  <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10 }}>
                    <div>
                      <div style={{ color:"var(--text-primary)",fontSize:14,fontWeight:700 }}>{ot.ot_id}</div>
                      <div style={{ color:"var(--text-faint)",fontSize:10 }}>{ot.name||`Operating Theatre ${ot.ot_id.replace("OT-","")}`}</div>
                    </div>
                    <StatusBadge status={ot.status==="In Surgery"?"In Surgery":ot.status} size="sm" />
                  </div>
                  <div style={{ display:"flex",gap:12,alignItems:"center",marginBottom:10 }}>
                    <ReadinessScore score={ot.rd?.score||0} label="OT Readiness" compact />
                    <div style={{ flex:1 }}>
                      {ot.current_surgery && <div style={{ color:"var(--text-secondary)",fontSize:11,marginBottom:2 }}><span style={{ color:"var(--text-faint)",fontSize:10 }}>Current </span>{ot.current_surgery}</div>}
                      {ot.next_surgery    && <div style={{ color:"var(--text-secondary)",fontSize:11 }}><span style={{ color:"var(--text-faint)",fontSize:10 }}>Next </span>{ot.next_surgery}</div>}
                    </div>
                  </div>
                  {lp && (
                    <div style={{ padding:"5px 8px",borderRadius:"var(--r-md)",background:lp.status==="Sterilizing"?"rgba(245,158,11,0.06)":"rgba(34,197,94,0.06)",border:`1px solid ${lp.status==="Sterilizing"?"rgba(245,158,11,0.2)":"rgba(34,197,94,0.2)"}`,marginBottom:8 }}>
                      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center" }}>
                        <span style={{ color:"var(--text-muted)",fontSize:10 }}>{lp.pack_id}</span>
                        <StatusBadge status={lp.status} size="xs" />
                      </div>
                      {lp.status==="Sterilizing"&&<div style={{ color:"var(--status-warn)",fontSize:10,marginTop:2 }}>~{lp.estimated_completion_min||18} min remaining</div>}
                    </div>
                  )}
                  <div style={{ display:"flex",alignItems:"center",gap:6 }} onClick={(e)=>e.stopPropagation()}>
                    <span style={{ color:"var(--text-faint)",fontSize:10 }}>Status:</span>
                    <select value={ot.status} disabled={saving} onChange={(e)=>setOTStatus(ot.ot_id,e.target.value)}
                      className="sf-input sf-select" style={{ padding:"4px 8px",fontSize:11,flex:1 }}>
                      {["Available","Scheduled","In Surgery","Cleaning","Maintenance"].map((s)=><option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Readiness Matrix */}
          <SectionCard title="OT Readiness Matrix" badge={<span className="count-badge">{theatres.length} OTs</span>} noPad>
            <div style={{ overflowX:"auto" }}>
              <table className="sf-matrix-table" style={{ minWidth:400 }}>
                <thead>
                  <tr>
                    <th style={{ textAlign:"left",paddingLeft:18,width:110 }}>Check</th>
                    {otWithRd.map((ot)=><th key={ot.ot_id}>{ot.ot_id}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {MATRIX_ROWS.map((row)=>(
                    <tr key={row}>
                      <td style={{ paddingLeft:18,fontSize:12,color:"var(--text-secondary)",fontWeight:500 }}>{row}</td>
                      {otWithRd.map((ot)=>{
                        const val = getCell(ot,row);
                        return (
                          <td key={ot.ot_id} style={{ textAlign:"center" }}>
                            {val ? <CheckCircle2 size={13} color="var(--status-ok)" /> : <OctagonAlert size={13} color="var(--status-risk)" />}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  <tr style={{ borderTop:"1px solid var(--border)" }}>
                    <td style={{ paddingLeft:18,fontWeight:600,fontSize:12 }}>Overall</td>
                    {otWithRd.map((ot)=>{
                      const s=ot.rd?.score||0;
                      const c=s>=85?"var(--status-ok)":s>=60?"var(--status-warn)":"var(--status-risk)";
                      return <td key={ot.ot_id} style={{ textAlign:"center",color:c,fontWeight:700,fontSize:13 }}>{s}%</td>;
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          </SectionCard>

          {/* Workflow */}
          <SectionCard title="Surgical Theatre Workflow" noPad>
            <div className="workflow-pipeline">
              {[
                {n:"1",title:"Preparation",sub:"OT setup",status:"ready"},
                {n:"2",title:"Patient Ready",sub:"Verified",status:"ready"},
                {n:"3",title:"In Surgery",sub:"Procedure",status:inSurgery>0?"active":"ready",val:`${inSurgery} Active`},
                {n:"4",title:"Turnover",sub:"Cleaning & reset",status:"ready"},
                {n:"5",title:"Next Case",sub:"Standby",status:scheduled>0?"active":"ready"},
              ].map((s,i)=>(
                <React.Fragment key={s.n}>
                  <div className={`pipeline-step ${s.status==="active"?"active-step":"ready-step"}`}>
                    <div className="pipeline-number">{s.n}</div>
                    <h3>{s.title}</h3>
                    <p>{s.sub}</p>
                    {s.val && <strong style={{ fontSize:11 }}>{s.val}</strong>}
                  </div>
                  {i<4 && <div className="pipeline-arrow">→</div>}
                </React.Fragment>
              ))}
            </div>
          </SectionCard>
        </div>

        {/* OT detail */}
        {selectedOT && selOTData && (
          <div style={{ display:"flex",flexDirection:"column",gap:12 }}>
            <SectionCard title={`${selOTData.ot_id} Detail`}
              actions={<button style={{ background:"none",border:"none",color:"var(--text-muted)",padding:2 }} onClick={() => setSelectedOT(null)}><X size={14} /></button>}
              noPad>
              <div style={{ padding:"12px 14px" }}>
                <ReadinessScore score={selOTData.rd?.score||0} items={selOTData.rd?.items||[]} label="OT Readiness" />
                {selChain.length > 0 && (
                  <div style={{ marginTop:14 }}>
                    <div style={{ color:"var(--text-muted)",fontSize:9,fontWeight:700,textTransform:"uppercase",marginBottom:8 }}>Why is this delayed?</div>
                    {selChain.map((link,i)=>(
                      <div key={i} style={{ marginBottom:9,paddingLeft:10,borderLeft:"2px solid var(--border)" }}>
                        <div style={{ color:"var(--text-primary)",fontSize:11,fontWeight:600 }}>{link.what}</div>
                        <div style={{ color:"var(--text-muted)",fontSize:10,marginTop:1 }}>WHY: {link.why}</div>
                        <div style={{ color:"var(--status-warn)",fontSize:10,marginTop:1 }}>IMPACT: {link.impact}</div>
                        <div style={{ color:"var(--status-ok)",fontSize:10,marginTop:1 }}>ACTION: {link.action}</div>
                      </div>
                    ))}
                  </div>
                )}
                {/* Turnover */}
                <div style={{ marginTop:14 }}>
                  <div style={{ color:"var(--text-muted)",fontSize:9,fontWeight:700,textTransform:"uppercase",marginBottom:8 }}>Turnover Intelligence</div>
                  {[
                    { label:"Previous surgery ended",  done:true },
                    { label:"Cleaning in progress",     done:true },
                    { label:"Instruments available",    done:!!packs.find((p)=>p.status==="Ready") },
                    { label:"Patient transfer",          done:false },
                    { label:"Room preparation",          done:false },
                    { label:"Ready for next case",       done:selOTData.status==="Available" },
                  ].map((step)=>(
                    <div key={step.label} className="sf-turnover-step">
                      <div className="sf-turnover-dot" style={{ background:step.done?"var(--status-ok)":"var(--bg-overlay)",border:`1px solid ${step.done?"var(--status-ok)":"var(--border)"}` }} />
                      <span style={{ color:step.done?"var(--text-muted)":"var(--text-faint)",fontSize:11 }}>{step.label}</span>
                      {!step.done && <span style={{ marginLeft:"auto",color:"var(--status-warn)",fontSize:10,fontWeight:600 }}>Pending</span>}
                    </div>
                  ))}
                </div>
              </div>
            </SectionCard>
          </div>
        )}
      </div>

      {/* Schedule modal */}
      {showSchedule && (
        <div style={{ position:"fixed",inset:0,background:"rgba(0,0,0,0.65)",display:"flex",justifyContent:"center",alignItems:"center",padding:20,zIndex:1000 }}>
          <div style={{ width:"100%",maxWidth:620,maxHeight:"90vh",overflowY:"auto",background:"var(--bg-elevated)",border:"1px solid var(--border-accent)",borderRadius:"var(--r-xl)",padding:22,boxShadow:"var(--shadow-lg)" }}>
            <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16 }}>
              <div>
                <div className="sf-eyebrow" style={{ marginBottom:4 }}>OT Scheduling</div>
                <div style={{ color:"var(--text-primary)",fontSize:16,fontWeight:700 }}>Schedule Surgery</div>
              </div>
              <button onClick={() => setShowSchedule(false)} style={{ background:"var(--bg-overlay)",border:"1px solid var(--border)",borderRadius:"var(--r-md)",color:"var(--text-muted)",width:30,height:30,display:"flex",alignItems:"center",justifyContent:"center" }}>
                <X size={14} />
              </button>
            </div>
            <form onSubmit={handleSchedule}>
              <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:12 }}>
                <div>
                  <label className="sf-label">Patient</label>
                  <select className="sf-input sf-select" value={schedule.patient} onChange={(e)=>setSchedule((p)=>({...p,patient:e.target.value}))}>
                    <option value="">Select patient</option>
                    {surgPts.map((p)=><option key={p.patient_id} value={p.name}>{p.name} — {p.patient_id}</option>)}
                  </select>
                </div>
                <div>
                  <label className="sf-label">Surgery</label>
                  <input className="sf-input" value={schedule.surgery} onChange={(e)=>setSchedule((p)=>({...p,surgery:e.target.value}))} placeholder="e.g. Knee Replacement" />
                </div>
                <div>
                  <label className="sf-label">Doctor</label>
                  <input className="sf-input" value={schedule.doctor} onChange={(e)=>setSchedule((p)=>({...p,doctor:e.target.value}))} placeholder="e.g. Dr. Mehta" />
                </div>
                <div>
                  <label className="sf-label">Operating Theatre</label>
                  <select className="sf-input sf-select" value={schedule.theatre} onChange={(e)=>setSchedule((p)=>({...p,theatre:e.target.value}))}>
                    <option value="">Select OT</option>
                    {theatres.map((t)=><option key={t.ot_id} value={t.ot_id} disabled={t.status!=="Available"}>{t.ot_id} — {t.status}</option>)}
                  </select>
                </div>
                <div>
                  <label className="sf-label">Start Time</label>
                  <input type="time" className="sf-input" value={schedule.startTime} onChange={(e)=>setSchedule((p)=>({...p,startTime:e.target.value}))} />
                </div>
                <div>
                  <label className="sf-label">End Time</label>
                  <input type="time" className="sf-input" value={schedule.endTime} onChange={(e)=>setSchedule((p)=>({...p,endTime:e.target.value}))} />
                </div>
              </div>
              <div style={{ display:"flex",justifyContent:"flex-end",gap:8,marginTop:16 }}>
                <button type="button" className="sf-btn sf-btn-ghost" onClick={() => setShowSchedule(false)}>Cancel</button>
                <button type="submit" className="sf-btn sf-btn-primary" disabled={saving}>{saving?"Scheduling…":"Schedule Surgery"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
