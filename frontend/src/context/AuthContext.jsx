import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [activeCourseIds, setActiveCourseIds] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchCurrentUser = useCallback(async () => {
    const token = localStorage.getItem('edupro_token');
    if (!token) {
      setUser(null);
      setActiveCourseIds([]);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      if (data?.data?.user) {
        setUser(data.data.user);
        setActiveCourseIds(data.data.activeCourseIds || []);
      } else {
        localStorage.removeItem('edupro_token');
        setUser(null);
        setActiveCourseIds([]);
      }
    } catch {
      localStorage.removeItem('edupro_token');
      setUser(null);
      setActiveCourseIds([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    const { token, user: loggedUser, activeCourseIds: enrolledIds } = data.data;
    localStorage.setItem('edupro_token', token);
    setUser(loggedUser);
    setActiveCourseIds(enrolledIds || []);
    return loggedUser;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    const { token, user: newUser } = data.data;
    localStorage.setItem('edupro_token', token);
    setUser(newUser);
    setActiveCourseIds([]);
    return newUser;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore network error on logout
    }
    localStorage.removeItem('edupro_token');
    setUser(null);
    setActiveCourseIds([]);
  };

  const hasActiveAccess = useCallback(
    (courseId) => {
      if (!courseId) return false;
      return activeCourseIds.some((id) => String(id) === String(courseId));
    },
    [activeCourseIds]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        activeCourseIds,
        hasActiveAccess,
        login,
        register,
        logout,
        refreshUser: fetchCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
