import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Sparkles, Copy, CheckCircle2, PlayCircle } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { EmptyState } from '../components/SkeletonCard';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../utils/formatters';
import api from '../services/api';

export default function AccessCodesPage({ focusRedeem = false }) {
  const toast = useToast();
  const { refreshUser } = useAuth();

  const [codes, setCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [codeInput, setCodeInput] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [redeemedSuccess, setRedeemedSuccess] = useState(null);

  const fetchCodes = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/student/access-codes');
      setCodes(data?.data || []);
    } catch {
      setCodes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCodes();
  }, [fetchCodes]);

  const handleRedeem = async (e) => {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    if (!cleaned) {
      toast.error('Please enter a valid access code');
      return;
    }
    setRedeeming(true);
    setRedeemedSuccess(null);
    try {
      const { data } = await api.post('/student/redeem-code', { code: cleaned });
      setRedeemedSuccess(data.data);
      setCodeInput('');
      toast.success('Access Code redeemed! Course activated in your account.');
      await refreshUser();
      await fetchCodes();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Invalid, expired, or already redeemed access code');
    } finally {
      setRedeeming(false);
    }
  };

  return (
    <>
      <SEOHead title={focusRedeem ? 'Redeem Course Access Code' : 'My Course Access Codes'} />

      <div className="space-y-7">
        {/* Redeem Access Code Card */}
        <div className="card-premium p-6 sm:p-8 border-primary/25 bg-gradient-to-br from-primary/5 via-white to-accent/5">
          <div className="flex items-center gap-2 text-primary text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-4 h-4" /> Instant Course Activation
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-dark">
            Redeem a Course Access Code
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 mb-5 max-w-xl">
            Received an official EduPro access code via corporate sponsorship, scholarship, or email receipt? Enter it below to unlock your course immediately.
          </p>

          <form onSubmit={handleRedeem} className="flex flex-col sm:flex-row gap-3 max-w-xl">
            <input
              type="text"
              autoFocus={focusRedeem}
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
              placeholder="e.g. EDU-8X92-KL45"
              className="input-premium font-mono uppercase tracking-wider font-bold text-sm"
            />
            <button
              type="submit"
              disabled={redeeming}
              className="btn-primary shrink-0 px-7 text-sm"
            >
              <KeyRound className="w-4 h-4" />
              {redeeming ? 'Validating...' : 'Activate Course'}
            </button>
          </form>

          {redeemedSuccess && (
            <div className="mt-5 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-emerald-900">
                    Activated: {redeemedSuccess.course?.title || 'Course Unlocked'}
                  </p>
                  <p className="text-xs text-emerald-700">
                    {redeemedSuccess.expiresAt
                      ? `Valid until ${formatDate(redeemedSuccess.expiresAt)}`
                      : 'Lifetime Access Activated'}
                  </p>
                </div>
              </div>
              {redeemedSuccess.course?.slug && (
                <Link
                  to={`/learn/${redeemedSuccess.course.slug}`}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <PlayCircle className="w-4 h-4" /> Start Learning
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Access Codes History Table / Mobile Cards */}
        <div className="card-premium p-6">
          <h3 className="text-lg font-bold text-dark mb-4">Issued & Redeemed Access Codes</h3>

          {loading ? (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 bg-slate-100 rounded-xl" />
              ))}
            </div>
          ) : codes.length === 0 ? (
            <EmptyState
              icon={KeyRound}
              title="No access codes linked yet"
              description="Every course you purchase automatically generates a unique backup access code here."
            />
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-100">
                    <tr>
                      <th className="px-4 py-3">Course Name</th>
                      <th className="px-4 py-3">Access Code</th>
                      <th className="px-4 py-3">Purchase Date</th>
                      <th className="px-4 py-3">Activation Date</th>
                      <th className="px-4 py-3">Expiry Date</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {codes.map((ac) => (
                      <tr key={ac._id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3.5 font-bold text-dark">
                          {ac.course?.title || 'Course'}
                        </td>
                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(ac.code);
                              toast.success(`Copied ${ac.code}`);
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/8 text-primary font-mono font-bold text-xs hover:bg-primary/15"
                          >
                            {ac.code} <Copy className="w-3 h-3" />
                          </button>
                        </td>
                        <td className="px-4 py-3.5 text-slate-500">
                          {formatDate(ac.createdAt)}
                        </td>
                        <td className="px-4 py-3.5 text-slate-500">
                          {ac.redeemedAt ? formatDate(ac.redeemedAt) : formatDate(ac.createdAt)}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {ac.expiresAt ? formatDate(ac.expiresAt) : 'Lifetime'}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-bold capitalize ${
                              ac.status === 'expired' || ac.status === 'revoked'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {ac.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden space-y-3">
                {codes.map((ac) => (
                  <div key={ac._id} className="p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
                    <div className="flex justify-between items-start gap-2">
                      <p className="font-bold text-dark">{ac.course?.title || 'Course'}</p>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold capitalize">
                        {ac.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-primary/5 border border-dashed border-primary/30">
                      <span className="font-mono font-extrabold text-primary">{ac.code}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(ac.code);
                          toast.success(`Copied ${ac.code}`);
                        }}
                        className="text-primary font-bold"
                      >
                        Copy
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1 text-slate-500 pt-1">
                      <span>Purchased: {formatDate(ac.createdAt)}</span>
                      <span>Expires: {ac.expiresAt ? formatDate(ac.expiresAt) : 'Lifetime'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
