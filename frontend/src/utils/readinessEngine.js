/**
 * SURGIFLOW AI — READINESS + DEPENDENCY ENGINE
 *
 * Deterministic demo intelligence.
 * Structured so a real ML model can replace scoring logic later.
 * Never claims to be a trained ML model.
 */

// ============================================================
// PATIENT READINESS SCORE
// Returns 0–100 with checklist items
// ============================================================

export function calcPatientReadiness(patient, packs = []) {
  if (!patient) return { score: 0, items: [], critical: [] };

  const items = [];
  let total = 0;
  let earned = 0;

  function check(label, passed, weight = 1, critical = false) {
    total += weight;
    if (passed) earned += weight;
    items.push({ label, passed, critical });
  }

  check("Admission complete", !!patient.patient_id, 1);
  check("Documents verified", patient.documents === true, 2, true);
  check("Consent obtained", patient.consent === true, 2, true);
  check("Pre-op tests done", patient.tests === true, 2, true);
  check("Department assigned", !!patient.department, 1);
  check("Care pathway set", !!patient.care_pathway, 1);

  // Check CSSD tray availability for surgical patients
  const isSurgical = patient.care_pathway === "Planned Surgery";
  if (isSurgical) {
    const linkedPack = packs.find((p) => p.patient_id === patient.patient_id);
    const trayReady = linkedPack && linkedPack.status === "Ready";
    const trayDelivered = linkedPack && linkedPack.status === "Delivered";
    check("CSSD tray available", !!(trayReady || trayDelivered), 3, true);
    check("Anaesthesia (demo)", true, 1);
    check("Blood availability (demo)", true, 1);
    check("Surgeon assigned (demo)", true, 1);
  }

  const score = total > 0 ? Math.round((earned / total) * 100) : 0;
  const criticalItems = items.filter((i) => i.critical && !i.passed);

  return { score, items, critical: criticalItems };
}

// ============================================================
// OT READINESS SCORE
// Returns 0–100 with matrix row data
// ============================================================

export function calcOTReadiness(theatre, patients = [], packs = []) {
  if (!theatre) return { score: 0, items: [], critical: [] };

  const items = [];
  let total = 0;
  let earned = 0;

  function check(label, passed, weight = 1, critical = false) {
    total += weight;
    if (passed) earned += weight;
    items.push({ label, passed, critical });
  }

  const isOccupied = theatre.status === "In Surgery" || theatre.status === "Scheduled";

  // Find the patient linked to this OT via next_surgery / current_surgery
  const linkedPatient = patients.find((p) => {
    const surgery = theatre.current_surgery || theatre.next_surgery || "";
    return (
      p.care_pathway === "Planned Surgery" &&
      (surgery.toLowerCase().includes(p.name?.split(" ")[0]?.toLowerCase() || "___") ||
        p.current_stage === "Pre-Op" || p.current_stage === "Scheduled for Surgery")
    );
  }) || patients.find((p) => p.care_pathway === "Planned Surgery");

  // Theatre checks
  check("OT Available / Scheduled", !!theatre.status && theatre.status !== "Maintenance", 1);
  check("Equipment ready (demo)", true, 1);
  check("Staff ready (demo)", true, 1);
  check("Cleaning complete (demo)", theatre.status !== "Cleaning", 1);

  // Patient checks
  if (linkedPatient) {
    check("Patient ready", linkedPatient.documents && linkedPatient.consent && linkedPatient.tests, 2, true);
    check("Consent verified", linkedPatient.consent === true, 2, true);
    check("Diagnostics complete", linkedPatient.tests === true, 2, true);
    check("Surgeon assigned (demo)", true, 1);
    check("Anaesthesia (demo)", true, 1);

    // CSSD check
    const linkedPack = packs.find((p) => p.patient_id === linkedPatient?.patient_id);
    const cssdOk = linkedPack && (linkedPack.status === "Ready" || linkedPack.status === "Delivered");
    check("CSSD tray ready", !!cssdOk, 3, true);
  } else {
    check("Patient assigned", false, 2, true);
    check("CSSD tray ready", false, 3, true);
    // partial credit when no patient linked
    total -= 2;
    earned -= 0;
  }

  const score = total > 0 ? Math.round((earned / total) * 100) : 0;
  const criticalItems = items.filter((i) => i.critical && !i.passed);

  return { score, items, critical: criticalItems, linkedPatient };
}

// ============================================================
// DEPENDENCY CHAIN
// Returns structured causal chain for a given entity
// ============================================================

