import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ErrorNote, Spinner } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const ROLES = [
  { value: "adopter", icon: "🏡", title: "Adopt", text: "I'm looking for a pet" },
  { value: "shelter", icon: "🏠", title: "Shelter", text: "We list pets for adoption" },
  { value: "foster", icon: "🤝", title: "Foster", text: "I care for pets short-term" },
];

function Register() {
  const { user, register } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const initialRole = ROLES.some((r) => r.value === params.get("role")) ? params.get("role") : "adopter";
  const [form, setForm] = useState({ role: initialRole, name: "", email: "", password: "", city: "", phone: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const next = params.get("next")?.startsWith("/") && !params.get("next").startsWith("//") ? params.get("next") : "/dashboard";

  if (user) return <Navigate to={next} replace />;
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const strongEnough = form.password.length >= 8 && /[A-Za-z]/.test(form.password) && /\d/.test(form.password);

  const submit = async (event) => {
    event.preventDefault();
    if (!strongEnough) return setError(new Error("Use at least 8 characters with a letter and a number"));
    setBusy(true);
    setError(null);
    try {
      await register(form);
      navigate(form.role === "adopter" ? next : "/dashboard/pets", { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <div className="card p-8">
        <h1 className="text-2xl font-extrabold">Create your account</h1>
        <p className="text-sm text-stone-500">It's free and takes a minute</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <fieldset>
            <legend className="label">I want to</legend>
            <div className="grid grid-cols-3 gap-2">
              {ROLES.map((role) => (
                <label key={role.value} className={`cursor-pointer rounded-2xl border-2 p-3 text-center transition ${form.role === role.value ? "border-orange-500 bg-orange-50" : "border-stone-200 hover:border-orange-200"}`}>
                  <input type="radio" name="role" value={role.value} checked={form.role === role.value} onChange={set("role")} className="sr-only" />
                  <span className="block text-2xl" aria-hidden="true">{role.icon}</span>
                  <span className="block text-sm font-extrabold">{role.title}</span>
                  <span className="block text-[11px] leading-tight text-stone-500">{role.text}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label className="label" htmlFor="name">{form.role === "shelter" ? "Shelter / organisation name" : "Your name"}</label>
            <input id="name" className="input" required maxLength={80} autoComplete={form.role === "shelter" ? "organization" : "name"} value={form.name} onChange={set("name")} />
          </div>
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" type="email" className="input" required autoComplete="email" value={form.email} onChange={set("email")} />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" type="password" className="input" required autoComplete="new-password" value={form.password} onChange={set("password")} aria-describedby="pw-help" />
            <p id="pw-help" className={`mt-1 text-xs ${form.password && !strongEnough ? "text-rose-600" : "text-stone-500"}`}>At least 8 characters, with a letter and a number</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="city">City</label>
              <input id="city" className="input" autoComplete="address-level2" value={form.city} onChange={set("city")} required={form.role !== "adopter"} />
            </div>
            <div>
              <label className="label" htmlFor="phone">Phone</label>
              <input id="phone" type="tel" className="input" autoComplete="tel" value={form.phone} onChange={set("phone")} />
            </div>
          </div>
          <ErrorNote error={error} />
          <button type="submit" className="btn-primary w-full" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Create account</button>
        </form>
        <p className="mt-6 text-center text-sm text-stone-500">
          Already have an account? <Link to="/login" className="font-bold text-orange-600">Log in</Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
