import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { APP_NAME } from '../lib/config.js';
import { roleHome } from '../lib/roles.js';

const link = ({ isActive }) =>
  `flex min-h-10 items-center rounded-lg px-3 text-sm transition-colors ${
    isActive ? 'bg-ink-3 font-medium text-lime' : 'text-fg hover:bg-ink-3'
  }`;
const cta =
  'flex min-h-10 items-center justify-center rounded-lg bg-lime px-4 text-sm font-semibold text-ink transition-opacity hover:opacity-90';

export default function PublicLayout({ children }) {
  const { user, loading, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef(null);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    navigate('/');
  };

  const items = loading ? null : (
    <>
      <NavLink to="/courses" className={link}>Courses</NavLink>
      {user && <NavLink to={roleHome(user.role)} className={link}>Dashboard</NavLink>}
      {user ? (
        <button type="button" onClick={handleLogout} className={`${link({ isActive: false })} text-left`}>
          Log out
        </button>
      ) : (
        <>
          <NavLink to="/login" className={link}>Log in</NavLink>
          <Link to="/register" className={cta}>Get started</Link>
        </>
      )}
    </>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-ink font-sans text-fg">
      <header className="sticky top-0 z-40 border-b border-line bg-ink/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link to={user ? '/courses' : '/'} className="flex min-h-10 min-w-0 items-center font-display text-2xl font-semibold tracking-tight">
            {APP_NAME}<span className="text-lime">.</span>
          </Link>
          <div className="flex items-center gap-2">
            <nav aria-label="Main" className="hidden items-center gap-1 md:flex">{items}</nav>
            <ThemeToggle />
            <button
              ref={toggleRef}
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="public-menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
              className="grid size-10 shrink-0 place-items-center rounded-lg border border-line text-lg md:hidden"
            >
              {open ? '✕' : '☰'}
            </button>
          </div>
        </div>
        {open && (
          <nav id="public-menu" aria-label="Mobile" className="flex max-h-[calc(100dvh-4rem)] flex-col gap-1 overflow-y-auto border-t border-line bg-ink-2 p-4 md:hidden">
            {items}
          </nav>
        )}
      </header>
      <main className="w-full min-w-0 flex-1">{children ?? <Outlet />}</main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-8 text-sm text-fg-muted sm:flex-row sm:justify-between sm:px-6">
          <span>© {new Date().getFullYear()} {APP_NAME}</span>
          <span>Read the lesson, write the code, pass the check.</span>
        </div>
      </footer>
    </div>
  );
}