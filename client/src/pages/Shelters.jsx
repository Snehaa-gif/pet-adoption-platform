import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Avatar, EmptyState, ErrorNote, Loading, Stars } from "../components/ui.jsx";
import { api } from "../lib/api.js";

/** Directory of shelters and foster parents */
function Shelters() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "fosters" ? "fosters" : "shelters";
  const [city, setCity] = useState(params.get("city") || "");
  const [sort, setSort] = useState("pets");
  const [list, setList] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setList(null);
    setError(null);
    const timer = setTimeout(() => {
      const request = tab === "fosters" ? api("/users/fosters", { params: { city } }) : api("/users/shelters", { params: { city, sort } });
      request.then((data) => active && setList(data.fosters || data.shelters)).catch((err) => active && setError(err));
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [tab, city, sort]);

  const tabClass = (name) => `rounded-full px-5 py-2 text-sm font-bold ${tab === name ? "bg-orange-500 text-white" : "bg-white text-stone-600 ring-1 ring-stone-200"}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-extrabold">Shelters & foster parents</h1>
      <p className="text-stone-500">Get in touch directly, read reviews and see the pets in their care.</p>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <button type="button" className={tabClass("shelters")} onClick={() => setParams({ tab: "shelters" })}>🏠 Shelters</button>
        <button type="button" className={tabClass("fosters")} onClick={() => setParams({ tab: "fosters" })}>🤝 Foster parents</button>
        <input className="input ml-auto w-full sm:w-64" placeholder="Filter by city" value={city} onChange={(e) => setCity(e.target.value)} aria-label="City" />
        {tab === "shelters" && (
          <select className="input w-auto" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            <option value="pets">Most pets</option>
            <option value="rating">Top rated</option>
          </select>
        )}
      </div>

      <div className="mt-6">
        <ErrorNote error={error} />
        {!list && !error && <Loading />}
        {list?.length === 0 && <EmptyState icon="🏠" title={`No ${tab === "fosters" ? "foster parents" : "shelters"} found`} text="Try another city." />}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list?.map((item) => (
            <Link key={item._id} to={`/profiles/${item._id}`} className="card flex flex-col p-6 transition hover:-translate-y-0.5 hover:shadow-lg">
              <div className="flex items-center gap-3">
                <Avatar name={item.name} className="h-12 w-12" />
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-extrabold">{item.name}</h2>
                  <p className="text-sm text-stone-500">📍 {item.city || "Location not set"}</p>
                </div>
              </div>
              <div className="mt-3"><Stars value={item.ratingAvg} showValue count={item.ratingCount} /></div>
              {item.bio && <p className="mt-3 line-clamp-3 flex-1 text-sm text-stone-600">{item.bio}</p>}
              <p className="mt-4 text-sm font-bold text-orange-600">
                {tab === "fosters"
                  ? `Caring for ${item.currentlyFostering} of ${item.fosterCapacity} pet${item.fosterCapacity === 1 ? "" : "s"}`
                  : `${item.availablePets} pet${item.availablePets === 1 ? "" : "s"} available`}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Shelters;
