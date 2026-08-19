/**
 * SURGIFLOW AI — APP ROOT
 * Dark command-center shell.
 * Wraps everything in HospitalProvider for shared state.
 */

import { useState, Suspense, lazy } from "react";
import { HospitalProvider } from "./store/hospitalStore";
import Navigation from "./components/Navigation";
import CustomCursor from "./components/interaction/CustomCursor";
import CommandPalette from "./components/ui/CommandPalette";

// Pages — lazy loaded for performance
const CommandCenter = lazy(() => import("./pages/CommandCenter"));
const Workflow = lazy(() => import("./pages/Workflow"));
const Patients = lazy(() => import("./pages/Patients"));
const OperatingTheatres = lazy(() => import("./pages/OperatingTheatres"));
const CSSD = lazy(() => import("./pages/CSSD"));
const Alerts = lazy(() => import("./pages/Alerts"));
const AICopilot = lazy(() => import("./pages/AICopilot"));
const Predictions = lazy(() => import("./pages/Predictions"));
const Simulation = lazy(() => import("./pages/Simulation"));
const Analytics = lazy(() => import("./pages/Analytics"));

function PageLoader() {
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "center",
      minHeight: "60vh", gap: 10, color: "#22D3EE", fontSize: 13,
    }}>
      <span style={{ fontSize: 20 }}>⬡</span>
      Loading module...
    </div>
  );
}

function AppContent() {
  const [currentPage, setCurrentPage] = useState("command");

  const navigate = (page) => setCurrentPage(page);

  const renderPage = () => {
    switch (currentPage) {
      case "command":    return <CommandCenter onNavigate={navigate} />;
      case "workflow":   return <Workflow />;
      case "patients":   return <Patients />;
      case "operating":  return <OperatingTheatres />;
      case "cssd":       return <CSSD />;
      case "alerts":     return <Alerts />;
      case "copilot":    return <AICopilot />;
      case "predictions":return <Predictions />;
      case "simulation": return <Simulation />;
      case "analytics":  return <Analytics />;
      default:           return <CommandCenter onNavigate={navigate} />;
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--sf-bg)" }}>
      {/* Custom cursor — replaces native browser arrow */}
      <CustomCursor />

      {/* Sidebar navigation */}
      <Navigation currentPage={currentPage} onNavigate={navigate} />

      {/* Command palette (Ctrl+K) */}
      <CommandPalette onNavigate={navigate} />

      {/* Main content */}
      <main className="sf-main" role="main">
        <Suspense fallback={<PageLoader />}>
          {renderPage()}
        </Suspense>
      </main>
    </div>
  );
}

function App() {
  return (
    <HospitalProvider>
      <AppContent />
    </HospitalProvider>
  );
}

export default App;
