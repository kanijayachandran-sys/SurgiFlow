/**
 * SURGIFLOW AI — SHARED HOSPITAL STATE STORE
 *
 * Central source of truth for all hospital data.
 * All modules read from and write to this store.
 * Supports Demo Mode cross-module reactions.
 */

import { createContext, useContext, useEffect, useReducer, useRef, useCallback } from "react";
import React from "react";

const API_BASE = "http://127.0.0.1:8000";

// ============================================================
// INITIAL STATE
// ============================================================

export const INITIAL_STATE = {
  // Raw data from backend
  patients: [],
  theatres: [],
  packs: [],
  alerts: [],

  // Loading / error states
  loading: {
    patients: false,
    theatres: false,
    packs: false,
    alerts: false,
  },
  errors: {},

  // CSSD degraded mode (demo)
  cssdDegraded: false,
  cssdLastSync: null,
  cssdQueuedEvents: 0,

  // Live event stream
  events: [],

  // AI activity feed
  aiActivity: [
    { id: 1, text: "Initialized hospital state monitoring", ts: Date.now() - 60000, type: "info" },
    { id: 2, text: "Connected to backend data streams", ts: Date.now() - 45000, type: "info" },
    { id: 3, text: "Dependency engine active", ts: Date.now() - 30000, type: "success" },
  ],

  // Simulation state
  simulation: {
    active: false,
    scenario: null,
    result: null,
  },

  // Demo mode
  demoMode: true,
};

// ============================================================
// ACTION TYPES
// ============================================================

export const ACTIONS = {
  SET_PATIENTS: "SET_PATIENTS",
  SET_THEATRES: "SET_THEATRES",
  SET_PACKS: "SET_PACKS",
  SET_ALERTS: "SET_ALERTS",

  UPDATE_PATIENT: "UPDATE_PATIENT",
  UPDATE_THEATRE: "UPDATE_THEATRE",
  UPDATE_PACK: "UPDATE_PACK",
  UPDATE_ALERT: "UPDATE_ALERT",
  ADD_PATIENT: "ADD_PATIENT",
  ADD_ALERT: "ADD_ALERT",

  SET_LOADING: "SET_LOADING",
  SET_ERROR: "SET_ERROR",

  ADD_EVENT: "ADD_EVENT",
  ADD_AI_ACTIVITY: "ADD_AI_ACTIVITY",

  SET_CSSD_DEGRADED: "SET_CSSD_DEGRADED",
  SET_CSSD_RESTORED: "SET_CSSD_RESTORED",

  SET_SIMULATION: "SET_SIMULATION",
  CLEAR_SIMULATION: "CLEAR_SIMULATION",

  // Demo mode triggers
  TRIGGER_OT_DELAY: "TRIGGER_OT_DELAY",
  TRIGGER_CSSD_DELAY: "TRIGGER_CSSD_DELAY",
  ADD_EMERGENCY_PATIENT: "ADD_EMERGENCY_PATIENT",
  EXPIRE_TRAY: "EXPIRE_TRAY",
  DISABLE_CSSD_SERVICE: "DISABLE_CSSD_SERVICE",
  RESTORE_CSSD_SERVICE: "RESTORE_CSSD_SERVICE",
  MAKE_DIAGNOSTIC_PENDING: "MAKE_DIAGNOSTIC_PENDING",
};

// ============================================================
// REDUCER
// ============================================================

