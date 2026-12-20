import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Card, Spinner } from '../../components/ui/ui';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../lib/api';

// Constants
const ROLES = ['student', 'instructor', 'admin'];
const COURSE_STATUSES = ['draft', 'published', 'archived'];

const REPORT_FILTERS = [
  { value: 'open', label: 'Open' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'dismissed', label: 'Dismissed' },
  { value: 'all', label: 'All' },
];

const TABS = [
  { id: 'users', label: 'Users & Roles' },
  { id: 'courses', label: 'Courses & Curation' },
  { id: 'certificates', label: 'Certificates' },
  { id: 'reports', label: 'Content Reports' },
];

const CONTROL =
  'rounded-lg border border-line bg-ink px-3 py-2 text-sm text-fg placeholder:text-fg-muted ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-lime scheme-light dark:scheme-dark';

const SELECT_SM = `${CONTROL} py-1.5 pr-8 disabled:cursor-not-allowed disabled:opacity-50`;

const LINK =
  'font-medium text-fg underline decoration-lime decoration-2 underline-offset-4 ' +
  'hover:decoration-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-lime rounded-sm';

// Helpers

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatNumber(n) {
  return Number(n ?? 0).toLocaleString();
}

function capitalize(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
}

/** Drops empty values so they are not sent as `?q=&role=`. */
function clean(params) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  );
}

