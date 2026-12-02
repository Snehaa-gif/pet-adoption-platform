import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ContactModal from "../components/ContactModal.jsx";
import PetCard from "../components/PetCard.jsx";
import Reviews from "../components/Reviews.jsx";
import { Avatar, ErrorNote, Loading, LoginPrompt, Stars } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../lib/api.js";
import { formatDate, ROLE_LABEL } from "../lib/format.js";

/** Public page of a shelter or foster parent */
function Profile() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [contact, setContact] = useState(false);

  const load = useCallback(() => {
    setError(null);
    api(`/users/${id}`).then(setData).catch(setError);
  }, [id]);
  useEffect(load, [load]);

  if (error) return <div className="mx-auto max-w-3xl px-4 py-16"><ErrorNote error={error} /></div>;
  if (!data) return <Loading />;
  const { profile, pets, adoptedCount } = data;
  const isMe = user?._id === profile._id;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <section className="card flex flex-col gap-6 p-6 sm:p-8 md:flex-row md:items-start">
        <Avatar name={profile.name} className="h-20 w-20 text-2xl" />
        <div className="flex-1">
          <p className="chip bg-orange-100 text-orange-700">{ROLE_LABEL[profile.role]}</p>
          <h1 className="mt-2 text-3xl font-extrabold">{profile.name}</h1>
          <p className="text-stone-500">📍 {profile.city || "Location not set"} · Member since {formatDate(profile.createdAt)}</p>
          <div className="mt-2"><Stars value={profile.ratingAvg} showValue count={profile.ratingCount} /></div>
          {profile.bio && <p className="mt-4 max-w-2xl whitespace-pre-line text-stone-600">{profile.bio}</p>}
          <div className="mt-4 flex flex-wrap gap-4 text-sm font-bold">
            <span>🐾 {pets.length} pet{pets.length === 1 ? "" : "s"} listed or fostered</span>
            {profile.role === "shelter" && <span>🏡 {adoptedCount} adopted</span>}
            {profile.role === "foster" && <span>🤝 Can foster up to {profile.fosterCapacity}</span>}
          </div>
        </div>
        <div className="w-full space-y-2 md:w-72">
          {user && !isMe && <button type="button" className="btn-primary w-full" onClick={() => setContact(true)}>💬 Send a message</button>}
          {isMe && <Link to="/dashboard/settings" className="btn-outline w-full">Edit your profile</Link>}
          {user ? (
            <ul className="space-y-1 rounded-2xl bg-stone-50 p-4 text-sm">
              {profile.phone && <li>📞 <a href={`tel:${profile.phone}`}>{profile.phone}</a></li>}
              <li>✉️ <a href={`mailto:${profile.email}`}>{profile.email}</a></li>
              {profile.address && <li>📍 {profile.address}</li>}
              {profile.website && <li>🌐 <a href={profile.website} target="_blank" rel="noreferrer" className="text-orange-600 hover:underline">Website</a></li>}
            </ul>
          ) : (
            <LoginPrompt text="Log in to see contact details and send a message" next={`/profiles/${profile._id}`} />
          )}
        </div>
      </section>

      <h2 className="mt-10 text-2xl font-extrabold">{profile.role === "foster" ? "Pets in their care" : "Pets looking for a home"}</h2>
      {pets.length === 0 ? (
        <p className="mt-2 text-stone-500">No pets listed right now.</p>
      ) : (
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {pets.map((pet) => <PetCard key={pet._id} pet={pet} />)}
        </div>
      )}

      <div className="mt-10 max-w-3xl">
        <Reviews targetType="user" targetId={profile._id} targetName={profile.name} canReview={!isMe} onChange={load} />
      </div>

      {contact && <ContactModal open onClose={() => setContact(false)} recipient={profile} />}
    </div>
  );
}

export default Profile;
