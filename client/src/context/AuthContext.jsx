import { createContext, useContext, useState, useEffect, useRef } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const revision = useRef(0);
  useEffect(() => {
    const current = revision.current;
    // Remove localStorage credentials used by older releases.
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    const controller = new AbortController();
    const clear = () => { revision.current++; setUser(null); };
    window.addEventListener("gymflow:unauthorized", clear);
    api.get("/auth/session", { signal: controller.signal })
      .then(response => { if (revision.current === current && !controller.signal.aborted) setUser(response.data.user); })
      .catch(() => {})
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => {
      controller.abort();
      window.removeEventListener("gymflow:unauthorized", clear);
    };
  }, []);
  const login = userData => { revision.current++; setUser(userData); setLoading(false); };
  const logout = async () => {
    try { await api.post("/auth/logout"); }
    catch (error) { if (error.response?.status !== 401) throw error; }
    revision.current++;
    setUser(null);
  };
  return (
    <AuthContext.Provider value={{
      user, loading, login, logout,
      isAdmin: () => user?.role === "admin",
      isClient: () => user?.role === "client",
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};
