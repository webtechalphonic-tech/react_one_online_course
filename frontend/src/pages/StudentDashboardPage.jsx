import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  BarChart3,
  PlayCircle,
  KeyRound,
  ArrowRight,
  Copy,
} from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { EmptyState } from '../components/SkeletonCard';
import { SpotlightCard, AnimatedCounter } from '../components/ui/AnimatedPrimitives';
import { useGsapReveal } from '../utils/gsapAnimations';
import { useToast } from '../context/ToastContext';
import { formatDate, resolveMediaUrl } from '../utils/formatters';
import api from '../services/api';

export default function StudentDashboardPage() {
  const toast = useToast();
  const pageRef = useRef(null);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  useGsapReveal(pageRef, [loading]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get('/student/dashboard');
        if (active) setDashboard(data?.data || null);
      } catch {
        // ignore
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-slate-200 rounded-2xl" />
          ))}
        </div>
        <div className="h-64 bg-slate-200 rounded-2xl" />
      </div>
    );
  }

  const stats = dashboard?.stats || {
    totalCourses: 0,
    activeCourses: 0,
    expiredCourses: 0,
    averageProgress: 0,
  };
  const enrollments = dashboard?.enrollments || [];
  const recentCodes = dashboard?.recentAccessCodes || [];

  const statCards = [
    {
      label: 'Total Courses',
      value: String(stats.totalCourses || 0),
      icon: BookOpen,
      tone: 'bg-primary/10 text-primary',
    },
    {
      label: 'Active Courses',
      value: String(stats.activeCourses || 0),
      icon: CheckCircle2,
      tone: 'bg-emerald-500/12 text-emerald-600',
    },
    {
      label: 'Expired Courses',
      value: String(stats.expiredCourses || 0),
      icon: Clock,
      tone: 'bg-amber-500/12 text-amber-600',
    },
    {
      label: 'Average Progress',
      value: `${stats.averageProgress || 0}%`,
      icon: BarChart3,
      tone: 'bg-indigo-500/12 text-indigo-600',
    },
  ];

  return (
    <div ref={pageRef}>
      <SEOHead title="Student Learning Dashboard" />

      <div className="space-y-8">
        {/* 4 Animated KPI Cards */}
        <div
          data-gsap="stagger-parent"
          className="grid grid-cols-2 xl:grid-cols-4 gap-4"
        >
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <SpotlightCard
                key={card.label}
                data-gsap="stagger-item"
                className="p-5 flex items-center gap-4"
              >
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${card.tone}`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <AnimatedCounter
                    value={card.value}
                    className="text-2xl font-extrabold text-dark font-heading block"
                  />
                  <p className="text-xs text-slate-500 font-medium">{card.label}</p>
                </div>
              </SpotlightCard>
            );
          })}
        </div>

        {/* Continue Learning Section */}
        <SpotlightCard data-gsap="fade-up" className="p-6 sm:p-8">
          <div className="flex items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-dark">Continue Learning</h2>
              <p className="text-xs text-slate-500">Pick up right where you left off</p>
            </div>
            <Link
              to="/dashboard/my-courses"
              className="text-xs font-extrabold text-primary inline-flex items-center gap-1 hover:gap-2 transition-all"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {enrollments.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="You haven't enrolled in any courses yet"
              description="Explore our catalog or redeem an existing course access code to activate your dashboard."
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Link to="/courses" className="btn-primary text-xs sm:text-sm">
                    <span>Explore Courses</span>
                  </Link>
                  <Link to="/dashboard/redeem" className="btn-outline text-xs sm:text-sm">
                    <span>Redeem Access Code</span>
                  </Link>
                </div>
              }
            />
          ) : (
            <div className="space-y-4">
              {enrollments.slice(0, 4).map((enr) => {
                const isExpired = enr.status === 'expired';
                const course = enr.course || {};
                const pct = Math.min(100, Math.round(enr.progressPercentage || 0));
                return (
                  <div
                    key={enr._id}
                    className="p-4 rounded-2xl border border-slate-200/80 bg-surface/60 hover:border-primary/30 transition-all flex flex-col sm:flex-row sm:items-center gap-4"
                  >
                    <img
                      src={
                        resolveMediaUrl(course.thumbnail) ||
                        'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=300&q=75'
                      }
                      alt={course.title}
                      className="w-full sm:w-36 h-24 rounded-xl object-cover shrink-0 bg-slate-100"
                    />
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            isExpired
                              ? 'bg-red-100 text-red-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {isExpired ? 'Expired' : 'Active Access'}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium">
                          {enr.expiresAt
                            ? `${isExpired ? 'Expired on' : 'Valid till'} ${formatDate(enr.expiresAt)}`
                            : 'Lifetime Validity'}
                        </span>
                      </div>

                      <h3 className="font-heading font-bold text-base text-dark truncate">
                        {course.title || 'Enrolled Course'}
                      </h3>

                      {/* Progress Bar */}
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-500">Course Completion</span>
                          <span className="font-extrabold text-primary">{pct}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-700"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isExpired ? (
                        <Link
                          to={`/course/${course.slug}`}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-btn border border-amber-300 bg-amber-50 text-amber-800 text-xs font-bold hover:bg-amber-100 transition-colors"
                        >
                          Renew Course
                        </Link>
                      ) : (
                        <Link
                          to={`/learn/${course.slug}`}
                          className="btn-primary py-2.5 px-5 text-xs w-full sm:w-auto"
                        >
                          <PlayCircle className="w-4 h-4" />
                          <span>Continue Learning</span>
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SpotlightCard>

        {/* Recent Access Codes Quick Card */}
        {recentCodes.length > 0 && (
          <SpotlightCard data-gsap="fade-up" className="p-6 sm:p-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-extrabold text-dark flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-primary" /> Your Course Access Codes
              </h2>
              <Link
                to="/dashboard/access-codes"
                className="text-xs font-bold text-primary hover:underline"
              >
                Manage All Codes →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {recentCodes.slice(0, 4).map((ac) => (
                <div
                  key={ac._id}
                  className="p-4 rounded-2xl border border-dashed border-primary/30 bg-primary/5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-600 truncate">
                      {ac.course?.title || 'Course Access'}
                    </p>
                    <p className="font-mono font-extrabold text-sm text-primary mt-0.5">
                      {ac.code}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(ac.code);
                      toast.success(`Copied ${ac.code}`);
                    }}
                    className="p-2 rounded-xl bg-white border border-slate-200 text-primary hover:bg-primary/10 transition-colors"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </SpotlightCard>
        )}
      </div>
    </div>
  );
}
