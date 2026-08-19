/**
 * SURGIFLOW AI — Operational Analytics
 * OT utilization, CSSD throughput, workflow performance. No emojis.
 */

import React, { useMemo } from "react";
import { BarChart3, TrendingUp, CheckCircle2, Circle } from "lucide-react";
import { useHospital } from "../store/hospitalStore";
import SectionCard from "../components/ui/SectionCard";
import StatusBadge from "../components/ui/StatusBadge";
import PageHeader from "../components/ui/PageHeader";

export default function Analytics() {
  const { state } = useHospital();
  const { theatres, patients, packs } = state;

  const otStats = useMemo(()=>theatres.map((t)=>{
    const idle      = t.status==="Available"?35:8;
    const turnover  = 24;
    const delay     = t.status==="At Risk"?41:t.status==="Scheduled"?12:5;
    const procedure = t.status==="In Surgery"?210:t.status==="Scheduled"?180:0;
    const total     = idle+turnover+delay+procedure;
    const util      = total>0?Math.round(((procedure+turnover)/total)*100):0;
    return { ...t,idle,turnover,delay,procedure,total,util };
  }),[theatres]);

  const readyPt   = patients.filter((p)=>p.documents&&p.consent&&p.tests).length;
  const readyPack = packs.filter((p)=>p.status==="Ready").length;
  const activeAl  = state.alerts.filter((a)=>!a.resolved).length;

  const BARS = [
    { key:"procedure", label:"Procedure",  color:"var(--status-info)"   },
    { key:"turnover",  label:"Turnover",   color:"var(--accent)"        },
    { key:"delay",     label:"Delay",      color:"var(--status-warn)"   },
    { key:"idle",      label:"Idle",       color:"var(--bg-overlay)"    },
  ];

  return (
    <div className="sf-page" style={{ animation:"sfFadeIn 0.22s ease" }}>
      <PageHeader
        eyebrow="INTELLIGENCE"
        title="Analytics"
        subtitle="OT utilization, CSSD throughput, and workflow performance metrics."
        actions={<div className="sf-demo-banner"><BarChart3 size={10} /> DEMO INTELLIGENCE</div>}
      />

      {/* OT Utilization */}
      <SectionCard
        title="OT Utilization Intelligence"
        subtitle="Time breakdown per operating theatre"
        badge={<StatusBadge status="live" label="LIVE" size="xs" />}
        style={{ marginBottom:12 }}
      >
        <div style={{ display:"flex",flexDirection:"column",gap:14,marginTop:4 }}>
          {otStats.map((ot)=>{
            const uColor = ot.util>=80?"var(--status-ok)":ot.util>=60?"var(--status-warn)":"var(--status-risk)";
            return (
              <div key={ot.ot_id}>
                <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6 }}>
                  <div style={{ display:"flex",gap:8,alignItems:"center" }}>
                    <span style={{ color:"var(--text-primary)",fontSize:13,fontWeight:600 }}>{ot.ot_id}</span>
                    <StatusBadge status={ot.status==="In Surgery"?"In Surgery":ot.status} size="xs" />
                  </div>
                  <span style={{ color:uColor,fontSize:13,fontWeight:700 }}>{ot.util}%</span>
                </div>
                {/* Stacked bar */}
                <div style={{ height:6,borderRadius:3,background:"var(--bg-overlay)",display:"flex",overflow:"hidden",marginBottom:5 }}>
                  {BARS.map((b)=>(
                    <div key={b.key} title={`${b.label}: ${ot[b.key]} min`}
                      style={{ flex:ot[b.key], background:b.color, minWidth:ot[b.key]>0?2:0, transition:"flex 0.4s ease" }} />
                  ))}
                </div>
                <div style={{ display:"flex",gap:12,flexWrap:"wrap" }}>
                  {BARS.map((b)=>(
                    <span key={b.key} style={{ color:"var(--text-faint)",fontSize:10,display:"flex",alignItems:"center",gap:3 }}>
                      <span style={{ width:8,height:8,borderRadius:2,background:b.color,display:"inline-block" }}/>
                      {b.label} {ot[b.key]}m
                    </span>
                  ))}
                </div>
                {ot.delay>=30 && (
                  <div style={{ marginTop:5,color:"var(--text-muted)",fontSize:11 }}>
                    AI: "{ot.ot_id} lost {ot.delay} minutes today, primarily due to CSSD and patient-transfer delays."
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </SectionCard>

      {/* Summary stats */}
      <div className="sf-grid-3" style={{ marginBottom:12 }}>
        {[
          { label:"Patients Ready",    value:`${readyPt}/${patients.length}`,  rate:patients.length>0?Math.round((readyPt/patients.length)*100):0,  color:"var(--status-ok)"   },
          { label:"CSSD Trays Ready",  value:`${readyPack}/${packs.length}`,   rate:packs.length>0   ?Math.round((readyPack/packs.length)*100):0,     color:"var(--accent)"      },
          { label:"Active Alerts",     value:activeAl,                          rate:null,                                                             color:"var(--status-warn)" },
        ].map((m)=>(
          <div key={m.label} style={{ background:"var(--bg-surface)",border:"1px solid var(--border)",borderRadius:"var(--r-xl)",padding:"14px 16px" }}>
            <div style={{ color:"var(--text-muted)",fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.07em",marginBottom:7 }}>{m.label}</div>
            <div style={{ color:m.color,fontSize:24,fontWeight:700,marginBottom:4 }}>{m.value}</div>
            {m.rate!==null && (
              <div style={{ display:"flex",alignItems:"center",gap:6 }}>
                <div style={{ flex:1,height:3,background:"var(--bg-overlay)",borderRadius:2,overflow:"hidden" }}>
                  <div style={{ height:"100%",width:`${m.rate}%`,background:m.color,borderRadius:2 }} />
                </div>
                <span style={{ color:"var(--text-muted)",fontSize:10 }}>{m.rate}%</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Legend */}
      <SectionCard title="Utilization Breakdown Legend">
        <div style={{ display:"flex",flexWrap:"wrap",gap:16 }}>
          {BARS.map((b)=>(
            <div key={b.key} style={{ display:"flex",alignItems:"center",gap:6 }}>
              <div style={{ width:10,height:10,borderRadius:2,background:b.color,border:"1px solid var(--border)" }}/>
              <span style={{ color:"var(--text-secondary)",fontSize:12 }}>{b.label} Time</span>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
