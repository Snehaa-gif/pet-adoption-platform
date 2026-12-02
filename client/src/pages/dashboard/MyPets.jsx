import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PetForm from "../../components/PetForm.jsx";
import { PetPhoto } from "../../components/PetCard.jsx";
import { Badge, EmptyState, ErrorNote, Loading, Modal } from "../../components/ui.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { api } from "../../lib/api.js";
import { ageLabel, PET_STATUS } from "../../lib/format.js";

/** Pets I listed: add, edit, change status, remove */
function MyPets() {
  const { user } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [pets, setPets] = useState(null);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all");
  const [removing, setRemoving] = useState(null);

  const load = useCallback(() => {
    api("/pets/mine").then((d) => setPets(d.pets)).catch(setError);
  }, []);
  useEffect(load, [load]);

  const editId = params.get("edit");
  const editing = editId ? pets?.find((p) => p._id === editId) : null;
  const creating = params.get("new") === "1";
  const closeForm = () => setParams({});

  const remove = async () => {
    try {
      await api(`/pets/${removing._id}`, { method: "DELETE" });
      toast(`${removing.name} was removed`);
      setRemoving(null);
      load();
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const shown = pets?.filter((p) => filter === "all" || p.status === filter);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">{user.role === "shelter" ? "Our pets" : "My listings"}</h1>
          <p className="text-stone-500">Create and manage the profile of each pet.</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setParams({ new: "1" })}>＋ List a pet</button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {["all", "available", "pending", "adopted"].map((s) => (
          <button key={s} type="button" onClick={() => setFilter(s)} className={`chip px-3 py-1.5 ${filter === s ? "bg-orange-500 text-white" : "bg-white text-stone-600 ring-1 ring-stone-200"}`}>
            {s === "all" ? `All (${pets?.length ?? 0})` : `${PET_STATUS[s].label} (${pets?.filter((p) => p.status === s).length ?? 0})`}
          </button>
        ))}
      </div>

      <div className="mt-5">
        <ErrorNote error={error} onRetry={load} />
        {!pets && !error && <Loading />}
        {pets?.length === 0 && <EmptyState icon="🐾" title="No pets listed yet" text="Add your first pet with photos, a description and medical history." action={<button type="button" className="btn-primary" onClick={() => setParams({ new: "1" })}>List a pet</button>} />}
        <ul className="space-y-3">
          {shown?.map((pet) => (
            <li key={pet._id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              <PetPhoto pet={pet} className="h-24 w-full rounded-2xl sm:w-28" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/pets/${pet._id}`} className="text-lg font-extrabold hover:text-orange-600">{pet.name}</Link>
                  <Badge map={PET_STATUS} value={pet.status} />
                  {pet.foster && <span className="chip bg-violet-100 text-violet-700">With {pet.foster.name}</span>}
                </div>
                <p className="text-sm text-stone-500">{pet.breed} · {ageLabel(pet.ageMonths)} · {pet.city} · {pet.media?.length || 0} photos/videos</p>
                {pet.openApplications > 0 && (
                  <Link to={`/dashboard/applications?pet=${pet._id}`} className="mt-1 inline-block text-sm font-bold text-orange-600">
                    {pet.openApplications} open application{pet.openApplications === 1 ? "" : "s"} →
                  </Link>
                )}
              </div>
              <div className="flex gap-2">
                <button type="button" className="btn-outline px-4" onClick={() => setParams({ edit: pet._id })}>Edit</button>
                <button type="button" className="btn-ghost px-3 text-rose-600" onClick={() => setRemoving(pet)}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {(creating || editing) && (
        <Modal open wide title={editing ? `Edit ${editing.name}` : "List a new pet"} onClose={closeForm}>
          <PetForm
            pet={editing}
            defaultCity={user.city}
            onCancel={closeForm}
            onSaved={() => {
              closeForm();
              load();
            }}
          />
        </Modal>
      )}
      {removing && (
        <Modal open title={`Remove ${removing.name}?`} onClose={() => setRemoving(null)}>
          <p className="text-sm text-stone-600">The listing, its photos and reviews will be deleted. Open applications will be closed and applicants told. This can't be undone.</p>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={() => setRemoving(null)}>Keep listing</button>
            <button type="button" className="btn-danger" onClick={remove}>Remove pet</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default MyPets;
