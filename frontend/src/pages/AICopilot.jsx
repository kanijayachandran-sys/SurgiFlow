/**
 * SURGIFLOW AI — AI Copilot
 * Premium operational intelligence console. No emojis.
 */

import React, { useMemo, useRef, useState } from "react";
import { Sparkles, Send, Circle, ChevronRight } from "lucide-react";
import { useHospital } from "../store/hospitalStore";
import { calcPatientReadiness, generatePredictions, buildDependencyChain } from "../utils/readinessEngine";
import GlassCard from "../components/ui/GlassCard";
import PageHeader from "../components/ui/PageHeader";

const SUGGESTED = [
  "Why is OT-2 delayed?",
  "Which patient is most at risk?",
  "What is the current bottleneck?",
  "Which instrument tray should be prioritized?",
  "What happens if OT-2 becomes unavailable?",
  "How can I improve today's OT utilization?",
  "Show delayed patients",
  "Show blocked workflows",
];

function generateResponse(query, state) {
  const q = query.toLowerCase();
  const { patients, theatres, packs } = state;

  if (q.includes("ot-2")||q.includes("ot 2")) {
    const ot2 = theatres.find((t)=>t.ot_id==="OT-2");
    const lp = packs.find((p)=>p.pack_id==="TRAY-27"||p.status==="Sterilizing");
    const chain = buildDependencyChain("ot","OT-2",state);
    let resp = { sections: [] };
    if (lp&&lp.status==="Sterilizing") {
      resp.sections=[
        { type:"risk",    label:"Risk",           text:`OT-2 is currently delayed.` },
        { type:"reason",  label:"Root Cause",      text:`CSSD Tray ${lp.pack_id} is still sterilizing (${lp.sterilization_pct||74}% complete, ~${lp.estimated_completion_min||18} min remaining). Surgery starts in 12 min.` },
        { type:"impact",  label:"Impact",          text:`Scheduled procedure may be delayed by ~${lp.estimated_completion_min||18} minutes.` },
        { type:"action",  label:"Recommendation",  text:`Prioritize Tray ${lp.pack_id} in the CSSD sterilization queue and notify the surgical team.` },
      ];
    } else {
      resp.sections=[
        { type:"info",   label:"OT-2 Status",  text:ot2?`Currently ${ot2.status}.`:"OT-2 not found." },
        { type:"action", label:"No action",    text:ot2?.delay_reason||"No active delays detected." },
      ];
    }
    return resp;
  }
  if (q.includes("most at risk")||q.includes("at risk")) {
    const ar = patients.map((p)=>({...p,rd:calcPatientReadiness(p,packs)})).sort((a,b)=>a.rd.score-b.rd.score);
    if (!ar.length) return { sections:[{ type:"info",label:"No patients",text:"No patients currently loaded." }] };
    const w = ar[0];
    return { sections:[
      { type:"risk",   label:"Highest Risk Patient", text:`${w.name} (${w.patient_id}) — Readiness: ${w.rd.score}%` },
      { type:"reason", label:"Critical Gaps",        text:w.rd.critical.map((c)=>c.label).join(", ")||"None identified" },
      { type:"action", label:"Recommendation",       text:"Resolve critical gaps before proceeding to OT." },
    ]};
  }
  if (q.includes("bottleneck")) {
    const preds = generatePredictions(state);
    if (!preds.length) return { sections:[{ type:"info",label:"No bottlenecks",text:"Workflow is operating normally." }] };
    const t = preds[0];
    return { sections:[
      { type:"risk",   label:"Active Bottleneck",  text:`${t.title} — ${t.probability}% probability` },
      { type:"reason", label:"Root Cause",         text:t.rootCause },
      { type:"impact", label:"Impact",             text:`${t.affectedProcedures} procedures · ${t.expectedDelayMin} min delay` },
      { type:"action", label:"Recommendation",     text:t.recommendation },
    ]};
  }
  if (q.includes("tray")||q.includes("cssd")||q.includes("priorit")||q.includes("instrument")) {
    const s = packs.filter((p)=>p.status==="Sterilizing");
    if (!s.length) return { sections:[{ type:"info",label:"All trays ready",text:"No prioritization needed." }] };
    const u = s[0];
    return { sections:[
      { type:"info",   label:"Priority Tray",     text:`${u.pack_id} — ${u.instrument_set}` },
      { type:"reason", label:"Status",            text:`Sterilizing — est. ${u.estimated_completion_min||18} min remaining` },
      { type:"action", label:"Recommendation",    text:`Mark ${u.pack_id} as priority in CSSD queue.` },
    ]};
  }
  if (q.includes("unavailable")) {
    const avail = theatres.filter((t)=>t.status==="Available");
    return { sections:[
      { type:"risk",   label:"Simulation: OT-2 Unavailable", text:"~4 patients affected · Delay: 63 min (unoptimized)" },
      { type:"action", label:"AI Optimization",              text:avail.map((t)=>`Move procedures to ${t.ot_id}`).join(". ")||"Activate OT-4 as contingency." },
      { type:"info",   label:"Optimized delay",              text:"63 min → 21 min with optimized scheduling" },
    ]};
  }
  if (q.includes("utilization")||q.includes("improve")) {
    const idle = theatres.filter((t)=>t.status==="Available").length;
    return { sections:[
      { type:"info",   label:"OT Utilization",   text:`${idle} OT(s) currently idle.` },
      { type:"action", label:"Recommendations",  text:"Resolve CSSD dependencies · Reduce turnover times · Address patient readiness gaps earlier." },
    ]};
  }
  if (q.includes("delayed")||q.includes("blocked")) {
    const bl = patients.filter((p)=>!p.documents||!p.consent||!p.tests);
    if (!bl.length) return { sections:[{ type:"info",label:"No delays",text:"No blocked patients detected." }] };
    return { sections:[
      { type:"risk",   label:`${bl.length} patient(s) delayed`, text:bl.map((p)=>`${p.name} (${p.patient_id})`).join(", ") },
      { type:"action", label:"Recommendation", text:"Expedite pre-operative clearance for all at-risk patients." },
    ]};
  }
  return { sections:[
    { type:"info",  label:"AI Copilot", text:"Ask about patients, OTs, CSSD, bottlenecks, or predictions." },
    { type:"action",label:"Try asking", text:"\"Why is OT-2 delayed?\" or \"Which patient is most at risk?\"" },
  ]};
}

