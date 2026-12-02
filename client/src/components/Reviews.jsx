import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { api } from "../lib/api.js";
import { ROLE_LABEL, timeAgo } from "../lib/format.js";
import { Avatar, ErrorNote, LoginPrompt, Spinner, StarInput, Stars } from "./ui.jsx";

/**
 * Ratings summary, filters, the list of reviews and a form to write one.
 * targetType: "user" (shelter / foster parent) or "pet"
 */
function Reviews({ targetType, targetId, targetName, canReview = true, onChange }) {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState({ rating: "", sort: "newest", page: 1 });
  const [form, setForm] = useState({ rating: 0, title: "", comment: "" });
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(() => {
    setError(null);
    api("/reviews", { params: { targetType, target: targetId, ...filter } }).then(setData).catch(setError);
  }, [targetType, targetId, filter]);
  useEffect(load, [load]);

  const mine = data?.reviews.find((r) => r.author?._id === user?._id);

  const openForm = () => {
    if (mine) setForm({ rating: mine.rating, title: mine.title || "", comment: mine.comment });
    setShowForm(true);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.rating) return toast("Choose a star rating", "error");
    setSaving(true);
    try {
      await api("/reviews", { method: "POST", body: { targetType, target: targetId, ...form } });
      toast(mine ? "Review updated" : "Thanks for your review!");
      setShowForm(false);
      load();
      onChange?.();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await api(`/reviews/${mine._id}`, { method: "DELETE" });
      toast("Review deleted");
      setForm({ rating: 0, title: "", comment: "" });
      load();
      onChange?.();
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const summary = data?.summary;

  return (
    <section className="card p-6" aria-labelledby={`reviews-${targetId}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id={`reviews-${targetId}`} className="text-xl font-extrabold">Reviews</h2>
          {summary && (
            <div className="mt-1 flex items-center gap-2">
              <Stars value={summary.avg} size="text-xl" />
              <span className="font-extrabold">{summary.count ? summary.avg.toFixed(1) : "-"}</span>
              <span className="text-sm text-stone-500">{summary.count} review{summary.count === 1 ? "" : "s"}</span>
            </div>
          )}
        </div>
        {canReview && user && !showForm && (
          <button type="button" className="btn-outline" onClick={openForm}>{mine ? "Edit your review" : "Write a review"}</button>
        )}
      </div>

      {/* Star breakdown: click a row to filter */}
      {summary?.count > 0 && (
        <div className="mt-4 space-y-1">
          {[5, 4, 3, 2, 1].map((stars) => {
            const n = summary.breakdown[stars];
            const active = String(filter.rating) === String(stars);
            return (
              <button
                key={stars}
                type="button"
                onClick={() => setFilter({ ...filter, rating: active ? "" : stars, page: 1 })}
                className={`flex w-full max-w-sm items-center gap-2 rounded-lg px-1 text-sm ${active ? "bg-orange-50 font-bold" : "hover:bg-stone-50"}`}
                aria-pressed={active}
              >
                <span className="w-10 text-left">{stars} ★</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100">
                  <span className="block h-full rounded-full bg-amber-400" style={{ width: `${(n / summary.count) * 100}%` }} />
                </span>
                <span className="w-6 text-right text-stone-500">{n}</span>
              </button>
            );
          })}
        </div>
      )}

      {canReview && !user && <div className="mt-4"><LoginPrompt text={`Log in to review ${targetName}`} /></div>}

      {showForm && (
        <form onSubmit={submit} className="mt-5 space-y-3 rounded-2xl bg-orange-50/60 p-4">
          <div>
            <span className="label">Your rating</span>
            <StarInput value={form.rating} onChange={(rating) => setForm({ ...form, rating })} />
          </div>
          <div>
            <label className="label" htmlFor={`title-${targetId}`}>Title (optional)</label>
            <input id={`title-${targetId}`} className="input" maxLength={100} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor={`comment-${targetId}`}>Your review</label>
            <textarea id={`comment-${targetId}`} className="input" rows={3} required maxLength={2000} value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} placeholder={`How was your experience with ${targetName}?`} />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />}{mine ? "Update review" : "Post review"}</button>
            <button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
            {mine && <button type="button" className="btn-ghost text-rose-600" onClick={remove}>Delete my review</button>}
          </div>
        </form>
      )}

      {summary?.count > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
          <select className="input w-auto py-1.5" value={filter.sort} onChange={(e) => setFilter({ ...filter, sort: e.target.value, page: 1 })} aria-label="Sort reviews">
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="highest">Highest rated</option>
            <option value="lowest">Lowest rated</option>
          </select>
          <label className="flex items-center gap-1.5">
            <input type="checkbox" className="accent-orange-500" checked={filter.verified === "true"} onChange={(e) => setFilter({ ...filter, verified: e.target.checked ? "true" : "", page: 1 })} />
            Verified only
          </label>
          {filter.rating && <button type="button" className="chip bg-orange-100 text-orange-700" onClick={() => setFilter({ ...filter, rating: "", page: 1 })}>{filter.rating} ★ only ✕</button>}
        </div>
      )}

      <ErrorNote error={error} onRetry={load} />
      <ul className="mt-4 divide-y divide-stone-100">
        {data?.reviews.map((review) => (
          <li key={review._id} className="py-4">
            <div className="flex items-center gap-3">
              <Avatar name={review.author?.name} className="h-9 w-9 text-xs" />
              <div>
                <p className="text-sm font-bold">
                  {review.author?.name || "Former user"}
                  {review.verified && <span className="chip ml-2 bg-emerald-100 text-emerald-700">✓ Verified</span>}
                </p>
                <p className="text-xs text-stone-500">{ROLE_LABEL[review.author?.role]} · {timeAgo(review.createdAt)}</p>
              </div>
            </div>
            <div className="mt-2"><Stars value={review.rating} size="text-sm" /></div>
            {review.title && <p className="mt-1 font-bold">{review.title}</p>}
            <p className="mt-1 whitespace-pre-line text-sm text-stone-600">{review.comment}</p>
          </li>
        ))}
      </ul>
      {data && data.reviews.length === 0 && (
        <p className="py-4 text-sm text-stone-500">{summary?.count ? "No reviews match this filter." : `No reviews yet. Be the first to review ${targetName}.`}</p>
      )}
      {data?.pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button type="button" className="btn-ghost" disabled={filter.page <= 1} onClick={() => setFilter({ ...filter, page: filter.page - 1 })}>← Newer</button>
          <span className="text-sm">{filter.page} / {data.pages}</span>
          <button type="button" className="btn-ghost" disabled={filter.page >= data.pages} onClick={() => setFilter({ ...filter, page: filter.page + 1 })}>Older →</button>
        </div>
      )}
    </section>
  );
}

export default Reviews;
