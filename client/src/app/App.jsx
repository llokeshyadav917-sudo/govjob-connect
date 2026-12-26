import { useState } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import AdminReviewPage from '../features/admin/AdminReviewPage.jsx';
import { useAuth } from '../features/auth/AuthContext.jsx';
import { authRequest } from '../features/auth/authApi.js';
import AuthPage from '../features/auth/AuthPage.jsx';
import DashboardPage from '../features/auth/DashboardPage.jsx';
import JobDetailPage from '../features/jobs/JobDetailPage.jsx';
import JobListPage from '../features/jobs/JobListPage.jsx';
import AboutPage from '../features/pages/AboutPage.jsx';

function NotFoundPage() {
  return (
    <section className="content-section message-state">
      <h1>Page not found</h1>
      <Link className="text-link" to="/">Browse notifications</Link>
    </section>
  );
}

export default function App() {
  const { user, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const closeMenu = () => setMenuOpen(false);

  const logout = async () => {
    setLogoutError('');
    try {
      await authRequest('/logout', { method: 'POST' });
      signOut();
      closeMenu();
    } catch (error) {
      setLogoutError(error.message);
    }
  };

  return (
    <BrowserRouter>
      <div className="page-shell">
        <header className="site-header">
          <Link className="brand" to="/" aria-label="JobSetu home" onClick={closeMenu}>
            <span className="brand-mark" aria-hidden="true">G</span>
            <span>JobSetu</span>
          </Link>
          <button
            className="menu-toggle"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="site-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="menu-toggle-icon" aria-hidden="true">{menuOpen ? '×' : '☰'}</span>
            <span className="visually-hidden">{menuOpen ? 'Close menu' : 'Open menu'}</span>
          </button>
          <div className={`header-menu${menuOpen ? ' is-open' : ''}`} id="site-navigation">
            <nav className="header-nav primary-nav" aria-label="Main navigation">
              <Link to="/" onClick={closeMenu}>Home</Link>
              <Link to="/#jobs-heading" onClick={closeMenu}>Latest Jobs</Link>
              <Link to="/about" onClick={closeMenu}>About</Link>
            </nav>
            <nav className="header-nav account-nav" aria-label="Account navigation">
              {user ? (
                <>
                  <Link className="text-link" to="/dashboard" onClick={closeMenu}>Dashboard</Link>
                  <button className="button button-secondary header-logout" type="button" onClick={logout}>Logout</button>
                </>
              ) : (
                <>
                  <Link className="text-link" to="/login" onClick={closeMenu}>Login</Link>
                  <Link className="button button-primary" to="/register" onClick={closeMenu}>Register</Link>
                </>
              )}
            </nav>
            <span className="region-label">Telangana &amp; Andhra Pradesh</span>
          </div>
        </header>
        {logoutError && <p className="header-error" role="alert">{logoutError}</p>}
        <main className="main-content">
          <Routes>
            <Route path="/" element={<JobListPage />} />
            <Route path="/jobs/:jobId" element={<JobDetailPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/admin" element={<AdminReviewPage />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/register" element={<AuthPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        <footer className="site-footer">
          <span className="footer-tagline">JobSetu — Your Bridge to Government Careers</span>
          <span>Always confirm eligibility and deadlines in the official notification.</span>
        </footer>
      </div>
    </BrowserRouter>
  );
}
