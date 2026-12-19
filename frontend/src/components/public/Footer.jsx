
import { Link } from "react-router-dom";
import { Activity, ArrowUpRight } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-2 lg:grid-cols-4 lg:px-10">
        <div className="lg:col-span-2">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600">
              <Activity size={22} style={{ color: "#ffffff" }} />
            </span>

            <span className="text-xl font-bold" style={{ color: "#ffffff" }}>
              Smart<span style={{ color: "#22d3ee" }}>Flex</span>
            </span>
          </Link>

          <p className="mt-5 max-w-md text-sm leading-7 text-slate-400">
            Exploring smarter ways to monitor flexibility and support
            personalized rehabilitation through wearable technology.
          </p>
        </div>

        <div>
          <h3 className="font-semibold" style={{ color: "#ffffff" }}>Explore</h3>

          <div className="mt-5 flex flex-col gap-3 text-sm text-slate-400">
            <a href="#about" className="hover:text-cyan-400">About SmartFlex</a>
            <a href="#how-it-works" className="hover:text-cyan-400">How It Works</a>
            <a href="#features" className="hover:text-cyan-400">Features</a>
          </div>
        </div>

        <div>
          <h3 className="font-semibold" style={{ color: "#ffffff" }}>Get Started</h3>

          <div className="mt-5 flex flex-col gap-3 text-sm text-slate-400">
            <Link to="/select-role" className="hover:text-cyan-400">
              Sign in to SmartFlex
            </Link>

            <Link
              to="/select-role"
              className="inline-flex items-center gap-1 hover:text-cyan-400"
            >
              Explore accounts <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-800">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-xs text-slate-500 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10">
          <p>© {new Date().getFullYear()} SmartFlex. All rights reserved.</p>
          <p>Academic project · Wearable flexibility monitoring</p>
        </div>
      </div>
    </footer>
  );
}
