import { useState } from "react";
import { Link } from "react-router-dom";
import { Spinner } from "../../components/ui.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { api } from "../../lib/api.js";
import { ROLE_LABEL } from "../../lib/format.js";

const SPECIES = ["dog", "cat", "rabbit", "bird", "other"];

/** Profile details, email preferences and password */
function Settings() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState({
    name: user.name || "", phone: user.phone || "", city: user.city || "", bio: user.bio || "",
    address: user.address || "", website: user.website || "", fosterCapacity: user.fosterCapacity ?? 1,
    notifyNewListings: user.notifyNewListings ?? true, notifyApplicationUpdates: user.notifyApplicationUpdates ?? true,
    preferredSpecies: user.preferredSpecies || [],
  });
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "" });
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setProfile({ ...profile, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const { user: updated } = await api("/users/me", { method: "PATCH", body: { ...profile, fosterCapacity: Number(profile.fosterCapacity) } });
      setUser(updated);
      toast("Profile saved");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    try {
      await api("/users/me/password", { method: "PATCH", body: passwords });
      setPasswords({ currentPassword: "", newPassword: "" });
      toast("Password changed");
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const toggleSpecies = (s) =>
    setProfile((p) => ({ ...p, preferredSpecies: p.preferredSpecies.includes(s) ? p.preferredSpecies.filter((x) => x !== s) : [...p.preferredSpecies, s] }));

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Profile & settings</h1>
        <p className="text-stone-500">
          {ROLE_LABEL[user.role]} account · {user.email}
          {user.role !== "adopter" && <> · <Link to={`/profiles/${user._id}`} className="font-bold text-orange-600">View public profile</Link></>}
        </p>
      </div>

      <form onSubmit={save} className="space-y-6">
        <section className="card space-y-4 p-6">
          <h2 className="text-lg font-extrabold">Your details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="s-name">Name</label>
              <input id="s-name" className="input" required maxLength={80} value={profile.name} onChange={set("name")} />
            </div>
            <div>
              <label className="label" htmlFor="s-phone">Phone</label>
              <input id="s-phone" type="tel" className="input" maxLength={30} value={profile.phone} onChange={set("phone")} />
            </div>
            <div>
              <label className="label" htmlFor="s-city">City</label>
              <input id="s-city" className="input" maxLength={60} value={profile.city} onChange={set("city")} />
            </div>
            {user.role === "shelter" && (
              <>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="s-address">Address (shown to logged-in users)</label>
                  <input id="s-address" className="input" maxLength={200} value={profile.address} onChange={set("address")} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="s-web">Website</label>
                  <input id="s-web" type="url" className="input" maxLength={200} placeholder="https://" value={profile.website} onChange={set("website")} />
                </div>
              </>
            )}
            {user.role === "foster" && (
              <div>
                <label className="label" htmlFor="s-cap">Pets I can foster at once</label>
                <input id="s-cap" type="number" min="0" max="20" className="input" value={profile.fosterCapacity} onChange={set("fosterCapacity")} />
              </div>
            )}
            <div className="sm:col-span-2">
              <label className="label" htmlFor="s-bio">{user.role === "shelter" ? "About your shelter" : "About you"}</label>
              <textarea id="s-bio" className="input" rows={4} maxLength={1000} value={profile.bio} onChange={set("bio")} />
            </div>
          </div>
        </section>

        <section className="card space-y-3 p-6">
          <h2 className="text-lg font-extrabold">Emails</h2>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-orange-500" checked={profile.notifyApplicationUpdates} onChange={set("notifyApplicationUpdates")} />
            <span><strong>Application updates</strong><br /><span className="text-stone-500">When a shelter reviews your application, asks a question or makes a decision.</span></span>
          </label>
          {user.role !== "shelter" && (
            <>
              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-orange-500" checked={profile.notifyNewListings} onChange={set("notifyNewListings")} />
                <span><strong>New pets listed</strong><br /><span className="text-stone-500">An email when a new pet is listed.</span></span>
              </label>
              {profile.notifyNewListings && (
                <div className="ml-7">
                  <p className="text-sm text-stone-500">Only for (leave empty for all):</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {SPECIES.map((s) => (
                      <button key={s} type="button" aria-pressed={profile.preferredSpecies.includes(s)} onClick={() => toggleSpecies(s)} className={`chip border px-3 py-1 ${profile.preferredSpecies.includes(s) ? "border-orange-400 bg-orange-100 text-orange-700" : "border-stone-200 text-stone-600"}`}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        <button type="submit" className="btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />}Save changes</button>
      </form>

      <form onSubmit={changePassword} className="card space-y-4 p-6">
        <h2 className="text-lg font-extrabold">Change password</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="s-cur">Current password</label>
            <input id="s-cur" type="password" autoComplete="current-password" className="input" required value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="s-new">New password</label>
            <input id="s-new" type="password" autoComplete="new-password" className="input" required minLength={8} value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} />
          </div>
        </div>
        <button type="submit" className="btn-outline">Change password</button>
      </form>
    </div>
  );
}

export default Settings;
