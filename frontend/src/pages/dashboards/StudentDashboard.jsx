import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Card, Spinner } from '../../components/ui/ui';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../lib/api';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadingCode, setDownloadingCode] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get('/me/dashboard')
      .then((res) => active && setData(res.data.data))
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  async function handleDownloadPdf(code, slug) {
    setDownloadingCode(code);
    setError('');
    try {
      const res = await api.get(`/me/certificates/${code}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `certificate-${slug || code}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to download certificate PDF.'));
    } finally {
      setDownloadingCode(null);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner className="h-6 w-6 text-lime" />
      </div>
    );
  }

  const stats = data?.stats ?? {
    enrolledCount: 0,
    completedLessons: 0,
    passedAssessments: 0,
    certificatesCount: 0,
  };
  const cont = data?.continueLearning;
  const courses = data?.courses ?? [];
  const certificates = data?.certificates ?? [];
  const recentActivity = data?.recentActivity ?? [];

  return (
    <div className="animate-fade-up space-y-10">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-lime">
          Student Dashboard
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold">
          Welcome back, {user.fullName.split(' ')[0]}
        </h1>
      </header>

      {error && <Alert type="error">{error}</Alert>}

      {}
      {cont ? (
        <Card className="border-lime/40 bg-gradient-to-r from-ink-2 to-ink-3">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-lime">
                Continue Learning · {cont.percent}% complete
              </p>
              <h2 className="mt-1 truncate font-display text-2xl text-white">
                {cont.courseTitle}
              </h2>
              {cont.lastLessonTitle && (
                <p className="mt-1 truncate text-sm text-white/60">
                  Last opened: {cont.lastLessonTitle}
                </p>
              )}
              <div className="mt-4 h-2 max-w-md overflow-hidden rounded-full bg-ink">
                <div
                  className="h-full rounded-full bg-lime transition-all"
                  style={{ width: `${cont.percent}%` }}
                />
              </div>
            </div>
            <Link
              to={
                cont.lastLessonId
                  ? `/learn/${cont.courseId}/lessons/${cont.lastLessonId}`
                  : `/learn/${cont.courseId}`
              }
              className="shrink-0"
            >
              <Button>Continue Learning</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <Card className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl text-white">Ready to start coding?</h2>
            <p className="mt-1 text-sm text-white/60">
              Enroll in a course to track lessons, exercises, quizzes, and certificates.
            </p>
          </div>
          <Link to="/courses">
            <Button>Browse Courses</Button>
          </Link>
        </Card>
      )}

      {}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          ['Enrolled Courses', stats.enrolledCount],
          ['Completed Lessons', stats.completedLessons],
          ['Passed Assessments', stats.passedAssessments],
          ['Certificates Earned', stats.certificatesCount],
        ].map(([label, val]) => (
          <Card key={label} className="p-5">
            <p className="text-xs uppercase tracking-wider text-white/45">{label}</p>
            <p className="mt-2 font-display text-3xl font-semibold text-white">{val}</p>
          </Card>
        ))}
      </div>

      {}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold">My Courses</h2>
          <Link to="/courses" className="text-sm text-lime hover:underline">
            Explore catalog
          </Link>
        </div>

        {courses.length === 0 ? (
          <Card className="text-sm text-white/60">You have not enrolled in any courses yet.</Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {courses.map(({ course, status, progressSummary, lastLesson }) => (
              <Card key={course.id} className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        status === 'completed'
                          ? 'bg-lime/15 text-lime'
                          : 'border border-line text-white/60'
                      }`}
                    >
                      {status === 'completed' ? 'Completed' : 'In Progress'}
                    </span>
                    <span className="text-sm font-semibold text-lime">
                      {progressSummary.percent}%
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-xl text-white">{course.title}</h3>
                  <p className="mt-1 text-xs text-white/45">
                    {progressSummary.lessons.completed}/{progressSummary.lessons.total} lessons ·{' '}
                    {progressSummary.exercises.passed}/{progressSummary.exercises.total} exercises ·{' '}
                    {progressSummary.quizzes.passed}/{progressSummary.quizzes.total} quizzes
                  </p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink">
                    <div
                      className="h-full rounded-full bg-lime transition-all"
                      style={{ width: `${progressSummary.percent}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <Link
                    to={
                      lastLesson
                        ? `/learn/${course.id}/lessons/${lastLesson.id}`
                        : `/learn/${course.id}`
                    }
                  >
                    <Button variant={status === 'completed' ? 'ghost' : 'primary'}>
                      {status === 'completed' ? 'Review Course' : 'Continue'}
                    </Button>
                  </Link>
                  {progressSummary.certificateCode && (
                    <button
                      type="button"
                      disabled={downloadingCode === progressSummary.certificateCode}
                      onClick={() =>
                        handleDownloadPdf(progressSummary.certificateCode, course.slug)
                      }
                      className="text-xs font-semibold text-lime hover:underline disabled:opacity-50"
                    >
                      {downloadingCode === progressSummary.certificateCode
                        ? 'Generating PDF…'
                        : 'Download Certificate'}
                    </button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Certificates</h2>
        {certificates.length === 0 ? (
          <Card className="text-sm text-white/60">
            Complete all lessons and required assessments in a course to earn your certificate.
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
                        {certificates.map((cert) => (
              <Card key={cert.certificateCode} className="space-y-3 border-lime/30">
                <div className="flex items-start gap-3.5">
                  <img src="/HoheStack_logo.jpeg" alt="HoheStack" className="h-11 w-11 shrink-0 rounded-xl object-cover" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-lime">
                      HoheStack · Certificate of Completion
                    </p>
                    <h3 className="mt-1 font-display text-xl text-white">{cert.courseTitle}</h3>
                    <p className="mt-1 text-xs text-white/50">
                      Issued {new Date(cert.issuedAt).toLocaleDateString()} · ID:{' '}
                      <span className="font-mono">{cert.certificateCode.slice(0, 8)}…</span>
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Button
                    type="button"
                    loading={downloadingCode === cert.certificateCode}
                    onClick={() => handleDownloadPdf(cert.certificateCode, cert.courseSlug)}
                  >
                    Download PDF
                  </Button>
                  <Link to={`/verify/${cert.certificateCode}`}>
                    <Button type="button" variant="ghost">
                      Verify Link
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {}
      {recentActivity.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold">Recent Assessments</h2>
          <Card className="divide-y divide-line p-0">
            {recentActivity.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-ink-3 px-2 py-0.5 text-[11px] uppercase tracking-wider text-white/60">
                      {item.type}
                    </span>
                    <p className="truncate font-medium text-white">{item.title}</p>
                  </div>
                  <p className="mt-1 text-xs text-white/45">
                    {item.courseTitle} · {new Date(item.occurredAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {item.scorePercent !== null && (
                    <span className="text-sm font-semibold text-white">{item.scorePercent}%</span>
                  )}
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      item.passed
                        ? 'bg-lime/15 text-lime'
                        : 'bg-red-500/15 text-red-300'
                    }`}
                  >
                    {item.passed ? 'Passed' : 'Failed'}
                  </span>
                </div>
              </div>
            ))}
          </Card>
        </section>
      )}
    </div>
  );
}
