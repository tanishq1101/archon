import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { SignIn, SignUp } from "@clerk/react";
import Logo from "@/components/common/Logo";
import { StripGraph } from "@/components/landing/Illustrations";
import { useAuth } from "@/context/AuthContext";
import { DEMO_MODE } from "@/lib/env";

const clerkElements = {
  rootBox: "w-full",
  cardBox: "w-full shadow-none rounded-none",
  card: "bg-transparent shadow-none border-0 p-0",
  headerTitle: "text-ink text-2xl font-bold",
  headerSubtitle: "text-ink-3",
  socialButtonsBlockButton: "rounded-[3px] border border-line-strong bg-paper-50 hover:border-ink",
  formFieldInput: "rounded-[3px] border-line-strong bg-paper-50",
  formButtonPrimary: "rounded-[3px] bg-ink hover:bg-ink-2 text-paper-50 font-semibold shadow-none",
  footer: "bg-transparent",
  footerActionLink: "text-ink underline decoration-sig decoration-2 underline-offset-4",
};

function DemoPanel() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="hatch mb-6 inline-flex items-center gap-2 border border-ink bg-caution px-2 py-1">
        <span className="bg-paper-50 px-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-ink">Local demo workspace</span>
      </div>
      <h1 className="title text-[44px] text-ink">Enter the console</h1>
      <p className="mt-4 text-[14.5px] leading-6 text-ink-2">
        No Clerk key is configured, so Archon runs with a local demo operator. This only works while the API runs outside production. Set{" "}
        <code className="bg-paper-200 px-1 font-mono text-[12.5px] text-ink">VITE_CLERK_PUBLISHABLE_KEY</code> to enable real accounts.
      </p>
      <button className="btn-primary mt-8 h-12 w-full" onClick={() => navigate("/app")}>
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
    <div className="grid min-h-screen bg-paper lg:grid-cols-[1.15fr_1fr]">
      <div className="grid-major relative hidden border-r border-ink lg:flex lg:flex-col">
        <div className="flex items-center justify-between border-b border-ink px-10 py-5">
          <Link to="/" aria-label="Archon home">
            <Logo live />
          </Link>
          <span className="label">Console access</span>
        </div>
        <div className="flex flex-1 flex-col justify-center px-10 py-10">
          <div className="w-full max-w-lg">
            <div className="label mb-3">Fig. 02 / Work graph · critical path in orange</div>
            <StripGraph />
          </div>
        </div>
        <div className="border-t border-ink bg-paper-50 px-10 py-7">
          <p className="display max-w-lg text-[38px] text-ink">
            A unit is done when its checks pass, <span className="text-sig">not when an agent says so.</span>
          </p>
          <p className="label mt-4">Archon · principle 03</p>
        </div>
      </div>
      <div className="flex flex-col px-6 py-6 sm:px-12">
        <div className="flex items-center justify-between border-b border-ink pb-4 lg:hidden">
          <Link to="/" aria-label="Archon home">
            <Logo live />
          </Link>
        </div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="mx-auto my-auto w-full max-w-sm py-12">
          <div className="label mb-5">{mode === "sign-up" ? "02 · Create account" : "01 · Sign in"}</div>
          {DEMO_MODE ? (
            <DemoPanel />
          ) : mode === "sign-up" ? (
            <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" fallbackRedirectUrl={next} appearance={{ elements: clerkElements }} />
          ) : (
            <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" fallbackRedirectUrl={next} appearance={{ elements: clerkElements }} />
          )}
        </motion.div>
        <p className="border-t border-line pt-4 text-center font-mono text-[11px] text-ink-3">
          By continuing you agree to the{" "}
          <Link to="/terms" className="text-ink underline underline-offset-2 hover:text-sig-deep">
            Terms
          </Link>{" "}
          and{" "}
          <Link to="/privacy" className="text-ink underline underline-offset-2 hover:text-sig-deep">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
