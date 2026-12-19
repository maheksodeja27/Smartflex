import { useState } from "react";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from "lucide-react";

import { useAuth, dashboardPathForRole } from "../../context/AuthContext";

const roleConfig = {
  user: {
    title: "User",
    heading: "Your flexibility journey starts here.",
    description: "Access your assessments and follow your progress.",
    icon: UserRound,
    signup: true,
  },

  physiotherapist: {
    title: "Physiotherapist",
    heading: "Support better movement through insight.",
    description:
      "Access your professional workspace and manage assessments.",
    icon: Stethoscope,
    signup: true,
  },

  admin: {
  title: "Admin",
  heading: "Manage your SmartFlex platform.",
  description: "Sign in to access platform administration.",
  icon: ShieldCheck,
  signup: true,
  setupOnly: true,
},
};

export default function AuthPage() {
  const { role } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const config = roleConfig[role];

  // Authentication mode
  const [mode, setMode] = useState(
    location.pathname.startsWith("/signup/") ? "signup" : "login"
  );

  // Form fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // UI states
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Invalid role protection
  if (!config) {
    return <Navigate to="/select-role" replace />;
  }

  // Admin account creation uses the protected initial setup page
if (role === "admin" && mode === "signup") {
  return <Navigate to="/admin-setup" replace />;
}

  const isSignup = mode === "signup";
  const Icon = config.icon;

  function changeMode(nextMode) {
  setMode(nextMode);
  setError("");
  setSuccess("");
  setPassword("");
  setConfirmPassword("");
  setShowPassword(false);

  navigate(`/${nextMode}/${role}`, { replace: true });
}

  async function handleSubmit(event) {
  event.preventDefault();

  setError("");
  setSuccess("");

  if (!email.trim() || !password) {
    setError("Please enter your email and password.");
    return;
  }

  if (isSignup) {
    if (!fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
  }

  setLoading(true);

  try {
    if (isSignup) {
      await register(fullName, email, password, role === "user" ? "patient" : role);
      setSuccess(
        role === "physiotherapist"
          ? "Account created. An admin must approve your physiotherapist account before you can log in."
          : "Account created successfully. Please log in."
      );
      setMode("login");
      setPassword("");
      setConfirmPassword("");
      setShowPassword(false);
      navigate(`/login/${role}`, { replace: true });
    } else {
      // Role comes from the backend account, not from the URL.
      const user = await login(email, password);
      navigate(dashboardPathForRole(user.role), { replace: true });
    }
  } catch (err) {
    setError(
      err.message || "Something went wrong. Please try again."
    );
  } finally {
    setLoading(false);
  }
}

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center">
        <div className="grid w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl lg:grid-cols-2">

          {/* Left information panel */}
          <section className="relative hidden min-h-[650px] flex-col justify-between overflow-hidden bg-blue-700 p-10 text-white lg:flex xl:p-14">

            <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10" />
            <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full border border-white/10" />

            <Link to="/" className="relative z-10 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-blue-700">
                <Activity size={25} />
              </span>

              <span className="text-2xl font-extrabold tracking-tight">
                SmartFlex
              </span>
            </Link>

            <div className="relative z-10 max-w-md">
              <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15">
                <Icon size={32} />
              </div>

              <p
  className="mb-4 text-sm font-bold uppercase tracking-[0.18em]"
  style={{ color: "#DBEAFE" }}
>
  {config.title} Portal
</p>

              <h1
  className="text-4xl font-extrabold leading-tight xl:text-5xl"
  style={{ color: "#FFFFFF" }}
>
  {config.heading}
</h1>

              <p
  className="mt-6 text-base leading-8"
  style={{ color: "#DBEAFE" }}
>
  {config.description}
</p>
            </div>

            <p className="relative z-10 text-sm text-blue-100">
              SmartFlex · Movement insights and progress tracking
            </p>
          </section>

          {/* Right authentication panel */}
          <section className="flex min-h-[650px] items-center justify-center px-6 py-10 sm:px-12 lg:px-10 xl:px-16">
            <div className="w-full max-w-md">

              <Link
                to="/select-role"
                className="mb-9 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-blue-700"
              >
                <ArrowLeft size={17} />
                Change account type
              </Link>

              <div className="mb-8">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700 lg:hidden">
                  <Icon size={25} />
                </div>

                <p className="mb-2 text-sm font-bold uppercase tracking-widest text-blue-700">
                  {config.title} Account
                </p>

                <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
                  {isSignup ? "Create your account" : "Welcome back"}
                </h2>

                <p className="mt-3 text-sm leading-6 text-slate-500">
                  {isSignup
                    ? "Enter your details to create your SmartFlex account."
                    : "Enter your account details to continue to SmartFlex."}
                </p>
              </div>

              {/* Error message */}
              {error && (
                <div
                  role="alert"
                  className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              {/* Success message */}
              {success && (
                <div
                  role="status"
                  className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
                >
                  {success}
                </div>
              )}

              {/* Authentication form */}
              <form onSubmit={handleSubmit} className="space-y-5">

                {/* Full name */}
                {isSignup && (
                  <div>
                    <label
                      htmlFor="fullName"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Full name
                    </label>

                    <input
                      id="fullName"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      required
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
                    />
                  </div>
                )}

                {/* Email */}
                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Email address
                  </label>

                  <div className="relative">
                    <Mail
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      required
                      className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label
                    htmlFor="password"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Password
                  </label>

                  <div className="relative">
                    <LockKeyhole
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={
                        isSignup ? "new-password" : "current-password"
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                      className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>

                {/* Confirm password */}
                {isSignup && (
                  <div>
                    <label
                      htmlFor="confirmPassword"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Confirm password
                    </label>

                    <input
                      id="confirmPassword"
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      required
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
                    />
                  </div>
                )}

                {/* Forgot password */}
                {!isSignup && (
                  <div className="flex justify-end">
                    <Link to="/forgot-password" className="text-xs font-semibold text-blue-700 hover:text-blue-800">
                      Forgot password?
                    </Link>
                  </div>
                )}

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-700/20 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading
                    ? "Please wait..."
                    : isSignup
                      ? "Create account"
                      : "Sign in"}

                  {!loading && <ArrowRight size={17} />}
                </button>
              </form>

              {/* Switch between login and signup */}
              {config.signup && (
  <p className="mt-7 text-center text-sm text-slate-500">
    {isSignup
      ? "Already have an account?"
      : "Don't have an account?"}{" "}

    <button
      type="button"
      onClick={() => {
        if (role === "admin") {
          navigate("/admin-setup");
        } else {
          changeMode(isSignup ? "login" : "signup");
        }
      }}
      className="font-bold text-blue-700 hover:text-blue-800"
    >
      {isSignup ? "Sign in" : "Create account"}
    </button>
  </p>
)}

              <p className="mt-8 text-center text-xs leading-5 text-slate-400">
                By continuing, you agree to use the SmartFlex platform
                responsibly.
              </p>

            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
