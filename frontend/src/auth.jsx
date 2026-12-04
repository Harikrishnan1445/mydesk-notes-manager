import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, clearToken, getToken, setToken } from "./api";

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken());

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  // restore the session on page load
  useEffect(() => {
    if (!getToken()) return;
    api("/api/auth/me")
      .then(setUser)
      .catch(() => clearToken())
      .finally(() => setLoading(false));
  }, []);

  // api.js fires this when the token is rejected (expired / blocked)
  useEffect(() => {
    window.addEventListener("mydesk:logout", logout);
    return () => window.removeEventListener("mydesk:logout", logout);
  }, [logout]);

  async function login(email, password, remember) {
    const data = await api("/api/auth/login", {
      method: "POST",
      body: { email, password, remember_me: remember },
    });
    setToken(data.access_token, remember);
    setUser(data.user);
    return data.user;
  }

  async function register(form) {
    const data = await api("/api/auth/register", { method: "POST", body: form });
    setToken(data.access_token, false);
    setUser(data.user);
    return data.user;
  }

  return (
    <AuthCtx.Provider value={{ user, setUser, loading, login, register, logout }}>
      {children}
    </AuthCtx.Provider>
  );
}
