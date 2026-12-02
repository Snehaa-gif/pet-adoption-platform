import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ContactModal from "../components/ContactModal.jsx";
import FavoriteButton from "../components/FavoriteButton.jsx";
import MediaGallery from "../components/MediaGallery.jsx";
import PetCard from "../components/PetCard.jsx";
import Reviews from "../components/Reviews.jsx";
import { Avatar, Badge, ErrorNote, Loading, LoginPrompt, Modal, Spinner, Stars } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { api } from "../lib/api.js";
import { ageGroup, ageLabel, APPLICATION_STATUS, capitalize, formatDate, HEALTH, PET_STATUS, ROLE_LABEL, SPECIES_EMOJI, toLocalInput } from "../lib/format.js";

function Fact({ label, value }) {
  return (
    <div className="rounded-2xl bg-orange-50 px-4 py-3">
      <p className="text-xs font-bold uppercase tracking-wide text-orange-500">{label}</p>
      <p className="font-extrabold">{value}</p>
    </div>
  );
}

/** Adoption application form */
function ApplyModal({ open, onClose, pet, onDone }) {
  const [form, setForm] = useState({ homeType: "house", hasYard: false, hasChildren: false, otherPets: "", experience: "", reason: "" });
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api("/applications", { method: "POST", body: { petId: pet._id, details: form } });
      toast("Application sent! Track it in your dashboard.");
      onDone();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Apply to adopt ${pet.name}`}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="homeType">Your home</label>
          <select id="homeType" className="input" value={form.homeType} onChange={set("homeType")}>
            <option value="house">House</option>
            <option value="apartment">Apartment</option>
            <option value="farm">Farm</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-orange-500" checked={form.hasYard} onChange={set("hasYard")} /> I have a garden / yard</label>
          <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-orange-500" checked={form.hasChildren} onChange={set("hasChildren")} /> Children live with me</label>
        </div>
        <div>
          <label className="label" htmlFor="otherPets">Other pets at home</label>
          <input id="otherPets" className="input" maxLength={300} value={form.otherPets} onChange={set("otherPets")} placeholder="e.g. one 3-year-old cat" />
        </div>
        <div>
          <label className="label" htmlFor="experience">Experience with pets</label>
          <textarea id="experience" className="input" rows={2} maxLength={1000} value={form.experience} onChange={set("experience")} />
        </div>
        <div>
          <label className="label" htmlFor="reason">Why would you like to adopt {pet.name}? *</label>
          <textarea id="reason" className="input" rows={3} required maxLength={2000} value={form.reason} onChange={set("reason")} />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />}Send application</button>
        </div>
      </form>
    </Modal>
  );
}

/** Ask to visit and meet the pet */
function VisitModal({ open, onClose, pet }) {
  const tomorrow = new Date(Date.now() + 86400000);
  tomorrow.setHours(11, 0, 0, 0);
  const [form, setForm] = useState({ requestedFor: toLocalInput(tomorrow), note: "" });
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api("/visits", { method: "POST", body: { petId: pet._id, requestedFor: new Date(form.requestedFor).toISOString(), note: form.note } });
      toast("Visit requested. You'll get an email when it's confirmed.");
      onClose();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Book a visit to meet ${pet.name}`}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="when">Preferred date and time</label>
          <input id="when" type="datetime-local" className="input" required min={toLocalInput(new Date())} value={form.requestedFor} onChange={(e) => setForm({ ...form, requestedFor: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="note">Note for the shelter</label>
          <textarea id="note" className="input" rows={3} maxLength={500} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="e.g. I'll come with my partner" />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />}Request visit</button>
        </div>
      </form>
    </Modal>
  );
}

function PetDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [modal, setModal] = useState(null); // "apply" | "visit" | "contact"

  const load = useCallback(() => {
    setError(null);
    api(`/pets/${id}`).then(setData).catch(setError);
  }, [id]);
  useEffect(() => {
    setData(null);
    load();
    window.scrollTo(0, 0);
  }, [load]);

  if (error) return <div className="mx-auto max-w-3xl px-4 py-16"><ErrorNote error={error} onRetry={error.status === 404 ? undefined : load} /><Link to="/pets" className="btn-outline mt-4">← Back to all pets</Link></div>;
  if (!data) return <Loading />;

  const { pet, myApplication, similar } = data;
  const owner = pet.owner;
  const isOwner = user?._id === owner?._id;
  const isFoster = user?._id === pet.foster?._id;
  const openApp = myApplication && !["rejected", "withdrawn"].includes(myApplication.status);
  const canAct = user && !isOwner && pet.status !== "adopted";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Link to="/pets" className="text-sm font-bold text-orange-600 hover:underline">← All pets</Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-[1.1fr_1fr]">
        <MediaGallery pet={pet} />

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge map={PET_STATUS} value={pet.status} />
            {pet.foster && <span className="chip bg-violet-100 text-violet-700">In foster care with {pet.foster.name}</span>}
          </div>
          <h1 className="mt-2 text-4xl font-extrabold">{SPECIES_EMOJI[pet.species]} {pet.name}</h1>
          <p className="mt-1 text-lg text-stone-500">{pet.breed} · {pet.city}</p>
          {pet.ratingCount > 0 && <div className="mt-2"><Stars value={pet.ratingAvg} showValue count={pet.ratingCount} /></div>}

          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Fact label="Age" value={`${ageLabel(pet.ageMonths)}`} />
            <Fact label="Life stage" value={ageGroup(pet.ageMonths)} />
            <Fact label="Gender" value={capitalize(pet.gender)} />
            <Fact label="Size" value={capitalize(pet.size)} />
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-sm">
            {pet.color && <span className="chip bg-stone-100 text-stone-700">🎨 {pet.color}</span>}
            <span className={`chip ${pet.vaccinated ? "bg-emerald-100 text-emerald-700" : "bg-stone-100 text-stone-500"}`}>{pet.vaccinated ? "✓ Vaccinated" : "Not vaccinated yet"}</span>
            <span className={`chip ${pet.neutered ? "bg-emerald-100 text-emerald-700" : "bg-stone-100 text-stone-500"}`}>{pet.neutered ? "✓ Spayed / neutered" : "Not neutered"}</span>
            {pet.goodWith?.map((g) => <span key={g} className="chip bg-sky-100 text-sky-700">Good with {g}</span>)}
            <span className="chip bg-amber-100 text-amber-800">{pet.adoptionFee ? `Adoption fee ₹${pet.adoptionFee}` : "No adoption fee"}</span>
          </div>

          {/* Actions */}
          <div className="mt-6 space-y-3">
            {myApplication && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-sky-50 px-4 py-3 text-sm">
                <span>Your application ({formatDate(myApplication.createdAt)}): <Badge map={APPLICATION_STATUS} value={myApplication.status} /></span>
                <Link to="/dashboard/applications" className="font-bold text-sky-700 hover:underline">Track it →</Link>
              </div>
            )}
            {isOwner && (
              <div className="flex flex-wrap gap-2 rounded-2xl bg-orange-50 p-4 text-sm">
                <span className="w-full font-bold">This is your listing.</span>
                <Link to={`/dashboard/pets?edit=${pet._id}`} className="btn-primary">Edit listing</Link>
                <Link to="/dashboard/applications" className="btn-outline">See applications</Link>
              </div>
            )}
            {!user && <LoginPrompt text={`Log in to apply for ${pet.name}, book a visit or message the shelter`} next={`/pets/${pet._id}`} />}
            {canAct && (
              <div className="flex flex-wrap gap-2">
                {!openApp && user.role !== "shelter" && <button type="button" className="btn-primary" onClick={() => setModal("apply")}>🐾 Apply to adopt</button>}
                <button type="button" className="btn-outline" onClick={() => setModal("visit")}>📅 Book a visit</button>
                <button type="button" className="btn-outline" onClick={() => setModal("contact")}>💬 Message {ROLE_LABEL[owner.role].toLowerCase()}</button>
                <FavoriteButton petId={pet._id} withLabel />
              </div>
            )}
            {pet.status === "adopted" && !isOwner && <p className="rounded-2xl bg-stone-100 px-4 py-3 text-sm">🏡 {pet.name} has found a home! <Link to="/pets" className="font-bold text-orange-600">Meet other pets →</Link></p>}
          </div>
        </div>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="text-xl font-extrabold">About {pet.name}</h2>
            <p className="mt-2 whitespace-pre-line text-stone-600">{pet.description || "No description yet."}</p>
          </section>
          <section className="card p-6">
            <h2 className="text-xl font-extrabold">Medical history</h2>
            <p className="mt-2 whitespace-pre-line text-stone-600">{pet.medicalHistory || "No medical notes shared."}</p>
          </section>

          {/* Foster progress (only visible to the shelter and the foster parent) */}
          {pet.fosterUpdates && (isOwner || isFoster) && (
            <section className="card p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold">Foster updates</h2>
                <Link to="/dashboard/fostering" className="text-sm font-bold text-orange-600">Post an update →</Link>
              </div>
              <ol className="mt-4 space-y-3 border-l-2 border-orange-200 pl-4">
                {[...pet.fosterUpdates].reverse().map((u) => (
                  <li key={u._id}>
                    <p className="text-xs text-stone-500">{formatDate(u.createdAt, true)} · {u.author?.name} <Badge map={HEALTH} value={u.health} />{u.weightKg ? ` · ${u.weightKg} kg` : ""}</p>
                    <p className="text-sm">{u.note}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <Reviews targetType="pet" targetId={pet._id} targetName={pet.name} canReview={!isOwner} onChange={load} />
        </div>

        <aside className="space-y-6">
          <section className="card p-6">
            <p className="text-xs font-bold uppercase tracking-wide text-stone-500">Listed by</p>
            <div className="mt-3 flex items-center gap-3">
              <Avatar name={owner.name} className="h-12 w-12" />
              <div>
                <Link to={`/profiles/${owner._id}`} className="text-lg font-extrabold hover:text-orange-600">{owner.name}</Link>
                <p className="text-sm text-stone-500">{ROLE_LABEL[owner.role]} · {owner.city}</p>
              </div>
            </div>
            <div className="mt-3"><Stars value={owner.ratingAvg} showValue count={owner.ratingCount} /></div>
            {owner.bio && <p className="mt-3 line-clamp-3 text-sm text-stone-600">{owner.bio}</p>}
            {user ? (
              <ul className="mt-4 space-y-1 text-sm">
                {owner.phone && <li>📞 <a href={`tel:${owner.phone}`} className="hover:text-orange-600">{owner.phone}</a></li>}
                <li>✉️ <a href={`mailto:${owner.email}`} className="hover:text-orange-600">{owner.email}</a></li>
                {owner.address && <li>📍 {owner.address}</li>}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-stone-500">Log in to see contact details.</p>
            )}
            <Link to={`/profiles/${owner._id}`} className="btn-outline mt-4 w-full">View profile & reviews</Link>
          </section>

          {similar?.length > 0 && (
            <section>
              <h2 className="mb-3 text-xl font-extrabold">You may also like</h2>
              <div className="grid grid-cols-2 gap-4">
                {similar.map((p) => <PetCard key={p._id} pet={p} />)}
              </div>
            </section>
          )}
        </aside>
      </div>

      {modal === "apply" && <ApplyModal open onClose={() => setModal(null)} pet={pet} onDone={() => { setModal(null); load(); }} />}
      {modal === "visit" && <VisitModal open onClose={() => setModal(null)} pet={pet} />}
      {modal === "contact" && <ContactModal open onClose={() => setModal(null)} recipient={owner} pet={pet} />}
    </div>
  );
}

export default PetDetails;
