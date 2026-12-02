import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import PetCard from "../components/PetCard.jsx";
import { EmptyState, ErrorNote, Loading } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../lib/api.js";
import { capitalize } from "../lib/format.js";

const SPECIES = ["dog", "cat", "rabbit", "bird", "other"];
const SIZES = ["small", "medium", "large"];
const AGE_GROUPS = [
  ["baby", "Baby (under 1)"],
  ["young", "Young (1-3)"],
  ["adult", "Adult (3-8)"],
  ["senior", "Senior (8+)"],
];
const GOOD_WITH = ["kids", "dogs", "cats"];
const SORTS = [
  ["relevance", "Best match"],
  ["newest", "Newest first"],
  ["location", "Nearest first"],
  ["age_asc", "Youngest first"],
  ["age_desc", "Oldest first"],
  ["name", "Name A-Z"],
  ["rating", "Top rated"],
];
const FILTER_KEYS = ["q", "species", "breed", "size", "gender", "ageGroup", "city", "goodWith", "vaccinated", "neutered", "fostered", "status"];

/** Comma-separated multi-select stored in the URL */
const listOf = (params, key) => (params.get(key) ? params.get(key).split(",") : []);

function CheckGroup({ title, options, selected, onToggle }) {
  return (
    <fieldset>
      <legend className="label">{title}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([value, label]) => {
          const on = selected.includes(value);
          return (
            <button
              key={value}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(value)}
              className={`chip border px-3 py-1.5 ${on ? "border-orange-400 bg-orange-100 text-orange-700" : "border-stone-200 bg-white text-stone-600 hover:border-orange-300"}`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function Pets() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState({ breeds: [], cities: [] });
  const [showFilters, setShowFilters] = useState(false);
  const [text, setText] = useState(params.get("q") || "");

  const page = Number(params.get("page")) || 1;
  const queryString = params.toString();

  // Change one setting in the URL (and go back to page 1)
  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value === "" || value === null || value === undefined || (Array.isArray(value) && !value.length)) next.delete(key);
    else next.set(key, Array.isArray(value) ? value.join(",") : value);
    if (key !== "page") next.delete("page");
    setParams(next);
  };
  const toggle = (key, value) => {
    const current = listOf(params, key);
    update(key, current.includes(value) ? current.filter((v) => v !== value) : [...current, value]);
  };

  useEffect(() => {
    api("/pets/meta").then(setMeta).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const query = Object.fromEntries(new URLSearchParams(queryString));
    // "Nearest first" uses the chosen city, or the user's own city
    if (query.sort === "location" && !query.city && user?.city) query.near = user.city;
    api("/pets", { params: { limit: 12, ...query } })
      .then((data) => active && setResult(data))
      .catch((err) => active && setError(err))
      .finally(() => active && setLoading(false));
    window.scrollTo({ top: 0, behavior: "smooth" });
    return () => {
      active = false;
    };
  }, [queryString, user?.city]);

  // Search box: wait until typing stops
  useEffect(() => {
    if (text === (params.get("q") || "")) return undefined;
    const timer = setTimeout(() => update("q", text.trim()), 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const activeCount = FILTER_KEYS.filter((k) => k !== "q" && params.get(k)).length;
  const clearAll = () => {
    setText("");
    setParams(params.get("sort") ? { sort: params.get("sort") } : {});
  };

  const filters = (
    <div className="space-y-5">
      <CheckGroup title="Type of pet" options={SPECIES.map((s) => [s, capitalize(s)])} selected={listOf(params, "species")} onToggle={(v) => toggle("species", v)} />
      <div>
        <label className="label" htmlFor="breed">Breed</label>
        <input id="breed" className="input" list="breed-list" placeholder="Any breed" value={params.get("breed") || ""} onChange={(e) => update("breed", e.target.value)} />
        <datalist id="breed-list">{meta.breeds.map((b) => <option key={b} value={b} />)}</datalist>
      </div>
      <CheckGroup title="Age" options={AGE_GROUPS} selected={listOf(params, "ageGroup")} onToggle={(v) => toggle("ageGroup", v)} />
      <CheckGroup title="Size" options={SIZES.map((s) => [s, capitalize(s)])} selected={listOf(params, "size")} onToggle={(v) => toggle("size", v)} />
      <div>
        <label className="label" htmlFor="gender">Gender</label>
        <select id="gender" className="input" value={params.get("gender") || ""} onChange={(e) => update("gender", e.target.value)}>
          <option value="">Any</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
        </select>
      </div>
      <div>
        <label className="label" htmlFor="city">Location</label>
        <input id="city" className="input" list="city-list" placeholder="Any city" value={params.get("city") || ""} onChange={(e) => update("city", e.target.value)} />
        <datalist id="city-list">{meta.cities.map((c) => <option key={c} value={c} />)}</datalist>
      </div>
      <CheckGroup title="Good with" options={GOOD_WITH.map((g) => [g, capitalize(g)])} selected={listOf(params, "goodWith")} onToggle={(v) => toggle("goodWith", v)} />
      <fieldset className="space-y-2 text-sm">
        <legend className="label">Health & care</legend>
        {[["vaccinated", "Vaccinated"], ["neutered", "Spayed / neutered"], ["fostered", "Currently in foster care"]].map(([key, label]) => (
          <label key={key} className="flex items-center gap-2">
            <input type="checkbox" className="h-4 w-4 accent-orange-500" checked={params.get(key) === "true"} onChange={(e) => update(key, e.target.checked ? "true" : "")} />
            {label}
          </label>
        ))}
        <label className="flex items-center gap-2">
          <input type="checkbox" className="h-4 w-4 accent-orange-500" checked={params.get("status") === "all"} onChange={(e) => update("status", e.target.checked ? "all" : "")} />
          Include adopted & pending
        </label>
      </fieldset>
      {activeCount > 0 && (
        <button type="button" onClick={clearAll} className="btn-ghost w-full">Clear all filters</button>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-extrabold">Find a pet</h1>
      <p className="text-stone-500">Search by what matters to you</p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          className="input flex-1 py-3 text-base"
          placeholder="Search by name, breed, colour or city..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="Search pets"
        />
        <div className="flex gap-2">
          <select className="input sm:w-48" value={params.get("sort") || ""} onChange={(e) => update("sort", e.target.value)} aria-label="Sort by">
            <option value="">Sort: {params.get("q") ? "Best match" : "Newest first"}</option>
            {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <button type="button" className="btn-outline lg:hidden" onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters}>
            Filters{activeCount ? ` (${activeCount})` : ""}
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className={`card h-fit p-5 ${showFilters ? "" : "hidden lg:block"}`} aria-label="Filters">{filters}</aside>

        <section aria-live="polite">
          <ErrorNote error={error} onRetry={() => setParams(new URLSearchParams(params))} />
          {result && (
            <p className="mb-3 text-sm text-stone-500">
              {result.total} pet{result.total === 1 ? "" : "s"} found{loading && " · updating..."}
            </p>
          )}
          {loading && !result && <Loading text="Finding pets..." />}
          {result && result.pets.length === 0 && (
            <EmptyState icon="🔍" title="No pets match your search" text="Try removing a filter or searching a nearby city." action={<button type="button" className="btn-primary" onClick={clearAll}>Clear filters</button>} />
          )}
          {result && result.pets.length > 0 && (
            <div className={`grid gap-5 sm:grid-cols-2 xl:grid-cols-3 ${loading ? "opacity-60" : ""}`}>
              {result.pets.map((pet) => <PetCard key={pet._id} pet={pet} />)}
            </div>
          )}
          {result && result.pages > 1 && (
            <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Pages">
              <button type="button" className="btn-outline" disabled={page <= 1} onClick={() => update("page", page - 1)}>← Previous</button>
              <span className="px-3 text-sm font-bold">Page {page} of {result.pages}</span>
              <button type="button" className="btn-outline" disabled={page >= result.pages} onClick={() => update("page", page + 1)}>Next →</button>
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}

export default Pets;
