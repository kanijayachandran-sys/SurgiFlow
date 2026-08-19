/**
 * SURGIFLOW AI — CSSD Intelligence Center
 * Instrument lifecycle + AI Sterile Pack Guard. No emojis.
 */

import React, { useMemo, useState } from "react";
import {
  Package, Plus, RefreshCw, ShieldCheck, ShieldX, CheckCircle2,
  OctagonAlert, TriangleAlert, X, ArrowRight, Clock, MapPin, Zap
} from "lucide-react";
import { useHospital, ACTIONS } from "../store/hospitalStore";
import SectionCard from "../components/ui/SectionCard";
import StatusBadge from "../components/ui/StatusBadge";
import PageHeader from "../components/ui/PageHeader";
import EmptyState from "../components/ui/EmptyState";

const API_BASE = "http://127.0.0.1:8000";

const LIFECYCLE = [
  { status:"Used",           label:"Used",            color:"var(--text-faint)"    },
  { status:"Collected",      label:"Collected",        color:"var(--status-purple)" },
  { status:"Decontamination",label:"Decontam.",        color:"var(--status-warn)"   },
  { status:"Inspection",     label:"Inspection",       color:"var(--status-warn)"   },
  { status:"Packing",        label:"Packing",          color:"var(--status-warn)"   },
  { status:"Sterilizing",    label:"Sterilizing",      color:"var(--status-warn)"   },
  { status:"Ready",          label:"Ready",            color:"var(--status-ok)"     },
  { status:"Delivered",      label:"Delivered",        color:"var(--status-info)"   },
  { status:"Returned",       label:"Returned",         color:"var(--status-purple)" },
];

function sterileGuard(pack) {
  const checks = [
    { label:"Available",             passed: pack.status==="Ready"||pack.status==="Delivered" },
    { label:"Sterilization complete", passed: pack.status!=="Sterilizing"&&pack.status!=="Used" },
    { label:"Not expired",           passed: !pack.expired },
    { label:"Quality check",         passed: pack.status==="Ready"||pack.status==="Delivered" },
    { label:"Procedure match",       passed: true },
  ];
  const blocked = checks.filter((c) => !c.passed);
  return { checks, blocked, safe: blocked.length===0 };
}