const SECTION_COLORS = {
  risk:   "var(--status-risk)",
  reason: "var(--status-warn)",
  impact: "var(--status-warn)",
  action: "var(--status-ok)",
  info:   "var(--accent)",
};

export default function AICopilot() {
  const { state } = useHospital();
  const [messages, setMessages] = useState([
    {
      role:"ai",
      sections:[
        { type:"info",  label:"Connected to live hospital state", text:"SurgiFlow AI Copilot is monitoring patient data, OT status, CSSD operations, and active predictions." },
        { type:"action",label:"How to use",                       text:"Ask any operational question. Responses reference current application state." },
        { type:"info",  label:"Intelligence mode",                text:"Demo Intelligence — deterministic responses based on live state. Not a trained language model." },
      ]
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);
  const predictions = useMemo(()=>generatePredictions(state),[state]);

  const send = (query) => {
    const q = query||input;
    if (!q.trim()) return;
    setMessages((p)=>[...p,{ role:"user",text:q }]);
    setInput(""); setLoading(true);
    setTimeout(()=>{
      const res = generateResponse(q, state);
      setMessages((p)=>[...p,{ role:"ai", ...res }]);
      setLoading(false);
      setTimeout(()=>endRef.current?.scrollIntoView({behavior:"smooth"}),40);
    },450);
  };

  return (
    <div className="sf-page" style={{ maxWidth:900,animation:"sfFadeIn 0.22s ease" }}>
      <PageHeader
        eyebrow="INTELLIGENCE"
        title="AI Copilot"
        subtitle="State-aware operational assistant for hospital intelligence."
        actions={
          <div style={{ display:"flex",alignItems:"center",gap:5 }}>
            <Circle size={6} fill="var(--status-ok)" stroke="none" className="sf-live-dot" />
            <span style={{ color:"var(--text-muted)",fontSize:11 }}>Connected to live hospital state</span>
          </div>
        }
      />

      {/* Demo banner */}
      <div className="sf-demo-banner" style={{ marginBottom:14 }}>
        <Sparkles size={10} /> DEMO INTELLIGENCE — Responses reference live application state, not a trained language model.
      </div>

      {/* Suggested questions */}
      <div style={{ display:"flex",flexWrap:"wrap",gap:6,marginBottom:14 }}>
        {SUGGESTED.map((s)=>(
          <button key={s} className="sf-btn sf-btn-ghost sf-btn-xs" onClick={()=>send(s)} style={{ fontSize:11 }}>
            {s} <ChevronRight size={10} />
          </button>
        ))}
      </div>

      {/* Chat */}
      <div style={{ background:"var(--bg-surface)",border:"1px solid var(--border)",borderRadius:"var(--r-xl)",overflow:"hidden",display:"flex",flexDirection:"column" }}>
        <div style={{ maxHeight:460,overflowY:"auto",padding:"16px",display:"flex",flexDirection:"column",gap:14 }}>
          {messages.map((msg,i)=>(
            <div key={i} style={{ display:"flex",gap:10,alignItems:"flex-start",flexDirection:msg.role==="user"?"row-reverse":"row" }}>
              {/* Avatar */}
              <div style={{
                width:26,height:26,borderRadius:"50%",flexShrink:0,
                background:msg.role==="ai"?"rgba(14,165,233,0.12)":"var(--bg-elevated)",
                border:`1px solid ${msg.role==="ai"?"var(--border-accent)":"var(--border)"}`,
                display:"flex",alignItems:"center",justifyContent:"center",
              }}>
                {msg.role==="ai" ? <Sparkles size={11} color="var(--accent)" strokeWidth={2} /> : <span style={{ color:"var(--text-muted)",fontSize:11,fontWeight:700 }}>U</span>}
              </div>

              {/* Bubble */}
              <div style={{
                maxWidth:"82%",
                background:msg.role==="ai"?"var(--bg-elevated)":"var(--bg-surface)",
                border:`1px solid ${msg.role==="ai"?"var(--border)":"var(--border-subtle)"}`,
                borderRadius:msg.role==="ai"?"2px 10px 10px 10px":"10px 2px 10px 10px",
                padding:"10px 14px",
              }}>
                {msg.role==="user" ? (
                  <p style={{ color:"var(--text-secondary)",fontSize:13,lineHeight:1.5,margin:0 }}>{msg.text}</p>
                ) : (
                  <div style={{ display:"flex",flexDirection:"column",gap:8 }}>
                    {(msg.sections||[]).map((sec,j)=>(
                      <div key={j} style={{ borderLeft:`2px solid ${SECTION_COLORS[sec.type]||"var(--border)"}`,paddingLeft:9 }}>
                        <div style={{ color:SECTION_COLORS[sec.type]||"var(--text-faint)",fontSize:9,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:2 }}>{sec.label}</div>
                        <div style={{ color:"var(--text-secondary)",fontSize:12,lineHeight:1.5 }}>{sec.text}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ display:"flex",gap:8,alignItems:"center" }}>
              <Sparkles size={13} color="var(--accent)" style={{ animation:"sfPulse 1.2s ease-in-out infinite" }} />
              <span style={{ color:"var(--text-muted)",fontSize:12 }}>Analyzing hospital state…</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input */}
        <div style={{ padding:"10px 14px",borderTop:"1px solid var(--border-subtle)",display:"flex",gap:8 }}>
          <input
            className="sf-input"
            value={input}
            onChange={(e)=>setInput(e.target.value)}
            placeholder="Ask about patients, OTs, CSSD, bottlenecks…"
            onKeyDown={(e)=>{ if(e.key==="Enter") send(); }}
            style={{ flex:1 }}
          />
          <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={()=>send()} disabled={!input.trim()||loading}>
            <Send size={12} /> Send
          </button>
        </div>
      </div>

      {/* Context */}
      {predictions.length>0 && (
        <div style={{ marginTop:12,padding:"10px 14px",background:"var(--bg-surface)",border:"1px solid var(--border)",borderRadius:"var(--r-lg)" }}>
          <div style={{ color:"var(--text-muted)",fontSize:9,fontWeight:700,textTransform:"uppercase",marginBottom:6 }}>Live Context</div>
          <div style={{ display:"flex",flexWrap:"wrap",gap:14,fontSize:11,color:"var(--text-muted)" }}>
            <span>Patients: {state.patients.length}</span>
            <span>Active OTs: {state.theatres.filter((t)=>t.status!=="Available").length}</span>
            <span>CSSD trays: {state.packs.length}</span>
            <span style={{ color:"var(--status-warn)" }}>{predictions.length} prediction(s) active</span>
          </div>
        </div>
      )}
    </div>
  );
}