export function buildDependencyChain(entityType, entityId, state) {
  const { patients = [], theatres = [], packs = [], alerts = [] } = state;

  if (entityType === "patient") {
    const patient = patients.find((p) => p.patient_id === entityId);
    if (!patient) return [];

    const chain = [];
    const linkedPack = packs.find((p) => p.patient_id === entityId);
    const linkedTheatre = theatres.find(
      (t) => t.status === "Scheduled" && (t.next_surgery || "").toLowerCase().includes("lapar")
    ) || theatres.find((t) => t.status === "Scheduled") || theatres[1];

    if (!patient.documents) {
      chain.push({ what: "Documents missing", why: "Patient has not completed registration documents", impact: "Workflow blocked at entry", action: "Complete patient documents" });
    }
    if (!patient.consent) {
      chain.push({ what: "Consent pending", why: "Surgical consent form not obtained", impact: "Surgery cannot be legally authorized", action: "Obtain and verify patient consent" });
    }
    if (!patient.tests) {
      chain.push({ what: "Diagnostics incomplete", why: "Required pre-operative tests pending", impact: "Surgery cannot proceed without test clearance", action: "Expedite pre-op test results" });
    }
    if (linkedPack && linkedPack.status === "Sterilizing") {
      chain.push({
        what: `CSSD Tray ${linkedPack.pack_id} not ready`,
        why: `Tray is currently sterilizing (estimated ${linkedPack.estimated_completion_min || 18} min remaining)`,
        impact: `OT assignment blocked. Surgery delayed by ~${linkedPack.estimated_completion_min || 18} min`,
        action: `Prioritize ${linkedPack.pack_id} sterilization cycle`,
      });
    }
    if (linkedPack && linkedPack.status === "Expired") {
      chain.push({
        what: `CSSD Tray ${linkedPack.pack_id} BLOCKED`,
        why: "Sterilization validity has expired",
        impact: "OT assignment blocked. Surgery cannot proceed",
        action: `Re-sterilize tray ${linkedPack.pack_id} immediately`,
      });
    }
    if (linkedTheatre && linkedTheatre.status === "At Risk") {
      chain.push({
        what: `${linkedTheatre.ot_id} at risk`,
        why: "OT readiness score below threshold due to CSSD dependency",
        impact: "Procedure start time will be delayed",
        action: "Resolve CSSD dependency or reassign to available OT",
      });
    }
    return chain;
  }

  if (entityType === "ot") {
    const theatre = theatres.find((t) => t.ot_id === entityId);
    if (!theatre) return [];

    const chain = [];
    const linkedPack = packs.find((p) => theatre.ot_id === "OT-2" ? p.pack_id === "TRAY-27" : p.status === "Sterilizing");

    if (linkedPack && linkedPack.status === "Sterilizing") {
      chain.push({
        what: `CSSD Tray ${linkedPack.pack_id} not ready`,
        why: `Sterilization ${linkedPack.sterilization_pct || 74}% complete — needs ${linkedPack.estimated_completion_min || 18} more min`,
        impact: "OT cannot be prepared. Surgery start delayed.",
        action: `Mark ${linkedPack.pack_id} as priority in CSSD queue`,
      });
    }
    if (theatre.status === "At Risk" || theatre.delay_probability > 50) {
      chain.push({
        what: `${theatre.ot_id} delay predicted`,
        why: theatre.delay_reason || "Cross-department dependency unresolved",
        impact: `${theatre.ot_id} scheduled procedure at risk. Next 2 surgeries affected.`,
        action: "Resolve dependency chain or activate contingency OT",
      });
    }
    return chain;
  }

  return [];
}

// ============================================================
// PREDICTIONS ENGINE (Demo Intelligence)
// Returns bottleneck predictions based on current state
// ============================================================

