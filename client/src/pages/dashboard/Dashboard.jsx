import { useEffect, useState } from "react";
import { Link, NavLink, Route, Routes } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { api } from "../../lib/api.js";
import { ROLE_LABEL } from "../../lib/format.js";
import NotFound from "../NotFound.jsx";
import Applications from "./Applications.jsx";
import Favorites from "./Favorites.jsx";
import Fostering from "./Fostering.jsx";
import MyPets from "./MyPets.jsx";
import Settings from "./Settings.jsx";
import Visits from "./Visits.jsx";

/** Menu items for each type of account */
function menuFor(role) {
  const items = [{ to: "/dashboard", label: "Overview", icon: "🏠", end: true }];
  if (role !== "adopter") items.push({ to: "/dashboard/pets", label: role === "shelter" ? "Our pets" : "My listings", icon: "🐾" });
  items.push({ to: "/dashboard/applications", label: "Applications", icon: "📝" });
  items.push({ to: "/dashboard/visits", label: "Visits", icon: "📅" });
  if (role !== "adopter") items.push({ to: "/dashboard/fostering", label: "Fostering", icon: "🤝" });
  if (role !== "shelter") items.push({ to: "/dashboard/favorites", label: "Favourites", icon: "♥" });
  items.push({ to: "/messages", label: "Messages", icon: "💬" });
  items.push({ to: "/dashboard/settings", label: "Profile & settings", icon: "⚙️" });
  return items;
}

function StatCard({ to, icon, label, value, highlight }) {
  return (
    <Link to={to} className={`card flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-md ${highlight ? "ring-2 ring-orange-300" : ""}`}>
      <span className="text-3xl" aria-hidden="true">{icon}</span>
      <span>
        <span className="block text-2xl font-extrabold">{value ?? "–"}</span>
        <span className="text-sm text-stone-500">{label}</span>
      </span>
    </Link>
  );
}

function Overview() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  useEffect(() => {
    api("/users/me/summary").then((d) => setSummary(d.summary)).catch(() => {});
  }, []);
  const s = summary || {};
  const lists = user.role !== "adopter";

  return (
    <div>
      <h1 className="text-2xl font-extrabold">Hi, {user.role === "shelter" ? user.name : user.name.split(" ")[0]} 👋</h1>
      <p className="text-stone-500">Here's what's happening with your {lists ? "pets" : "adoption search"}.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {lists && <StatCard to="/dashboard/pets" icon="🐾" label="Pets listed" value={s.myPets} />}
        {lists && <StatCard to="/dashboard/applications" icon="📥" label="Applications to review" value={s.receivedOpen} highlight={s.receivedOpen > 0} />}
        {lists && <StatCard to="/dashboard/visits" icon="📅" label="Visit requests waiting" value={s.receivedVisits} highlight={s.receivedVisits > 0} />}
        {user.role !== "shelter" && <StatCard to="/dashboard/applications" icon="📝" label="My open applications" value={s.myApplications} />}
        {user.role !== "shelter" && <StatCard to="/dashboard/visits" icon="🗓️" label="My upcoming visits" value={s.myVisits} />}
        {user.role === "foster" && <StatCard to="/dashboard/fostering" icon="🤝" label="Pets in my care" value={s.fostering} />}
        {user.role !== "shelter" && <StatCard to="/dashboard/favorites" icon="♥" label="Favourites" value={s.favorites} />}
        <StatCard to="/messages" icon="💬" label="Unread messages" value={s.unreadMessages} highlight={s.unreadMessages > 0} />
      </div>
      <div className="mt-8 flex flex-wrap gap-2">
        {lists && <Link to="/dashboard/pets?new=1" className="btn-primary">＋ List a pet</Link>}
        <Link to="/pets" className="btn-outline">Browse pets</Link>
        {user.role === "shelter" && <Link to="/shelters?tab=fosters" className="btn-outline">Find foster parents</Link>}
      </div>
    </div>
  );
}

function Dashboard() {
  const { user } = useAuth();
  const menu = menuFor(user.role);

  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[230px_1fr]">
      <aside>
        <div className="card p-3">
          <p className="px-3 pb-2 pt-1 text-xs font-bold uppercase tracking-wide text-stone-400">{ROLE_LABEL[user.role]} dashboard</p>
          <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label="Dashboard">
            {menu.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `flex shrink-0 items-center gap-2 rounded-2xl px-3 py-2 text-sm font-bold ${isActive ? "bg-orange-100 text-orange-700" : "text-stone-600 hover:bg-stone-50"}`}
              >
                <span aria-hidden="true">{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </aside>
      <section className="min-w-0">
        <Routes>
          <Route index element={<Overview />} />
          <Route path="pets" element={<MyPets />} />
          <Route path="applications" element={<Applications />} />
          <Route path="visits" element={<Visits />} />
          <Route path="fostering" element={<Fostering />} />
          <Route path="favorites" element={<Favorites />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </section>
    </div>
  );
}

export default Dashboard;