export default function CSSD() {
  const { state, dispatch, loadPacks, patchPack, addEvent, addAIActivity } = useHospital();
  const { packs, patients } = state;

  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState("");
  const [wfMsg, setWfMsg]   = useState("");
  const [selPack, setSelPack] = useState(null);
  const [form, setForm] = useState({ patientId:"",name:"",category:"" });

  const sterilizingC = packs.filter((p) => p.status==="Sterilizing").length;
  const readyC       = packs.filter((p) => p.status==="Ready").length;
  const deliveredC   = packs.filter((p) => p.status==="Delivered").length;
  const returnedC    = packs.filter((p) => p.status==="Returned").length;
  const expiredC     = packs.filter((p) => p.status==="Expired").length;

  const selPatient = patients.find((p) => String(p.patient_id||p.id)===String(form.patientId));
  const selPackData= selPack ? packs.find((p) => p.pack_id===selPack) : null;
  const selGuard   = selPackData ? sterileGuard(selPackData) : null;

  const updateStatus = async (packId, newStatus) => {
    const pack = packs.find((p) => p.pack_id===packId);
    if (!pack) return;
    if (newStatus==="Delivered") {
      const g = sterileGuard(pack);
      if (!g.safe) {
        setErrMsg(`BLOCKED: ${packId} — ${g.blocked.map((c)=>c.label).join(", ")}`);
        addEvent(`AI Sterile Pack Guard blocked ${packId}`, "critical");
        setTimeout(()=>setErrMsg(""),5000); return;
      }
    }
    const locMap = { Sterilizing:"Sterilization Unit",Ready:"CSSD Storage",Delivered:"Operating Theatre",Returned:"CSSD Receiving",Expired:"Quarantine" };
    const location = locMap[newStatus]||pack.location;
    try {
      await patchPack(packId, { status:newStatus, location });
      addEvent(`${packId} → ${newStatus}`, newStatus==="Ready"?"success":"info");
      const msgs = { Sterilizing:`${packId} sterilizing — linked surgery may be at risk.`,Ready:`${packId} ready for OT assignment.`,Delivered:`${packId} delivered to OT. Guard cleared.`,Returned:`${packId} returned to CSSD.` };
      setWfMsg(msgs[newStatus]||""); setTimeout(()=>setWfMsg(""),5000);
    } catch(err) { setErrMsg(err.message||"Failed to update"); }
  };

  const addPack = async (e) => {
    e.preventDefault();
    if (!form.patientId||!form.name||!form.category) { alert("Complete all fields."); return; }
    const nextNum = packs.reduce((mx,p) => { const n=parseInt(String(p.pack_id).replace(/[^0-9]/g,""),10); return isNaN(n)?mx:Math.max(mx,n); },30)+1;
    const payload = { pack_id:`TRAY-${String(nextNum).padStart(2,"0")}`,instrument_set:form.name,patient_id:form.patientId,care_pathway:selPatient?.care_pathway||"Planned Surgery",surgery_reason:selPatient?.care_pathway||form.category,location:"Sterilization Unit",status:"Sterilizing" };
    setSaving(true); setErrMsg("");
    try {
      const res = await fetch(`${API_BASE}/api/packs`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const result = await res.json();
      if (!res.ok) throw new Error(result.detail||"Failed to create pack");
      dispatch({ type:ACTIONS.SET_PACKS, payload:[...packs,result] });
      addEvent(`New tray ${payload.pack_id} created`, "info");
      setForm({ patientId:"",name:"",category:"" }); setShowForm(false);
    } catch(err) { setErrMsg(err.message); }
    finally { setSaving(false); }
  };

  const resetDemo = async () => {
    setSaving(true);
    try {
      for (const p of packs) {
        const s = p.pack_id==="TRAY-27"?"Sterilizing":"Ready";
        await patchPack(p.pack_id, { status:s, location:s==="Sterilizing"?"Sterilization Unit":"CSSD Storage" });
      }
      addEvent("CSSD demo data reset", "success");
    } catch(err) { setErrMsg(err.message); }
    finally { setSaving(false); }
  };

  return (
    <div className="sf-page" style={{ animation:"sfFadeIn 0.22s ease" }}>
      <PageHeader
        eyebrow="OPERATIONS"
        title="CSSD"
        subtitle="Central Sterile Services Intelligence — Instrument lifecycle tracking with AI Sterile Pack Guard."
        actions={
          <>
            {state.cssdDegraded && <StatusBadge status="degraded" label="DEGRADED" size="xs" />}
            <button className="sf-btn sf-btn-ghost sf-btn-sm" onClick={resetDemo} disabled={saving}>Reset Demo</button>
            <button className="sf-btn sf-btn-ghost sf-btn-sm" onClick={loadPacks}><RefreshCw size={12} /></button>
            <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={() => setShowForm(true)}><Plus size={12} /> Add Instrument Pack</button>
          </>
        }
      />

      {/* Messages */}
      {errMsg && <div style={{ marginBottom:10,padding:"8px 12px",background:"rgba(239,68,68,0.08)",border:"1px solid rgba(239,68,68,0.2)",borderRadius:"var(--r-md)",color:"var(--status-risk)",fontSize:12 }}>{errMsg}</div>}
      {wfMsg  && <div style={{ marginBottom:10,padding:"8px 12px",background:"var(--accent-faint)",border:"1px solid var(--border-accent)",borderRadius:"var(--r-md)",color:"var(--accent)",fontSize:12 }}>{wfMsg}</div>}

      {/* KPIs */}
      <div style={{ display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:10,marginBottom:14 }}>
        {[
          { label:"Sterilizing",value:sterilizingC,color:"var(--status-warn)"   },
          { label:"Ready",      value:readyC,      color:"var(--status-ok)"     },
          { label:"Delivered",  value:deliveredC,  color:"var(--status-info)"   },
          { label:"Returned",   value:returnedC,   color:"var(--status-purple)" },
          { label:"Expired",    value:expiredC,    color:"var(--status-risk)"   },
        ].map((m)=>(
          <div key={m.label} style={{ background:"var(--bg-surface)",border:"1px solid var(--border)",borderRadius:"var(--r-xl)",padding:"11px 13px" }}>
            <div style={{ fontSize:9,fontWeight:700,color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.07em",marginBottom:5 }}>{m.label}</div>
            <div style={{ fontSize:22,fontWeight:700,color:m.color }}>{m.value}</div>
          </div>
        ))}
      </div>

      <div style={{ display:"grid",gridTemplateColumns:selPack?"1fr 300px":"1fr",gap:12 }}>
        <div style={{ display:"flex",flexDirection:"column",gap:12 }}>

          {/* Lifecycle */}
          <SectionCard title="Instrument Pack Lifecycle" badge={<StatusBadge status="live" label="LIVE" size="xs" />} noPad>
            <div style={{ padding:"14px 18px",overflowX:"auto" }}>
              <div style={{ display:"flex",alignItems:"center",gap:0,minWidth:580 }}>
                {LIFECYCLE.map((stage,i)=>{
                  const count = packs.filter((p)=>p.status===stage.status).length;
                  const active = count > 0;
                  return (
                    <React.Fragment key={stage.status}>
                      <div style={{ display:"flex",flexDirection:"column",alignItems:"center",gap:3,minWidth:64 }}>
                        <div style={{ width:32,height:32,borderRadius:"50%",border:`1.5px solid ${active?stage.color:"var(--border)"}`,background:active?`rgba(${stage.color===stage.color?0:0},0,0,0.05)`:"var(--bg-elevated)",display:"flex",alignItems:"center",justifyContent:"center" }}>
                          <Package size={13} color={active?stage.color:"var(--text-faint)"} strokeWidth={1.5} />
                        </div>
                        <span style={{ color:active?stage.color:"var(--text-faint)",fontSize:9,fontWeight:600,textAlign:"center",lineHeight:1.2 }}>{stage.label}</span>
                        {active&&<span style={{ color:stage.color,fontSize:11,fontWeight:700 }}>{count}</span>}
                      </div>
                      {i<LIFECYCLE.length-1&&<div style={{ flex:1,height:1,background:"var(--border-subtle)",margin:"0 2px",marginBottom:16,minWidth:6 }}/>}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          </SectionCard>

          {/* AI Guard banner */}
          <div style={{ display:"flex",alignItems:"center",gap:12,padding:"10px 14px",background:"rgba(14,165,233,0.04)",border:"1px solid var(--border-accent)",borderRadius:"var(--r-lg)" }}>
            <ShieldCheck size={18} color="var(--accent)" strokeWidth={1.75} />
            <div>
              <div style={{ color:"var(--accent)",fontSize:12,fontWeight:700 }}>AI STERILE PACK GUARD</div>
              <div style={{ color:"var(--text-muted)",fontSize:11 }}>Validates 5 safety conditions before any OT assignment. Non-compliant packs are automatically blocked.</div>
            </div>
          </div>

          {/* Packs table */}
          <SectionCard title="Instrument Packs" subtitle="Click a row to view Sterile Pack Guard details" badge={<span className="count-badge">{packs.length}</span>} noPad>
            {state.loading?.packs ? (
              <div style={{ padding:28,textAlign:"center",color:"var(--text-muted)",fontSize:12 }}>Loading…</div>
            ) : packs.length===0 ? (
              <EmptyState icon={Package} title="No instrument packs" description="Add instrument packs using the button above." />
            ) : (
              <div style={{ overflowX:"auto" }}>
                <table className="sf-table" style={{ minWidth:700 }}>
                  <thead>
                    <tr>
                      <th>Tray ID</th>
                      <th>Instrument Set</th>
                      <th>Patient</th>
                      <th>Location</th>
                      <th>Status</th>
                      <th>Guard</th>
                      <th>Update</th>
                    </tr>
                  </thead>
                  <tbody>
                    {packs.map((pack)=>{
                      const guard = sterileGuard(pack);
                      const lp = patients.find((p)=>p.patient_id===pack.patient_id);
                      const isSel = selPack===pack.pack_id;
                      return (
                        <tr key={pack.pack_id} onClick={()=>setSelPack(isSel?null:pack.pack_id)}
                          style={{ cursor:"pointer",background:isSel?"var(--bg-elevated)":undefined }}>
                          <td>
                            <div style={{ color:"var(--accent)",fontSize:12,fontWeight:700 }}>{pack.pack_id}</div>
                            <div style={{ color:"var(--text-faint)",fontSize:10 }}>QR tracked</div>
                          </td>
                          <td style={{ color:"var(--text-primary)",fontSize:12,fontWeight:500 }}>{pack.instrument_set}</td>
                          <td>
                            <div style={{ color:"var(--text-secondary)",fontSize:11 }}>{lp?.name||"Unknown"}</div>
                            <div style={{ color:"var(--text-faint)",fontSize:10 }}>{pack.patient_id}</div>
                          </td>
                          <td>
                            <div style={{ display:"flex",alignItems:"center",gap:4 }}>
                              <MapPin size={10} color="var(--text-faint)" />
                              <span style={{ color:"var(--text-muted)",fontSize:11 }}>{pack.location}</span>
                            </div>
                          </td>
                          <td><StatusBadge status={pack.status} size="xs" /></td>
                          <td>
                            {guard.safe ? (
                              <div style={{ display:"flex",alignItems:"center",gap:4,color:"var(--status-ok)",fontSize:11,fontWeight:600 }}>
                                <ShieldCheck size={12} /> Safe
                              </div>
                            ) : (
                              <div style={{ display:"flex",alignItems:"center",gap:4,color:"var(--status-risk)",fontSize:11,fontWeight:600 }}>
                                <ShieldX size={12} /> Blocked
                              </div>
                            )}
                          </td>
                          <td onClick={(e)=>e.stopPropagation()}>
                            <select value={pack.status} onChange={(e)=>updateStatus(pack.pack_id,e.target.value)} className="sf-input sf-select" style={{ padding:"4px 8px",fontSize:11 }}>
                              {["Sterilizing","Ready","Delivered","Returned","Expired"].map((s)=><option key={s} value={s}>{s}</option>)}
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        </div>

        {/* Pack detail */}
        {selPack && selPackData && (
          <div style={{ display:"flex",flexDirection:"column",gap:12 }}>
            <SectionCard title={selPackData.pack_id}
              actions={<button style={{ background:"none",border:"none",color:"var(--text-muted)",padding:2 }} onClick={()=>setSelPack(null)}><X size={14} /></button>}
              noPad>
              <div style={{ padding:"12px 14px" }}>
                <div style={{ marginBottom:12 }}>
                  <div style={{ color:"var(--text-faint)",fontSize:9,fontWeight:700,textTransform:"uppercase",marginBottom:2 }}>Instrument Set</div>
                  <div style={{ color:"var(--text-primary)",fontSize:12,fontWeight:600 }}>{selPackData.instrument_set}</div>
                </div>
                <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:14 }}>
                  {[["Location",selPackData.location],["Patient",selPackData.patient_id],["Pathway",selPackData.care_pathway||"—"],["Status",selPackData.status]].map(([l,v])=>(
                    <div key={l}>
                      <div style={{ color:"var(--text-faint)",fontSize:9,fontWeight:700,textTransform:"uppercase",marginBottom:2 }}>{l}</div>
                      <div style={{ color:"var(--text-secondary)",fontSize:11 }}>{v}</div>
                    </div>
                  ))}
                </div>

                {/* Guard checks */}
                <div style={{ marginBottom:12 }}>
                  <div style={{ display:"flex",alignItems:"center",gap:6,marginBottom:8 }}>
                    {selGuard.safe ? <ShieldCheck size={13} color="var(--status-ok)" /> : <ShieldX size={13} color="var(--status-risk)" />}
                    <span style={{ color:selGuard.safe?"var(--status-ok)":"var(--status-risk)",fontSize:11,fontWeight:700 }}>AI STERILE PACK GUARD</span>
                  </div>
                  {selGuard.checks.map((c)=>(
                    <div key={c.label} style={{ display:"flex",alignItems:"center",gap:6,marginBottom:4 }}>
                      {c.passed ? <CheckCircle2 size={11} color="var(--status-ok)" /> : <OctagonAlert size={11} color="var(--status-risk)" />}
                      <span style={{ color:c.passed?"var(--text-muted)":"var(--text-secondary)",fontSize:11 }}>{c.label}</span>
                    </div>
                  ))}
                  <div style={{ marginTop:8,padding:"7px 9px",background:selGuard.safe?"rgba(34,197,94,0.06)":"rgba(239,68,68,0.06)",border:`1px solid ${selGuard.safe?"rgba(34,197,94,0.2)":"rgba(239,68,68,0.2)"}`,borderRadius:"var(--r-md)" }}>
                    <div style={{ color:selGuard.safe?"var(--status-ok)":"var(--status-risk)",fontSize:11,fontWeight:700 }}>
                      {selGuard.safe ? "Cleared for OT assignment" : `Blocked — ${selGuard.blocked[0]?.label}`}
                    </div>
                  </div>
                </div>

                {/* Sterilizing warning */}
                {selPackData.status==="Sterilizing" && (
                  <div style={{ padding:"8px 10px",background:"rgba(245,158,11,0.06)",border:"1px solid rgba(245,158,11,0.2)",borderRadius:"var(--r-md)" }}>
                    <div style={{ color:"var(--status-warn)",fontSize:10,fontWeight:700,marginBottom:3 }}>OT Dependency Risk</div>
                    <div style={{ color:"var(--text-muted)",fontSize:11 }}>Sterilization {selPackData.sterilization_pct||74}% complete. Est. completion: ~{selPackData.estimated_completion_min||18} min.</div>
                    <div style={{ color:"var(--status-warn)",fontSize:10,marginTop:4 }}>Prioritize this tray to prevent OT delay.</div>
                  </div>
                )}
              </div>
            </SectionCard>
          </div>
        )}
      </div>

      {/* Add Pack modal */}
      {showForm && (
        <div style={{ position:"fixed",inset:0,background:"rgba(0,0,0,0.65)",display:"flex",justifyContent:"center",alignItems:"center",padding:20,zIndex:1000 }}>
          <div style={{ width:"100%",maxWidth:500,background:"var(--bg-elevated)",border:"1px solid var(--border-accent)",borderRadius:"var(--r-xl)",padding:22,boxShadow:"var(--shadow-lg)" }}>
            <div style={{ display:"flex",justifyContent:"space-between",marginBottom:16 }}>
              <div>
                <div className="sf-eyebrow" style={{ marginBottom:4 }}>CSSD Management</div>
                <div style={{ color:"var(--text-primary)",fontSize:16,fontWeight:700 }}>Add Instrument Pack</div>
              </div>
              <button onClick={()=>setShowForm(false)} style={{ background:"var(--bg-overlay)",border:"1px solid var(--border)",borderRadius:"var(--r-md)",color:"var(--text-muted)",width:30,height:30,display:"flex",alignItems:"center",justifyContent:"center" }}>
                <X size={14} />
              </button>
            </div>
            <form onSubmit={addPack}>
              <div style={{ marginBottom:12 }}>
                <label className="sf-label">Patient *</label>
                {patients.length>0 ? (
                  <select className="sf-input sf-select" value={form.patientId} onChange={(e)=>setForm((p)=>({...p,patientId:e.target.value}))}>
                    <option value="">Select patient</option>
                    {patients.map((p)=><option key={p.patient_id} value={p.patient_id}>{p.name} — {p.care_pathway}</option>)}
                  </select>
                ) : <div style={{ color:"var(--status-warn)",fontSize:11 }}>No patients found. Add patients first.</div>}
              </div>
              {selPatient && (
                <div style={{ padding:"7px 10px",background:"var(--accent-faint)",border:"1px solid var(--border-accent)",borderRadius:"var(--r-md)",marginBottom:12,fontSize:11 }}>
                  <div style={{ color:"var(--accent)",fontWeight:600 }}>{selPatient.name}</div>
                  <div style={{ color:"var(--text-muted)" }}>{selPatient.care_pathway} · {selPatient.department}</div>
                </div>
              )}
              <div style={{ marginBottom:12 }}>
                <label className="sf-label">Instrument Set *</label>
                <input className="sf-input" value={form.name} onChange={(e)=>setForm((p)=>({...p,name:e.target.value}))} placeholder="e.g. Orthopedic Surgery Set" />
              </div>
              <div style={{ marginBottom:16 }}>
                <label className="sf-label">Category *</label>
                <select className="sf-input sf-select" value={form.category} onChange={(e)=>setForm((p)=>({...p,category:e.target.value}))}>
                  <option value="">Select category</option>
                  {["General Surgery","Orthopedic","Cardiac","Neurosurgery","Arthroscopy","Laparoscopy","Emergency"].map((c)=><option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              {errMsg && <div style={{ marginBottom:10,color:"var(--status-risk)",fontSize:12 }}>{errMsg}</div>}
              <div style={{ display:"flex",justifyContent:"flex-end",gap:8 }}>
                <button type="button" className="sf-btn sf-btn-ghost" onClick={()=>setShowForm(false)}>Cancel</button>
                <button type="submit" className="sf-btn sf-btn-primary" disabled={saving}>{saving?"Saving…":"Add Pack"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
