import { useState } from "react";
import { mediaUrl } from "../lib/api.js";
import { PetPhoto } from "./PetCard.jsx";

/** Large photo / video with thumbnails underneath */
function MediaGallery({ pet }) {
  const [index, setIndex] = useState(0);
  const items = pet.media || [];
  if (!items.length) return <PetPhoto pet={pet} className="aspect-[4/3] w-full rounded-3xl" />;
  const current = items[Math.min(index, items.length - 1)];

  return (
    <div>
      <div className="overflow-hidden rounded-3xl bg-stone-900">
        {current.type === "video" ? (
          <video key={current.url} src={mediaUrl(current.url)} controls playsInline className="aspect-[4/3] w-full bg-black object-contain" />
        ) : (
          <img src={mediaUrl(current.url)} alt={`${pet.name}, photo ${index + 1}`} className="aspect-[4/3] w-full object-cover" />
        )}
      </div>
      {items.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {items.map((item, i) => (
            <button
              key={item.url}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show ${item.type} ${i + 1}`}
              className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-xl ring-2 ${i === index ? "ring-orange-500" : "ring-transparent opacity-70 hover:opacity-100"}`}
            >
              {item.type === "video" ? (
                <span className="flex h-full w-full items-center justify-center bg-stone-800 text-2xl text-white">▶</span>
              ) : (
                <img src={mediaUrl(item.url)} alt="" className="h-full w-full object-cover" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default MediaGallery;
