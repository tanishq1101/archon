import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import MarketingNav from "@/components/layout/MarketingNav";
import Footer from "@/components/layout/Footer";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-paper">
      <MarketingNav />
      <main className="mx-auto flex min-h-[75vh] max-w-3xl flex-col items-center justify-center px-5 pt-24 text-center">
        <span className="label text-sig-deep">404 · Uncharted Route</span>
        <h1 className="title mt-4 text-[48px] text-ink md:text-[64px]">This folio does not exist.</h1>
        <p className="mt-4 max-w-md text-[15px] leading-7 text-ink-3">
          The page or mission you requested may have been archived or moved inside the workspace.
        </p>
        <div className="mt-8 flex gap-3">
          <Link to="/" className="btn-primary">
            <ArrowLeft className="h-4 w-4" /> Return Home
          </Link>
          <Link to="/app" className="btn-ghost">
            Open Console
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
