import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import { authRequest } from './authApi.js';

export default function AuthPage() {
  const { user, signIn } = useAuth();
  const location = useLocation();
  const [mode, setMode] = useState(location.pathname === '/register' ? 'register' : 'login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const body = mode === 'register'
        ? { name: form.name, email: form.email, password: form.password }
        : { email: form.email, password: form.password };
      const result = await authRequest(`/${mode}`, {
        method: 'POST',
        body: JSON.stringify(body)
      });
      signIn(result);
    } catch (authError) {
      setError(authError.message);
    } finally {
      setLoading(false);
    }
  };

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  return (
    <section className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <p className="eyebrow">{mode === 'login' ? 'Welcome back' : 'Create an account'}</p>
        <h1>{mode === 'login' ? 'Sign in' : 'Register'}</h1>
        {mode === 'register' && (
          <label>Full name<input name="name" value={form.name} onChange={update} minLength="2" maxLength="100" required /></label>
        )}
        <label>Email<input name="email" type="email" value={form.email} onChange={update} maxLength="254" required /></label>
        <label>
          Password
          <span className="password-field">
            <input
              name="password"
              type={passwordVisible ? 'text' : 'password'}
              value={form.password}
              onChange={update}
              minLength={mode === 'register' ? 10 : 1}
              maxLength="128"
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              required
            />
            <button
              className="password-toggle"
              type="button"
              aria-label={passwordVisible ? 'Hide password' : 'Show password'}
              aria-pressed={passwordVisible}
              onClick={() => setPasswordVisible((visible) => !visible)}
            >
              {passwordVisible ? 'Hide' : 'Show'}
            </button>
          </span>
        </label>
        {error && <p className="error-state auth-error" role="alert">{error}</p>}
        <button className="button button-primary" type="submit" disabled={loading}>{loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
        <button className="link-button" type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); setPasswordVisible(false); }}>
          {mode === 'login' ? 'Create a new account' : 'Already have an account? Sign in'}
        </button>
      </form>
    </section>
  );
}
