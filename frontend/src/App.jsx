import { Suspense, lazy, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
import { PageLoader } from "@/components/common/Loaders";

const Landing = lazy(() => import("@/pages/Landing"));
const Workflow = lazy(() => import("@/pages/Workflow"));
const PublicBlueprints = lazy(() => import("@/pages/PublicBlueprints"));
const Security = lazy(() => import("@/pages/Security"));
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

function ScrollManager() {
  const { pathname, hash, key } = useLocation();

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
      if (attemptScroll()) return undefined;
      let tries = 0;
      const timer = setInterval(() => {
        tries += 1;
        if (attemptScroll() || tries >= 12) clearInterval(timer);
      }, 60);
      return () => clearInterval(timer);
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    return undefined;
  }, [pathname, hash, key]);

  return null;
}

function Protected({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/sign-in" replace state={{ from: location.pathname + location.search }} />;
  return children;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ScrollManager />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/how-it-works" element={<Workflow />} />
          <Route path="/blueprints" element={<PublicBlueprints />} />
          <Route path="/security" element={<Security />} />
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
          {/* Preserve legacy & friendly alias routes */}
          <Route path="/workflow" element={<Navigate to="/how-it-works" replace />} />
          <Route path="/docs" element={<Navigate to="/how-it-works" replace />} />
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
        position="top-center"
        visibleToasts={1}
        duration={2600}
        toastOptions={{
          className: "!rounded-xl !border !border-line !bg-paper-50 !text-ink !shadow-card !font-sans",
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
