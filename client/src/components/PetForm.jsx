import { useState } from "react";
import { useToast } from "../context/ToastContext.jsx";
import { api, mediaUrl } from "../lib/api.js";
import { Spinner } from "./ui.jsx";

const EMPTY = {
  name: "", species: "dog", breed: "", ageYears: 1, ageExtraMonths: 0, gender: "male", size: "medium", color: "", city: "",
  description: "", medicalHistory: "", vaccinated: false, neutered: false, goodWith: [], adoptionFee: 0, media: [], status: "available",
};

const fromPet = (pet) => ({
  ...EMPTY,
  ...pet,
  ageYears: Math.floor(pet.ageMonths / 12),
  ageExtraMonths: pet.ageMonths % 12,
  goodWith: pet.goodWith || [],
  media: pet.media || [],
});

/** Create or edit a pet profile, including photo and video uploads */
function PetForm({ pet, defaultCity, isOwner = true, onSaved, onCancel }) {
  const [form, setForm] = useState(pet ? fromPet(pet) : { ...EMPTY, city: defaultCity || "" });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [link, setLink] = useState("");
  const toast = useToast();

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const toggleGoodWith = (value) =>
    setForm((f) => ({ ...f, goodWith: f.goodWith.includes(value) ? f.goodWith.filter((v) => v !== value) : [...f.goodWith, value] }));

  const uploadFiles = async (files) => {
    const list = [...files].slice(0, 12 - form.media.length);
    for (const file of list) {
      if (!/^(image|video)\//.test(file.type)) {
        toast(`${file.name} isn't a photo or video`, "error");
        continue;
      }
      if (file.size > 30 * 1024 * 1024) {
        toast(`${file.name} is larger than 30 MB`, "error");
        continue;
      }
      setUploading((n) => n + 1);
      try {
        const data = new FormData();
        data.append("file", file);
        const { media } = await api("/media", { method: "POST", form: data });
        setForm((f) => ({ ...f, media: [...f.media, media] }));
      } catch (err) {
        toast(`${file.name}: ${err.message}`, "error");
      } finally {
        setUploading((n) => n - 1);
      }
    }
  };

  const addLink = () => {
    const url = link.trim();
    if (!/^https?:\/\/\S+$/i.test(url)) return toast("Paste a full link starting with https://", "error");
    const type = /\.(mp4|webm|mov)(\?|$)/i.test(url) ? "video" : "image";
    setForm((f) => ({ ...f, media: [...f.media, { url, type }] }));
    setLink("");
  };

  const moveMedia = (index, step) =>
    setForm((f) => {
      const media = [...f.media];
      const [item] = media.splice(index, 1);
      media.splice(Math.max(0, Math.min(media.length, index + step)), 0, item);
      return { ...f, media };
    });

  const submit = async (event) => {
    event.preventDefault();
    const ageMonths = Number(form.ageYears) * 12 + Number(form.ageExtraMonths);
    const body = {
      name: form.name, species: form.species, breed: form.breed || "Mixed", ageMonths, gender: form.gender, size: form.size,
      color: form.color, city: form.city, description: form.description, medicalHistory: form.medicalHistory,
      vaccinated: form.vaccinated, neutered: form.neutered, goodWith: form.goodWith, adoptionFee: Number(form.adoptionFee) || 0, media: form.media,
      ...(pet && isOwner ? { status: form.status } : {}),
    };
    setSaving(true);
    try {
      const { pet: saved } = await api(pet ? `/pets/${pet._id}` : "/pets", { method: pet ? "PATCH" : "POST", body });
      toast(pet ? "Changes saved" : `${saved.name} is now listed!`);
      onSaved(saved);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="pf-name">Name *</label>
          <input id="pf-name" className="input" required maxLength={60} value={form.name} onChange={set("name")} />
        </div>
        <div>
          <label className="label" htmlFor="pf-species">Type *</label>
          <select id="pf-species" className="input" value={form.species} onChange={set("species")}>
            {["dog", "cat", "rabbit", "bird", "other"].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="pf-breed">Breed</label>
          <input id="pf-breed" className="input" maxLength={80} placeholder="e.g. Indie, Labrador, Mixed" value={form.breed} onChange={set("breed")} />
        </div>
        <div>
          <span className="label">Age *</span>
          <div className="flex gap-2">
            <label className="flex flex-1 items-center gap-2 text-sm"><input type="number" min="0" max="30" className="input" value={form.ageYears} onChange={set("ageYears")} aria-label="Years" />yrs</label>
            <label className="flex flex-1 items-center gap-2 text-sm"><input type="number" min="0" max="11" className="input" value={form.ageExtraMonths} onChange={set("ageExtraMonths")} aria-label="Months" />mo</label>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="pf-gender">Gender *</label>
          <select id="pf-gender" className="input" value={form.gender} onChange={set("gender")}>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="pf-size">Size *</label>
          <select id="pf-size" className="input" value={form.size} onChange={set("size")}>
            <option value="small">Small</option>
            <option value="medium">Medium</option>
            <option value="large">Large</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="pf-color">Colour</label>
          <input id="pf-color" className="input" maxLength={60} value={form.color} onChange={set("color")} />
        </div>
        <div>
          <label className="label" htmlFor="pf-city">City *</label>
          <input id="pf-city" className="input" required maxLength={60} value={form.city} onChange={set("city")} />
        </div>
        <div>
          <label className="label" htmlFor="pf-fee">Adoption fee (₹)</label>
          <input id="pf-fee" type="number" min="0" className="input" value={form.adoptionFee} onChange={set("adoptionFee")} />
        </div>
        {pet && isOwner && (
          <div>
            <label className="label" htmlFor="pf-status">Status</label>
            <select id="pf-status" className="input" value={form.status} onChange={set("status")}>
              <option value="available">Available</option>
              <option value="pending">Adoption pending</option>
              <option value="adopted">Adopted</option>
            </select>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-orange-500" checked={form.vaccinated} onChange={set("vaccinated")} /> Vaccinated</label>
        <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-orange-500" checked={form.neutered} onChange={set("neutered")} /> Spayed / neutered</label>
        <span className="font-semibold text-stone-500">Good with:</span>
        {["kids", "dogs", "cats"].map((g) => (
          <label key={g} className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-orange-500" checked={form.goodWith.includes(g)} onChange={() => toggleGoodWith(g)} /> {g}</label>
        ))}
      </div>

      <div>
        <label className="label" htmlFor="pf-desc">About this pet</label>
        <textarea id="pf-desc" className="input" rows={4} maxLength={3000} value={form.description} onChange={set("description")} placeholder="Personality, habits, what kind of home would suit them..." />
      </div>
      <div>
        <label className="label" htmlFor="pf-med">Medical history</label>
        <textarea id="pf-med" className="input" rows={3} maxLength={3000} value={form.medicalHistory} onChange={set("medicalHistory")} placeholder="Vaccinations, treatments, ongoing conditions, diet..." />
      </div>

      {/* Photos and videos */}
      <div>
        <span className="label">Photos & videos ({form.media.length}/12). The first photo is the cover.</span>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {form.media.map((m, i) => (
            <div key={m.url} className="group relative aspect-square overflow-hidden rounded-xl bg-stone-100">
              {m.type === "video" ? (
                <video src={mediaUrl(m.url)} className="h-full w-full object-cover" muted />
              ) : (
                <img src={mediaUrl(m.url)} alt="" className="h-full w-full object-cover" />
              )}
              {m.type === "video" && <span className="absolute left-1 top-1 chip bg-black/60 text-white">▶ Video</span>}
              <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/50 p-1 text-white">
                <button type="button" onClick={() => moveMedia(i, -1)} disabled={i === 0} className="px-1 disabled:opacity-30" aria-label="Move earlier">←</button>
                <button type="button" onClick={() => setForm((f) => ({ ...f, media: f.media.filter((_, j) => j !== i) }))} className="px-1" aria-label="Remove">🗑</button>
                <button type="button" onClick={() => moveMedia(i, 1)} disabled={i === form.media.length - 1} className="px-1 disabled:opacity-30" aria-label="Move later">→</button>
              </div>
            </div>
          ))}
          {form.media.length < 12 && (
            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-orange-300 text-center text-xs font-bold text-orange-600 hover:bg-orange-50">
              {uploading ? <Spinner /> : <span className="text-2xl">＋</span>}
              {uploading ? "Uploading..." : "Add photos / videos"}
              <input type="file" accept="image/*,video/*" multiple className="sr-only" onChange={(e) => { uploadFiles(e.target.files); e.target.value = ""; }} />
            </label>
          )}
        </div>
        <div className="mt-2 flex gap-2">
          <input className="input" placeholder="...or paste a photo / video link" value={link} onChange={(e) => setLink(e.target.value)} aria-label="Photo or video link" />
          <button type="button" className="btn-outline" onClick={addLink}>Add</button>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={saving || uploading > 0}>{saving && <Spinner className="h-4 w-4" />}{pet ? "Save changes" : "List pet"}</button>
      </div>
    </form>
  );
}

export default PetForm;
