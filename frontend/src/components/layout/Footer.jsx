import { Link } from "react-router-dom";
import Logo from "@/components/common/Logo";

const LINKS = [
  ["How it works", "/how-it-works"],
  ["Blueprints", "/blueprints"],
  ["Security", "/security"],
  ["Console", "/app"],
  ["Privacy", "/privacy"],
  ["Terms", "/terms"],
];

export default function Footer() {
  return (
    <footer id="site-footer" className="bg-forest-deep text-paper-200">
      <div className="mx-auto flex max-w-[1380px] flex-col gap-8 px-5 py-12 md:flex-row md:items-center md:justify-between md:px-10">
        <div>
          <Logo dark />
          <p className="mt-3 text-[14px] text-paper-300">Specs, parallel waves, and diff reviews for coding agents.</p>
        </div>
        <ul className="flex flex-wrap gap-x-7 gap-y-3">
          {LINKS.map(([label, to]) => (
            <li key={to}>
              <Link to={to} className="text-[14.5px] text-paper-200 transition-colors hover:text-white hover:underline hover:underline-offset-4">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
