import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Download,
  FileText,
  StickyNote,
  PlayCircle,
  Lock,
  Save,
  Menu,
  X,
} from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { useToast } from '../context/ToastContext';
import { resolveMediaUrl, formatDate } from '../utils/formatters';
import api from '../services/api';

export default function CourseLearningPage() {
  const { slug, lessonId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [courseData, setCourseData] = useState(null);
  const [modules, setModules] = useState([]);
  const [completedIds, setCompletedIds] = useState([]);
  const [notesMap, setNotesMap] = useState({});
  const [activeLesson, setActiveLesson] = useState(null);
  const [signedStream, setSignedStream] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [togglingComplete, setTogglingComplete] = useState(false);
  const [openModuleId, setOpenModuleId] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'resources' | 'notes'
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState(null);

  // Flatten all lessons in curriculum order for Previous / Next navigation
  const allLessons = useMemo(() => {
    const flat = [];
    modules.forEach((mod) => {
      (mod.lessons || []).forEach((les) => {
        flat.push({ ...les, moduleTitle: mod.title, moduleId: mod._id });
      });
    });
    return flat;
  }, [modules]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setAccessError(null);
    (async () => {
      try {
        const { data } = await api.get(`/student/learn/${slug}`);
        if (!active) return;
        const payload = data.data;
        setCourseData(payload.course);
        setModules(payload.modules || []);
        setCompletedIds(payload.completedLessonIds || []);
        setNotesMap(payload.notes || {});
      } catch (err) {
        if (active) {
          setAccessError(
            err.friendlyMessage ||
              'You do not have active access to this course, or your enrollment period has expired.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [slug]);

  // Pick initial or URL-selected lesson
  useEffect(() => {
    if (!allLessons.length) return;
    let target = null;
    if (lessonId) {
      target = allLessons.find((l) => String(l._id) === String(lessonId));
    }
    if (!target) {
      target = allLessons[0];
    }
    setActiveLesson(target);
    setOpenModuleId(target.moduleId);
    setNoteText(notesMap[target._id] || '');
  }, [allLessons, lessonId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch short-lived server-signed video stream URL for activeLesson
  const loadSignedStream = useCallback(
    async (les) => {
      if (!les?._id) return;
      setSignedStream(null);
      try {
        const { data } = await api.get(`/student/learn/${slug}/stream/${les._id}`);
        setSignedStream(data.data);
      } catch {
        setSignedStream(null);
      }
    },
    [slug]
  );

  useEffect(() => {
    if (activeLesson) {
      loadSignedStream(activeLesson);
      setNoteText(notesMap[activeLesson._id] || '');
    }
  }, [activeLesson, loadSignedStream]); // eslint-disable-line react-hooks/exhaustive-deps

  const currentIdx = useMemo(() => {
    if (!activeLesson) return -1;
    return allLessons.findIndex((l) => String(l._id) === String(activeLesson._id));
  }, [allLessons, activeLesson]);

  const prevLesson = currentIdx > 0 ? allLessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < allLessons.length - 1 ? allLessons[currentIdx + 1] : null;

  const selectLesson = (les) => {
    setSidebarOpen(false);
    navigate(`/learn/${slug}/lesson/${les._id}`, { replace: true });
  };

  const handleToggleComplete = async () => {
    if (!activeLesson || !courseData) return;
    setTogglingComplete(true);
    try {
      const { data } = await api.post('/student/progress/toggle', {
        courseId: courseData._id,
        lessonId: activeLesson._id,
      });
      setCompletedIds(data?.data?.completedLessonIds || []);
      toast.success(
        data?.data?.isCompleted ? 'Lesson marked as completed!' : 'Lesson marked incomplete'
      );
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not update progress');
    } finally {
      setTogglingComplete(false);
    }
  };

  const handleSaveNote = async (e) => {
    e.preventDefault();
    if (!activeLesson || !courseData) return;
    setSavingNote(true);
    try {
      await api.post('/student/notes', {
        courseId: courseData._id,
        lessonId: activeLesson._id,
        content: noteText,
      });
      setNotesMap((prev) => ({ ...prev, [activeLesson._id]: noteText }));
      toast.success('Lesson notes saved!');
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not save notes');
    } finally {
      setSavingNote(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-dark text-white flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-400">Verifying enrollment & preparing signed stream...</p>
        </div>
      </div>
    );
  }

  if (accessError || !courseData) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-4">
        <div className="card-premium p-8 max-w-md text-center">
          <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-extrabold text-dark mb-2">Protected Course Content</h1>
          <p className="text-sm text-slate-500 mb-6">{accessError}</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to={`/course/${slug}`} className="btn-primary text-xs sm:text-sm">
              View Course Page
            </Link>
            <Link to="/dashboard" className="btn-outline text-xs sm:text-sm">
              Student Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const totalCount = allLessons.length || 1;
  const progressPct = Math.min(100, Math.round((completedIds.length / totalCount) * 100));
  const isCurrentCompleted = activeLesson
    ? completedIds.some((id) => String(id) === String(activeLesson._id))
    : false;

  return (
    <>
      <SEOHead title={`Learning: ${courseData.title}`} />

      <div className="min-h-screen flex flex-col bg-[#0B0F19] text-slate-100">
        {/* Top Classroom Bar */}
        <header className="h-16 px-4 sm:px-6 bg-[#101828] border-b border-slate-800 flex items-center justify-between gap-4 sticky top-0 z-40">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/dashboard"
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors shrink-0"
              title="Back to Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="font-heading font-bold text-sm sm:text-base text-white truncate">
                {courseData.title}
              </h1>
              {courseData.expiresAt && (
                <p className="text-[11px] text-slate-400 hidden sm:block">
                  Access valid until {formatDate(courseData.expiresAt)}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:flex items-center gap-3">
              <div className="w-32 h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="text-xs font-bold text-slate-300">
                {progressPct}% ({completedIds.length}/{allLessons.length})
              </span>
            </div>

            <button
              type="button"
              onClick={() => setSidebarOpen((p) => !p)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary text-white text-xs font-bold"
            >
              {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              Curriculum
            </button>
          </div>
        </header>

        {/* Main Classroom Grid */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
          {/* Left: Video Player & Lesson Workspace */}
          <div className="lg:col-span-8 xl:col-span-9 flex flex-col">
            {/* Secure Video Player Stage */}
            <div className="bg-black aspect-video w-full relative flex items-center justify-center border-b border-slate-800">
              {signedStream?.streamUrl ? (
                signedStream.embedType === 'youtube' ? (
                  <iframe
                    title={activeLesson?.title}
                    src={signedStream.streamUrl}
                    className="w-full h-full"
                    allow="autoplay; encrypted-media; fullscreen"
                    allowFullScreen
                  />
                ) : (
                  <video
                    key={signedStream.streamUrl}
                    src={resolveMediaUrl(signedStream.streamUrl)}
                    poster={resolveMediaUrl(activeLesson?.thumbnail || courseData.thumbnail)}
                    controls
                    controlsList="nodownload"
                    className="w-full h-full max-h-[72vh]"
                  />
                )
              ) : (
                <div className="text-center p-6 space-y-2">
                  <PlayCircle className="w-12 h-12 text-primary mx-auto opacity-80" />
                  <p className="text-sm font-semibold text-slate-300">
                    {activeLesson?.title || 'Select a lesson to begin'}
                  </p>
                  <p className="text-xs text-slate-500">
                    Reading & resource lesson — explore the notes and downloadable materials below.
                  </p>
                </div>
              )}
            </div>

            {/* Lesson Controls & Tabs */}
            <div className="p-5 sm:p-8 max-w-5xl w-full mx-auto space-y-6 flex-1">
              {/* Lesson Title + Mark Complete + Prev/Next */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-800">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-accent">
                    {activeLesson?.moduleTitle || 'Lesson'}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-0.5">
                    {activeLesson?.title}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={!prevLesson}
                    onClick={() => prevLesson && selectLesson(prevLesson)}
                    className="px-3.5 py-2 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 hover:border-slate-500 disabled:opacity-40 flex items-center gap-1"
                  >
                    <ChevronLeft className="w-4 h-4" /> Previous
                  </button>

                  <button
                    type="button"
                    disabled={togglingComplete}
                    onClick={handleToggleComplete}
                    className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                      isCurrentCompleted
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-primary text-white hover:opacity-95'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {isCurrentCompleted ? 'Completed' : 'Mark as Completed'}
                  </button>

                  <button
                    type="button"
                    disabled={!nextLesson}
                    onClick={() => nextLesson && selectLesson(nextLesson)}
                    className="px-3.5 py-2 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 hover:border-slate-500 disabled:opacity-40 flex items-center gap-1"
                  >
                    Next <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Tab Switcher */}
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                {[
                  { id: 'overview', label: 'Lesson Overview', icon: FileText },
                  {
                    id: 'resources',
                    label: `Downloadable Resources (${activeLesson?.resources?.length || 0})`,
                    icon: Download,
                  },
                  { id: 'notes', label: 'My Course Notes', icon: StickyNote },
                ].map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors ${
                        activeTab === tab.id
                          ? 'bg-primary text-white'
                          : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                      }`}
                    >
                      <Icon className="w-4 h-4" /> {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Tab Content */}
              {activeTab === 'overview' && (
                <div className="text-sm text-slate-300 leading-relaxed whitespace-pre-line bg-slate-900/70 border border-slate-800 rounded-2xl p-6">
                  {activeLesson?.description ||
                    'Follow along with the video walkthrough, practice the architectural patterns covered in this lesson, and mark the lesson complete once finished.'}
                </div>
              )}

              {activeTab === 'resources' && (
                <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6">
                  {activeLesson?.resources?.length > 0 ? (
                    <div className="space-y-3">
                      {activeLesson.resources.map((res, idx) => (
                        <a
                          key={idx}
                          href={resolveMediaUrl(res.url)}
                          target="_blank"
                          rel="noreferrer"
                          download
                          className="flex items-center justify-between p-4 rounded-xl bg-slate-800/70 hover:bg-slate-800 border border-slate-700 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <FileText className="w-5 h-5 text-accent" />
                            <div>
                              <p className="text-sm font-bold text-white">
                                {res.title || `Resource File ${idx + 1}`}
                              </p>
                              <p className="text-xs text-slate-400 uppercase">
                                {res.fileType || 'PDF / Project Archive'}
                              </p>
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-accent">
                            <Download className="w-4 h-4" /> Download
                          </span>
                        </a>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">
                      No external files attached to this specific lesson.
                    </p>
                  )}
                </div>
              )}

              {activeTab === 'notes' && (
                <form
                  onSubmit={handleSaveNote}
                  className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4"
                >
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Personal Notes for "{activeLesson?.title}"
                    </label>
                    <textarea
                      rows={6}
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Jot down key takeaways, timestamps, code snippets, or action items..."
                      className="w-full rounded-xl bg-slate-950 border border-slate-700 p-4 text-sm text-white placeholder:text-slate-500 focus:border-primary focus:outline-none"
                    />
                  </div>
                  <button type="submit" disabled={savingNote} className="btn-primary text-xs sm:text-sm">
                    <Save className="w-4 h-4" />
                    {savingNote ? 'Saving Notes...' : 'Save Lesson Notes'}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Right: Modules & Lessons Curriculum Sidebar */}
          <aside
            className={`lg:col-span-4 xl:col-span-3 bg-[#101828] border-l border-slate-800 overflow-y-auto lg:block ${
              sidebarOpen ? 'fixed inset-0 top-16 z-30 block' : 'hidden'
            }`}
          >
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-heading font-bold text-sm text-white">Course Modules</h3>
                <p className="text-xs text-slate-400">
                  {completedIds.length} of {allLessons.length} lessons completed
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-800">
              {modules.map((mod, mIdx) => {
                const open = String(openModuleId) === String(mod._id);
                return (
                  <div key={mod._id}>
                    <button
                      type="button"
                      onClick={() => setOpenModuleId(open ? null : mod._id)}
                      className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 hover:bg-slate-800/50 transition-colors"
                    >
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-accent block">
                          Module {mIdx + 1}
                        </span>
                        <span className="font-semibold text-xs sm:text-sm text-white">
                          {mod.title}
                        </span>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                          open ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {open && (
                      <div className="bg-[#0B0F19]/60 divide-y divide-slate-800/60">
                        {(mod.lessons || []).map((les) => {
                          const isCurrent = String(activeLesson?._id) === String(les._id);
                          const done = completedIds.some((id) => String(id) === String(les._id));
                          return (
                            <button
                              key={les._id}
                              type="button"
                              onClick={() => selectLesson(les)}
                              className={`w-full px-4 py-3 text-left flex items-center gap-3 transition-colors ${
                                isCurrent
                                  ? 'bg-primary/20 border-l-4 border-primary'
                                  : 'hover:bg-slate-800/40'
                              }`}
                            >
                              {done ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                              ) : (
                                <Circle className="w-4 h-4 text-slate-500 shrink-0" />
                              )}
                              {les.thumbnail && (
                                <img
                                  src={resolveMediaUrl(les.thumbnail)}
                                  alt={les.title}
                                  className="w-11 h-8 rounded object-cover shrink-0 hidden sm:block"
                                />
                              )}
                              <div className="min-w-0 flex-1">
                                <p
                                  className={`text-xs font-medium truncate ${
                                    isCurrent ? 'text-white font-bold' : 'text-slate-300'
                                  }`}
                                >
                                  {les.title}
                                </p>
                                <span className="text-[10px] text-slate-500">
                                  {les.duration || '15:00'}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
