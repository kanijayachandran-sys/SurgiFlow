/**
 * SURGIFLOW AI — What-If Hospital Simulator
 * No emojis. Lucide icons.
 */

import React, { useState } from "react";
import { FlaskConical, Play, RotateCcw, CheckCircle2, Hospital, Package, Users } from "lucide-react";
import { useHospital, ACTIONS } from "../store/hospitalStore";
import { runSimulation } from "../utils/readinessEngine";
import SectionCard from "../components/ui/SectionCard";
import PageHeader from "../components/ui/PageHeader";
import StatusBadge from "../components/ui/StatusBadge";

const SCENARIOS = [
  { type:"ot_unavailable",           label:"OT Unavailable",      Icon:Hospital, description:"Simulate an operating theatre becoming unavailable",      params:[{key:"otId",label:"OT ID",default:"OT-2"},{key:"durationHours",label:"Duration (hours)",default:2,type:"number"}] },
  { type:"cssd_sterilizer_unavailable",label:"CSSD Sterilizer Down",Icon:Package, description:"Simulate CSSD sterilizer going offline",                  params:[] },
  { type:"emergency_surge",           label:"Emergency Surge",     Icon:Users,    description:"Simulate a surge of emergency patient admissions",         params:[] },
];

export default function Simulation() {
  const { state, dispatch, addEvent, addAIActivity } = useHospital();
  const [selected, setSelected] = useState(null);
  const [params, setParams]     = useState({});
  const [result, setResult]     = useState(null);
  const [running, setRunning]   = useState(false);
  const [applied, setApplied]   = useState(false);

  const runSim = () => {
    if (!selected) return;
    setRunning(true); setApplied(false);
    setTimeout(()=>{
      const r = runSimulation({ type:selected.type, ...params }, state);
      setResult(r); setRunning(false);
      addEvent(`Simulation run: ${selected.label}`, "info");
      addAIActivity(`What-if simulation complete — ${selected.label}`, "info");
    }, 800);
  };

  const applyOptimized = () => {
    if (!result) return;
    if (result.recommendations?.length>0) {
      dispatch({ type:ACTIONS.ADD_AI_ACTIVITY, payload:{ text:`Applied optimized plan: ${result.recommendations[0]}`,type:"success" } });
      dispatch({ type:ACTIONS.ADD_EVENT,       payload:{ text:`Optimized schedule applied — delay ${result.simulated.expectedDelayMin}→${result.optimized.expectedDelayMin} min`,type:"success" } });
    }
    setApplied(true);
  };

  const COLS = result ? [
    { label:"Current",   data:result.current,   color:"var(--status-ok)"   },
    { label:"Simulated", data:result.simulated,  color:"var(--status-risk)"  },
    { label:"Optimized", data:result.optimized,  color:"var(--accent)"       },
  ] : [];

  return (
    <div className="sf-page" style={{ animation:"sfFadeIn 0.22s ease" }}>
      <PageHeader
        eyebrow="INTELLIGENCE"
        title="Simulation"
        subtitle="Model disruptions and evaluate AI-optimized responses before acting."
        actions={<div className="sf-demo-banner"><FlaskConical size={10} /> DEMO INTELLIGENCE</div>}
      />

      <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:14 }}>

        {/* Scenario selection */}
        <div style={{ display:"flex",flexDirection:"column",gap:12 }}>
          <SectionCard title="Select Scenario">
            {SCENARIOS.map((sc)=>(
              <div key={sc.type}
                onClick={()=>{ setSelected(sc); setParams(Object.fromEntries((sc.params||[]).map((p)=>[p.key,p.default]))); setResult(null); setApplied(false); }}
                style={{
                  display:"flex",gap:10,alignItems:"center",padding:"10px 12px",borderRadius:"var(--r-md)",cursor:"pointer",marginBottom:6,
                  background:selected?.type===sc.type?"var(--bg-elevated)":"var(--bg-surface)",
                  border:`1px solid ${selected?.type===sc.type?"var(--border-accent)":"var(--border)"}`,
                  transition:"all 120ms",
                }}>
                <div style={{ width:32,height:32,borderRadius:"var(--r-md)",background:"var(--bg-elevated)",border:"1px solid var(--border)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
                  <sc.Icon size={14} color="var(--text-muted)" strokeWidth={1.75} />
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ color:"var(--text-primary)",fontSize:12,fontWeight:600 }}>{sc.label}</div>
                  <div style={{ color:"var(--text-muted)",fontSize:11 }}>{sc.description}</div>
                </div>
                {selected?.type===sc.type && <StatusBadge status="active" label="Selected" size="xs" />}
              </div>
            ))}
          </SectionCard>

          {selected && (selected.params||[]).length>0 && (
            <SectionCard title="Parameters">
              {selected.params.map((p)=>(
                <div key={p.key} style={{ marginBottom:12 }}>
                  <label className="sf-label">{p.label}</label>
                  <input type={p.type||"text"} className="sf-input" value={params[p.key]??p.default} onChange={(e)=>setParams((prev)=>({...prev,[p.key]:e.target.value}))} />
                </div>
              ))}
            </SectionCard>
          )}

          <button className="sf-btn sf-btn-primary" style={{ justifyContent:"center",padding:"10px 0" }} onClick={runSim} disabled={!selected||running}>
            {running ? <><FlaskConical size={13} style={{ animation:"sfPulse 1.2s ease-in-out infinite" }} /> Running…</> : <><Play size={13} /> Run Simulation</>}
          </button>
        </div>

        {/* Results */}
        <div>
          {!result && !running && (
            <div style={{ background:"var(--bg-surface)",border:"1px solid var(--border)",borderRadius:"var(--r-xl)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:280,gap:10 }}>
              <FlaskConical size={24} color="var(--text-faint)" strokeWidth={1.5} />
              <div style={{ color:"var(--text-muted)",fontSize:12,textAlign:"center" }}>Select a scenario and run<br/>the simulation to see outcomes</div>
            </div>
          )}
          {running && (
            <div style={{ background:"var(--bg-surface)",border:"1px solid var(--border)",borderRadius:"var(--r-xl)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:280,gap:10 }}>
              <FlaskConical size={24} color="var(--accent)" strokeWidth={1.5} style={{ animation:"sfPulse 1.2s ease-in-out infinite" }} />
              <div style={{ color:"var(--accent)",fontSize:12 }}>Calculating outcomes…</div>
            </div>
          )}
          {result && !running && (
            <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
              <div style={{ background:"var(--bg-surface)",border:"1px solid var(--border)",borderRadius:"var(--r-lg)",padding:"10px 14px" }}>
                <div style={{ color:"var(--text-muted)",fontSize:9,fontWeight:700,textTransform:"uppercase",marginBottom:3 }}>Scenario</div>
                <div style={{ color:"var(--text-primary)",fontSize:13,fontWeight:600 }}>{result.scenario}</div>
              </div>

              <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8 }}>
                {COLS.map((col)=>(
                  <div key={col.label} style={{ background:"var(--bg-surface)",border:`1px solid ${col.color}22`,borderRadius:"var(--r-lg)",padding:"12px 12px" }}>
                    <div style={{ color:col.color,fontSize:9,fontWeight:700,textTransform:"uppercase",marginBottom:8 }}>{col.label}</div>
                    {[["Affected",col.data.affectedPatients],["Delay",`${col.data.expectedDelayMin}min`],["OT Util.",col.data.otUtilization],["CSSD",col.data.cssdPressure]].map(([l,v])=>(
                      <div key={l} style={{ marginBottom:6 }}>
                        <div style={{ color:"var(--text-faint)",fontSize:9,textTransform:"uppercase",marginBottom:1 }}>{l}</div>
                        <div style={{ color:col.color,fontSize:15,fontWeight:700 }}>{v}</div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              {/* Recommendations */}
              <div style={{ background:"var(--accent-faint)",border:"1px solid var(--border-accent)",borderRadius:"var(--r-lg)",padding:"12px 14px" }}>
                <div style={{ color:"var(--accent)",fontSize:10,fontWeight:700,textTransform:"uppercase",marginBottom:8 }}>AI Optimization Plan</div>
                {result.recommendations.map((rec,i)=>(
                  <div key={i} style={{ display:"flex",gap:7,marginBottom:5 }}>
                    <span style={{ color:"var(--accent)",fontSize:11,marginTop:1,flexShrink:0 }}>→</span>
                    <span style={{ color:"var(--text-secondary)",fontSize:12 }}>{rec}</span>
                  </div>
                ))}
                <div style={{ marginTop:8,paddingTop:8,borderTop:"1px solid var(--border-subtle)",color:"var(--text-muted)",fontSize:11 }}>
                  Delay reduction: {result.simulated.expectedDelayMin} min → {result.optimized.expectedDelayMin} min
                  <span style={{ color:"var(--status-ok)",fontWeight:700,marginLeft:8 }}>
                    (−{result.simulated.expectedDelayMin-result.optimized.expectedDelayMin} min)
                  </span>
                </div>
              </div>

              <div style={{ display:"flex",gap:8 }}>
                <button className="sf-btn sf-btn-primary" style={{ flex:1,justifyContent:"center" }} onClick={applyOptimized} disabled={applied}>
                  {applied ? <><CheckCircle2 size={12} /> Plan Applied</> : "Apply Optimized Plan"}
                </button>
                <button className="sf-btn sf-btn-ghost" onClick={()=>{ setResult(null); setApplied(false); }}>
                  <RotateCcw size={12} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
