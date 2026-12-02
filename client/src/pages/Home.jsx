import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PetCard from "../components/PetCard.jsx";
import { ErrorNote, Loading } from "../components/ui.jsx";
import { api } from "../lib/api.js";

const STEPS = [
  { icon: "🔎", title: "Search", text: "Filter by species, breed, age, size and city to find pets near you." },
  { icon: "💬", title: "Connect", text: "Message the shelter, ask questions and book a visit to meet the pet." },
  { icon: "📝", title: "Apply", text: "Send an adoption application and track every step from your dashboard." },
  { icon: "🏡", title: "Welcome home", text: "Meet and greet, get approved, and bring your new best friend home." },
];

function Home() {
  const [pets, setPets] = useState(null);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState({ species: "", city: "" });
  const navigate = useNavigate();

  const load = () => {
    setError(null);
    api("/pets", { params: { limit: 8, sort: "newest" } })
      .then((data) => setPets(data.pets))
      .catch(setError);
  };
  useEffect(load, []);

  const onSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams(Object.entries(search).filter(([, v]) => v));
    navigate(`/pets?${params}`);
  };

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-orange-100 via-amber-50 to-rose-50">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <p className="chip bg-white text-orange-600 shadow-sm">🐾 Adopt, don't shop</p>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Every pet deserves a <span className="text-orange-500">loving home</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg text-stone-600">
              Find dogs, cats and more from shelters and foster parents near you. Message them, book a visit and apply online.
            </p>
            <form onSubmit={onSearch} className="mt-8 flex flex-col gap-2 rounded-3xl bg-white p-2 shadow-lg sm:flex-row">
              <select
                className="input border-0 focus:ring-0 sm:w-40"
                value={search.species}
                onChange={(e) => setSearch({ ...search, species: e.target.value })}
                aria-label="Pet type"
              >
                <option value="">Any pet</option>
                <option value="dog">Dogs</option>
                <option value="cat">Cats</option>
                <option value="rabbit">Rabbits</option>
                <option value="bird">Birds</option>
              </select>
              <input
                className="input border-0 focus:ring-0"
                placeholder="City, e.g. Bengaluru"
                value={search.city}
                onChange={(e) => setSearch({ ...search, city: e.target.value })}
                aria-label="City"
              />
              <button type="submit" className="btn-primary px-8">Search</button>
            </form>
          </div>
          <div className="relative hidden lg:block">
            <div className="grid grid-cols-2 gap-4">
              <img src="https://images.dog.ceo/breeds/retriever-golden/n02099601_4651.jpg" alt="" className="h-72 w-full rotate-[-3deg] rounded-3xl object-cover shadow-xl" />
              <img src="https://cdn2.thecatapi.com/images/MTY2ODEyNg.jpg" alt="" className="mt-12 h-72 w-full rotate-[3deg] rounded-3xl object-cover shadow-xl" />
            </div>
          </div>
        </div>
      </section>

      {/* Newest pets */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold sm:text-3xl">Newest friends</h2>
            <p className="text-stone-500">Recently listed and waiting to meet you</p>
          </div>
          <Link to="/pets" className="btn-outline">See all pets</Link>
        </div>
        <ErrorNote error={error} onRetry={load} />
        {!pets && !error && <Loading text="Fetching pets (the server may take a moment to wake up)..." />}
        {pets && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {pets.map((pet) => <PetCard key={pet._id} pet={pet} />)}
          </div>
        )}
      </section>

      {/* How it works */}
      <section className="bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-center text-2xl font-extrabold sm:text-3xl">How adoption works</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <div key={step.title} className="rounded-3xl bg-orange-50 p-6">
                <p className="text-3xl" aria-hidden="true">{step.icon}</p>
                <p className="mt-3 text-xs font-extrabold uppercase tracking-wider text-orange-500">Step {i + 1}</p>
                <h3 className="text-lg font-extrabold">{step.title}</h3>
                <p className="mt-1 text-sm text-stone-600">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Shelters and fosters */}
      <section className="mx-auto grid max-w-7xl gap-5 px-4 py-14 sm:px-6 md:grid-cols-2">
        <div className="card p-8">
          <p className="text-3xl" aria-hidden="true">🏠</p>
          <h3 className="mt-2 text-xl font-extrabold">Run a shelter or rescue?</h3>
          <p className="mt-2 text-stone-600">List your pets with photos and videos, review applications, schedule meet-and-greets and coordinate with foster parents.</p>
          <Link to="/register?role=shelter" className="btn-primary mt-5">List your pets</Link>
        </div>
        <div className="card p-8">
          <p className="text-3xl" aria-hidden="true">🤝</p>
          <h3 className="mt-2 text-xl font-extrabold">Can't adopt right now? Foster!</h3>
          <p className="mt-2 text-stone-600">Give a pet a temporary home, share progress updates with the shelter and help them get ready for their forever family.</p>
          <Link to="/register?role=foster" className="btn-outline mt-5">Become a foster parent</Link>
        </div>
      </section>
    </>
  );
}

export default Home;
