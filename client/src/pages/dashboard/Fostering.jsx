import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ContactModal from "../../components/ContactModal.jsx";
import PetForm from "../../components/PetForm.jsx";
import { PetPhoto } from "../../components/PetCard.jsx";
import { Badge, EmptyState, ErrorNote, Loading, Modal, Spinner } from "../../components/ui.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { api } from "../../lib/api.js";
import { ageLabel, formatDate, HEALTH, PET_STATUS } from "../../lib/format.js";

/** Shelter: place one of its pets with a foster parent */
function PlaceInFoster({ onPlaced }) {
  const toast = useToast();
  const [pets, setPets] = useState([]);
  const [fosters, setFosters] = useState([]);
  const [form, setForm] = useState({ petId: "", fosterId: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/pets/mine").then((d) => setPets(d.pets.filter((p) => !p.foster && p.status !== "adopted"))).catch(() => {});
    api("/users/fosters").then((d) => setFosters(d.fosters)).catch(() => {});
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await api(`/pets/${form.petId}/foster`, { method: "PATCH", body: { fosterId: form.fosterId } });
      toast("Pet placed in foster care. The foster parent has been emailed.");
      setPets((list) => list.filter((p) => p._id !== form.petId));
      setForm({ petId: "", fosterId: "" });
      onPlaced();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="card mt-5 grid gap-3 p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <div>
        <label className="label" htmlFor="foster-pet">Pet</label>
        <select id="foster-pet" className="input" required value={form.petId} onChange={(e) => setForm({ ...form, petId: e.target.value })}>
          <option value="">Choose a pet</option>
          {pets.map((p) => <option key={p._id} value={p._id}>{p.name} ({p.breed})</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="foster-parent">Foster parent</label>
        <select id="foster-parent" className="input" required value={form.fosterId} onChange={(e) => setForm({ ...form, fosterId: e.target.value })}>
          <option value="">Choose a foster parent</option>
          {fosters.map((f) => (
            <option key={f._id} value={f._id} disabled={f.currentlyFostering >= f.fosterCapacity}>
              {f.name} · {f.city || "?"} · {f.currentlyFostering}/{f.fosterCapacity} pets
            </option>
          ))}
        </select>
      </div>
      <button type="submit" className="btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Place in foster</button>
      <p className="text-xs text-stone-500 sm:col-span-3">
        Not sure who to choose? <Link to="/shelters?tab=fosters" className="font-bold text-orange-600">See foster parents and their reviews</Link>.
      </p>
    </form>
  );
}

function FosterPetCard({ pet, onChanged }) {
  const { user } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ note: "", health: "good", weightKg: "" });
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [contact, setContact] = useState(false);
  const [ending, setEnding] = useState(false);
  const iAmOwner = pet.owner?._id === user._id;
  const iAmFoster = pet.foster?._id === user._id;
  const other = iAmOwner && !iAmFoster ? pet.foster : pet.owner;

  const post = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await api(`/pets/${pet._id}/updates`, { method: "POST", body: { ...form, weightKg: form.weightKg ? Number(form.weightKg) : undefined } });
      toast("Update posted");
      setForm({ note: "", health: "good", weightKg: "" });
      onChanged();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const endFoster = async () => {
    try {
      await api(`/pets/${pet._id}/foster`, { method: "PATCH", body: { fosterId: null } });
      toast(`${pet.name} is back with your shelter`);
      setEnding(false);
      onChanged();
    } catch (err) {
      toast(err.message, "error");
    }
  };

  return (
    <li className="card p-5">
      <div className="flex flex-col gap-4 sm:flex-row">
        <PetPhoto pet={pet} className="h-28 w-full shrink-0 rounded-2xl sm:w-28" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/pets/${pet._id}`} className="text-lg font-extrabold hover:text-orange-600">{pet.name}</Link>
            <Badge map={PET_STATUS} value={pet.status} />
          </div>
          <p className="text-sm text-stone-500">{pet.breed} · {ageLabel(pet.ageMonths)}</p>
          <p className="mt-1 text-sm">
            {iAmFoster && !iAmOwner && <>Shelter: <strong>{pet.owner?.name}</strong> ({pet.owner?.phone || pet.owner?.email})</>}
            {iAmOwner && !iAmFoster && <>Foster parent: <strong>{pet.foster?.name}</strong> ({pet.foster?.phone || pet.foster?.email})</>}
            {iAmOwner && iAmFoster && "Listed and fostered by you"}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn-outline px-4 py-1.5" onClick={() => setEditing(true)}>Edit profile</button>
            {other && other._id !== user._id && <button type="button" className="btn-ghost px-3 py-1.5" onClick={() => setContact(true)}>💬 Message</button>}
            {iAmOwner && !iAmFoster && <button type="button" className="btn-ghost px-3 py-1.5 text-rose-600" onClick={() => setEnding(true)}>End foster care</button>}
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <form onSubmit={post} className="space-y-2 rounded-2xl bg-orange-50/60 p-4">
          <p className="font-bold">Post a progress update</p>
          <textarea className="input" rows={3} required maxLength={1000} placeholder="Eating, behaviour, training, health..." value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} aria-label="Update" />
          <div className="flex gap-2">
            <select className="input" value={form.health} onChange={(e) => setForm({ ...form, health: e.target.value })} aria-label="Health">
              {Object.entries(HEALTH).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <input type="number" min="0" max="200" step="0.1" className="input w-32" placeholder="Weight kg" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} aria-label="Weight in kg" />
          </div>
          <button type="submit" className="btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Post update</button>
        </form>
        <div>
          <p className="font-bold">Progress ({pet.fosterUpdates?.length || 0})</p>
          <ol className="mt-2 max-h-64 space-y-3 overflow-y-auto border-l-2 border-orange-200 pl-4">
            {[...(pet.fosterUpdates || [])].reverse().map((u) => (
              <li key={u._id}>
                <p className="text-xs text-stone-500">{formatDate(u.createdAt, true)} · {u.author?.name} <Badge map={HEALTH} value={u.health} />{u.weightKg ? ` · ${u.weightKg} kg` : ""}</p>
                <p className="text-sm">{u.note}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {editing && (
        <Modal open wide title={`Edit ${pet.name}`} onClose={() => setEditing(false)}>
          <PetForm pet={pet} isOwner={iAmOwner} onCancel={() => setEditing(false)} onSaved={() => { setEditing(false); onChanged(); }} />
        </Modal>
      )}
      {contact && <ContactModal open onClose={() => setContact(false)} recipient={other} pet={pet} />}
      {ending && (
        <Modal open title={`End foster care for ${pet.name}?`} onClose={() => setEnding(false)}>
          <p className="text-sm text-stone-600">{pet.name} will be marked as back with your shelter. The progress history is kept.</p>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={() => setEnding(false)}>Cancel</button>
            <button type="button" className="btn-danger" onClick={endFoster}>End foster care</button>
          </div>
        </Modal>
      )}
    </li>
  );
}

function Fostering() {
  const { user } = useAuth();
  const [pets, setPets] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    api("/pets/fostering").then((d) => setPets(d.pets)).catch(setError);
  }, []);
  useEffect(load, [load]);

  return (
    <div>
      <h1 className="text-2xl font-extrabold">Fostering</h1>
      <p className="text-stone-500">
        {user.role === "shelter" ? "Place pets with foster parents and follow their progress." : "Pets in your care: post updates and keep the shelter in the loop."}
      </p>
      {user.role === "shelter" && <PlaceInFoster onPlaced={load} />}
      {user.role === "foster" && (
        <p className="mt-4 rounded-2xl bg-violet-50 p-4 text-sm">
          Fostering a pet that isn't listed yet? <Link to="/dashboard/pets?new=1" className="font-bold text-violet-700">List it here</Link> so adopters can find it.
        </p>
      )}
      <div className="mt-6">
        <ErrorNote error={error} onRetry={load} />
        {!pets && !error && <Loading />}
        {pets?.length === 0 && <EmptyState icon="🤝" title="No pets in foster care" text={user.role === "shelter" ? "Choose a pet and a foster parent above." : "When a shelter places a pet with you, or you list one you're fostering, it appears here."} />}
        <ul className="space-y-4">
          {pets?.map((pet) => <FosterPetCard key={pet._id} pet={pet} onChanged={load} />)}
        </ul>
      </div>
    </div>
  );
}

export default Fostering;
