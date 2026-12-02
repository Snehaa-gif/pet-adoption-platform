import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../lib/api.js";
import { Avatar } from "./ui.jsx";

const linkClass = ({ isActive }) =>
  `rounded-full px-3 py-2 text-sm font-bold transition ${isActive ? "bg-orange-100 text-orange-700" : "text-stone-600 hover:text-orange-600"}`;

function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();

  // Close the mobile menu when the page changes
  useEffect(() => setOpen(false), [location.pathname]);

  // Unread message count, checked every 30 seconds
  useEffect(() => {
    if (!user) return undefined;
    let active = true;
    const load = () =>
      api("/users/me/summary")
        .then(({ summary }) => active && setUnread(summary.unreadMessages))
        .catch(() => {});
    load();
    const timer = setInterval(load, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [user, location.pathname]);

  const links = (
    <>
      <NavLink to="/pets" className={linkClass}>Find a pet</NavLink>
      <NavLink to="/shelters" className={linkClass}>Shelters & fosters</NavLink>
      {user && (
        <NavLink to="/messages" className={linkClass}>
          Messages
          {unread > 0 && <span className="ml-1.5 rounded-full bg-orange-500 px-1.5 py-0.5 text-[10px] text-white">{unread}</span>}
        </NavLink>
      )}
      {user && <NavLink to="/dashboard" className={linkClass}>Dashboard</NavLink>}
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-orange-100 bg-white/90 backdrop-blur">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
          <img src="/favicon.svg" alt="" className="h-9 w-9" />
          <span>Paw<span className="text-orange-500">Haven</span></span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">{links}</div>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <Link to="/dashboard/settings" className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 hover:bg-stone-100" title="Your profile">
                <Avatar name={user.name} className="h-8 w-8 text-xs" />
                <span className="max-w-[10rem] truncate text-sm font-bold">{user.name}</span>
              </Link>
              <button type="button" onClick={() => { logout(); navigate("/"); }} className="btn-ghost px-3">
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">Log in</Link>
              <Link to="/register" className="btn-primary">Sign up</Link>
            </>
          )}
        </div>

        <button type="button" className="rounded-xl p-2 text-2xl md:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu" aria-expanded={open}>
          {open ? "✕" : "☰"}
          {!open && unread > 0 && <span className="absolute ml-[-6px] mt-[-2px] h-2.5 w-2.5 rounded-full bg-orange-500" />}
        </button>
      </nav>

      {open && (
        <div className="flex flex-col gap-1 border-t border-orange-100 bg-white px-4 py-3 md:hidden">
          {links}
          <div className="mt-2 flex gap-2 border-t border-stone-100 pt-3">
            {user ? (
              <button type="button" onClick={() => { logout(); navigate("/"); }} className="btn-outline w-full">Log out</button>
            ) : (
              <>
                <Link to="/login" className="btn-outline flex-1">Log in</Link>
                <Link to="/register" className="btn-primary flex-1">Sign up</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
