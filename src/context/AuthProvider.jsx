import { useCallback, useMemo, useState } from 'react';
import { AuthContext } from './contexts';
import { useData } from './hooks';

const SESSION_KEY = 'imms-session';

// MOCK authentication. In the real system (FR-1.01) the Express API checks a
// salted hash and returns a signed JWT. Here we only compare with mock data.
export default function AuthProvider({ children }) {
  const { db, audit } = useData();
  const [userId, setUserId] = useState(() => {
    const saved = sessionStorage.getItem(SESSION_KEY);
    return saved ? Number(saved) : null;
  });

  const login = useCallback(
    (email, password) => {
      const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
      if (!user || !user.password || user.password !== password) {
        audit(user ? user.user_id : null, `Failed login for ${email}`, 'Users', user ? user.user_id : null);
        return { ok: false, error: user && !user.password ? 'This account is not activated yet. Use the activation link sent to your email.' : 'Invalid email or password.' };
      }
      // FR-1.05 / UI-06: a student whose grade was released is locked out.
      if (!user.is_active) {
        return { ok: false, locked: user.role_id === 1, error: 'This account has been disabled. Please contact the OVCAA.' };
      }
      sessionStorage.setItem(SESSION_KEY, String(user.user_id));
      setUserId(user.user_id);
      return { ok: true, user };
    },
    [db.users, audit],
  );

  const logout = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    setUserId(null);
  }, []);

  const user = db.users.find((u) => u.user_id === userId) || null;
  const value = useMemo(() => ({ user, login, logout }), [user, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
