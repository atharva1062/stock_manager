import React, { createContext, useState, useEffect, useContext } from 'react';

const AuthContext = createContext();
const getInitialApiBase = () => {
  const custom = typeof window !== 'undefined' ? localStorage.getItem('CUSTOM_API_BASE') : null;
  if (custom) return custom.replace(/\/$/, '');
  if (import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL.replace(/\/$/, '');
  const hostName = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  const protocol = typeof window !== 'undefined' ? window.location.protocol : 'http:';
  // If running on HTTPS (like Vercel), default to https endpoint or fallback
  if (protocol === 'https:' && hostName !== 'localhost') {
    return `https://${hostName}:5000/api`;
  }
  return `http://${hostName}:5000/api`;
};

export const AuthProvider = ({ children }) => {
  const [apiBaseUrl, setApiBaseUrl] = useState(getInitialApiBase());
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const updateApiBase = (newUrl) => {
    let formatted = newUrl.trim().replace(/\/$/, '');
    if (formatted && !formatted.endsWith('/api')) {
      formatted = `${formatted}/api`;
    }
    localStorage.setItem('CUSTOM_API_BASE', formatted);
    setApiBaseUrl(formatted);
  };

  useEffect(() => {
    if (token) {
      try {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          setUser(JSON.parse(storedUser));
        } else {
          logout();
        }
      } catch (e) {
        logout();
      }
    }
    setLoading(false);
  }, [token]);

  const login = async (username, password) => {
    setError(null);
    try {
      const res = await fetch(`${apiBaseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      return true;
    } catch (err) {
      setError(err.message === 'Failed to fetch' ? 'Failed to fetch (Backend server unreachable)' : err.message);
      return false;
    }
  };

  const register = async (username, password) => {
    setError(null);
    try {
      const res = await fetch(`${apiBaseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Registration failed');
      }
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      return true;
    } catch (err) {
      setError(err.message === 'Failed to fetch' ? 'Failed to fetch (Backend server unreachable)' : err.message);
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  // Helper function to handle authenticated API calls
  const authFetch = async (url, options = {}) => {
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const res = await fetch(`${apiBaseUrl}${url}`, {
      ...options,
      headers
    });
    if (res.status === 401) {
      logout();
      throw new Error('Session expired. Please log in again.');
    }
    return res;
  };

  return (
    <AuthContext.Provider value={{ token, user, loading, error, login, register, logout, authFetch, API_BASE: apiBaseUrl, updateApiBase }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
