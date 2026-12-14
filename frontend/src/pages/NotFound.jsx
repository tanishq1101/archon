import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-ink-950 px-6 text-center">
      <div className="bg-grid mask-fade-b absolute inset-0" />
      <div className="relative">
        <div className="font-display text-[140px] italic leading-none text-gradient">404</div>
        <h1 className="mt-2 text-xl font-semibold text-fog">This route is not on the graph.</h1>
        <p className="mt-2 text-sm text-fog-3">The page moved or never existed.</p>
        <Link to="/" className="btn-primary mt-8">Back to Archon</Link>
      </div>
    </div>
  );
}
