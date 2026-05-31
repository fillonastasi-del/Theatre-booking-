import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import {
  login as apiLogin,
  register as apiRegister,
  logoutApi,
  tokenStore,
  setOnAuthLost,
} from '../api/api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);

  // On app start — restore session from secure storage
  useEffect(() => {
    (async () => {
      try {
        const token    = await tokenStore.get();
        const userJson = await SecureStore.getItemAsync('user');
        if (token && userJson) setUser(JSON.parse(userJson));
      } catch (_) {}
      setLoading(false);
    })();
  }, []);

  // If a refresh ultimately fails, the api layer calls this to log the user out.
  useEffect(() => {
    setOnAuthLost(() => {
      SecureStore.deleteItemAsync('user').catch(() => {});
      setUser(null);
    });
  }, []);

  // Persist access + refresh tokens and the user profile in secure storage.
  const persistSession = async (data) => {
    await tokenStore.set(data.accessToken || data.token, data.refreshToken);
    await SecureStore.setItemAsync('user', JSON.stringify(data.user));
    setUser(data.user);
  };

  const login = async (email, password) => {
    const { data } = await apiLogin(email, password);
    await persistSession(data);
  };

  const register = async (name, email, password) => {
    // The register endpoint only creates the account (it returns no token), so
    // log in right after with the same credentials to start the session.
    await apiRegister(name, email, password);
    await login(email, password);
  };

  const logout = async () => {
    try {
      const refreshToken = await tokenStore.getRefresh();
      if (refreshToken) await logoutApi(refreshToken); // revoke on the server
    } catch (_) {}
    await tokenStore.clear();
    await SecureStore.deleteItemAsync('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
