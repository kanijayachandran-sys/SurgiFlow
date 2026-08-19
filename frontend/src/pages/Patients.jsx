/**
 * SURGIFLOW AI — Patient Flow Intelligence
 * Professional patient operations registry. No emojis.
 */

import React, { useMemo, useState } from "react";
import {
  Users, Plus, RefreshCw, Search, CheckCircle2, OctagonAlert,
  TriangleAlert, Stethoscope, Microscope, FileCheck2, Activity,
  Clock, ChevronDown, ChevronRight, Package, X
} from "lucide-react";
import { useHospital, ACTIONS } from "../store/hospitalStore";
import { evaluateWorkflow } from "../utils/workflowEngine";
import { calcPatientReadiness, buildDependencyChain } from "../utils/readinessEngine";
import SectionCard from "../components/ui/SectionCard";
import StatusBadge from "../components/ui/StatusBadge";
import ReadinessScore from "../components/ui/ReadinessScore";
import PageHeader from "../components/ui/PageHeader";
import EmptyState from "../components/ui/EmptyState";

const API_BASE = "http://127.0.0.1:8000";

const PATHWAY_META = {
  "General Consultation": { Icon: Stethoscope, color: "var(--status-info)"   },
  "Emergency":            { Icon: TriangleAlert,color: "var(--status-risk)"   },
  "Inpatient Admission":  { Icon: Users,        color: "var(--status-ok)"     },
  "Diagnostic Tests":     { Icon: Microscope,   color: "var(--status-purple)" },
  "Treatment / Medication":{ Icon: Activity,    color: "var(--status-warn)"   },
  "Ward / ICU":           { Icon: Clock,        color: "var(--accent)"        },
  "Outpatient Visit":     { Icon: CheckCircle2, color: "var(--status-ok)"     },
  "Planned Surgery":      { Icon: FileCheck2,   color: "var(--status-risk)"   },
};

function getStatus(p) {
  if (p.care_pathway === "Planned Surgery" && p.workflow) return evaluateWorkflow(p.workflow).status;
  if (!p.documents) return "Blocked";
  if (!p.consent || !p.tests) return "At Risk";
  return "Ready";
}

function getStage(p) {
  if (p.current_stage) return p.current_stage;
  switch (p.care_pathway) {
    case "Emergency": return "Emergency";
    case "Inpatient Admission": return "Admission";
    case "Diagnostic Tests": return "Diagnostics";
    case "Treatment / Medication": return "Treatment";
    case "Ward / ICU": return "Ward / ICU";
    case "Outpatient Visit": return "OP Visit";
    case "Planned Surgery": return "Pre-Op";
    default: return "Consultation";
  }
}