function reducer(state, action) {
  switch (action.type) {

    case ACTIONS.SET_PATIENTS:
      return { ...state, patients: action.payload };

    case ACTIONS.SET_THEATRES:
      return { ...state, theatres: action.payload };

    case ACTIONS.SET_PACKS:
      return { ...state, packs: action.payload };

    case ACTIONS.SET_ALERTS:
      return { ...state, alerts: action.payload };

    case ACTIONS.ADD_PATIENT:
      return { ...state, patients: [...state.patients, action.payload] };

    case ACTIONS.UPDATE_PATIENT:
      return {
        ...state,
        patients: state.patients.map((p) =>
          p.patient_id === action.payload.patient_id ? { ...p, ...action.payload } : p
        ),
      };

    case ACTIONS.UPDATE_THEATRE:
      return {
        ...state,
        theatres: state.theatres.map((t) =>
          t.ot_id === action.payload.ot_id ? { ...t, ...action.payload } : t
        ),
      };

    case ACTIONS.UPDATE_PACK:
      return {
        ...state,
        packs: state.packs.map((p) =>
          p.pack_id === action.payload.pack_id ? { ...p, ...action.payload } : p
        ),
      };

    case ACTIONS.UPDATE_ALERT:
      return {
        ...state,
        alerts: state.alerts.map((a) =>
          a.id === action.payload.id ? { ...a, ...action.payload } : a
        ),
      };

    case ACTIONS.ADD_ALERT:
      return { ...state, alerts: [action.payload, ...state.alerts] };

    case ACTIONS.SET_LOADING:
      return {
        ...state,
        loading: { ...state.loading, [action.payload.key]: action.payload.value },
      };

    case ACTIONS.SET_ERROR:
      return {
        ...state,
        errors: { ...state.errors, [action.payload.key]: action.payload.value },
      };

    case ACTIONS.ADD_EVENT: {
      const newEvent = {
        id: Date.now() + Math.random(),
        ts: Date.now(),
        ...action.payload,
      };
      return { ...state, events: [newEvent, ...state.events].slice(0, 50) };
    }

    case ACTIONS.ADD_AI_ACTIVITY: {
      const newActivity = {
        id: Date.now() + Math.random(),
        ts: Date.now(),
        ...action.payload,
      };
      return { ...state, aiActivity: [newActivity, ...state.aiActivity].slice(0, 20) };
    }

    case ACTIONS.SET_CSSD_DEGRADED:
      return {
        ...state,
        cssdDegraded: true,
        cssdLastSync: new Date().toLocaleTimeString("en-US", { hour12: false }),
        cssdQueuedEvents: (state.cssdQueuedEvents || 0) + 1,
      };

    case ACTIONS.SET_CSSD_RESTORED:
      return {
        ...state,
        cssdDegraded: false,
        cssdQueuedEvents: 0,
      };

    case ACTIONS.SET_SIMULATION:
      return { ...state, simulation: { active: true, ...action.payload } };

    case ACTIONS.CLEAR_SIMULATION:
      return { ...state, simulation: { active: false, scenario: null, result: null } };

    // --------------------------------------------------------
    // DEMO: TRIGGER OT DELAY
    // Marks OT-2 as "At Risk", increases delay probability,
    // creates alert, adds events, updates AI activity
    // --------------------------------------------------------
    case ACTIONS.TRIGGER_OT_DELAY: {
      const otId = action.payload?.otId || "OT-2";
      const updatedTheatres = state.theatres.map((t) =>
        t.ot_id === otId
          ? { ...t, status: "At Risk", delay_probability: 78, delay_reason: "CSSD dependency pending" }
          : t
      );
      const newAlert = {
        id: Date.now(),
        title: `${otId} Delay Predicted`,
        message: `${otId} is at risk. Estimated delay: 32 min. Root cause: CSSD instrument tray unavailable.`,
        severity: "warning",
        department: "Operating Theatre",
        source: "Demo Intelligence",
        resolved: false,
        created_at: new Date().toISOString(),
        why: `CSSD Tray sterilization is incomplete. Surgery starts in 12 min but tray requires 18 more minutes.`,
        impact: "2 procedures affected",
        recommendation: "Prioritize CSSD tray sterilization. Consider moving P104 to OT-1.",
      };
      const event = {
        id: Date.now(),
        ts: Date.now(),
        text: `${otId} status changed to At Risk — CSSD delay detected`,
        type: "warning",
      };
      const aiEntry = {
        id: Date.now(),
        ts: Date.now(),
        text: `Predicted OT delay for ${otId} — probability 78%`,
        type: "warning",
      };
      return {
        ...state,
        theatres: updatedTheatres,
        alerts: [newAlert, ...state.alerts],
        events: [event, ...state.events].slice(0, 50),
        aiActivity: [aiEntry, ...state.aiActivity].slice(0, 20),
      };
    }

    // --------------------------------------------------------
    // DEMO: TRIGGER CSSD DELAY
    // Marks first pack as Sterilizing, cascades to OT readiness
    // --------------------------------------------------------
    case ACTIONS.TRIGGER_CSSD_DELAY: {
      const targetPack = state.packs.find((p) => p.status === "Ready") || state.packs[0];
      if (!targetPack) return state;

      const updatedPacks = state.packs.map((p) =>
        p.pack_id === targetPack.pack_id
          ? { ...p, status: "Sterilizing", location: "Sterilization Unit", sterilization_pct: 74, estimated_completion_min: 18 }
          : p
      );
      // Cascade: reduce readiness of linked OT
      const linkedOtId = targetPack.linked_ot || "OT-2";
      const updatedTheatres = state.theatres.map((t) =>
        t.ot_id === linkedOtId
          ? { ...t, readiness: Math.max(0, (t.readiness || 72) - 15), cssd_ready: false }
          : t
      );
      const newAlert = {
        id: Date.now(),
        title: "CSSD Bottleneck Detected",
        message: `Tray ${targetPack.pack_id} sterilization incomplete (74%). Surgery starts in 12 min — potential delay.`,
        severity: "critical",
        department: "CSSD",
        source: "Demo Intelligence",
        resolved: false,
        created_at: new Date().toISOString(),
        why: "Tray was returned late from previous procedure. Sterilization cycle requires 18 min.",
        impact: "3 procedures affected. OT readiness reduced.",
        recommendation: `Prioritize tray ${targetPack.pack_id}. Alert surgeon and anaesthetist of potential delay.`,
      };
      const events = [
        { id: Date.now(), ts: Date.now(), text: `CSSD: ${targetPack.pack_id} sterilization at 74% — not ready`, type: "critical" },
        { id: Date.now() + 1, ts: Date.now() - 1000, text: `${linkedOtId} readiness reduced — CSSD dependency`, type: "warning" },
      ];
      const aiEntries = [
        { id: Date.now(), ts: Date.now(), text: `Detected CSSD bottleneck — ${targetPack.pack_id} at risk`, type: "critical" },
        { id: Date.now() + 1, ts: Date.now(), text: `Recalculated ${linkedOtId} readiness score`, type: "info" },
      ];
      return {
        ...state,
        packs: updatedPacks,
        theatres: updatedTheatres,
        alerts: [newAlert, ...state.alerts],
        events: [...events, ...state.events].slice(0, 50),
        aiActivity: [...aiEntries, ...state.aiActivity].slice(0, 20),
      };
    }

    // --------------------------------------------------------
    // DEMO: ADD EMERGENCY PATIENT
    // --------------------------------------------------------
    case ACTIONS.ADD_EMERGENCY_PATIENT: {
      const emergencyPatient = {
        id: Date.now(),
        patient_id: `E${String(Math.floor(Math.random() * 900) + 100)}`,
        name: "Emergency Admission",
        age: Math.floor(Math.random() * 50) + 20,
        gender: "Unknown",
        patient_type: "Emergency",
        department: "Emergency Medicine",
        care_pathway: "Emergency",
        documents: false,
        consent: false,
        tests: false,
        current_stage: "Emergency Assessment",
        status: "Critical",
        risk: "HIGH",
        _demo: true,
      };
      const newAlert = {
        id: Date.now(),
        title: "Emergency Patient Admitted",
        message: `Patient ${emergencyPatient.patient_id} admitted via emergency. Immediate assessment required.`,
        severity: "critical",
        department: "Emergency Medicine",
        source: "Demo Intelligence",
        resolved: false,
        created_at: new Date().toISOString(),
        why: "Unscheduled emergency admission.",
        impact: "OT schedule may be affected. CSSD emergency tray may be needed.",
        recommendation: "Assess emergency patient immediately. Reserve OT slot if surgical intervention required.",
      };
      const event = {
        id: Date.now(),
        ts: Date.now(),
        text: `Emergency patient ${emergencyPatient.patient_id} admitted — assessment required`,
        type: "critical",
      };
      const aiEntry = {
        id: Date.now(),
        ts: Date.now(),
        text: `Emergency admission detected — workflow priority updated`,
        type: "critical",
      };
      return {
        ...state,
        patients: [emergencyPatient, ...state.patients],
        alerts: [newAlert, ...state.alerts],
        events: [event, ...state.events].slice(0, 50),
        aiActivity: [aiEntry, ...state.aiActivity].slice(0, 20),
      };
    }

    // --------------------------------------------------------
    // DEMO: EXPIRE TRAY
    // --------------------------------------------------------
    case ACTIONS.EXPIRE_TRAY: {
      const targetPack = state.packs.find((p) => p.status === "Ready") || state.packs[0];
      if (!targetPack) return state;

      const updatedPacks = state.packs.map((p) =>
        p.pack_id === targetPack.pack_id
          ? { ...p, status: "Expired", expired: true, expiry_reason: "Sterilization validity expired" }
          : p
      );
      const newAlert = {
        id: Date.now(),
        title: `Tray ${targetPack.pack_id} BLOCKED — Expired`,
        message: `Tray ${targetPack.pack_id} has been blocked. Sterilization validity expired. Cannot be assigned to OT.`,
        severity: "critical",
        department: "CSSD",
        source: "AI Sterile Pack Guard",
        resolved: false,
        created_at: new Date().toISOString(),
        why: "Sterilization validity period has elapsed. Pack must be re-sterilized before use.",
        impact: "OT assignment blocked. Surgery may be delayed.",
        recommendation: `Re-sterilize tray ${targetPack.pack_id} immediately or assign an alternative tray.`,
      };
      return {
        ...state,
        packs: updatedPacks,
        alerts: [newAlert, ...state.alerts],
        events: [{ id: Date.now(), ts: Date.now(), text: `BLOCKED: Tray ${targetPack.pack_id} expired — reassignment required`, type: "critical" }, ...state.events].slice(0, 50),
        aiActivity: [{ id: Date.now(), ts: Date.now(), text: `AI Sterile Pack Guard blocked ${targetPack.pack_id} — expired`, type: "critical" }, ...state.aiActivity].slice(0, 20),
      };
    }

    // --------------------------------------------------------
    // DEMO: DISABLE CSSD SERVICE
    // --------------------------------------------------------
    case ACTIONS.DISABLE_CSSD_SERVICE:
      return {
        ...state,
        cssdDegraded: true,
        cssdLastSync: new Date().toLocaleTimeString("en-US", { hour12: false }),
        cssdQueuedEvents: 7,
        events: [{ id: Date.now(), ts: Date.now(), text: "CSSD service unavailable — degraded mode active", type: "critical" }, ...state.events].slice(0, 50),
        aiActivity: [{ id: Date.now(), ts: Date.now(), text: "CSSD degraded mode — last state preserved", type: "warning" }, ...state.aiActivity].slice(0, 20),
        alerts: [{
          id: Date.now(),
          title: "CSSD Service Degraded",
          message: "CSSD service is unavailable. Last known state preserved. 7 events queued for reconciliation.",
          severity: "critical",
          department: "CSSD",
          source: "System Monitor",
          resolved: false,
          created_at: new Date().toISOString(),
          why: "CSSD backend service connection lost.",
          impact: "Instrument tracking paused. OT assignments may be affected.",
          recommendation: "Restore CSSD service connection. Manual verification required for active trays.",
        }, ...state.alerts],
      };

    case ACTIONS.RESTORE_CSSD_SERVICE:
      return {
        ...state,
        cssdDegraded: false,
        cssdQueuedEvents: 0,
        events: [{ id: Date.now(), ts: Date.now(), text: "CSSD service restored — reconciling 7 queued events", type: "success" }, ...state.events].slice(0, 50),
        aiActivity: [{ id: Date.now(), ts: Date.now(), text: "CSSD service restored — state reconciled", type: "success" }, ...state.aiActivity].slice(0, 20),
      };

    // --------------------------------------------------------
    // DEMO: MAKE DIAGNOSTIC PENDING
    // --------------------------------------------------------
    case ACTIONS.MAKE_DIAGNOSTIC_PENDING: {
      const surgicalPatient = state.patients.find((p) => p.care_pathway === "Planned Surgery" && !p._demo);
      if (!surgicalPatient) return state;
      const updatedPatients = state.patients.map((p) =>
        p.patient_id === surgicalPatient.patient_id
          ? { ...p, tests: false, current_stage: "Diagnostics Pending", status: "At Risk" }
          : p
      );
      const newAlert = {
        id: Date.now(),
        title: `Diagnostic Report Pending — ${surgicalPatient.patient_id}`,
        message: `Patient ${surgicalPatient.name} (${surgicalPatient.patient_id}) has incomplete diagnostic tests. Surgery cannot proceed.`,
        severity: "warning",
        department: "Diagnostics",
        source: "Demo Intelligence",
        resolved: false,
        created_at: new Date().toISOString(),
        why: "Required pre-operative diagnostic tests have not been completed.",
        impact: "Surgery blocked until diagnostics are cleared. OT slot may be wasted.",
        recommendation: "Expedite diagnostic tests for patient. Notify attending physician.",
      };
      return {
        ...state,
        patients: updatedPatients,
        alerts: [newAlert, ...state.alerts],
        events: [{ id: Date.now(), ts: Date.now(), text: `${surgicalPatient.patient_id} diagnostics pending — surgery blocked`, type: "warning" }, ...state.events].slice(0, 50),
        aiActivity: [{ id: Date.now(), ts: Date.now(), text: `Detected diagnostic gap for ${surgicalPatient.patient_id}`, type: "warning" }, ...state.aiActivity].slice(0, 20),
      };
    }

    default:
      return state;
  }
}

