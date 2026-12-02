import { Link } from "react-router-dom";
import { mediaUrl } from "../lib/api.js";
import { ageLabel, capitalize, PET_STATUS, SPECIES_EMOJI } from "../lib/format.js";
import FavoriteButton from "./FavoriteButton.jsx";
import { Badge } from "./ui.jsx";

/** The first photo of a pet (or a placeholder) */
export function PetPhoto({ pet, className = "" }) {
  const photo = pet.media?.find((m) => m.type === "image");
  if (!photo) {
    return (
      <div className={`flex items-center justify-center bg-orange-100 text-6xl ${className}`} aria-hidden="true">
        {SPECIES_EMOJI[pet.species] || "🐾"}
      </div>
    );
  }
  return <img src={mediaUrl(photo.url)} alt={pet.name} loading="lazy" className={`object-cover ${className}`} />;
}

function PetCard({ pet }) {
  return (
    <article className="card group relative overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
      <Link to={`/pets/${pet._id}`} className="block">
        <PetPhoto pet={pet} className="aspect-[4/3] w-full transition duration-300 group-hover:scale-[1.03]" />
        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-lg font-extrabold leading-tight">{pet.name}</h3>
            {pet.status !== "available" && <Badge map={PET_STATUS} value={pet.status} />}
          </div>
          <p className="mt-0.5 truncate text-sm text-stone-500">{pet.breed}</p>
          <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
            <span className="chip bg-stone-100 text-stone-600">{ageLabel(pet.ageMonths)}</span>
            <span className="chip bg-stone-100 text-stone-600">{capitalize(pet.gender)}</span>
            <span className="chip bg-stone-100 text-stone-600">{capitalize(pet.size)}</span>
            {pet.foster && <span className="chip bg-violet-100 text-violet-700">In foster</span>}
          </div>
          <p className="mt-3 flex items-center gap-1 text-sm text-stone-500">
            <span aria-hidden="true">📍</span>
            {pet.city}
            {pet.owner?.name && <span className="truncate">· {pet.owner.name}</span>}
          </p>
        </div>
      </Link>
      <FavoriteButton petId={pet._id} className="absolute right-3 top-3" />
    </article>
  );
}

export default PetCard;
