import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';
import { broadcastAuthEvent, subscribeAuthEvents } from '../utils/authChannel';
import { trackLogin } from '../utils/analytics';

const AuthContext = createContext();

function redirectTo(targetPath) {
  if (typeof window === 'undefined') return;
  const current = window.location.pathname.replace(/\/+$/, '') || '/';
  if (current !== targetPath) {
    window.location.assign(targetPath);
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    let active = true;
    api.getSession()
      .then((response) => {
        if (active) setUser(response.user || null);
      })
      .catch((error) => {
        if (!active) return;
        setUser(null);
        if (error.status !== 401) {
          setNotification(error.message || 'Could not verify your account session.');
        }
      })
      .finally(() => {
        if (active) setInitializing(false);
      });

    // Multi-tab auth sync via BroadcastChannel('auth') + localStorage fallback
    const unsubscribe = subscribeAuthEvents((event) => {
      if (!active) return;
      if (event.type === 'LOGOUT') {
        setUser(null);
        redirectTo('/login');
      } else if (event.type === 'LOGIN') {
        api.getSession()
          .then((res) => {
            if (!active) return;
            setUser(res.user || null);
            const current = window.location.pathname.replace(/\/+$/, '') || '/';
            if (res.user && (current === '/login' || current === '/register')) {
              redirectTo('/account');
            }
          })
          .catch(() => {});
      }
    });

    const handleUnauthorized = () => {
      if (!active) return;
      setUser(null);
      redirectTo('/login');
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('sb:unauthorized', handleUnauthorized);
    }

    return () => {
      active = false;
      unsubscribe();
      if (typeof window !== 'undefined') {
        window.removeEventListener('sb:unauthorized', handleUnauthorized);
      }
    };
  }, []);

  const showNotification = (message) => {
    setNotification(message);
    setTimeout(() => setNotification(null), 3500);
  };

  const login = async (email, password) => {
    setLoading(true);
    try {
      const response = await api.login({ email, password });
      if (response.requires2fa && response.challengeToken) {
        return {
          success: false,
          requires2fa: true,
          challengeToken: response.challengeToken,
          message: response.message
        };
      }
      if (response.requiresEmailOtp && response.challengeId) {
        return { success: false, requiresEmailOtp: true, challengeId: response.challengeId, message: response.message };
      }
      if (response.success && response.user) {
        setUser(response.user);
        broadcastAuthEvent('LOGIN');
        trackLogin('email');
        showNotification(`Welcome back, ${response.user.name.split(' ')[0]}!`);
        return { success: true, user: response.user };
      }
      return { success: false, message: response.message || 'Login failed' };
    } catch (error) {
      return { success: false, message: error.message || 'Network error during login' };
    } finally {
      setLoading(false);
    }
  };

  const verifyEmailOtp = async (challengeId, code) => {
    setLoading(true);
    try {
      const response = await api.verifyEmailLoginOtp({ challengeId, code });
      if (response.requires2fa && response.challengeToken) {
        return { success: false, requires2fa: true, challengeToken: response.challengeToken, message: response.message };
      }
      if (response.success && response.user) {
        setUser(response.user);
        broadcastAuthEvent('LOGIN');
        trackLogin('email');
        showNotification(`Welcome back, ${response.user.name.split(' ')[0]}!`);
        return { success: true, user: response.user };
      }
      return { success: false, message: response.message || 'Invalid email code' };
    } catch (error) {
      return { success: false, message: error.message || 'Email code verification failed' };
    } finally {
      setLoading(false);
    }
  };

  const verify2fa = async (challengeToken, code) => {
    setLoading(true);
    try {
      const response = await api.verify2faLogin({ challengeToken, code });
      if (response.success && response.user) {
        setUser(response.user);
        broadcastAuthEvent('LOGIN');
        trackLogin('email');
        showNotification(`Welcome back, ${response.user.name.split(' ')[0]}!`);
        return { success: true, user: response.user };
      }
      return { success: false, message: response.message || 'Invalid 2FA code' };
    } catch (error) {
      return { success: false, message: error.message || '2FA verification failed' };
    } finally {
      setLoading(false);
    }
  };

  const refreshUser = async () => {
    const response = await api.getMe();
    if (response.user) setUser(response.user);
    return response.user;
  };

  const register = async (userData) => {
    setLoading(true);
    try {
      const response = await api.register(userData);
      if (response.success && response.user) {
        setUser(response.user);
        broadcastAuthEvent('LOGIN');
        showNotification('Account created! Welcome to Sasta Bazaar.');
        return { success: true, user: response.user, couponCode: response.couponCode };
      }
      return { success: false, message: response.message || 'Registration failed' };
    } catch (error) {
      return { success: false, message: error.message || 'Network error during registration' };
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (profileData) => {
    if (!user) return { success: false, message: 'Not logged in' };
    try {
      const response = await api.updateProfile(profileData);
      if (response.success && response.user) {
        setUser(response.user);
        showNotification('Profile updated successfully');
        return { success: true, user: response.user };
      }
      return { success: false, message: response.message };
    } catch (error) {
      return { success: false, message: error.message || 'Error updating profile' };
    }
  };

  const logout = async () => {
    try {
      await api.logout();
      setUser(null);
      // Notify other open tabs (sender tab does not receive its own message)
      broadcastAuthEvent('LOGOUT');
      showNotification('You have been signed out.');
      redirectTo('/login');
      return { success: true };
    } catch (error) {
      showNotification(error.message || 'Could not sign out. Please try again.');
      return { success: false, message: error.message };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        initializing,
        loading,
        notification,
        login,
        verifyEmailOtp,
        verify2fa,
        refreshUser,
        register,
        updateProfile,
        logout,
        showNotification
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
