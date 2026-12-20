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

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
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
    navigate('/login', { replace: true });
  };

  const links = (
    <>
      <NavLink to={roleHome(user.role)} end className={link}>Dashboard</NavLink>
      <NavLink to="/courses" className={link}>Courses</NavLink>
      <NavLink to="/profile" className={link}>Profile</NavLink>
    </>
  );

  const badge = (
    <div className="flex min-h-10 min-w-0 items-center gap-2 rounded-lg border border-line px-3 text-sm">
      <span className="max-w-40 truncate font-medium">{user.fullName}</span>
      <span className="shrink-0 capitalize text-lime">{user.role}</span>
    </div>
  );

  const logoutButton = (
    <button type="button" onClick={handleLogout} className={`${link({ isActive: false })} text-left`}>
      Log out
    </button>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-ink text-fg">
      <header className="sticky top-0 z-40 border-b border-line bg-ink-2/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link to={roleHome(user.role)} className="flex min-h-10 min-w-0 items-center text-lg font-semibold tracking-tight">
            {APP_NAME}<span className="text-lime">.</span>
          </Link>
          <nav aria-label="Dashboard" className="hidden items-center gap-1 md:flex">{links}</nav>
          <div className="flex min-w-0 items-center gap-2">
            <div className="hidden min-w-0 items-center gap-2 md:flex">{badge}{logoutButton}</div>
            <ThemeToggle />
            <button
              ref={toggleRef}
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="dashboard-menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
              className="grid size-10 shrink-0 place-items-center rounded-lg border border-line text-lg md:hidden"
            >
              {open ? '✕' : '☰'}
            </button>
          </div>
        </div>
        {open && (
          <nav id="dashboard-menu" aria-label="Mobile" className="flex max-h-[calc(100dvh-4rem)] flex-col gap-1 overflow-y-auto border-t border-line p-4 md:hidden">
            {badge}
            {links}
            {logoutButton}
          </nav>
        )}
      </header>
      <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        {children ?? <Outlet />}
      </main>
    </div>
  );
}