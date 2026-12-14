import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="grid-major grid min-h-screen place-items-center bg-paper px-6">
      <div className="w-full max-w-lg border border-ink bg-paper-50 shadow-[6px_6px_0_0_#151513]">
        <div className="flex items-center justify-between bg-ink px-4 py-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-paper-50">Route not found</span>
          <span className="font-mono text-[11px] text-sig">ERR 404</span>
        </div>
        <div className="p-6">
          <div className="display text-[120px] text-ink">
            4<span className="text-sig">0</span>4
          </div>
          <h1 className="title mt-2 text-[28px] text-ink">This route is not on the graph.</h1>
          <p className="mt-2 text-sm text-ink-2">The page moved or never existed.</p>
          <Link to="/" className="btn-primary mt-7">
            Back to Archon
          </Link>
        </div>
      </div>
    </div>
  );
}
