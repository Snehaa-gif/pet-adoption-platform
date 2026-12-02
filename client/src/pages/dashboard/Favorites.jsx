import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PetCard from "../../components/PetCard.jsx";
import { EmptyState, ErrorNote, Loading } from "../../components/ui.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { api } from "../../lib/api.js";

function Favorites() {
  const { user } = useAuth();
  const [pets, setPets] = useState(null);
  const [error, setError] = useState(null);

  // Reload when a heart is toggled
  useEffect(() => {
    api("/users/me/favorites").then((d) => setPets(d.pets)).catch(setError);
  }, [user.favorites?.length]);

  return (
    <div>
      <h1 className="text-2xl font-extrabold">Favourites</h1>
      <p className="text-stone-500">Pets you've saved. Tap the heart to remove one.</p>
      <div className="mt-6">
        <ErrorNote error={error} />
        {!pets && !error && <Loading />}
        {pets?.length === 0 && <EmptyState icon="♡" title="No favourites yet" text="Tap the heart on any pet to save it here." action={<Link to="/pets" className="btn-primary">Browse pets</Link>} />}
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {pets?.map((pet) => <PetCard key={pet._id} pet={pet} />)}
        </div>
      </div>
    </div>
  );
}

export default Favorites;
