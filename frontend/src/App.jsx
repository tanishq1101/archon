import { Suspense, lazy, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
import { Spinner } from "@/components/common/States";
import Landing from "@/pages/Landing";

const AuthPage = lazy(() => import("@/pages/AuthPage"));
const Legal = lazy(() => import("@/pages/Legal"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const AppShell = lazy(() => import("@/components/layout/AppShell"));
const CommandCenter = lazy(() => import("@/pages/app/CommandCenter"));
const Missions = lazy(() => import("@/pages/app/Missions"));
const NewMission = lazy(() => import("@/pages/app/NewMission"));
const MissionDetail = lazy(() => import("@/pages/app/MissionDetail"));
const Vault = lazy(() => import("@/pages/app/Vault"));
const ReviewGate = lazy(() => import("@/pages/app/ReviewGate"));
const Community = lazy(() => import("@/pages/app/Community"));
const Blueprints = lazy(() => import("@/pages/app/Blueprints"));
const Guilds = lazy(() => import("@/pages/app/Guilds"));

function FullScreenLoader() {
  return (
    <div className="grid min-h-screen place-items-center bg-paper text-ink">
      <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3">
        <Spinner className="h-4 w-4 text-sig" /> Preparing Archon Workspace
      </div>
    </div>
  );
}

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const targetId = hash.replace(/^#/, "");
      const attemptScroll = () => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
          return true;
        }
        return false;
      };
      if (!attemptScroll()) {
        const timer = setTimeout(attemptScroll, 120);
        return () => clearTimeout(timer);
      }
      return undefined;
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    return undefined;
  }, [pathname, hash]);

  return null;
}

function Protected({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />;
  return children;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ScrollManager />
      <Suspense fallback={<FullScreenLoader />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/sign-in/*" element={<AuthPage mode="sign-in" />} />
          <Route path="/sign-up/*" element={<AuthPage mode="sign-up" />} />
          <Route path="/privacy" element={<Legal kind="privacy" />} />
          <Route path="/privacy-policy" element={<Legal kind="privacy" />} />
          <Route path="/terms" element={<Legal kind="terms" />} />
          <Route path="/terms-and-conditions" element={<Legal kind="terms" />} />
          <Route
            path="/app"
            element={
              <Protected>
                <AppShell />
              </Protected>
            }
          >
            <Route index element={<CommandCenter />} />
            <Route path="missions" element={<Missions />} />
            <Route path="missions/new" element={<NewMission />} />
            <Route path="missions/:id" element={<MissionDetail />} />
            <Route path="vault" element={<Vault />} />
            <Route path="review" element={<ReviewGate />} />
            <Route path="community" element={<Community />} />
            <Route path="blueprints" element={<Blueprints />} />
            <Route path="guilds" element={<Guilds />} />
          </Route>
          {/* Preserve legacy routes */}
          <Route path="/auth" element={<Navigate to="/sign-in" replace />} />
          <Route path="/dashboard" element={<Navigate to="/app" replace />} />
          <Route path="/architect" element={<Navigate to="/app/missions/new" replace />} />
          <Route path="/sprint" element={<Navigate to="/app/missions" replace />} />
          <Route path="/memory" element={<Navigate to="/app/vault" replace />} />
          <Route path="/cto" element={<Navigate to="/app/review" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <Toaster
        theme="light"
        position="bottom-right"
        toastOptions={{
          className: "!rounded-2xl !border !border-line !bg-paper-50 !text-ink !shadow-card !font-sans",
          classNames: {
            description: "!text-ink-3",
            success: "!border-l-4 !border-l-go",
            error: "!border-l-4 !border-l-stop",
            warning: "!border-l-4 !border-l-caution",
          },
        }}
      />
    </ErrorBoundary>
  );
}
