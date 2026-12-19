
import { Link } from "react-router-dom";
import {
  Activity,
  UserRound,
  ShieldCheck,
  Stethoscope,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";

const roles = [
  {
    id: "user",
    title: "User",
    description:
      "Monitor your flexibility assessments, track progress, and explore personalized exercise recommendations.",
    icon: UserRound,
  },
  {
    id: "physiotherapist",
    title: "Physiotherapist",
    description:
      "Review assigned users, monitor assessment records, and manage exercise plans.",
    icon: Stethoscope,
  },
  {
    id: "admin",
    title: "Admin",
    description:
      "Manage platform users, roles, devices, and system configurations.",
    icon: ShieldCheck,
  },
];

export default function RoleSelectionPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
      <div className="w-full max-w-5xl">
        <Link
          to="/"
          className="mb-10 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-blue-700"
        >
          <ArrowLeft size={17} />
          Back to Home
        </Link>

        <div className="mb-10 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-700">
            <Activity size={29} />
          </div>

          <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] text-blue-700">
            Welcome to SmartFlex
          </p>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Choose your account type
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-slate-500">
            Select the role that best describes you to continue to the
            appropriate account access page.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {roles.map((role) => {
            const Icon = role.icon;

            return (
              <article
                key={role.id}
                className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl"
              >
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700 transition group-hover:bg-blue-700 group-hover:text-white">
                  <Icon size={24} />
                </div>

                <h2 className="text-xl font-bold text-slate-900">
                  {role.title}
                </h2>

                <p className="mt-3 flex-1 text-sm leading-6 text-slate-500">
                  {role.description}
                </p>

                <Link
                  to={`/login/${role.id}`}
                  className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
                  style={{ color: "#FFFFFF" }}
                >
                  Continue as {role.title}
                  <ArrowRight size={17} />
                </Link>
              </article>
            );
          })}
        </div>

        <p className="mt-9 text-center text-xs leading-5 text-slate-400">
          SmartFlex is a developing project. Some platform features are still
          under development.
        </p>
      </div>
    </main>
  );
}
