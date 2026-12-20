import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert, Card, Spinner } from '../../components/ui/ui';
import { api, getErrorMessage } from '../../lib/api';

export default function VerifyCertificate() {
  const { certificateCode } = useParams();
  const [cert, setCert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .get(`/certificates/verify/${encodeURIComponent(certificateCode)}`)
      .then((res) => {
        if (active) setCert(res.data.data);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Certificate could not be verified.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [certificateCode]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner className="h-6 w-6 text-lime" />
        </div>
      ) : error || !cert ? (
        <Card className="space-y-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-400">
            Verification Failed
          </p>
          <h1 className="font-display text-3xl text-white">Invalid Certificate</h1>
          <Alert type="error">{error || 'No matching certificate record was found.'}</Alert>
          <Link to="/courses" className="inline-block text-sm text-lime hover:underline">
          Browse HoheStack courses
          </Link>
        </Card>
            ) : (
              <Card className="space-y-6 border-lime/40 p-8">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
                  <div className="flex items-center gap-3">
                    <img src="/HoheStack_logo.jpeg" alt="HoheStack" className="h-10 w-10 rounded-xl object-cover" />
                    <div>
                      <p className="font-display text-base font-bold text-white">HoheStack</p>
                      <p className="text-[11px] uppercase tracking-wider text-white/45">Official Credential</p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      cert.valid
                        ? 'bg-lime/15 text-lime'
                        : 'bg-red-500/15 text-red-300'
                    }`}
                  >
                    {cert.valid ? '✓ Verified Credential' : 'Revoked Certificate'}
                  </span>
                </div>
      
                <p className="font-mono text-xs text-white/45">Certificate ID: {cert.certificateCode}</p>      

          <div>
            <p className="text-xs uppercase tracking-wider text-white/45">Awarded to</p>
            <h1 className="mt-1 font-display text-4xl font-semibold text-white">
              {cert.studentName}
            </h1>
          </div>

          <div>
            <p className="text-xs uppercase tracking-wider text-white/45">For completing</p>
            <Link
              to={`/courses/${cert.courseSlug}`}
              className="mt-1 inline-block font-display text-2xl text-lime hover:underline"
            >
              {cert.courseTitle}
            </Link>
          </div>

          {cert.revoked && cert.revokedReason && (
            <Alert type="error">Revocation reason: {cert.revokedReason}</Alert>
          )}

          <dl className="grid grid-cols-2 gap-4 border-t border-line pt-5 text-sm">
            <div>
              <dt className="text-white/45">Instructor</dt>
              <dd className="mt-1 font-medium text-white">{cert.instructorName}</dd>
            </div>
            <div>
              <dt className="text-white/45">Issued on</dt>
              <dd className="mt-1 font-medium text-white">
                {new Date(cert.issuedAt).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </dd>
            </div>
          </dl>
        </Card>
      )}
    </div>
  );
}
