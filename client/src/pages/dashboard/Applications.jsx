import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import ContactModal from "../../components/ContactModal.jsx";
import { PetPhoto } from "../../components/PetCard.jsx";
import { Badge, EmptyState, ErrorNote, Loading, Modal, Spinner } from "../../components/ui.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { api } from "../../lib/api.js";
import { APPLICATION_STATUS, capitalize, formatDate, toLocalInput } from "../../lib/format.js";

const STEPS = ["submitted", "under_review", "meet_scheduled", "approved"];

/** Progress bar: Submitted → Under review → Meet & greet → Approved */
function Progress({ status }) {
  if (["rejected", "withdrawn"].includes(status)) return null;
  const current = status === "info_requested" ? 1 : STEPS.indexOf(status);
  return (
    <ol className="mt-3 grid grid-cols-4 gap-1 text-[11px] font-bold text-stone-500">
      {["Submitted", "Review", "Meet & greet", "Approved"].map((label, i) => (
        <li key={label}>
          <span className={`mb-1 block h-1.5 rounded-full ${i <= current ? "bg-orange-500" : "bg-stone-200"}`} />
          <span className={i <= current ? "text-orange-600" : ""}>{label}</span>
        </li>
      ))}
    </ol>
  );
}

function Details({ application }) {
  const d = application.details || {};
  return (
    <dl className="mt-3 grid gap-x-6 gap-y-1 rounded-2xl bg-stone-50 p-4 text-sm sm:grid-cols-2">
      <div><dt className="inline font-bold">Home: </dt><dd className="inline">{capitalize(d.homeType)}{d.hasYard ? " with yard" : ""}</dd></div>
      <div><dt className="inline font-bold">Children: </dt><dd className="inline">{d.hasChildren ? "Yes" : "No"}</dd></div>
      {d.otherPets && <div className="sm:col-span-2"><dt className="inline font-bold">Other pets: </dt><dd className="inline">{d.otherPets}</dd></div>}
      {d.experience && <div className="sm:col-span-2"><dt className="font-bold">Experience</dt><dd className="whitespace-pre-line">{d.experience}</dd></div>}
      <div className="sm:col-span-2"><dt className="font-bold">Why they want to adopt</dt><dd className="whitespace-pre-line">{d.reason}</dd></div>
    </dl>
  );
}

function Extras({ application }) {
  return (
    <>
      {application.infoRequest && (
        <div className="mt-3 rounded-2xl bg-amber-50 p-4 text-sm">
          <p><span className="font-bold">Shelter asked:</span> {application.infoRequest}</p>
          {application.infoResponse && <p className="mt-1"><span className="font-bold">Answer:</span> {application.infoResponse}</p>}
        </div>
      )}
      {application.meeting?.at && (
        <div className="mt-3 rounded-2xl bg-violet-50 p-4 text-sm">
          <p className="font-bold">📅 Meet-and-greet: {formatDate(application.meeting.at, true)}</p>
          {application.meeting.place && <p>📍 {application.meeting.place}</p>}
          {application.meeting.note && <p>{application.meeting.note}</p>}
        </div>
      )}
      {application.decisionNote && <p className="mt-3 rounded-2xl bg-stone-50 p-4 text-sm"><span className="font-bold">Note: </span>{application.decisionNote}</p>}
    </>
  );
}

