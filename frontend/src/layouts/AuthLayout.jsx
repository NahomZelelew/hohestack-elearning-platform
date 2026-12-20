import { Link } from 'react-router-dom';
import { APP_NAME } from '../lib/config';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden border-r border-line bg-ink-2 p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-lime/10 blur-3xl" />
        <Link to="/" className="relative text-lg font-semibold tracking-tight">
          {APP_NAME}<span className="text-lime">.</span>
        </Link>
        <div className="relative">
          <h1 className="font-display text-5xl leading-[1.1] font-semibold">
            Learn to code.<br />
            <span className="text-lime">Run it</span> in your browser.
          </h1>
          <p className="mt-5 max-w-md text-white/60">
            Read a lesson, write real HTML, CSS and JavaScript, get instant feedback, and earn a certificate.
          </p>
        </div>
        <p className="relative text-xs text-white/30">© {new Date().getFullYear()} {APP_NAME}</p>
      </aside>

      <main className="flex items-center justify-center px-6 py-12">
        <div className="animate-fade-up w-full max-w-md">
          <Link to="/" className="mb-8 block text-lg font-semibold tracking-tight lg:hidden">
            {APP_NAME}<span className="text-lime">.</span>
          </Link>
          <h2 className="font-display text-3xl font-semibold">{title}</h2>
          {subtitle && <p className="mt-2 text-sm text-white/55">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-white/55">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
