import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

// Este Provider envolve toda a aplicação e gerencia o estado de login
export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);

  // Ao carregar a página, verifica se já tem usuário salvo no localStorage
  useEffect(() => {
    const savedUser  = localStorage.getItem('tacash_user');
    const savedToken = localStorage.getItem('tacash_token');
    if (savedUser && savedToken) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  async function login(email, password) {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('tacash_token', data.token);
    localStorage.setItem('tacash_user', JSON.stringify(data.user));
    setUser(data.user);
    return data;
  }

  async function register(name, email, password) {
    const { data } = await api.post('/auth/register', { name, email, password });
    return data;
  }

  function logout() {
    localStorage.removeItem('tacash_token');
    localStorage.removeItem('tacash_user');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Hook para usar autenticação em qualquer componente
export function useAuth() {
  return useContext(AuthContext);
}
