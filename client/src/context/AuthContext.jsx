import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, getToken, setToken } from "../lib/api.js";

const AuthContext = createContext(null);

/** Logged-in user, login / register / logout, and favourites */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { user: me } = await api("/auth/me");
      setUser(me);
    } catch (err) {
      if (err.status === 401) setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = async (email, password) => {
    const data = await api("/auth/login", { method: "POST", body: { email, password } });
    setToken(data.token);
    await refresh();
    return data.user;
  };

  const register = async (form) => {
    const data = await api("/auth/register", { method: "POST", body: form });
    setToken(data.token);
    await refresh();
    return data.user;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  const isFavorite = (petId) => Boolean(user?.favorites?.some((id) => String(id) === String(petId)));

  const toggleFavorite = async (petId) => {
    const method = isFavorite(petId) ? "DELETE" : "POST";
    const { favorites } = await api(`/users/me/favorites/${petId}`, { method });
    setUser((current) => ({ ...current, favorites }));
  };

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refresh, setUser, isFavorite, toggleFavorite }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, loading]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
