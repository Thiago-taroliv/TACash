import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import api from '../services/api';

const AuthContext = createContext({});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStorageData() {
      try {
        const storedToken = await SecureStore.getItemAsync('tacash_token');
        const storedUser = await SecureStore.getItemAsync('tacash_user');

        if (storedToken && storedUser) {
          api.defaults.headers.Authorization = `Bearer ${storedToken}`;
          setUser(JSON.parse(storedUser));
        }
      } catch (error) {
        console.log('Erro ao carregar do SecureStore', error);
      } finally {
        setLoading(false);
      }
    }
    loadStorageData();
  }, []);

  async function login(email, password) {
    const { data } = await api.post('/auth/login', { email, password });
    
    // Grava de forma segura com criptografia a nível de hardware (SecureStore/Keychain)
    await SecureStore.setItemAsync('tacash_token', data.token);
    await SecureStore.setItemAsync('tacash_user', JSON.stringify(data.user));
    
    api.defaults.headers.Authorization = `Bearer ${data.token}`;
    setUser(data.user);
    return data;
  }

  async function logout() {
    await SecureStore.deleteItemAsync('tacash_token');
    await SecureStore.deleteItemAsync('tacash_user');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
