import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import api, { setAuthToken } from "@/lib/api";

const AuthContext = createContext(null);
const TOKEN_KEY = "readerdebate_token";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = () => {
    setUser(null);
    setToken(null);
    setAuthToken(null);
    localStorage.removeItem(TOKEN_KEY);
  };

  const refreshUser = async () => {
    try {
      const { data } = await api.get("/users/me");
      setUser(data);
    } catch (error) {
      clearSession();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    if (storedToken) {
      setToken(storedToken);
      setAuthToken(storedToken);
      refreshUser();
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (payload) => {
    const { data } = await api.post("/auth/login", payload);
    localStorage.setItem(TOKEN_KEY, data.access_token);
    setToken(data.access_token);
    setAuthToken(data.access_token);
    setUser(data.user);
    toast.success("Welcome back.");
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    localStorage.setItem(TOKEN_KEY, data.access_token);
    setToken(data.access_token);
    setAuthToken(data.access_token);
    setUser(data.user);
    toast.success("Account created.");
    return data.user;
  };

  const logout = () => {
    clearSession();
    toast.message("Signed out.");
  };

  const value = useMemo(
    () => ({ user, token, loading, login, register, logout }),
    [user, token, loading]
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);