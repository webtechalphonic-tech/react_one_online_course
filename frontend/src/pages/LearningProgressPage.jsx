import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, PlayCircle, CheckCircle2, Award } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { EmptyState } from '../components/SkeletonCard';
import api from '../services/api';

export default function LearningProgressPage() {
  const [progressItems, setProgressItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get('/student/progress');
        if (active) setProgressItems(data?.data || []);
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

  return (
    <>
      <SEOHead title="Learning Progress & Milestones" />

      <div className="space-y-6">
        <div className="card-premium p-6">
          <h2 className="text-xl sm:text-2xl font-extrabold text-dark">
            Detailed Learning Progress
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Monitor completed lessons, total curriculum coverage, and resume from your last watched video.
          </p>
        </div>

        {loading ? (
          <div className="space-y-4 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-36 bg-slate-200 rounded-2xl" />
            ))}
          </div>
        ) : progressItems.length === 0 ? (
          <EmptyState
            icon={BarChart3}
            title="No learning activity recorded yet"
            description="Start watching lessons in any of your active courses to track progress automatically."
            action={
              <Link to="/dashboard/active-courses" className="btn-primary text-sm">
                Go to Active Courses
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {progressItems.map((item) => {
              const pct = Math.min(100, Math.round(item.completionPercentage || 0));
              return (
                <div key={item.courseId} className="card-premium p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="font-heading font-bold text-lg text-dark">
                        {item.courseTitle}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Completed <span className="font-bold text-dark">{item.completedLessons}</span>{' '}
                        of <span className="font-bold text-dark">{item.totalLessons}</span> lessons
                        {item.lastWatchedLessonTitle
                          ? ` • Last watched: "${item.lastWatchedLessonTitle}"`
                          : ''}
                      </p>
                    </div>

                    {pct >= 100 ? (
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold self-start sm:self-auto">
                        <Award className="w-4 h-4" /> 100% Completed
                      </span>
                    ) : (
                      <Link
                        to={
                          item.lastWatchedLessonId
                            ? `/learn/${item.courseSlug}/lesson/${item.lastWatchedLessonId}`
                            : `/learn/${item.courseSlug}`
                        }
                        className="btn-primary py-2 px-4 text-xs self-start sm:self-auto"
                      >
                        <PlayCircle className="w-4 h-4" /> Resume Lesson
                      </Link>
                    )}
                  </div>

                  {/* Visual Progress Bar */}
                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-500 font-medium">Completion Status</span>
                      <span className="font-extrabold text-primary">{pct}%</span>
                    </div>
                    <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          pct >= 100
                            ? 'bg-emerald-500'
                            : 'bg-gradient-to-r from-primary to-accent'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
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