export function generatePredictions(state) {
  const { patients = [], theatres = [], packs = [] } = state;
  const predictions = [];

  // CSSD bottleneck prediction
  const sterilizingPacks = packs.filter((p) => p.status === "Sterilizing");
  if (sterilizingPacks.length > 0) {
    const urgentPack = sterilizingPacks[0];
    const linkedTheatre = theatres.find((t) => t.status === "Scheduled");
    predictions.push({
      id: "pred-cssd-1",
      type: "cssd_bottleneck",
      title: "CSSD Bottleneck Predicted",
      probability: 87,
      affectedProcedures: sterilizingPacks.length + 1,
      expectedDelayMin: 32,
      rootCause: `Tray ${urgentPack.pack_id} sterilization incomplete`,
      affectedOT: linkedTheatre?.ot_id || "OT-2",
      affectedPatient: urgentPack.patient_id,
      recommendation: `Prioritize ${urgentPack.pack_id} sterilization immediately`,
      label: "DEMO INTELLIGENCE",
    });
  }

  // OT delay prediction
  const atRiskOTs = theatres.filter((t) => t.status === "At Risk" || (t.delay_probability || 0) > 50);
  for (const ot of atRiskOTs) {
    predictions.push({
      id: `pred-ot-${ot.ot_id}`,
      type: "ot_delay",
      title: `${ot.ot_id} Delay Predicted`,
      probability: ot.delay_probability || 78,
      affectedProcedures: 2,
      expectedDelayMin: 32,
      rootCause: ot.delay_reason || "CSSD dependency unresolved",
      affectedOT: ot.ot_id,
      recommendation: `Resolve CSSD dependency for ${ot.ot_id}. Consider alternative OT.`,
      label: "DEMO INTELLIGENCE",
    });
  }

  // Patient risk prediction
  const atRiskPatients = patients.filter(
    (p) => !p.documents || !p.consent || !p.tests
  );
  if (atRiskPatients.length > 0) {
    predictions.push({
      id: "pred-patient-1",
      type: "patient_delay",
      title: `${atRiskPatients.length} Patient(s) At Risk`,
      probability: 65,
      affectedProcedures: atRiskPatients.length,
      expectedDelayMin: 20,
      rootCause: "Incomplete pre-operative requirements",
      affectedPatient: atRiskPatients[0]?.patient_id,
      recommendation: "Expedite pre-operative clearance for at-risk patients",
      label: "DEMO INTELLIGENCE",
    });
  }

  return predictions;
}

// ============================================================
// WHAT-IF SIMULATION (Demo Intelligence)
// ============================================================

export function runSimulation(scenario, state) {
  const { theatres = [], patients = [], packs = [] } = state;
  const scheduledProcedures = theatres.filter((t) => t.status === "Scheduled" || t.status === "In Surgery").length;

  if (scenario.type === "ot_unavailable") {
    const targetOT = theatres.find((t) => t.ot_id === scenario.otId);
    if (!targetOT) return null;

    const affectedCount = scheduledProcedures;
    const baseDelay = 18;
    const simulatedDelay = 63;
    const optimizedDelay = 21;

    // AI recommendations
    const surgicalPatients = patients.filter((p) => p.care_pathway === "Planned Surgery");
    const recommendations = [];
    surgicalPatients.slice(0, 2).forEach((p, i) => {
      const altOT = theatres.find((t) => t.ot_id !== scenario.otId && t.status === "Available");
      if (altOT) {
        recommendations.push(`Move ${p.patient_id} (${p.name}) → ${altOT.ot_id}`);
      }
    });

    return {
      scenario: `${scenario.otId} unavailable for ${scenario.durationHours || 2} hours`,
      current: { affectedPatients: 0, expectedDelayMin: baseDelay, otUtilization: "72%", cssdPressure: "NORMAL" },
      simulated: { affectedPatients: affectedCount, expectedDelayMin: simulatedDelay, otUtilization: "94%", cssdPressure: "HIGH" },
      optimized: { affectedPatients: Math.max(0, affectedCount - 2), expectedDelayMin: optimizedDelay, otUtilization: "86%", cssdPressure: "MEDIUM" },
      recommendations,
      label: "DEMO INTELLIGENCE",
    };
  }

  if (scenario.type === "cssd_sterilizer_unavailable") {
    const sterilizingCount = packs.filter((p) => p.status === "Sterilizing").length;
    return {
      scenario: "CSSD sterilizer offline for 1 hour",
      current: { affectedPatients: 0, expectedDelayMin: 10, otUtilization: "75%", cssdPressure: "NORMAL" },
      simulated: { affectedPatients: sterilizingCount + 2, expectedDelayMin: 75, otUtilization: "90%", cssdPressure: "CRITICAL" },
      optimized: { affectedPatients: 1, expectedDelayMin: 25, otUtilization: "80%", cssdPressure: "HIGH" },
      recommendations: ["Use pre-sterilized emergency tray set", "Reschedule non-urgent procedures", "Alert OT coordinators"],
      label: "DEMO INTELLIGENCE",
    };
  }

  if (scenario.type === "emergency_surge") {
    return {
      scenario: "Emergency surge — 3 additional patients",
      current: { affectedPatients: 0, expectedDelayMin: 0, otUtilization: "72%", cssdPressure: "NORMAL" },
      simulated: { affectedPatients: 3, expectedDelayMin: 45, otUtilization: "98%", cssdPressure: "CRITICAL" },
      optimized: { affectedPatients: 1, expectedDelayMin: 20, otUtilization: "88%", cssdPressure: "HIGH" },
      recommendations: ["Activate emergency OT-4", "Pre-position emergency CSSD trays", "Notify on-call surgical team"],
      label: "DEMO INTELLIGENCE",
    };
  }

  return null;
}
