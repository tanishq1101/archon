import { Link } from "react-router-dom";
import MarketingNav from "@/components/layout/MarketingNav";
import Footer from "@/components/layout/Footer";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-paper">
      <MarketingNav />
      <main className="mx-auto flex min-h-[75vh] max-w-3xl flex-col justify-center px-6 pt-24">
        <h1 className="display text-[48px] text-ink md:text-[64px]">This page doesn&apos;t exist</h1>
        <p className="mt-4 text-[16px] leading-7 text-ink-2">The link may be old, or the address has a typo.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/app" className="btn-primary">
            Open the workspace
          </Link>
          <Link to="/" className="btn-ghost">
            Go to the home page
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