function useDebounced(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

function useRemoteList(path, params) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [nonce, setNonce] = useState(0);
  const paramsKey = JSON.stringify(params);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api
      .get(path, { params: JSON.parse(paramsKey) })
      .then((res) => {
        if (!cancelled) setItems(Array.isArray(res.data.data) ? res.data.data : []);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [path, paramsKey, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { items, setItems, loading, error, reload };
}

function useRowActions() {
  const [busyKey, setBusyKey] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const run = useCallback(async (key, fn, successMessage) => {
    setBusyKey(key);
    setError('');
    setNotice('');
    try {
      const result = await fn();
      if (successMessage) setNotice(successMessage);
      return result;
    } catch (err) {
      setError(getErrorMessage(err));
      return null;
    } finally {
      setBusyKey(null);
    }
  }, []);

  return { busyKey, error, notice, run };
}

const BADGE_TONES = {
  neutral: 'border-line bg-ink-3 text-fg-muted',
  good: 'border-emerald-600/30 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300',
  warn: 'border-amber-600/30 bg-amber-500/15 text-amber-800 dark:text-amber-300',
  bad: 'border-red-600/30 bg-red-500/15 text-red-800 dark:text-red-300',
  info: 'border-sky-600/30 bg-sky-500/15 text-sky-800 dark:text-sky-300',
};

function Badge({ tone = 'neutral', children }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${BADGE_TONES[tone]}`}
    >
      {children}
    </span>
  );
}

function statusTone(status) {
  switch (status) {
    case 'active':
    case 'published':
    case 'resolved':
      return 'good';
    case 'suspended':
    case 'revoked':
      return 'bad';
    case 'open':
    case 'draft':
      return 'warn';
    default:
      return 'neutral';
  }
}

function SearchInput({ id, label, value, onChange, placeholder }) {
  return (
    <div className="min-w-[14rem] flex-1">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className={`${CONTROL} w-full`}
      />
    </div>
  );
}

function FilterSelect({ id, label, value, onChange, options }) {
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-sm text-fg-muted">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${CONTROL} pr-8`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function Feedback({ error, notice }) {
  if (!error && !notice) return null;
  return (
    <div className="space-y-2" role={error ? 'alert' : 'status'}>
      {error && <Alert type="error">{error}</Alert>}
      {notice && <Alert type="success">{notice}</Alert>}
    </div>
  );
}

function ListState({ loading, error, isEmpty, emptyTitle, emptyHint, onRetry, children }) {
  if (error && !loading) {
    return (
      <div className="space-y-3" role="alert">
        <Alert type="error">{error}</Alert>
        <Button variant="ghost" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }

  if (loading && isEmpty) {
    return (
      <div className="flex items-center justify-center gap-3 rounded-xl border border-line bg-ink-2 py-16 text-fg-muted">
        <Spinner />
        <span className="text-sm">Loading…</span>
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-ink-2 px-6 py-14 text-center">
        <p className="font-display text-lg text-fg">{emptyTitle}</p>
        {emptyHint && <p className="mt-1 text-sm text-fg-muted">{emptyHint}</p>}
      </div>
    );
  }

  return (
    <div aria-busy={loading} className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
      {children}
    </div>
  );
}

function TableShell({ caption, children }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-ink-2">
      <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

function Th({ children, className = '' }) {
  return (
    <th
      scope="col"
      className={`border-b border-line bg-ink-3 px-4 py-3 text-xs font-semibold text-fg-muted ${className}`}
    >
      {children}
    </th>
  );
}
//  KPI strip  

function KpiCard({ label, value, hint, emphasize = false }) {
  return (
    <Card>
      <p className="text-sm text-fg-muted">{label}</p>
      <p
        className={`mt-1 font-display text-3xl font-semibold tabular-nums ${
          emphasize ? 'text-amber-700 dark:text-amber-300' : 'text-fg'
        }`}
      >
        {value}
      </p>
      <p className="mt-1 text-xs text-fg-muted">{hint}</p>
    </Card>
  );
}

function KpiStrip({ stats, loading }) {
  const dash = loading ? '…' : '—';
  const u = stats?.users;
  const c = stats?.courses;
  const cert = stats?.certificates;
  const r = stats?.reports;

  return (
    <section aria-label="Platform overview" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        label="Total Users"
        value={u ? formatNumber(u.total) : dash}
        hint={
          u
            ? `${formatNumber(u.students)} students, ${formatNumber(u.instructors)} instructors, ${formatNumber(
                u.admins
              )} admins`
            : ' '
        }
      />
      <KpiCard
        label="Published Courses"
        value={c ? formatNumber(c.published) : dash}
        hint={
          c
            ? `${formatNumber(c.draft)} drafts, ${formatNumber(c.featured)} featured of ${formatNumber(c.total)}`
            : ' '
        }
      />
      <KpiCard
        label="Active Certificates"
        value={cert ? formatNumber(cert.active) : dash}
        hint={cert ? `${formatNumber(cert.revoked)} revoked of ${formatNumber(cert.total)} issued` : ' '}
      />
      <KpiCard
        label="Open Content Reports"
        value={r ? formatNumber(r.open) : dash}
        hint={r ? `${formatNumber(r.total)} reports in total` : ' '}
        emphasize={Boolean(r && r.open > 0)}
      />
    </section>
  );
}

// Tab 1 — Users & Roles 

function UsersTab({ currentUserId, onMutated }) {
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const debouncedQ = useDebounced(q);
  const { items, setItems, loading, error, reload } = useRemoteList(
    '/admin/users',
    clean({ q: debouncedQ.trim(), role })
  );
  const actions = useRowActions();

  async function patchUser(u, body, key, message) {
    const updated = await actions.run(
      key,
      async () => (await api.patch(`/admin/users/${u.id}`, body)).data.data,
      message
    );
    if (updated) {
      setItems((prev) => prev.map((x) => (x.id === u.id ? { ...x, ...updated } : x)));
      onMutated();
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          id="users-search"
          label="Search users by name or email"
          value={q}
          onChange={setQ}
          placeholder="Search by name or email"
        />
        <FilterSelect
          id="users-role-filter"
          label="Role"
          value={role}
          onChange={setRole}
          options={[
            { value: '', label: 'All roles' },
            ...ROLES.map((r) => ({ value: r, label: capitalize(r) })),
          ]}
        />
      </div>

      <Feedback error={actions.error} notice={actions.notice} />

      <ListState
        loading={loading}
        error={error}
        isEmpty={items.length === 0}
        emptyTitle="No users found"
        emptyHint="Try a different search or clear the role filter."
        onRetry={reload}
      >
        <TableShell caption="Users and their roles">
          <thead>
            <tr>
              <Th>User</Th>
              <Th>Role</Th>
              <Th>Status</Th>
              <Th>Joined</Th>
              <Th className="text-right">Action</Th>
            </tr>
          </thead>
          <tbody>
            {items.map((u) => {
              const isSelf = Number(u.id) === Number(currentUserId);
              const isSuspended = u.status === 'suspended';
              const roleBusy = actions.busyKey === `role:${u.id}`;
              const statusBusy = actions.busyKey === `status:${u.id}`;
              return (
                <tr key={u.id} className="border-b border-line last:border-b-0 align-middle">
                  <td className="px-4 py-3">
                    <p className="font-medium text-fg">
                      {u.fullName || 'Unnamed user'}
                      {isSelf && <span className="ml-2 text-xs font-normal text-fg-muted">(you)</span>}
                    </p>
                    <p className="text-xs text-fg-muted">{u.email}</p>
                    {u.audienceTrack && (
                      <p className="text-xs text-fg-muted">Track: {u.audienceTrack}</p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <label htmlFor={`role-${u.id}`} className="sr-only">
                      Role for {u.fullName || u.email}
                    </label>
                    <div className="flex items-center gap-2">
                      <select
                        id={`role-${u.id}`}
                        value={u.role}
                        disabled={isSelf || roleBusy}
                        onChange={(e) =>
                          patchUser(
                            u,
                            { role: e.target.value },
                            `role:${u.id}`,
                            `${u.fullName || u.email} is now ${e.target.value}.`
                          )
                        }
                        className={SELECT_SM}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {capitalize(r)}
                          </option>
                        ))}
                      </select>
                      {roleBusy && <Spinner />}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={statusTone(u.status)}>{capitalize(u.status)}</Badge>
                  </td>
                  <td className="px-4 py-3 text-fg-muted">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      loading={statusBusy}
                      disabled={isSelf || statusBusy}
                      onClick={() =>
                        patchUser(
                          u,
                          { status: isSuspended ? 'active' : 'suspended' },
                          `status:${u.id}`,
                          `${u.fullName || u.email} was ${isSuspended ? 'activated' : 'suspended'}.`
                        )
                      }
                    >
                      {isSuspended ? 'Activate' : 'Suspend'}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </TableShell>
      </ListState>
    </div>
  );
}

// Tab 2 — Courses & Curation

function CoursesTab({ onMutated }) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const debouncedQ = useDebounced(q);
  const { items, setItems, loading, error, reload } = useRemoteList(
    '/admin/courses',
    clean({ q: debouncedQ.trim(), status })
  );
  const actions = useRowActions();

  async function patchCourse(c, body, key, message) {
    const updated = await actions.run(
      key,
      async () => (await api.patch(`/admin/courses/${c.id}`, body)).data.data,
      message
    );
    if (updated) {
      setItems((prev) => prev.map((x) => (x.id === c.id ? { ...x, ...updated } : x)));
      onMutated();
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          id="courses-search"
          label="Search courses by title or instructor"
          value={q}
          onChange={setQ}
          placeholder="Search by title or instructor"
        />
        <FilterSelect
          id="courses-status-filter"
          label="Status"
          value={status}
          onChange={setStatus}
          options={[
            { value: '', label: 'All statuses' },
            ...COURSE_STATUSES.map((s) => ({ value: s, label: capitalize(s) })),
          ]}
        />
      </div>

      <Feedback error={actions.error} notice={actions.notice} />

      <ListState
        loading={loading}
        error={error}
        isEmpty={items.length === 0}
        emptyTitle="No courses found"
        emptyHint="Try a different search or clear the status filter."
        onRetry={reload}
      >
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-ink-2">
          {items.map((c) => {
            const canFeature = c.status === 'published';
            const featureBusy = actions.busyKey === `feature:${c.id}`;
            const statusBusy = actions.busyKey === `cstatus:${c.id}`;
            return (
              <li key={c.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4">
                <div className="min-w-[16rem] flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/courses/${c.slug}`} className={LINK}>
                      {c.title}
                    </Link>
                    <Badge tone={statusTone(c.status)}>{capitalize(c.status)}</Badge>
                    {c.isFeatured && <Badge tone="info">Featured</Badge>}
                  </div>
                  <p className="mt-1 text-xs text-fg-muted">
                    {c.instructorName || 'Unknown instructor'}
                    {c.instructorEmail ? ` (${c.instructorEmail})` : ''}
                  </p>
                  <p className="text-xs text-fg-muted">
                    {[c.audience && capitalize(c.audience), c.difficulty && capitalize(c.difficulty)]
                      .filter(Boolean)
                      .join(', ')}
                    {(c.audience || c.difficulty) && ', '}
                    {formatNumber(c.enrollmentCount)} enrolled
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    aria-pressed={Boolean(c.isFeatured)}
                    disabled={!canFeature || featureBusy}
                    title={canFeature ? undefined : 'Only published courses can be featured'}
                    onClick={() =>
                      patchCourse(
                        c,
                        { isFeatured: !c.isFeatured },
                        `feature:${c.id}`,
                        c.isFeatured
                          ? `“${c.title}” was removed from featured courses.`
                          : `“${c.title}” is now featured.`
                      )
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-lime disabled:cursor-not-allowed disabled:opacity-50 ${
                      c.isFeatured
                        ? 'border-lime bg-lime text-black'
                        : 'border-line bg-ink text-fg hover:bg-ink-3'
                    }`}
                  >
                    <span aria-hidden="true">★</span>
                    Featured
                    {featureBusy && <Spinner />}
                  </button>

                  <div className="flex items-center gap-2">
                    <label htmlFor={`course-status-${c.id}`} className="sr-only">
                      Status for {c.title}
                    </label>
                    <select
                      id={`course-status-${c.id}`}
                      value={c.status}
                      disabled={statusBusy}
                      onChange={(e) =>
                        patchCourse(
                          c,
                          { status: e.target.value },
                          `cstatus:${c.id}`,
                          `“${c.title}” is now ${e.target.value}.`
                        )
                      }
                      className={SELECT_SM}
                    >
                      {COURSE_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {capitalize(s)}
                        </option>
                      ))}
                    </select>
                    {statusBusy && <Spinner />}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </ListState>
    </div>
  );
}

// Tab 3 — Certificates 

function CertificatesTab({ onMutated }) {
  const [q, setQ] = useState('');
  const [reasons, setReasons] = useState({});
  const debouncedQ = useDebounced(q);
  const { items, setItems, loading, error, reload } = useRemoteList(
    '/admin/certificates',
    clean({ q: debouncedQ.trim() })
  );
  const actions = useRowActions();

  async function setRevoked(cert, revoke) {
    const reason = (reasons[cert.id] || '').trim() || 'Revoked by administrator';
    const body = revoke ? { revoke: true, reason } : { revoke: false };
    const updated = await actions.run(
      `cert:${cert.id}`,
      async () => (await api.patch(`/admin/certificates/${encodeURIComponent(cert.certificateCode)}/revoke`, body)).data
        .data,
      revoke
        ? `Certificate ${cert.certificateCode} was revoked.`
        : `Certificate ${cert.certificateCode} was restored.`
    );
    if (updated) {
      setItems((prev) => prev.map((x) => (x.id === cert.id ? { ...x, ...updated } : x)));
      setReasons((prev) => {
        const next = { ...prev };
        delete next[cert.id];
        return next;
      });
      onMutated();
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          id="certs-search"
          label="Search certificates by student or code"
          value={q}
          onChange={setQ}
          placeholder="Search by student name, email or certificate code"
        />
      </div>

      <Feedback error={actions.error} notice={actions.notice} />

      <ListState
        loading={loading}
        error={error}
        isEmpty={items.length === 0}
        emptyTitle="No certificates found"
        emptyHint="Certificates appear here once students complete a course."
        onRetry={reload}
      >
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-ink-2">
          {items.map((cert) => {
            const revoked = cert.status === 'revoked';
            const busy = actions.busyKey === `cert:${cert.id}`;
            return (
              <li key={cert.id} className="flex flex-wrap items-start gap-x-6 gap-y-3 px-4 py-4">
                <div className="min-w-[16rem] flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/verify/${cert.certificateCode}`} className={`${LINK} font-mono text-sm`}>
                      {cert.certificateCode}
                    </Link>
                    <Badge tone={revoked ? 'bad' : 'good'}>{revoked ? 'Revoked' : 'Active'}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-fg">{cert.courseTitle}</p>
                  <p className="text-xs text-fg-muted">
                    {cert.userName || 'Unknown student'}
                    {cert.userEmail ? ` (${cert.userEmail})` : ''}
                  </p>
                  <p className="text-xs text-fg-muted">Issued {formatDate(cert.issuedAt)}</p>
                  {revoked && (
                    <p className="mt-1 text-xs text-fg-muted">
                      Revoked {formatDate(cert.revokedAt)}
                      {cert.revokedReason ? `: ${cert.revokedReason}` : ' (no reason given)'}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!revoked && (
                    <>
                      <label htmlFor={`revoke-reason-${cert.id}`} className="sr-only">
                        Revocation reason for {cert.certificateCode}
                      </label>
                      <input
                        id={`revoke-reason-${cert.id}`}
                        type="text"
                        maxLength={250}
                        value={reasons[cert.id] || ''}
                        onChange={(e) => setReasons((prev) => ({ ...prev, [cert.id]: e.target.value }))}
                        placeholder="Reason (optional)"
                        className={`${CONTROL} w-56`}
                      />
                    </>
                  )}
                  <Button
                    type="button"
                    variant={revoked ? 'primary' : 'ghost'}
                    loading={busy}
                    disabled={busy}
                    onClick={() => setRevoked(cert, !revoked)}
                  >
                    {revoked ? 'Restore' : 'Revoke'}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </ListState>
    </div>
  );
}

// Tab 4 — Content Reports

function ReportsTab({ onMutated }) {
  const [filter, setFilter] = useState('open');
  const [notes, setNotes] = useState({});
  const { items, setItems, loading, error, reload } = useRemoteList(
    '/admin/reports',
    clean({ status: filter === 'all' ? '' : filter })
  );
  const actions = useRowActions();

  async function resolveReport(report, status) {
    const adminNotes = (notes[report.id] ?? report.adminNotes ?? '').trim();
    const body = { status, ...(adminNotes ? { adminNotes } : {}) };
    const updated = await actions.run(
      `report:${report.id}:${status}`,
      async () => (await api.patch(`/admin/reports/${report.id}`, body)).data.data,
      status === 'resolved' ? 'Report marked as resolved.' : 'Report dismissed.'
    );
    if (updated) {
      setItems((prev) =>
        filter !== 'all' && updated.status !== filter
          ? prev.filter((x) => x.id !== report.id)
          : prev.map((x) => (x.id === report.id ? { ...x, ...updated } : x))
      );
      setNotes((prev) => {
        const next = { ...prev };
        delete next[report.id];
        return next;
      });
      onMutated();
    }
  }

  const emptyTitle = filter === 'open' ? 'No open reports' : 'No reports found';
  const emptyHint =
    filter === 'open'
      ? 'You are all caught up. New lesson reports will show up here.'
      : 'Try a different status filter.';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <FilterSelect
          id="reports-status-filter"
          label="Show"
          value={filter}
          onChange={setFilter}
          options={REPORT_FILTERS}
        />
      </div>

      <Feedback error={actions.error} notice={actions.notice} />

      <ListState
        loading={loading}
        error={error}
        isEmpty={items.length === 0}
        emptyTitle={emptyTitle}
        emptyHint={emptyHint}
        onRetry={reload}
      >
        <ul className="space-y-4">
          {items.map((r) => {
            const isOpen = r.status === 'open';
            const resolveBusy = actions.busyKey === `report:${r.id}:resolved`;
            const dismissBusy = actions.busyKey === `report:${r.id}:dismissed`;
            const anyBusy = resolveBusy || dismissBusy;
            return (
              <li key={r.id} className="rounded-xl border border-line bg-ink-2 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={statusTone(r.status)}>{capitalize(r.status)}</Badge>
                  <Badge>{capitalize(r.targetType)}</Badge>
                  <span className="text-xs text-fg-muted">Reported {formatDate(r.createdAt)}</span>
                </div>

                <p className="mt-3 font-display text-base font-semibold text-fg">{r.reason}</p>
                {r.details && (
                  <p className="mt-1 whitespace-pre-line text-sm text-fg-muted">{r.details}</p>
                )}

                <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-fg-muted">Reported by</dt>
                    <dd className="text-fg">
                      {r.reporterName || 'Unknown user'}
                      {r.reporterEmail && (
                        <span className="block text-xs text-fg-muted">{r.reporterEmail}</span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-fg-muted">
                      {capitalize(r.targetType)} #{r.targetId}
                    </dt>
                    <dd className="text-fg">{r.targetTitle || 'Title unavailable (content may have been removed)'}</dd>
                  </div>
                </dl>

                {isOpen ? (
                  <div className="mt-4 space-y-3 border-t border-line pt-4">
                    <div>
                      <label htmlFor={`report-notes-${r.id}`} className="text-sm text-fg-muted">
                        Admin notes (optional)
                      </label>
                      <textarea
                        id={`report-notes-${r.id}`}
                        rows={2}
                        maxLength={1000}
                        value={notes[r.id] ?? r.adminNotes ?? ''}
                        onChange={(e) => setNotes((prev) => ({ ...prev, [r.id]: e.target.value }))}
                        placeholder="What did you check or change?"
                        className={`${CONTROL} mt-1 w-full resize-y`}
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="primary"
                        loading={resolveBusy}
                        disabled={anyBusy}
                        onClick={() => resolveReport(r, 'resolved')}
                      >
                        Resolve
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        loading={dismissBusy}
                        disabled={anyBusy}
                        onClick={() => resolveReport(r, 'dismissed')}
                      >
                        Dismiss
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 border-t border-line pt-3 text-sm">
                    <p className="text-xs text-fg-muted">
                      {capitalize(r.status)} by {r.resolvedByName || 'an admin'} on {formatDate(r.resolvedAt)}
                    </p>
                    {r.adminNotes && <p className="mt-1 whitespace-pre-line text-fg">{r.adminNotes}</p>}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </ListState>
    </div>
  );
}

// Page 

export default function AdminDashboard() {
  const { user } = useAuth();
  const [active, setActive] = useState('users');
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState('');
  const tabRefs = useRef([]);

  const loadStats = useCallback(async () => {
    try {
      const res = await api.get('/admin/stats');
      setStats(res.data.data);
      setStatsError('');
    } catch (err) {
      setStatsError(getErrorMessage(err));
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  function onTabKeyDown(e) {
    const index = TABS.findIndex((t) => t.id === active);
    let next = null;
    if (e.key === 'ArrowRight') next = (index + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') next = (index - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = TABS.length - 1;
    if (next === null) return;
    e.preventDefault();
    setActive(TABS[next].id);
    tabRefs.current[next]?.focus();
  }

  const openReports = stats?.reports?.open ?? 0;

  return (
    <div className="space-y-6">
        <header>
          <h1 className="font-display text-2xl font-semibold text-fg sm:text-3xl">Admin dashboard</h1>
          <p className="mt-1 text-sm text-fg-muted">
            Manage people, courses and certificates, and review issues reported by learners.
          </p>
        </header>

        {statsError && (
          <div className="space-y-3" role="alert">
            <Alert type="error">{statsError}</Alert>
            <Button
              variant="ghost"
              onClick={() => {
                setStatsLoading(true);
                loadStats();
              }}
            >
              Reload overview
            </Button>
          </div>
        )}

        <KpiStrip stats={stats} loading={statsLoading} />

        <div>
          <div
            role="tablist"
            aria-label="Admin sections"
            onKeyDown={onTabKeyDown}
            className="flex gap-1 overflow-x-auto border-b border-line"
          >
            {TABS.map((tab, i) => {
              const selected = tab.id === active;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`admin-tab-${tab.id}`}
                  aria-selected={selected}
                  aria-controls={`admin-panel-${tab.id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActive(tab.id)}
                  className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-lime ${
                    selected
                      ? 'border-lime text-fg'
                      : 'border-transparent text-fg-muted hover:text-fg'
                  }`}
                >
                  {tab.label}
                  {tab.id === 'reports' && openReports > 0 && (
                    <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                      {openReports}
                      <span className="sr-only"> open</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {TABS.map((tab) => (
            <div
              key={tab.id}
              role="tabpanel"
              id={`admin-panel-${tab.id}`}
              aria-labelledby={`admin-tab-${tab.id}`}
              hidden={tab.id !== active}
              tabIndex={0}
              className="pt-5 focus:outline-none"
            >
              {tab.id === active && tab.id === 'users' && (
                <UsersTab currentUserId={user?.id} onMutated={loadStats} />
              )}
              {tab.id === active && tab.id === 'courses' && <CoursesTab onMutated={loadStats} />}
              {tab.id === active && tab.id === 'certificates' && <CertificatesTab onMutated={loadStats} />}
              {tab.id === active && tab.id === 'reports' && <ReportsTab onMutated={loadStats} />}
            </div>
          ))}
        </div>
      </div>
    );
  }           