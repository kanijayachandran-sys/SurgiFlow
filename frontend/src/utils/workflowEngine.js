export function evaluateWorkflow(workflow) {
  if (!workflow) {
    return {
      status: "Blocked",
      message: "No workflow provided",
      nextAction: "Create a patient workflow",
    };
  }

  // =========================
  // PATIENT CHECK
  // =========================

  const documentsReady =
    workflow.patient?.documents === true;

  const consentReady =
    workflow.patient?.consent === true;

  const testsReady =
    workflow.patient?.tests === true;

  const patientChecks = [
    documentsReady,
    consentReady,
    testsReady,
  ];

  const missingItems = [];

  if (!documentsReady) missingItems.push("patient documents");
  if (!consentReady) missingItems.push("surgical consent");
  if (!testsReady) missingItems.push("required tests");

  const missingCount = patientChecks.filter(
    (item) => !item
  ).length;

  let patientStatus = "Ready";

  if (missingCount >= 2) {
    patientStatus = "Blocked";
  } else if (missingCount === 1) {
    patientStatus = "At Risk";
  }

  // =========================
  // OPERATING THEATRE CHECK
  // =========================

  const theatreAvailable =
    workflow.operatingTheatre?.available === true;

  const theatreEquipmentReady =
    workflow.operatingTheatre?.equipmentReady === true;

  const theatreStaffReady =
    workflow.operatingTheatre?.staffReady === true;

  let operatingTheatreStatus = "Ready";

  if (!theatreAvailable) {
    operatingTheatreStatus = "Blocked";
  } else if (
    !theatreEquipmentReady ||
    !theatreStaffReady
  ) {
    operatingTheatreStatus = "At Risk";
  }

  // =========================
  // CSSD CHECK
  // =========================

  const instrumentsAvailable =
    workflow.cssd?.instrumentsAvailable === true;

  const sterilizationComplete =
    workflow.cssd?.sterilizationComplete === true;

  let cssdStatus = "Ready";

  if (!instrumentsAvailable) {
    cssdStatus = "Blocked";
  } else if (!sterilizationComplete) {
    cssdStatus = "At Risk";
  }

  // =========================
  // FINAL WORKFLOW STATUS
  // =========================

  let surgeryStatus = "Ready";

  if (
    patientStatus === "Blocked" ||
    operatingTheatreStatus === "Blocked" ||
    cssdStatus === "Blocked"
  ) {
    surgeryStatus = "Blocked";
  } else if (
    patientStatus === "At Risk" ||
    operatingTheatreStatus === "At Risk" ||
    cssdStatus === "At Risk"
  ) {
    surgeryStatus = "At Risk";
  }

  // =========================
  // NEXT ACTION
  // =========================

  let nextAction = "Proceed with surgery preparation";

  if (!documentsReady) {
    nextAction = "Complete patient documents";
  } else if (!consentReady) {
    nextAction = "Obtain surgical consent";
  } else if (!testsReady) {
    nextAction = "Complete required tests";
  } else if (!theatreAvailable) {
    nextAction = "Allocate an available operating theatre";
  } else if (!theatreEquipmentReady) {
    nextAction = "Complete OT equipment preparation";
  } else if (!theatreStaffReady) {
    nextAction = "Confirm OT staff availability";
  } else if (!instrumentsAvailable) {
    nextAction = "Arrange required CSSD instruments";
  } else if (!sterilizationComplete) {
    nextAction = "Complete instrument sterilization";
  }

  // =========================
  // MESSAGE
  // =========================

  let message;

  if (surgeryStatus === "Ready") {
    message =
      "All surgical workflow requirements are ready.";
  } else if (surgeryStatus === "At Risk") {
    message =
      "Some workflow requirements need attention.";
  } else {
    message =
      "Surgery cannot proceed until critical requirements are completed.";
  }

  // =========================
  // FINAL RESULT
  // =========================

  return {
    status: surgeryStatus,
    message,
    nextAction,

    missingItems,

    patient: {
      status: patientStatus,
    },

    operatingTheatre: {
      status: operatingTheatreStatus,
    },

    cssd: {
      status: cssdStatus,
    },

    surgery: {
      status: surgeryStatus,
    },
  };
}