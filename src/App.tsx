import * as React from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
// Use React namespace for types (avoid named imports that can conflict with TS)
import { FinanceProvider, useFinance } from "@/context/FinanceContext";
import ErrorOverlay from "@/components/ErrorOverlay";
import { getSettings } from "@/lib/storage";
import LoadingSplash from "./components/LoadingSplash";
import { migrateToLuxuryFormat } from './utils/migration';
import Welcome from "./pages/Welcome";
import Dashboard from "./pages/Dashboard";
import SalesCalendar from "./pages/SalesCalendar";
import DayDetail from "./pages/DayDetail";
import Products from "./pages/Products";
import Reports from "./pages/Reports";
import MonthlyReport from "./pages/MonthlyReport";
import AnnualReport from "./pages/AnnualReport";
import Settings from "./pages/Settings";
import Fiscality from "./pages/Fiscality";
import Transfers from "./pages/Transfers";
import GuichetExpress from "./pages/GuichetExpress";
import TransfersCalendar from "./pages/TransfersCalendar";
import TransferDayDetail from "./pages/TransferDayDetail";
import TransferMonthlyReport from "./pages/TransferMonthlyReport";
import TransferAnnualReport from "./pages/TransferAnnualReport";
import Accounting from "./pages/Accounting";
import SaisieComptable from "./pages/SaisieComptable";
import TestSimulation from "./pages/TestSimulation";
import Suppliers from "./pages/Suppliers";
import NotFound from "./pages/NotFound";
import Donations from "./pages/Donations";
import Members from "./pages/Members";
import Projects from "./pages/Projects";
import Clients from "./pages/Clients";
import ArchivesRecus from "./pages/ArchivesRecus";
import JournalDesFlux from "./pages/JournalDesFlux";
import LuxuryDashboard from "./components/LuxuryDashboard";


const queryClient = new QueryClient();

class ErrorBoundary extends (React as any).Component<{ children: React.ReactNode }, { hasError: boolean; error: Error | null }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    (this as any).state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  // Use `any` for errorInfo to avoid depending on a specific React type name
  componentDidCatch(error: Error, errorInfo: any) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background p-4">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-foreground mb-4">⚠️ Une erreur est survenue</h1>
            <p className="text-muted-foreground mb-4">{this.state.error?.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
            >
              Recharger l'application
            </button>
            <details className="mt-6 text-left bg-muted p-4 rounded-md">
              <summary className="cursor-pointer font-semibold text-foreground">Détails de l'erreur</summary>
              <pre className="mt-2 text-xs text-muted-foreground overflow-auto max-h-48">
                {this.state.error?.stack}
              </pre>
            </details>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const App = () => {
  const [showSplash, setShowSplash] = React.useState(true);

  React.useEffect(() => {
    // Run migration at startup (safe, idempotent)
    try { migrateToLuxuryFormat(); } catch (e) { console.warn('Migration failed', e); }
    const t = setTimeout(() => setShowSplash(false), 1200);
    return () => clearTimeout(t);
  }, []);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <FinanceProvider>
          <AppContent showSplash={showSplash} />
        </FinanceProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

// 🔴 Composant interne qui affiche l'ErrorOverlay automatiquement
const AppContent = ({ showSplash }: { showSplash: boolean }) => {
  const { showErrorOverlay, setShowErrorOverlay, errorOverlayData } = useFinance();
  const settings = getSettings();

  return (
    <>
      <Toaster />
      <Sonner />
      
      {/* 🔴 Overlay d'erreur critique (Retraits caisse insuffisants) */}
      {errorOverlayData && (
        <ErrorOverlay
          isVisible={showErrorOverlay}
          montant={errorOverlayData.montant}
          soldeActuel={errorOverlayData.soldeActuel}
          manquant={errorOverlayData.manquant}
          currencySymbol={settings.currency_symbol}
          onClose={() => setShowErrorOverlay(false)}
        />
      )}
      
      {showSplash && <LoadingSplash />}
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Welcome />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/calendar" element={<SalesCalendar />} />
          <Route path="/day/:date" element={<DayDetail />} />
          <Route path="/products" element={<Products />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/reports/month/:monthYear" element={<MonthlyReport />} />
          <Route path="/reports/annual/:year" element={<AnnualReport />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/fiscality" element={<Fiscality />} />
          <Route path="/accounting" element={<Accounting />} />
          <Route path="/saisie-comptable" element={<SaisieComptable />} />
          <Route path="/test-simulation" element={<TestSimulation />} />
          <Route path="/suppliers" element={<Suppliers />} />
          <Route path="/transfers" element={<Transfers />} />
          <Route path="/transfers/journal" element={<JournalDesFlux />} />
          <Route path="/archives" element={<ArchivesRecus />} />
          <Route path="/transfers/calendar" element={<TransfersCalendar />} />
          <Route path="/transfers/day/:date" element={<TransferDayDetail />} />
          <Route path="/transfers/reports/month/:monthYear" element={<TransferMonthlyReport />} />
          <Route path="/transfers/reports/annual/:year" element={<TransferAnnualReport />} />
          <Route path="/guichet-express" element={<GuichetExpress />} />
          <Route path="/luxury" element={<LuxuryDashboard />} />
          {/* Gestion des soldes */}

          {/* Nouvelles pages pour entités sociales */}
          <Route path="/donations" element={<Donations />} />
          <Route path="/members" element={<Members />} />
          <Route path="/projects" element={<Projects />} />
          {/* Nouvelles pages pour entreprises */}
          <Route path="/clients" element={<Clients />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </>
  );
};

export default App;