/** Dialog for the shelter's decisions */
function ActionModal({ action, application, onClose, onDone }) {
  const toast = useToast();
  const soon = new Date(Date.now() + 2 * 86400000);
  soon.setHours(11, 0, 0, 0);
  const [form, setForm] = useState({ note: "", infoRequest: "", at: toLocalInput(soon), place: application.owner?.address || "", meetNote: "" });
  const [saving, setSaving] = useState(false);
  const titles = { info_requested: "Ask for more information", meet_scheduled: "Schedule a meet-and-greet", approved: "Approve application", rejected: "Decline application" };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    const body = { status: action, note: form.note };
    if (action === "info_requested") body.infoRequest = form.infoRequest;
    if (action === "meet_scheduled") body.meeting = { at: new Date(form.at).toISOString(), place: form.place, note: form.meetNote };
    try {
      await api(`/applications/${application._id}/status`, { method: "PATCH", body });
      toast("Application updated. The applicant has been emailed.");
      onDone();
    } catch (err) {
      toast(err.message, "error");
      setSaving(false);
    }
  };

  return (
    <Modal open title={titles[action]} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {action === "info_requested" && (
          <textarea className="input" rows={4} required maxLength={1000} placeholder="What would you like to know?" value={form.infoRequest} onChange={(e) => setForm({ ...form, infoRequest: e.target.value })} aria-label="Question" />
        )}
        {action === "meet_scheduled" && (
          <>
            <div>
              <label className="label" htmlFor="meet-at">Date and time</label>
              <input id="meet-at" type="datetime-local" className="input" required min={toLocalInput(new Date())} value={form.at} onChange={(e) => setForm({ ...form, at: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="meet-place">Place</label>
              <input id="meet-place" className="input" maxLength={200} value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="meet-note">Note</label>
              <input id="meet-note" className="input" maxLength={500} value={form.meetNote} onChange={(e) => setForm({ ...form, meetNote: e.target.value })} placeholder="e.g. Bring a leash and ID" />
            </div>
          </>
        )}
        {(action === "approved" || action === "rejected") && (
          <>
            {action === "approved" && <p className="text-sm text-stone-600">{application.pet?.name} will be marked as adopted, and any other open applications for this pet will be declined automatically.</p>}
            <textarea className="input" rows={3} maxLength={1000} placeholder={action === "approved" ? "Message for the adopter (optional)" : "Reason (optional, shared with the applicant)"} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} aria-label="Note" />
          </>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className={action === "rejected" ? "btn-danger" : "btn-primary"} disabled={saving}>{saving && <Spinner className="h-4 w-4" />}{titles[action]}</button>
        </div>
      </form>
    </Modal>
  );
}

function ApplicationCard({ application, mode, onChanged }) {
  const toast = useToast();
  const [action, setAction] = useState(null);
  const [answer, setAnswer] = useState("");
  const [contact, setContact] = useState(false);
  const [busy, setBusy] = useState(false);
  const open = ["submitted", "under_review", "info_requested", "meet_scheduled"].includes(application.status);
  const other = mode === "received" ? application.applicant : application.owner;

  const call = async (path, body, message) => {
    setBusy(true);
    try {
      await api(`/applications/${application._id}/${path}`, { method: "PATCH", body });
      toast(message);
      onChanged();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="card p-5">
      <div className="flex gap-4">
        {application.pet && <PetPhoto pet={application.pet} className="h-20 w-20 shrink-0 rounded-2xl text-3xl" />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/pets/${application.pet?._id}`} className="text-lg font-extrabold hover:text-orange-600">{application.pet?.name || "Removed pet"}</Link>
            <Badge map={APPLICATION_STATUS} value={application.status} />
          </div>
          <p className="text-sm text-stone-500">
            {mode === "received" ? `From ${other?.name} (${other?.email}${other?.phone ? `, ${other.phone}` : ""})` : `To ${other?.name}`} · Applied {formatDate(application.createdAt)}
          </p>
          <Progress status={application.status} />
        </div>
      </div>

      {mode === "received" && <Details application={application} />}
      <Extras application={application} />

      {/* Applicant answers the shelter's question */}
      {mode === "mine" && application.status === "info_requested" && (
        <form onSubmit={(e) => { e.preventDefault(); call("respond", { infoResponse: answer }, "Answer sent"); }} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <textarea className="input" rows={2} required maxLength={2000} placeholder="Your answer..." value={answer} onChange={(e) => setAnswer(e.target.value)} aria-label="Your answer" />
          <button type="submit" className="btn-primary" disabled={busy}>Send answer</button>
        </form>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {mode === "received" && open && (
          <>
            {application.status === "submitted" && <button type="button" className="btn-outline" disabled={busy} onClick={() => call("status", { status: "under_review" }, "Marked as under review")}>Start review</button>}
            <button type="button" className="btn-outline" onClick={() => setAction("info_requested")}>Ask for info</button>
            <button type="button" className="btn-outline" onClick={() => setAction("meet_scheduled")}>{application.meeting?.at ? "Reschedule meet" : "Schedule meet"}</button>
            <button type="button" className="btn-primary" onClick={() => setAction("approved")}>Approve</button>
            <button type="button" className="btn-ghost text-rose-600" onClick={() => setAction("rejected")}>Decline</button>
          </>
        )}
        {mode === "mine" && open && (
          <button type="button" className="btn-ghost text-rose-600" disabled={busy} onClick={() => call("withdraw", undefined, "Application withdrawn")}>Withdraw</button>
        )}
        {other && <button type="button" className="btn-ghost" onClick={() => setContact(true)}>💬 Message</button>}
      </div>

      {action && <ActionModal action={action} application={application} onClose={() => setAction(null)} onDone={() => { setAction(null); onChanged(); }} />}
      {contact && <ContactModal open onClose={() => setContact(false)} recipient={other} pet={application.pet} />}
    </li>
  );
}

function Applications() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const tabs = [...(user.role !== "adopter" ? ["received"] : []), ...(user.role !== "shelter" ? ["mine"] : [])];
  const tab = tabs.includes(params.get("tab")) ? params.get("tab") : tabs[0];
  const [status, setStatus] = useState(tab === "received" ? "open" : "");
  const [applications, setApplications] = useState(null);
  const [error, setError] = useState(null);
  const pet = params.get("pet") || "";

  const load = useCallback(() => {
    setError(null);
    const path = tab === "received" ? "/applications/received" : "/applications/mine";
    api(path, { params: { status, pet } }).then((d) => setApplications(d.applications)).catch(setError);
  }, [tab, status, pet]);
  useEffect(() => {
    setApplications(null);
    load();
  }, [load]);

  return (
    <div>
      <h1 className="text-2xl font-extrabold">Applications</h1>
      <p className="text-stone-500">{tab === "received" ? "Review adoption applications for your pets." : "Track your adoption applications."}</p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {tabs.length > 1 && tabs.map((t) => (
          <button key={t} type="button" onClick={() => { setStatus(t === "received" ? "open" : ""); setParams({ tab: t }); }} className={`chip px-4 py-2 ${tab === t ? "bg-orange-500 text-white" : "bg-white text-stone-600 ring-1 ring-stone-200"}`}>
            {t === "received" ? "Received" : "My applications"}
          </button>
        ))}
        <select className="input ml-auto w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="">All statuses</option>
          {tab === "received" && <option value="open">Open (needs action)</option>}
          {Object.entries(APPLICATION_STATUS).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
        </select>
        {pet && <button type="button" className="chip bg-orange-100 px-3 py-1.5 text-orange-700" onClick={() => setParams(tab ? { tab } : {})}>One pet only ✕</button>}
      </div>

      <div className="mt-5">
        <ErrorNote error={error} onRetry={load} />
        {!applications && !error && <Loading />}
        {applications?.length === 0 && (
          <EmptyState icon="📝" title="No applications here" text={tab === "received" ? "When someone applies for one of your pets, it shows up here." : "Find a pet you love and press “Apply to adopt”."} action={tab === "mine" ? <Link to="/pets" className="btn-primary">Browse pets</Link> : null} />
        )}
        <ul className="space-y-4">
          {applications?.map((a) => <ApplicationCard key={a._id} application={a} mode={tab} onChanged={load} />)}
        </ul>
      </div>
    </div>
  );
}

export default Applications;
