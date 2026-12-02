import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PetPhoto } from "../../components/PetCard.jsx";
import { Badge, EmptyState, ErrorNote, Loading } from "../../components/ui.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { api } from "../../lib/api.js";
import { formatDate, VISIT_STATUS } from "../../lib/format.js";

/** Visits to meet pets: requests I made, and requests for my pets */
function Visits() {
  const { user } = useAuth();
  const toast = useToast();
  const [visits, setVisits] = useState(null);
  const [error, setError] = useState(null);
  const [replies, setReplies] = useState({});

  const load = useCallback(() => {
    api("/visits").then((d) => setVisits(d.visits)).catch(setError);
  }, []);
  useEffect(load, [load]);

  const update = async (visit, status) => {
    try {
      await api(`/visits/${visit._id}`, { method: "PATCH", body: { status, response: replies[visit._id] } });
      toast(`Visit ${status}`);
      load();
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const upcoming = (v) => ["requested", "confirmed"].includes(v.status) && new Date(v.requestedFor) > Date.now() - 86400000;
  const groups = visits
    ? [
        ["Upcoming", visits.filter(upcoming)],
        ["Past & closed", visits.filter((v) => !upcoming(v)).reverse()],
      ]
    : [];

  return (
    <div>
      <h1 className="text-2xl font-extrabold">Visits</h1>
      <p className="text-stone-500">{user.role === "adopter" ? "Your visits to meet pets." : "Visit requests for your pets, and visits you've booked."}</p>
      <div className="mt-5 space-y-8">
        <ErrorNote error={error} onRetry={load} />
        {!visits && !error && <Loading />}
        {visits?.length === 0 && <EmptyState icon="📅" title="No visits yet" text="Open a pet's page and press “Book a visit” to arrange a meeting." action={<Link to="/pets" className="btn-primary">Browse pets</Link>} />}
        {groups.map(([title, list]) =>
          list.length ? (
            <section key={title}>
              <h2 className="mb-3 text-lg font-extrabold">{title}</h2>
              <ul className="space-y-3">
                {list.map((visit) => {
                  const iAmOwner = visit.owner?._id === user._id;
                  const other = iAmOwner ? visit.visitor : visit.owner;
                  return (
                    <li key={visit._id} className="card flex flex-col gap-4 p-4 sm:flex-row">
                      {visit.pet && <PetPhoto pet={visit.pet} className="h-20 w-20 shrink-0 rounded-2xl text-3xl" />}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-extrabold">📅 {formatDate(visit.requestedFor, true)}</p>
                          <Badge map={VISIT_STATUS} value={visit.status} />
                          <span className="chip bg-stone-100 text-stone-600">{iAmOwner ? "Request for your pet" : "Your visit"}</span>
                        </div>
                        <p className="text-sm text-stone-600">
                          Meet <Link to={`/pets/${visit.pet?._id}`} className="font-bold text-orange-600">{visit.pet?.name}</Link> · {iAmOwner ? "Visitor" : "Host"}: {other?.name}
                          {other?.phone ? ` · ${other.phone}` : ""}
                        </p>
                        {!iAmOwner && visit.owner?.address && <p className="text-sm text-stone-500">📍 {visit.owner.address}</p>}
                        {visit.note && <p className="mt-1 text-sm">“{visit.note}”</p>}
                        {visit.response && <p className="mt-1 text-sm text-stone-600"><span className="font-bold">Reply:</span> {visit.response}</p>}

                        {iAmOwner && visit.status === "requested" && (
                          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                            <input className="input" placeholder="Reply (optional)" value={replies[visit._id] || ""} onChange={(e) => setReplies({ ...replies, [visit._id]: e.target.value })} aria-label="Reply" />
                            <button type="button" className="btn-primary" onClick={() => update(visit, "confirmed")}>Confirm</button>
                            <button type="button" className="btn-ghost text-rose-600" onClick={() => update(visit, "declined")}>Decline</button>
                          </div>
                        )}
                        <div className="mt-2 flex gap-2">
                          {iAmOwner && visit.status === "confirmed" && <button type="button" className="btn-outline px-3 py-1.5" onClick={() => update(visit, "completed")}>Mark as done</button>}
                          {!iAmOwner && ["requested", "confirmed"].includes(visit.status) && <button type="button" className="btn-ghost px-3 py-1.5 text-rose-600" onClick={() => update(visit, "cancelled")}>Cancel visit</button>}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null
        )}
      </div>
    </div>
  );
}

export default Visits;
