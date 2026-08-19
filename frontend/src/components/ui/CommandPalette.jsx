/**
 * SURGIFLOW AI — Command Palette (Ctrl+K)
 * No emojis. Lucide icons.
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Search, LayoutDashboard, GitBranch, Users, Hospital,
  Package, Bell, Sparkles, BrainCircuit, FlaskConical, BarChart3,
  TriangleAlert, ChevronRight
} from "lucide-react";
import { useHospital } from "../../store/hospitalStore";

const PAGE_ICONS = {
  command:     LayoutDashboard,
  workflow:    GitBranch,
  patients:    Users,
  operating:   Hospital,
  cssd:        Package,
  alerts:      Bell,
  copilot:     Sparkles,
  predictions: BrainCircuit,
  simulation:  FlaskConical,
  analytics:   BarChart3,
};

export default function CommandPalette({ onNavigate }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const inputRef = useRef(null);
  const { state } = useHospital();

  useEffect(() => {
    const handleKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") { e.preventDefault(); setOpen((p) => !p); setQuery(""); setSelected(0); }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  useEffect(() => { if (open) setTimeout(() => inputRef.current?.focus(), 40); }, [open]);

  const results = useCallback(() => {
    const q = query.toLowerCase().trim();
    const items = [];

    if (!q) {
      const pages = ["command","workflow","patients","operating","cssd","alerts","copilot","predictions","simulation","analytics"];
      const labels = { command:"Command Center",workflow:"Workflow",patients:"Patients",operating:"Operating Theatres",cssd:"CSSD",alerts:"Alerts",copilot:"AI Copilot",predictions:"Predictions",simulation:"Simulation",analytics:"Analytics" };
      return pages.map((id) => ({ label: labels[id], sub: "", icon: PAGE_ICONS[id], category: "Navigate", action: () => onNavigate?.(id) }));
    }

    for (const p of state.patients) {
      if ((p.patient_id||"").toLowerCase().includes(q)||(p.name||"").toLowerCase().includes(q)||(p.department||"").toLowerCase().includes(q)) {
        items.push({ label: `${p.patient_id} — ${p.name}`, sub: `${p.department} · ${p.care_pathway}`, icon: Users, category: "Patient", action: () => onNavigate?.("patients") });
      }
    }
    for (const t of state.theatres) {
      if ((t.ot_id||"").toLowerCase().includes(q)||(t.name||"").toLowerCase().includes(q)) {
        items.push({ label: t.ot_id, sub: `${t.status} · ${t.current_surgery||t.next_surgery||"No procedure"}`, icon: Hospital, category: "OT", action: () => onNavigate?.("operating") });
      }
    }
    for (const p of state.packs) {
      if ((p.pack_id||"").toLowerCase().includes(q)||(p.instrument_set||"").toLowerCase().includes(q)||(p.status||"").toLowerCase().includes(q)) {
        items.push({ label: `${p.pack_id} — ${p.instrument_set}`, sub: `${p.status} · ${p.location}`, icon: Package, category: "CSSD", action: () => onNavigate?.("cssd") });
      }
    }
    for (const a of state.alerts.filter((x) => !x.resolved)) {
      if ((a.title||"").toLowerCase().includes(q)||(a.department||"").toLowerCase().includes(q)) {
        items.push({ label: a.title, sub: a.department, icon: Bell, category: "Alert", action: () => onNavigate?.("alerts") });
      }
    }
    if ("delayed".includes(q)||"delay".includes(q)||"risk".includes(q)) {
      items.push({ label: "Show at-risk patients", sub: "", icon: TriangleAlert, category: "Quick", action: () => onNavigate?.("patients") });
    }
    return items.slice(0, 8);
  }, [query, state, onNavigate])();

  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      if (e.key==="ArrowDown") { e.preventDefault(); setSelected((s)=>Math.min(s+1,results.length-1)); }
      if (e.key==="ArrowUp")   { e.preventDefault(); setSelected((s)=>Math.max(s-1,0)); }
      if (e.key==="Enter")     { e.preventDefault(); results[selected]?.action?.(); setOpen(false); }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, results, selected]);

  if (!open) return null;

  return (
    <div
      style={{ position:"fixed",inset:0,zIndex:9000,display:"flex",justifyContent:"center",alignItems:"flex-start",paddingTop:"10vh",background:"rgba(0,0,0,0.6)" }}
      onClick={() => setOpen(false)}
    >
      <div
        style={{ width:"100%",maxWidth:520,background:"var(--bg-elevated)",border:"1px solid var(--border-accent)",borderRadius:12,boxShadow:"var(--shadow-lg)",overflow:"hidden" }}
        onClick={(e)=>e.stopPropagation()}
      >
        {/* Input */}
        <div style={{ display:"flex",alignItems:"center",gap:10,padding:"12px 14px",borderBottom:"1px solid var(--border-subtle)" }}>
          <Search size={14} color="var(--text-muted)" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e)=>{setQuery(e.target.value);setSelected(0);}}
            placeholder="Search patients, OTs, trays, alerts..."
            style={{ flex:1,background:"transparent",border:"none",outline:"none",color:"var(--text-primary)",fontSize:14,fontFamily:"inherit" }}
          />
          <span style={{ color:"var(--text-faint)",fontSize:11,background:"var(--bg-overlay)",padding:"2px 6px",borderRadius:4 }}>ESC</span>
        </div>

        {/* Results */}
        <div style={{ maxHeight:320,overflowY:"auto",padding:"6px 0" }}>
          {results.length === 0 ? (
            <div style={{ padding:"18px 14px",color:"var(--text-faint)",fontSize:12,textAlign:"center" }}>No results</div>
          ) : results.map((item,i) => (
            <div
              key={i}
              onClick={()=>{item.action?.();setOpen(false);}}
              style={{
                display:"flex",alignItems:"center",gap:10,padding:"9px 14px",
                background:i===selected?"var(--bg-overlay)":"transparent",
                borderLeft:`2px solid ${i===selected?"var(--accent)":"transparent"}`,
                transition:"background 80ms",
              }}
            >
              {item.icon && <item.icon size={13} color={i===selected?"var(--accent)":"var(--text-faint)"} strokeWidth={1.75} />}
              <div style={{ flex:1,minWidth:0 }}>
                <div style={{ color:"var(--text-primary)",fontSize:12,fontWeight:500,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{item.label}</div>
                {item.sub && <div style={{ color:"var(--text-faint)",fontSize:11,marginTop:1 }}>{item.sub}</div>}
              </div>
              <span style={{ color:"var(--text-faint)",fontSize:10,background:"var(--bg-overlay)",padding:"2px 5px",borderRadius:3,flexShrink:0 }}>{item.category}</span>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div style={{ display:"flex",gap:12,padding:"8px 14px",borderTop:"1px solid var(--border-subtle)",color:"var(--text-faint)",fontSize:10 }}>
          <span>↑↓ navigate</span>
          <span>↵ select</span>
          <span>esc close</span>
          <span style={{ marginLeft:"auto",color:"var(--accent)",opacity:0.5 }}>SurgiFlow AI</span>
        </div>
      </div>
    </div>
  );
}
