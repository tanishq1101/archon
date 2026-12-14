import { Suspense, lazy, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, FlaskConical } from "lucide-react";
import { SignIn, SignUp } from "@clerk/react";
import Logo from "@/components/common/Logo";
import { CoreFallback } from "@/components/three/CoreFallback";
import { useAuth } from "@/context/AuthContext";
import { DEMO_MODE } from "@/lib/env";

const HeroScene = lazy(() => import("@/components/three/HeroScene"));

const clerkElements = {
  rootBox: "w-full",
  cardBox: "w-full shadow-none",
  card: "bg-transparent shadow-none border-0 p-0",
  headerTitle: "text-fog text-xl font-semibold",
  headerSubtitle: "text-fog-3",
  socialButtonsBlockButton: "border border-white/10 bg-white/[0.03] hover:bg-white/[0.06]",
  formButtonPrimary: "bg-ember hover:bg-ember-soft text-ink-950 font-medium shadow-none",
  footer: "bg-transparent",
  footerActionLink: "text-ember-soft hover:text-ember",
};

function DemoPanel() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="chip mb-5 border-amber/30 text-amber">
        <FlaskConical className="h-3.5 w-3.5" /> Local demo workspace
      </div>
      <h1 className="text-2xl font-semibold text-fog">Enter the console</h1>
      <p className="mt-3 text-sm leading-6 text-fog-3">
        No Clerk key is configured, so Archon runs with a local demo operator. This only works while the API runs outside production. Set{" "}
        <code className="font-mono text-amber">VITE_CLERK_PUBLISHABLE_KEY</code> to enable real accounts.
      </p>
      <button className="btn-primary mt-7 w-full py-3" onClick={() => navigate("/app")}>
        Continue as demo operator <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}

export default function AuthPage({ mode }) {
  const { user, demo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const next = location.state?.from || "/app";

  useEffect(() => {
    if (user && !demo) navigate(next, { replace: true });
  }, [user, demo, navigate, next]);

  return (
    <div className="grid min-h-screen bg-ink-950 lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden border-r border-white/[0.06] lg:block">
        <Suspense fallback={<CoreFallback />}>
          <HeroScene className="absolute inset-0" />
        </Suspense>
        <div className="absolute inset-0 bg-gradient-to-r from-ink-950/80 via-ink-950/20 to-transparent" />
        <div className="relative flex h-full flex-col justify-between p-10">
          <Logo />
          <div className="max-w-md">
            <p className="font-display text-4xl italic leading-tight text-fog">"A unit is done when its checks pass, not when an agent says so."</p>
            <p className="label mt-5">Archon principle 03</p>
          </div>
        </div>
      </div>
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <div className="lg:hidden">
          <Logo />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mx-auto my-auto w-full max-w-sm py-12"
        >
          {DEMO_MODE ? (
            <DemoPanel />
          ) : mode === "sign-up" ? (
            <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" fallbackRedirectUrl={next} appearance={{ elements: clerkElements }} />
          ) : (
            <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" fallbackRedirectUrl={next} appearance={{ elements: clerkElements }} />
          )}
        </motion.div>
        <p className="text-center text-xs text-fog-4">
          By continuing you agree to the <Link to="/terms" className="underline hover:text-fog-2">Terms</Link> and{" "}
          <Link to="/privacy" className="underline hover:text-fog-2">Privacy Policy</Link>.
        </p>
      </div>
    </div>
  );
}
