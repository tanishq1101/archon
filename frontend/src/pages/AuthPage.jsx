import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { SignIn, SignUp } from "@clerk/react";
import Logo from "@/components/common/Logo";
import { useAuth } from "@/context/AuthContext";
import { DEMO_MODE } from "@/lib/env";

const clerkElements = {
  rootBox: "w-full",
  cardBox: "w-full shadow-none",
  card: "bg-transparent shadow-none border-0 p-0",
  headerTitle: "font-serif text-ink text-3xl font-normal",
  headerSubtitle: "text-ink-3",
  socialButtonsBlockButton: "rounded-xl border border-line-strong bg-paper-50 hover:border-ink/40",
  formFieldInput: "rounded-xl border-line-strong bg-paper-50",
  formButtonPrimary: "rounded-full bg-forest hover:bg-forest-soft text-paper-50 font-medium shadow-sm",
  footer: "bg-transparent",
  footerActionLink: "text-sig-deep underline underline-offset-4",
};

function DemoPanel() {
  const navigate = useNavigate();
  return (
    <div className="sheet p-7 sm:p-9">
      <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-sig-tint px-3 py-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-sig-deep">
        <ShieldCheck className="h-3.5 w-3.5" /> Local Workspace Session
      </div>
      <h1 className="title text-[38px] text-ink">Enter Meridian</h1>
      <p className="mt-3 text-[14.5px] leading-7 text-ink-3">
        No Clerk key is configured in this local environment, so Meridian opens directly with a local persistent
        workspace session backed by SQLite. Configure{" "}
        <code className="rounded bg-paper-100 px-1.5 py-0.5 font-mono text-[12px] text-ink">
          VITE_CLERK_PUBLISHABLE_KEY
        </code>{" "}
        for multi-user production authentication.
      </p>
      <button className="btn-primary mt-8 h-12 w-full text-[14.5px]" onClick={() => navigate("/app")}>
        Continue to Workspace <ArrowRight className="h-4 w-4" />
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
    <div className="grid grid-cols-1 min-h-screen bg-paper lg:grid-cols-[1.15fr_1fr]">
      <div className="relative hidden overflow-hidden bg-forest-deep lg:flex lg:flex-col">
        <img
          src="/images/meridian-control-plane.jpg"
          alt="Meridian control plane architecture"
          className="absolute inset-0 h-full w-full animate-slow-pan object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest-deep/55 to-forest-deep/75" />
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(rgba(204,169,106,0.45) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        <div className="relative z-10 flex items-center justify-between px-10 py-7">
          <Logo live dark />
          <span className="rounded-full border border-sig/35 bg-forest-deep/75 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-sig-light backdrop-blur-md">
            Private Console
          </span>
        </div>

        <div className="relative z-10 mt-auto px-10 pb-12">
          <div className="mb-4 h-px w-12 bg-sig-light" />
          <p className="display max-w-lg text-[42px] text-paper-50">
            A unit is complete when its checks pass,{" "}
            <span className="italic text-sig-light">never on an agent&apos;s word alone.</span>
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {["Context Vault ADRs", "Zero-Collision DAG", "Deterministic Review Gate"].map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-forest-deep/75 px-3 py-1 font-mono text-[10.5px] text-paper-200 backdrop-blur-md"
              >
                <CheckCircle2 className="h-3 w-3 text-go-light" /> {item}
              </span>
            ))}
          </div>
          <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.16em] text-paper-300/75">
            Meridian Governance Standard · Edition IV
          </p>
        </div>
      </div>

      <div className="flex flex-col px-6 py-6 sm:px-12">
        <div className="flex items-center justify-between pb-4 lg:hidden">
          <Logo live />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto my-auto w-full max-w-md py-10"
        >
          <div className="mb-5 flex items-center gap-2.5">
            <span className="h-px w-6 bg-sig" />
            <span className="label text-sig-deep">{mode === "sign-up" ? "Workspace Registration" : "Operator Sign In"}</span>
          </div>
          {DEMO_MODE ? (
            <DemoPanel />
          ) : mode === "sign-up" ? (
            <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" fallbackRedirectUrl={next} appearance={{ elements: clerkElements }} />
          ) : (
            <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" fallbackRedirectUrl={next} appearance={{ elements: clerkElements }} />
          )}
        </motion.div>
        <p className="border-t border-line pt-4 text-center font-mono text-[11px] text-ink-3">
          By continuing you agree to our{" "}
          <Link to="/terms" className="text-ink underline decoration-sig underline-offset-4 hover:text-sig-deep">
            Terms
          </Link>{" "}
          and{" "}
          <Link to="/privacy" className="text-ink underline decoration-sig underline-offset-4 hover:text-sig-deep">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