// ============================================================
// CONTEXT
// ============================================================

const HospitalContext = createContext(null);

// ============================================================
// PROVIDER
// ============================================================

export function HospitalProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
  const seedingRef = useRef({ patients: false, theatres: false, packs: false });

  // ----------------------------------------------------------
  // SEED DATA DEFINITIONS
  // ----------------------------------------------------------

  const DEFAULT_PATIENTS = [
    { patient_id: "P101", name: "Arun Kumar", age: 45, gender: "Male", patient_type: "Inpatient Admission", department: "Orthopedics", care_pathway: "Planned Surgery", documents: true, consent: true, tests: true, current_stage: "Pre-Op", status: "Ready" },
    { patient_id: "P102", name: "Priya Sharma", age: 52, gender: "Female", patient_type: "Inpatient Admission", department: "Orthopedics", care_pathway: "Planned Surgery", documents: true, consent: false, tests: true, current_stage: "Pre-Op", status: "At Risk" },
    { patient_id: "P103", name: "Rahul Singh", age: 38, gender: "Male", patient_type: "Emergency", department: "Emergency Medicine", care_pathway: "Emergency", documents: false, consent: false, tests: false, current_stage: "Emergency Assessment", status: "Critical" },
    { patient_id: "P104", name: "Meera Patel", age: 41, gender: "Female", patient_type: "Inpatient Admission", department: "General Surgery", care_pathway: "Planned Surgery", documents: true, consent: true, tests: true, current_stage: "Pre-Op", status: "At Risk" },
    { patient_id: "P105", name: "Vikram Nair", age: 60, gender: "Male", patient_type: "Inpatient Admission", department: "Cardiology", care_pathway: "Planned Surgery", documents: true, consent: true, tests: true, current_stage: "Consultation", status: "Ready" },
  ];

  const DEFAULT_THEATRES = [
    { ot_id: "OT-1", name: "Operating Theatre 1", location: "Block A", status: "Available", current_surgery: null, next_surgery: "Knee Replacement" },
    { ot_id: "OT-2", name: "Operating Theatre 2", location: "Block A", status: "Scheduled", current_surgery: null, next_surgery: "Laparoscopy" },
    { ot_id: "OT-3", name: "Operating Theatre 3", location: "Block B", status: "In Surgery", current_surgery: "CABG", next_surgery: null },
    { ot_id: "OT-4", name: "Operating Theatre 4", location: "Block B", status: "Available", current_surgery: null, next_surgery: null },
  ];

  const DEFAULT_PACKS = [
    { pack_id: "TRAY-27", instrument_set: "General Laparoscopy Set", patient_id: "P104", care_pathway: "Planned Surgery", surgery_reason: "Laparoscopy", location: "Sterilization Unit", status: "Sterilizing" },
    { pack_id: "TRAY-28", instrument_set: "Orthopedic Knee Set", patient_id: "P101", care_pathway: "Planned Surgery", surgery_reason: "Knee Replacement", location: "CSSD Storage", status: "Ready" },
    { pack_id: "TRAY-29", instrument_set: "Cardiac Surgery Set", patient_id: "P103", care_pathway: "Planned Surgery", surgery_reason: "CABG", location: "Operating Theatre", status: "Delivered" },
    { pack_id: "TRAY-30", instrument_set: "Hip Replacement Set", patient_id: "P102", care_pathway: "Planned Surgery", surgery_reason: "Hip Replacement", location: "CSSD Storage", status: "Ready" },
    { pack_id: "TRAY-31", instrument_set: "General Surgery Set", patient_id: "P105", care_pathway: "Planned Surgery", surgery_reason: "General Surgery", location: "CSSD Storage", status: "Ready" },
  ];

  // ----------------------------------------------------------
  // LOAD + SEED PATIENTS
  // ----------------------------------------------------------

  const loadPatients = useCallback(async () => {
    dispatch({ type: ACTIONS.SET_LOADING, payload: { key: "patients", value: true } });
    try {
      const res = await fetch(`${API_BASE}/api/patients`);
      if (!res.ok) throw new Error(`${res.status}`);
      const data = await res.json();
      const list = Array.isArray(data) ? data : [];

      if (list.length === 0 && !seedingRef.current.patients) {
        seedingRef.current.patients = true;
        for (const p of DEFAULT_PATIENTS) {
          await fetch(`${API_BASE}/api/patients`, {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p),
          }).catch(() => {});
        }
        const res2 = await fetch(`${API_BASE}/api/patients`);
        const data2 = await res2.json();
        dispatch({ type: ACTIONS.SET_PATIENTS, payload: Array.isArray(data2) ? data2 : DEFAULT_PATIENTS });
      } else {
        dispatch({ type: ACTIONS.SET_PATIENTS, payload: list.length > 0 ? list : DEFAULT_PATIENTS });
      }
    } catch {
      dispatch({ type: ACTIONS.SET_PATIENTS, payload: DEFAULT_PATIENTS });
      dispatch({ type: ACTIONS.SET_ERROR, payload: { key: "patients", value: "Backend unavailable — using demo data" } });
    } finally {
      dispatch({ type: ACTIONS.SET_LOADING, payload: { key: "patients", value: false } });
    }
  }, []);

  // ----------------------------------------------------------
  // LOAD + SEED THEATRES
  // ----------------------------------------------------------

  const loadTheatres = useCallback(async () => {
    dispatch({ type: ACTIONS.SET_LOADING, payload: { key: "theatres", value: true } });
    try {
      const res = await fetch(`${API_BASE}/api/operating-theatres`);
      if (!res.ok) throw new Error(`${res.status}`);
      const data = await res.json();
      const list = Array.isArray(data) ? data : [];

      if (list.length === 0 && !seedingRef.current.theatres) {
        seedingRef.current.theatres = true;
        for (const t of DEFAULT_THEATRES) {
          await fetch(`${API_BASE}/api/operating-theatres`, {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(t),
          }).catch(() => {});
        }
        const res2 = await fetch(`${API_BASE}/api/operating-theatres`);
        const data2 = await res2.json();
        dispatch({ type: ACTIONS.SET_THEATRES, payload: Array.isArray(data2) ? data2 : DEFAULT_THEATRES });
      } else {
        dispatch({ type: ACTIONS.SET_THEATRES, payload: list.length > 0 ? list : DEFAULT_THEATRES });
      }
    } catch {
      dispatch({ type: ACTIONS.SET_THEATRES, payload: DEFAULT_THEATRES });
      dispatch({ type: ACTIONS.SET_ERROR, payload: { key: "theatres", value: "Backend unavailable — using demo data" } });
    } finally {
      dispatch({ type: ACTIONS.SET_LOADING, payload: { key: "theatres", value: false } });
    }
  }, []);

  // ----------------------------------------------------------
  // LOAD + SEED PACKS
  // ----------------------------------------------------------

  const loadPacks = useCallback(async () => {
    dispatch({ type: ACTIONS.SET_LOADING, payload: { key: "packs", value: true } });
    try {
      const res = await fetch(`${API_BASE}/api/packs`);
      if (!res.ok) throw new Error(`${res.status}`);
      const data = await res.json();
      const list = Array.isArray(data) ? data : [];

      if (list.length === 0 && !seedingRef.current.packs) {
        seedingRef.current.packs = true;
        for (const p of DEFAULT_PACKS) {
          await fetch(`${API_BASE}/api/packs`, {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p),
          }).catch(() => {});
        }
        const res2 = await fetch(`${API_BASE}/api/packs`);
        const data2 = await res2.json();
        dispatch({ type: ACTIONS.SET_PACKS, payload: Array.isArray(data2) ? data2 : DEFAULT_PACKS });
      } else {
        dispatch({ type: ACTIONS.SET_PACKS, payload: list.length > 0 ? list : DEFAULT_PACKS });
      }
    } catch {
      dispatch({ type: ACTIONS.SET_PACKS, payload: DEFAULT_PACKS });
      dispatch({ type: ACTIONS.SET_ERROR, payload: { key: "packs", value: "Backend unavailable — using demo data" } });
    } finally {
      dispatch({ type: ACTIONS.SET_LOADING, payload: { key: "packs", value: false } });
    }
  }, []);

  // ----------------------------------------------------------
  // LOAD ALERTS
  // ----------------------------------------------------------

  const loadAlerts = useCallback(async () => {
    dispatch({ type: ACTIONS.SET_LOADING, payload: { key: "alerts", value: true } });
    try {
      const res = await fetch(`${API_BASE}/api/alerts`);
      if (!res.ok) throw new Error(`${res.status}`);
      const data = await res.json();
      dispatch({ type: ACTIONS.SET_ALERTS, payload: Array.isArray(data) ? data : [] });
    } catch {
      dispatch({ type: ACTIONS.SET_ALERTS, payload: [] });
    } finally {
      dispatch({ type: ACTIONS.SET_LOADING, payload: { key: "alerts", value: false } });
    }
  }, []);

  // ----------------------------------------------------------
  // INITIAL LOAD
  // ----------------------------------------------------------

  useEffect(() => {
    loadPatients();
    loadTheatres();
    loadPacks();
    loadAlerts();
  }, [loadPatients, loadTheatres, loadPacks, loadAlerts]);

  // ----------------------------------------------------------
  // PATCH PATIENT
  // ----------------------------------------------------------

  const patchPatient = useCallback(async (patientId, updates) => {
    try {
      const res = await fetch(`${API_BASE}/api/patients/${encodeURIComponent(patientId)}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(updates),
      });
      if (res.ok) {
        const updated = await res.json();
        dispatch({ type: ACTIONS.UPDATE_PATIENT, payload: updated });
        return updated;
      }
    } catch {}
    // Optimistic fallback
    dispatch({ type: ACTIONS.UPDATE_PATIENT, payload: { patient_id: patientId, ...updates } });
  }, []);

  // ----------------------------------------------------------
  // PATCH THEATRE
  // ----------------------------------------------------------

  const patchTheatre = useCallback(async (otId, updates) => {
    try {
      const res = await fetch(`${API_BASE}/api/operating-theatres/${encodeURIComponent(otId)}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(updates),
      });
      if (res.ok) {
        const updated = await res.json();
        dispatch({ type: ACTIONS.UPDATE_THEATRE, payload: updated });
        return updated;
      }
    } catch {}
    dispatch({ type: ACTIONS.UPDATE_THEATRE, payload: { ot_id: otId, ...updates } });
  }, []);

  // ----------------------------------------------------------
  // PATCH PACK
  // ----------------------------------------------------------

  const patchPack = useCallback(async (packId, updates) => {
    try {
      const res = await fetch(`${API_BASE}/api/packs/${encodeURIComponent(packId)}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(updates),
      });
      if (res.ok) {
        const updated = await res.json();
        dispatch({ type: ACTIONS.UPDATE_PACK, payload: updated });
        return updated;
      }
    } catch {}
    dispatch({ type: ACTIONS.UPDATE_PACK, payload: { pack_id: packId, ...updates } });
  }, []);

  // ----------------------------------------------------------
  // RESOLVE ALERT
  // ----------------------------------------------------------

  const resolveAlert = useCallback(async (alertId) => {
    try {
      const res = await fetch(`${API_BASE}/api/alerts/${alertId}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ resolved: true }),
      });
      if (res.ok) {
        const updated = await res.json();
        dispatch({ type: ACTIONS.UPDATE_ALERT, payload: updated });
        return;
      }
    } catch {}
    dispatch({ type: ACTIONS.UPDATE_ALERT, payload: { id: alertId, resolved: true } });
  }, []);

  // ----------------------------------------------------------
  // CREATE ALERT (backend + store)
  // ----------------------------------------------------------

  const createAlert = useCallback(async (alertData) => {
    try {
      const res = await fetch(`${API_BASE}/api/alerts`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: alertData.title, message: alertData.message,
          severity: alertData.severity || "info",
          department: alertData.department || "System",
          source: alertData.source || "SurgiFlow AI",
        }),
      });
      if (res.ok) {
        const created = await res.json();
        dispatch({ type: ACTIONS.ADD_ALERT, payload: created });
        return created;
      }
    } catch {}
    const localAlert = { id: Date.now(), ...alertData, resolved: false, created_at: new Date().toISOString() };
    dispatch({ type: ACTIONS.ADD_ALERT, payload: localAlert });
    return localAlert;
  }, []);

  // ----------------------------------------------------------
  // ADD EVENT TO STREAM
  // ----------------------------------------------------------

  const addEvent = useCallback((text, type = "info") => {
    dispatch({ type: ACTIONS.ADD_EVENT, payload: { text, type } });
  }, []);

  // ----------------------------------------------------------
  // ADD AI ACTIVITY
  // ----------------------------------------------------------

  const addAIActivity = useCallback((text, type = "info") => {
    dispatch({ type: ACTIONS.ADD_AI_ACTIVITY, payload: { text, type } });
  }, []);

  const value = {
    state,
    dispatch,
    // Convenience loaders
    loadPatients,
    loadTheatres,
    loadPacks,
    loadAlerts,
    // Mutators
    patchPatient,
    patchTheatre,
    patchPack,
    resolveAlert,
    createAlert,
    addEvent,
    addAIActivity,
  };

  return React.createElement(HospitalContext.Provider, { value }, children);
}

// ============================================================
// HOOK
// ============================================================

export function useHospital() {
  const ctx = useContext(HospitalContext);
  if (!ctx) throw new Error("useHospital must be used inside HospitalProvider");
  return ctx;
}
