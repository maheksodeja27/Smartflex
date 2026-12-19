
import { useState } from "react";
import { useNavigate } from "react-router-dom";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

export default function AdminSetupPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    setup_secret: "",
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(event) {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/auth/admin-setup`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(form),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Admin setup failed.");
      }

      setMessage("First Admin created successfully!");

      setTimeout(() => {
        navigate("/login/admin", { replace: true });
      }, 1200);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-10">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-lg"
      >
        <h1 className="text-2xl font-bold text-slate-900">
          Initial Admin Setup
        </h1>

        <p className="mt-2 mb-6 text-sm text-slate-500">
          Create the first SmartFlex administrator account.
        </p>

        <div className="space-y-4">
          <input
            name="full_name"
            placeholder="Full name"
            value={form.full_name}
            onChange={handleChange}
            required
            maxLength={100}
            className="w-full rounded-lg border border-slate-300 p-3"
          />

          <input
            name="email"
            type="email"
            placeholder="Email address"
            value={form.email}
            onChange={handleChange}
            required
            maxLength={100}
            className="w-full rounded-lg border border-slate-300 p-3"
          />

          <input
            name="password"
            type="password"
            placeholder="Password (minimum 8 characters)"
            value={form.password}
            onChange={handleChange}
            required
            minLength={8}
            className="w-full rounded-lg border border-slate-300 p-3"
          />

          <input
            name="setup_secret"
            type="password"
            placeholder="Admin setup secret"
            value={form.setup_secret}
            onChange={handleChange}
            required
            className="w-full rounded-lg border border-slate-300 p-3"
          />
        </div>

        {message && (
          <p className="mt-4 text-sm text-blue-700" role="status">
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
        >
          {loading ? "Creating Admin..." : "Create First Admin"}
        </button>

        <button
          type="button"
          onClick={() => navigate("/login/admin")}
          className="mt-4 w-full text-sm text-slate-600 hover:text-blue-700"
        >
          Back to Admin Login
        </button>
      </form>
    </main>
  );
}
