// Small UI building blocks used across the site
import { useEffect } from "react";
import { Link } from "react-router-dom";

export function Spinner({ className = "h-6 w-6" }) {
  return <span className={`inline-block animate-spin rounded-full border-[3px] border-orange-200 border-t-orange-500 ${className}`} aria-hidden="true" />;
}

export function Loading({ text = "Loading..." }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-stone-500" role="status">
      <Spinner className="h-8 w-8" />
      <p className="text-sm">{text}</p>
    </div>
  );
}

export function EmptyState({ icon = "🐾", title, text, action }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-12 text-center">
      <span className="text-4xl" aria-hidden="true">{icon}</span>
      <h3 className="text-lg font-extrabold">{title}</h3>
      {text && <p className="max-w-md text-sm text-stone-500">{text}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function ErrorNote({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
      {error.message || String(error)}
      {onRetry && (
        <button type="button" onClick={onRetry} className="ml-2 font-bold underline">
          Try again
        </button>
      )}
    </div>
  );
}

export function Badge({ map, value }) {
  const entry = map[value] || { label: value, color: "bg-stone-100 text-stone-600" };
  return <span className={`chip ${entry.color}`}>{entry.label}</span>;
}

/** Read-only star rating, e.g. <Stars value={4.5} /> */
export function Stars({ value = 0, size = "text-base", showValue = false, count }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${value} out of 5 stars`}>
      <span className={`${size} leading-none tracking-tight`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={value >= n - 0.25 ? "text-amber-400" : value >= n - 0.75 ? "text-amber-300" : "text-stone-300"}>
            ★
          </span>
        ))}
      </span>
      {showValue && <span className="text-sm font-bold text-stone-700">{value ? value.toFixed(1) : "No ratings"}</span>}
      {count !== undefined && <span className="text-xs text-stone-500">({count})</span>}
    </span>
  );
}

/** Clickable 1-5 star picker */
export function StarInput({ value, onChange }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          onClick={() => onChange(n)}
          className={`text-3xl leading-none transition hover:scale-110 ${n <= value ? "text-amber-400" : "text-stone-300"}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

/** Round initials avatar */
export function Avatar({ name = "?", className = "h-10 w-10 text-sm" }) {
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return <span className={`inline-flex shrink-0 items-center justify-center rounded-full bg-orange-100 font-extrabold text-orange-700 ${className}`}>{initials}</span>;
}

/** Dialog box. Closes on Escape or a click outside. */
export function Modal({ open, title, onClose, children, wide = false }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-stone-900/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="absolute inset-0 cursor-default" onClick={onClose} aria-label="Close" />
      <div className={`relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl ${wide ? "sm:max-w-3xl" : "sm:max-w-lg"}`}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-xl font-extrabold">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-full px-2 text-2xl leading-none text-stone-400 hover:text-stone-700" aria-label="Close">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Shown to guests where an action needs an account */
export function LoginPrompt({ text = "Log in to continue", next }) {
  return (
    <div className="rounded-2xl bg-orange-50 p-4 text-center text-sm">
      <p className="mb-3 text-stone-600">{text}</p>
      <Link to={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="btn-primary">
        Log in or sign up
      </Link>
    </div>
  );
}
