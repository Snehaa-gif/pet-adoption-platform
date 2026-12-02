import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

/** Heart button to save a pet; guests are sent to log in */
function FavoriteButton({ petId, className = "", withLabel = false }) {
  const { user, isFavorite, toggleFavorite } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const saved = isFavorite(petId);

  const onClick = async (event) => {
    event.preventDefault();
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(`/pets/${petId}`)}`);
      return;
    }
    try {
      await toggleFavorite(petId);
      toast(saved ? "Removed from favourites" : "Saved to favourites");
    } catch (err) {
      toast(err.message, "error");
    }
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={saved ? "Remove from favourites" : "Save to favourites"}
      className={`${withLabel ? "btn-outline" : "flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-xl shadow-md backdrop-blur hover:scale-110"} transition ${className}`}
    >
      <span className={saved ? "text-rose-500" : "text-stone-400"}>{saved ? "♥" : "♡"}</span>
      {withLabel && (saved ? "Saved" : "Save")}
    </button>
  );
}

export default FavoriteButton;