export default function Patients() {
  const { state, dispatch, loadPatients } = useHospital();
  const { patients, packs } = state;

  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState("");
  const [selectedPt, setSelectedPt] = useState(null);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState({ name:"",age:"",gender:"",phone:"",patientType:"",department:"",reason:"",carePathway:"",surgery:"" });

  const filtered = useMemo(() => {
    if (!query.trim()) return patients;
    const q = query.toLowerCase();
    return patients.filter((p) =>
      (p.patient_id||"").toLowerCase().includes(q) ||
      (p.name||"").toLowerCase().includes(q) ||
      (p.department||"").toLowerCase().includes(q) ||
      (p.care_pathway||"").toLowerCase().includes(q)
    );
  }, [patients, query]);

  const readyC   = patients.filter((p) => getStatus(p) === "Ready").length;
  const riskC    = patients.filter((p) => getStatus(p) === "At Risk").length;
  const blockedC = patients.filter((p) => getStatus(p) === "Blocked").length;

  const handleChange = (e) => { const { name, value } = e.target; setForm((p) => ({ ...p, [name]: value })); };

  const addPatient = async (e) => {
    e.preventDefault();
    if (!form.name||!form.age||!form.gender||!form.patientType||!form.department||!form.reason||!form.carePathway) {
      alert("Please fill all required fields."); return;
    }
    if (form.carePathway==="Planned Surgery"&&!form.surgery) { alert("Please select the planned surgery."); return; }
    const nextNum = patients.reduce((mx,p) => { const n=parseInt(String(p.patient_id||"P000").replace(/[^0-9]/g,""),10); return isNaN(n)?mx:Math.max(mx,n); },100)+1;
    const pid = `P${String(nextNum).padStart(3,"0")}`;
    const payload = { patient_id:pid,name:form.name.trim(),age:Number(form.age),gender:form.gender,patient_type:form.patientType,department:form.department,care_pathway:form.carePathway,documents:true,consent:true,tests:true,current_stage:getStage({care_pathway:form.carePathway}),status:"Ready" };
    setSaving(true); setApiError("");
    try {
      const res = await fetch(`${API_BASE}/api/patients`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const result = await res.json();
      if (!res.ok) throw new Error(result.detail||"Unable to create patient");
      dispatch({ type: ACTIONS.ADD_PATIENT, payload: result });
      setForm({ name:"",age:"",gender:"",phone:"",patientType:"",department:"",reason:"",carePathway:"",surgery:"" });
      setShowForm(false);
    } catch(err) { setApiError(err.message||"Unable to save patient."); }
    finally { setSaving(false); }
  };

  const selRd    = selectedPt ? calcPatientReadiness(selectedPt, packs) : null;
  const selChain = selectedPt ? buildDependencyChain("patient", selectedPt.patient_id, state) : [];

  return (
    <div className="sf-page" style={{ animation: "sfFadeIn 0.22s ease" }}>
      <PageHeader
        eyebrow="OPERATIONS"
        title="Patients"
        subtitle="Manage patients across the complete hospital care journey."
        actions={
          <>
            <button className="sf-btn sf-btn-ghost sf-btn-sm" onClick={loadPatients}><RefreshCw size={12} /> Refresh</button>
            <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={() => setShowForm(true)}><Plus size={12} /> Add Patient</button>
          </>
        }
      />

      {apiError && (
        <div style={{ marginBottom: 12, padding: "8px 12px", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: "var(--r-md)", color: "var(--status-risk)", fontSize: 12 }}>
          {apiError}
        </div>
      )}

      {/* KPIs */}
      <div className="sf-grid-4" style={{ marginBottom: 14 }}>
        {[
          { label:"Total",   value:patients.length, severity:"info", Icon:Users },
          { label:"Ready",   value:readyC,  severity:"ok",   Icon:CheckCircle2 },
          { label:"At Risk", value:riskC,   severity:riskC>0?"warn":"ok",   Icon:TriangleAlert },
          { label:"Blocked", value:blockedC,severity:blockedC>0?"risk":"ok", Icon:OctagonAlert },
        ].map((m) => (
          <div key={m.label} style={{ background:"var(--bg-surface)",border:"1px solid var(--border)",borderRadius:"var(--r-xl)",padding:"13px 15px" }}>
            <div style={{ display:"flex",alignItems:"center",gap:5,marginBottom:7 }}>
              <m.Icon size={12} color="var(--text-faint)" strokeWidth={1.75} />
              <span style={{ fontSize:10,fontWeight:600,color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.07em" }}>{m.label}</span>
            </div>
            <div style={{ fontSize:26,fontWeight:700,color:m.severity==="ok"?"var(--text-primary)":m.severity==="warn"?"var(--status-warn)":m.severity==="risk"?"var(--status-risk)":"var(--status-info)" }}>
              {m.value}
            </div>
          </div>
        ))}
      </div>

      <div style={{ display:"grid",gridTemplateColumns:selectedPt?"1fr 320px":"1fr",gap:12 }}>
        <div style={{ display:"flex",flexDirection:"column",gap:12 }}>

          {/* Search */}
          <div style={{ position:"relative" }}>
            <Search size={13} color="var(--text-faint)" style={{ position:"absolute",left:11,top:"50%",transform:"translateY(-50%)",pointerEvents:"none" }} />
            <input
              className="sf-input"
              placeholder="Search by name, ID, department, pathway…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ paddingLeft: 32 }}
            />
          </div>

          {/* Patient Table */}
          <SectionCard
            title="Patient Care Overview"
            subtitle="Readiness scores, stages, and dependencies"
            badge={<span className="count-badge">{filtered.length}</span>}
            noPad
          >
            {state.loading?.patients ? (
              <div style={{ padding: 28, textAlign:"center",color:"var(--text-muted)",fontSize:12 }}>Loading patients…</div>
            ) : filtered.length === 0 ? (
              <EmptyState icon={Users} title={query ? "No matching patients" : "No patients"} description={query ? "Try a different search term." : "Click Add Patient to register a new patient."} />
            ) : (
              <div style={{ overflowX:"auto" }}>
                <table className="sf-table" style={{ minWidth:700 }}>
                  <thead>
                    <tr>
                      <th>Patient</th>
                      <th>Pathway</th>
                      <th>Stage</th>
                      <th>Readiness</th>
                      <th>CSSD Dep.</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((p) => {
                      const pw = PATHWAY_META[p.care_pathway||p.carePathway||""];
                      const rd = calcPatientReadiness(p, packs);
                      const barC = rd.score>=80?"var(--status-ok)":rd.score>=60?"var(--status-warn)":"var(--status-risk)";
                      const lp = packs.find((pk) => pk.patient_id===(p.patient_id||p.id));
                      const isSel = selectedPt?.patient_id===p.patient_id;
                      return (
                        <tr key={p.patient_id||p.id} onClick={() => setSelectedPt(isSel?null:p)}
                          style={{ cursor:"pointer",background:isSel?"var(--bg-elevated)":undefined }}>
                          <td>
                            <div style={{ color:"var(--text-primary)",fontSize:12,fontWeight:600 }}>{p.name}</div>
                            <div style={{ color:"var(--text-faint)",fontSize:10 }}>{p.patient_id} · {p.age}y · {p.gender}</div>
                            <div style={{ color:"var(--text-faint)",fontSize:10 }}>{p.department}</div>
                          </td>
                          <td>
                            {pw ? (
                              <div style={{ display:"flex",alignItems:"center",gap:5 }}>
                                <pw.Icon size={11} color={pw.color} strokeWidth={1.75} />
                                <span style={{ color:pw.color,fontSize:10,fontWeight:500 }}>{p.care_pathway}</span>
                              </div>
                            ) : <span style={{ color:"var(--text-muted)",fontSize:11 }}>{p.care_pathway||"—"}</span>}
                          </td>
                          <td style={{ color:"var(--text-secondary)",fontSize:11 }}>{getStage(p)}</td>
                          <td>
                            <div style={{ display:"flex",alignItems:"center",gap:6 }}>
                              <div style={{ width:44,height:3,background:"var(--bg-overlay)",borderRadius:2,overflow:"hidden" }}>
                                <div style={{ height:"100%",width:`${rd.score}%`,background:barC,borderRadius:2 }} />
                              </div>
                              <span style={{ color:"var(--text-muted)",fontSize:10,fontWeight:600 }}>{rd.score}%</span>
                            </div>
                          </td>
                          <td>
                            {lp ? (
                              <span style={{ fontSize:10,padding:"2px 7px",borderRadius:3,background:lp.status==="Ready"?"rgba(34,197,94,0.1)":"rgba(245,158,11,0.1)",color:lp.status==="Ready"?"var(--status-ok)":"var(--status-warn)",border:`1px solid ${lp.status==="Ready"?"rgba(34,197,94,0.2)":"rgba(245,158,11,0.2)"}` }}>
                                {lp.pack_id}
                              </span>
                            ) : <span style={{ color:"var(--text-faint)",fontSize:11 }}>—</span>}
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

          {/* Pathway overview */}
          <SectionCard title="Care Pathways" noPad>
            <div style={{ display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:0 }}>
              {Object.entries(PATHWAY_META).map(([name,meta],i) => {
                const count = patients.filter((p)=>(p.care_pathway||p.carePathway)===name).length;
                return (
                  <div key={name} style={{ padding:"10px 12px",borderRight:(i+1)%4!==0?"1px solid var(--border-subtle)":"none",borderBottom:i<4?"1px solid var(--border-subtle)":"none" }}>
                    <div style={{ display:"flex",alignItems:"center",gap:5,marginBottom:4 }}>
                      <meta.Icon size={11} color={meta.color} strokeWidth={1.75} />
                      <span style={{ color:meta.color,fontSize:9,fontWeight:600 }}>{name}</span>
                    </div>
                    <div style={{ color:"var(--text-primary)",fontSize:18,fontWeight:700 }}>{count}</div>
                  </div>
                );
              })}
            </div>
          </SectionCard>
        </div>

        {/* Patient detail */}
        {selectedPt && (
          <div style={{ display:"flex",flexDirection:"column",gap:12 }}>
            <SectionCard
              title="Patient Detail"
              actions={<button style={{ background:"none",border:"none",color:"var(--text-muted)",padding:2 }} onClick={() => setSelectedPt(null)}><X size={14} /></button>}
              noPad
            >
              <div style={{ padding:"12px 14px" }}>
                <div style={{ color:"var(--text-primary)",fontSize:13,fontWeight:600,marginBottom:1 }}>{selectedPt.name}</div>
                <div style={{ color:"var(--text-faint)",fontSize:10,marginBottom:12 }}>{selectedPt.patient_id}</div>
                <ReadinessScore score={selRd?.score||0} items={selRd?.items||[]} label="Patient Readiness" />
                <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginTop:12,marginBottom:12 }}>
                  {[["Department",selectedPt.department],["Pathway",selectedPt.care_pathway],["Stage",getStage(selectedPt)],["Age / Gender",`${selectedPt.age} · ${selectedPt.gender}`]].map(([l,v])=>(
                    <div key={l}>
                      <div style={{ color:"var(--text-faint)",fontSize:9,fontWeight:600,textTransform:"uppercase",marginBottom:2 }}>{l}</div>
                      <div style={{ color:"var(--text-secondary)",fontSize:11 }}>{v||"—"}</div>
                    </div>
                  ))}
                </div>
                <div style={{ marginBottom:10 }}>
                  {[["Documents",selectedPt.documents],["Consent",selectedPt.consent],["Diagnostics",selectedPt.tests]].map(([label,done])=>(
                    <div key={label} style={{ display:"flex",alignItems:"center",gap:7,marginBottom:5 }}>
                      {done ? <CheckCircle2 size={12} color="var(--status-ok)" /> : <OctagonAlert size={12} color="var(--status-risk)" />}
                      <span style={{ color:done?"var(--text-muted)":"var(--text-secondary)",fontSize:11 }}>{label}</span>
                    </div>
                  ))}
                </div>
                {/* CSSD dep */}
                {(() => {
                  const pack = packs.find((p) => p.patient_id===selectedPt.patient_id);
                  return pack ? (
                    <div style={{ padding:"8px 10px",background:"var(--bg-elevated)",border:"1px solid var(--border)",borderRadius:"var(--r-md)",marginBottom:10 }}>
                      <div style={{ color:"var(--text-muted)",fontSize:9,fontWeight:700,marginBottom:3,textTransform:"uppercase",display:"flex",alignItems:"center",gap:5 }}>
                        <Package size={9} /> CSSD Dependency
                      </div>
                      <div style={{ color:"var(--text-primary)",fontSize:11,fontWeight:600 }}>{pack.pack_id} — {pack.instrument_set}</div>
                      <StatusBadge status={pack.status} size="xs" style={{ marginTop:4 }} />
                    </div>
                  ) : null;
                })()}
                {selChain.length > 0 && (
                  <div>
                    <div style={{ color:"var(--text-muted)",fontSize:9,fontWeight:700,textTransform:"uppercase",marginBottom:7 }}>Dependency Chain</div>
                    {selChain.map((link,i)=>(
                      <div key={i} style={{ marginBottom:8,paddingLeft:10,borderLeft:"2px solid var(--border)" }}>
                        <div style={{ color:"var(--text-primary)",fontSize:11,fontWeight:600 }}>{link.what}</div>
                        <div style={{ color:"var(--text-muted)",fontSize:10,marginTop:1 }}>{link.why}</div>
                        <div style={{ color:"var(--status-ok)",fontSize:10,marginTop:1 }}>{link.action}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </SectionCard>
          </div>
        )}
      </div>

      {/* ADD PATIENT MODAL */}
      {showForm && (
        <div style={{ position:"fixed",inset:0,background:"rgba(0,0,0,0.65)",display:"flex",justifyContent:"center",alignItems:"center",padding:20,zIndex:1000 }}>
          <div style={{ width:"100%",maxWidth:680,maxHeight:"90vh",overflowY:"auto",background:"var(--bg-elevated)",border:"1px solid var(--border-accent)",borderRadius:"var(--r-xl)",padding:22,boxShadow:"var(--shadow-lg)" }}>
            <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18 }}>
              <div>
                <div className="sf-eyebrow" style={{ marginBottom:4 }}>Patient Registration</div>
                <div style={{ color:"var(--text-primary)",fontSize:16,fontWeight:700 }}>Add New Patient</div>
              </div>
              <button onClick={() => setShowForm(false)} style={{ background:"var(--bg-overlay)",border:"1px solid var(--border)",borderRadius:"var(--r-md)",color:"var(--text-muted)",width:30,height:30,display:"flex",alignItems:"center",justifyContent:"center" }}>
                <X size={14} />
              </button>
            </div>
            <form onSubmit={addPatient}>
              <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12 }}>
                {[{label:"Patient Name *",name:"name",type:"text",placeholder:"Enter patient name"},{label:"Age *",name:"age",type:"number",placeholder:"Age",min:1,max:120}].map((field)=>(
                  <div key={field.name}>
                    <label className="sf-label">{field.label}</label>
                    <input {...field} className="sf-input" value={form[field.name]} onChange={handleChange} />
                  </div>
                ))}
                {[{label:"Gender *",name:"gender",opts:["","Male","Female","Other"]},{label:"Patient Type *",name:"patientType",opts:["","Outpatient Visit","Inpatient Admission","Emergency"]}].map((field)=>(
                  <div key={field.name}>
                    <label className="sf-label">{field.label}</label>
                    <select name={field.name} className="sf-input sf-select" value={form[field.name]} onChange={handleChange}>
                      {field.opts.map((o)=><option key={o} value={o}>{o||"Select…"}</option>)}
                    </select>
                  </div>
                ))}
                <div>
                  <label className="sf-label">Department *</label>
                  <select name="department" className="sf-input sf-select" value={form.department} onChange={handleChange}>
                    <option value="">Select department</option>
                    {["General Medicine","Emergency Medicine","Cardiology","Orthopedics","Neurology","Radiology","ICU","General Surgery"].map((d)=><option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="sf-label">Contact Number</label>
                  <input name="phone" type="tel" className="sf-input" value={form.phone} onChange={handleChange} placeholder="Phone number" />
                </div>
                <div style={{ gridColumn:"1/-1" }}>
                  <label className="sf-label">Reason for Visit *</label>
                  <textarea name="reason" className="sf-input" value={form.reason} onChange={handleChange} placeholder="Reason for visit / admission" style={{ resize:"vertical",minHeight:60 }} rows={2} />
                </div>
                <div style={{ gridColumn:"1/-1" }}>
                  <label className="sf-label">Care Pathway *</label>
                  <select name="carePathway" className="sf-input sf-select" value={form.carePathway} onChange={handleChange}>
                    <option value="">Select care pathway</option>
                    {Object.keys(PATHWAY_META).map((pw)=><option key={pw} value={pw}>{pw}</option>)}
                  </select>
                </div>
                {form.carePathway==="Planned Surgery" && (
                  <div style={{ gridColumn:"1/-1" }}>
                    <label className="sf-label">Planned Surgery *</label>
                    <select name="surgery" className="sf-input sf-select" value={form.surgery} onChange={handleChange}>
                      <option value="">Select surgery</option>
                      {["Knee Replacement","Hip Replacement","Arthroscopy","Laparoscopy","General Surgery","CABG","Cataract Surgery"].map((s)=><option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                )}
              </div>
              {apiError && <div style={{ marginBottom:12,color:"var(--status-risk)",fontSize:12 }}>{apiError}</div>}
              <div style={{ display:"flex",justifyContent:"flex-end",gap:8 }}>
                <button type="button" className="sf-btn sf-btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="sf-btn sf-btn-primary" disabled={saving}>{saving?"Saving…":"Add Patient"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
