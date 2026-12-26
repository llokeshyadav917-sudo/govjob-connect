import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [accessToken, setAccessToken] = useState('');
  const [user, setUser] = useState(null);

  useEffect(() => {
    let active = true;
    fetch('/api/v1/auth/refresh', {
      method: 'POST',
      credentials: 'include',
      headers: { Accept: 'application/json' }
    }).then(async (response) => {
      if (!active || !response.ok) return;
      const body = await response.json();
      setAccessToken(body.data.accessToken);
      setUser(body.data.user);
    }).catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(() => ({
    accessToken,
    user,
    signIn(result) {
      setAccessToken(result.accessToken);
      setUser(result.user);
    },
    signOut() {
      setAccessToken('');
      setUser(null);
    }
  }), [accessToken, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
