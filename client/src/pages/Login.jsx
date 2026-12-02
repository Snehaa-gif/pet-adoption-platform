import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ErrorNote, Spinner } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const DEMO = [
  ["Adopter", "adopter@example.com"],
  ["Shelter", "shelter@example.com"],
  ["Foster parent", "foster@example.com"],
];

// Only allow going back to a page on this site
const safeNext = (next) => (next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");

function Login() {
  const { user, login } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const next = safeNext(params.get("next"));

  if (user) return <Navigate to={next} replace />;

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(form.email, form.password);
      navigate(next, { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card p-8">
        <h1 className="text-2xl font-extrabold">Welcome back</h1>
        <p className="text-sm text-stone-500">Log in to your PawHaven account</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="email" className="input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" type="password" autoComplete="current-password" className="input" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <ErrorNote error={error} />
          <button type="submit" className="btn-primary w-full" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Log in</button>
        </form>
        <p className="mt-6 text-center text-sm text-stone-500">
          New here? <Link to={`/register${params.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-orange-600">Create an account</Link>
        </p>
      </div>

      <div className="mt-6 rounded-3xl border border-dashed border-orange-300 bg-white/60 p-5 text-sm">
        <p className="font-bold">Just looking around? Try a demo account</p>
        <p className="text-stone-500">Password for all: Demo@1234</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {DEMO.map(([label, email]) => (
            <button key={email} type="button" className="btn-outline px-3 py-1.5" onClick={() => setForm({ email, password: "Demo@1234" })}>
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Login;
