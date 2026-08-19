/**
 * SURGIFLOW AI — Predictive Bottleneck Intelligence
 * No emojis. Lucide icons.
 */

import React, { useMemo, useState } from "react";
import { BrainCircuit, ChevronDown, ChevronUp, CheckCircle2, AlertCircle } from "lucide-react";
import { useHospital } from "../store/hospitalStore";
import { generatePredictions, buildDependencyChain } from "../utils/readinessEngine";
import SectionCard from "../components/ui/SectionCard";
import StatusBadge from "../components/ui/StatusBadge";
import PageHeader from "../components/ui/PageHeader";
import EmptyState from "../components/ui/EmptyState";

export default function Predictions() {
  const { state } = useHospital();
  const preds = useMemo(()=>generatePredictions(state),[state]);
  const [expanded, setExpanded] = useState(null);

  return (
    <div className="sf-page" style={{ animation:"sfFadeIn 0.22s ease" }}>
      <PageHeader
        eyebrow="INTELLIGENCE"
        title="Predictions"
        subtitle="Proactive bottleneck analysis before delays occur."
        actions={
          <div className="sf-demo-banner">
            <BrainCircuit size={10} /> DEMO INTELLIGENCE
          </div>
        }
      />

      {preds.length===0 ? (
        <div style={{ background:"var(--bg-surface)",border:"1px solid var(--border)",borderRadius:"var(--r-xl)" }}>
          <EmptyState icon={CheckCircle2} title="No bottlenecks predicted" description="Current workflow is operating within expected parameters." />
        </div>
      ) : (
        <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
          {preds.map((pred)=>{
            const isExp = expanded===pred.id;
            const pColor = pred.probability>=75?"var(--status-risk)":"var(--status-warn)";
            const chain = buildDependencyChain(pred.affectedPatient?"patient":"ot", pred.affectedPatient||pred.affectedOT, state);
            return (
              <div key={pred.id} style={{
                background:"var(--bg-surface)",border:"1px solid var(--border)",
                borderLeft:`3px solid ${pColor}`,borderRadius:"var(--r-lg)",overflow:"hidden",
              }}>
                <div style={{ padding:"14px 16px" }}>
                  <div style={{ display:"flex",alignItems:"flex-start",gap:14 }}>
                    {/* Probability */}
                    <div style={{ width:52,height:52,borderRadius:"50%",border:`2px solid ${pColor}`,background:`rgba(0,0,0,0)`,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
                      <span style={{ color:pColor,fontSize:13,fontWeight:700,lineHeight:1 }}>{pred.probability}%</span>
                      <span style={{ color:"var(--text-faint)",fontSize:9 }}>conf.</span>
                    </div>
                    <div style={{ flex:1,minWidth:0 }}>
                      <div style={{ display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",marginBottom:5 }}>
                        <span style={{ color:"var(--text-primary)",fontSize:14,fontWeight:600 }}>{pred.title}</span>
                        <StatusBadge status={pred.probability>=75?"critical":"warn"} label={pred.probability>=75?"Critical":"Warning"} size="xs" />
                        <span style={{ color:"var(--text-faint)",fontSize:10,background:"var(--bg-elevated)",padding:"1px 6px",borderRadius:3 }}>{pred.label}</span>
                      </div>
                      <div style={{ display:"flex",flexWrap:"wrap",gap:14,marginBottom:8 }}>
                        <span style={{ color:"var(--text-muted)",fontSize:12 }}>Affected: <strong style={{ color:pColor }}>{pred.affectedProcedures}</strong> procedures</span>
                        <span style={{ color:"var(--text-muted)",fontSize:12 }}>Delay: <strong style={{ color:pColor }}>{pred.expectedDelayMin} min</strong></span>
                        {pred.affectedOT&&<span style={{ color:"var(--text-muted)",fontSize:12 }}>OT: <strong style={{ color:"var(--accent)" }}>{pred.affectedOT}</strong></span>}
                        {pred.affectedPatient&&<span style={{ color:"var(--text-muted)",fontSize:12 }}>Patient: <strong style={{ color:"var(--accent)" }}>{pred.affectedPatient}</strong></span>}
                      </div>
                      <div style={{ background:"var(--bg-elevated)",borderRadius:"var(--r-md)",padding:"7px 10px",marginBottom:7 }}>
                        <div style={{ color:"var(--text-faint)",fontSize:9,fontWeight:700,textTransform:"uppercase",marginBottom:2 }}>Root Cause</div>
                        <div style={{ color:"var(--text-secondary)",fontSize:12 }}>{pred.rootCause}</div>
                      </div>
                      <div style={{ background:"var(--accent-faint)",border:"1px solid var(--border-accent)",borderRadius:"var(--r-md)",padding:"7px 10px" }}>
                        <div style={{ color:"var(--accent)",fontSize:9,fontWeight:700,textTransform:"uppercase",marginBottom:2 }}>Recommended Action</div>
                        <div style={{ color:"var(--text-secondary)",fontSize:12 }}>{pred.recommendation}</div>
                      </div>
                    </div>
                    <button className="sf-btn sf-btn-ghost sf-btn-xs" onClick={()=>setExpanded(isExp?null:pred.id)} style={{ flexShrink:0 }}>
                      {isExp ? <><ChevronUp size={10}/> Collapse</> : <><ChevronDown size={10}/> Causal Chain</>}
                    </button>
                  </div>

                  {isExp && chain.length>0 && (
                    <div style={{ marginTop:14,paddingTop:14,borderTop:"1px solid var(--border-subtle)" }}>
                      <div style={{ color:"var(--text-muted)",fontSize:9,fontWeight:700,textTransform:"uppercase",marginBottom:10 }}>Causal Dependency Chain</div>
                      <div className="sf-dep-chain">
                        {chain.map((link,i)=>(
                          <div key={i} className="sf-dep-item">
                            <div style={{ width:16,height:16,borderRadius:"50%",background:"var(--bg-elevated)",border:"1px solid var(--border-accent)",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",color:"var(--accent)",fontSize:8,fontWeight:700 }}>{i+1}</div>
                            <div>
                              <div style={{ color:"var(--text-primary)",fontSize:12,fontWeight:600 }}>WHAT: {link.what}</div>
                              <div style={{ color:"var(--text-muted)",fontSize:11,marginTop:1 }}>WHY: {link.why}</div>
                              <div style={{ color:"var(--status-warn)",fontSize:11,marginTop:1 }}>IMPACT: {link.impact}</div>
                              <div style={{ color:"var(--status-ok)",fontSize:11,marginTop:1 }}>ACTION: {link.action}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {isExp && chain.length===0 && (
                    <div style={{ marginTop:12,color:"var(--text-muted)",fontSize:12 }}>No additional dependency chain data.</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
