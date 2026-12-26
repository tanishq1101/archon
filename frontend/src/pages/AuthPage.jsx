import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { SignIn, SignUp } from "@clerk/react";
import Logo from "@/components/common/Logo";
import WaveGlyph from "@/components/common/WaveGlyph";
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
  return (
    <div>
      <h1 className="title text-[40px] text-ink">Open the demo</h1>
      <p className="mt-3 text-[15.5px] leading-7 text-ink-2">Sign-in isn&apos;t set up on this copy, so everyone who opens it shares one workspace.</p>
      <Link to="/app" className="btn-primary mt-8 h-12 w-full text-[15px]">
        Open the workspace
      </Link>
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
    <div className="grid min-h-screen grid-cols-1 bg-white lg:grid-cols-2">
      <div className="hidden flex-col justify-between overflow-hidden bg-sage arch-grid p-12 lg:flex">
        <Logo />
        <div className="space-y-8">
          <div className="img-frame aspect-[16/10] max-w-lg shadow-card">
            <img src="/images/hero-atrium.jpg" alt="Meridian travertine architectural atrium" />
          </div>
          <WaveGlyph waves={4} units={11} className="origin-left scale-[1.5]" />
        </div>
        <p className="display max-w-md text-[38px] text-ink">Plan the work once. Let your agents run it side by side.</p>
      </div>
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between lg:justify-end">
          <div className="lg:hidden">
            <Logo />
          </div>
          <Link to="/" className="text-[14px] font-medium text-ink-3 hover:text-ink hover:underline underline-offset-4">
            Back to home
          </Link>
        </div>
        <div className="mx-auto my-auto w-full max-w-md py-10">
          {DEMO_MODE ? (
            <DemoPanel />
          ) : mode === "sign-up" ? (
            <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" fallbackRedirectUrl={next} appearance={{ elements: clerkElements }} />
          ) : (
            <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" fallbackRedirectUrl={next} appearance={{ elements: clerkElements }} />
          )}
        </div>
        <p className="text-center text-[13.5px] text-ink-3">
          By continuing you agree to the{" "}
          <Link to="/terms" className="text-ink underline underline-offset-4">
            terms
          </Link>{" "}
          and{" "}
          <Link to="/privacy" className="text-ink underline underline-offset-4">
            privacy policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
