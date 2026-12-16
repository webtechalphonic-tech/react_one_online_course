import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, PlayCircle, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { EmptyState } from '../components/SkeletonCard';
import { formatDate, getDaysRemaining, resolveMediaUrl } from '../utils/formatters';
import api from '../services/api';

export default function StudentCoursesPage({ filterMode = 'all' }) {
  // filterMode: 'all' | 'active' | 'expired' | 'expiry-info'
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const statusParam =
          filterMode === 'active' || filterMode === 'expired' ? `?status=${filterMode}` : '';
        const { data } = await api.get(`/student/courses${statusParam}`);
        if (active) setEnrollments(data?.data || []);
      } catch {
        if (active) setEnrollments([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [filterMode]);

  const titles = {
    all: {
      heading: 'My Enrolled Courses',
      sub: 'All courses linked to your student account across orders and redeemed access codes.',
    },
    active: {
      heading: 'Active Courses',
      sub: 'Courses with valid active learning access ready to stream now.',
    },
    expired: {
      heading: 'Expired Courses',
      sub: 'Courses whose validity window has ended. Contact support or re-enroll to extend validity.',
    },
    'expiry-info': {
      heading: 'Course Expiry & Validity Schedule',
      sub: 'Track activation dates, remaining access days, and renewal timelines for every course.',
    },
  };

  const meta = titles[filterMode] || titles.all;

  return (
    <>
      <SEOHead title={meta.heading} />

      <div className="space-y-6">
        <div className="card-premium p-6">
          <h2 className="text-xl sm:text-2xl font-extrabold text-dark">{meta.heading}</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">{meta.sub}</p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-pulse">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-56 bg-slate-200 rounded-2xl" />
            ))}
          </div>
        ) : enrollments.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title={`No ${filterMode === 'expired' ? 'expired' : 'enrolled'} courses found`}
            description={
              filterMode === 'expired'
                ? 'Great news! None of your enrolled courses have expired.'
                : 'Enroll in an industry-ready course or redeem an access code to start learning.'
            }
            action={
              <Link to="/courses" className="btn-primary text-sm">
                Explore Courses
              </Link>
            }
          />
        ) : filterMode === 'expiry-info' ? (
          <div className="card-premium overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase text-[11px]">
                  <tr>
                    <th className="px-5 py-3.5">Course</th>
                    <th className="px-5 py-3.5">Enrolled On</th>
                    <th className="px-5 py-3.5">Expiry Date</th>
                    <th className="px-5 py-3.5">Remaining</th>
                    <th className="px-5 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {enrollments.map((enr) => {
                    const daysLeft = getDaysRemaining(enr.expiresAt);
                    const isExpired = enr.status === 'expired' || (daysLeft !== null && daysLeft <= 0);
                    return (
                      <tr key={enr._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-4 font-bold text-dark">
                          {enr.course?.title || 'Course'}
                        </td>
                        <td className="px-5 py-4 text-slate-500">
                          {formatDate(enr.enrolledAt || enr.createdAt)}
                        </td>
                        <td className="px-5 py-4 text-slate-700 font-medium">
                          {enr.expiresAt ? formatDate(enr.expiresAt) : 'Lifetime Access'}
                        </td>
                        <td className="px-5 py-4">
                          {daysLeft === null ? (
                            <span className="text-emerald-600 font-semibold">Unlimited</span>
                          ) : isExpired ? (
                            <span className="text-red-600 font-semibold">0 Days</span>
                          ) : (
                            <span
                              className={`font-semibold ${
                                daysLeft <= 14 ? 'text-amber-600' : 'text-slate-700'
                              }`}
                            >
                              {daysLeft} Days left
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                              isExpired
                                ? 'bg-red-100 text-red-700'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {isExpired ? 'Expired' : 'Active'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {enrollments.map((enr) => {
              const c = enr.course || {};
              const isExpired = enr.status === 'expired';
              const pct = Math.min(100, Math.round(enr.progressPercentage || 0));
              return (
                <div key={enr._id} className="card-premium overflow-hidden flex flex-col">
                  <div className="relative h-44 bg-slate-100">
                    <img
                      src={
                        resolveMediaUrl(c.thumbnail) ||
                        'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=600&q=80'
                      }
                      alt={c.title}
                      className="w-full h-full object-cover"
                    />
                    <span
                      className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-bold shadow-xs ${
                        isExpired
                          ? 'bg-red-600 text-white'
                          : 'bg-emerald-500 text-white'
                      }`}
                    >
                      {isExpired ? 'Expired' : 'Active'}
                    </span>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <h3 className="font-heading font-bold text-base sm:text-lg text-dark line-clamp-2 mb-1.5">
                        {c.title}
                      </h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-primary" />
                        {enr.expiresAt
                          ? `${isExpired ? 'Expired:' : 'Valid until:'} ${formatDate(enr.expiresAt)}`
                          : 'Lifetime Access'}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-500">Progress</span>
                          <span className="font-bold text-primary">{pct}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      {isExpired ? (
                        <div className="p-3 rounded-xl bg-red-50 border border-red-100 text-xs text-red-700 flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <AlertCircle className="w-4 h-4 shrink-0" /> Access period ended
                          </span>
                          <Link to="/enquiry" className="font-bold underline">
                            Request Extension
                          </Link>
                        </div>
                      ) : (
                        <Link
                          to={`/learn/${c.slug}`}
                          className="btn-primary w-full py-2.5 text-xs sm:text-sm"
                        >
                          <PlayCircle className="w-4 h-4" />
                          {pct > 0 ? 'Continue Learning' : 'Start Course'}
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
