import { Link } from "react-router-dom";
import MarketingNav from "@/components/layout/MarketingNav";
import Footer from "@/components/layout/Footer";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-paper arch-grid">
      <MarketingNav />
      <main className="mx-auto flex min-h-[75vh] max-w-3xl flex-col justify-center px-6 pt-24">
        <span className="eyebrow">404 · Route not found</span>
        <h1 className="display mt-4 text-[46px] text-ink md:text-[62px]">This page doesn&apos;t exist.</h1>
        <p className="mt-4 text-[16px] leading-7 text-ink-2">The link may be outdated, or the address has a typo.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/" className="btn-primary">
            Go to home page
          </Link>
          <Link to="/how-it-works" className="btn-ghost">
            How it works
          </Link>
          <Link to="/blueprints" className="btn-ghost">
            Blueprints
          </Link>
          <Link to="/app" className="btn-quiet">
            Open workspace
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
