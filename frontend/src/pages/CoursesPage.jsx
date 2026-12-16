import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  X,
  RotateCcw,
  Star,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import SEOHead from '../components/SEOHead';
import CourseCard from '../components/CourseCard';
import { CourseCardSkeleton, EmptyState } from '../components/SkeletonCard';
import { PageHero } from '../components/ui/AnimatedPrimitives';
import { useGsapReveal } from '../utils/gsapAnimations';
import { useDebounce } from '../hooks/useDebounce';
import api from '../services/api';

const LEVELS = ['All Levels', 'Beginner', 'Intermediate', 'Advanced'];
const DURATIONS = [
  { label: 'Any Duration', value: '' },
  { label: 'Under 15 Hours', value: 'short' },
  { label: '15 – 40 Hours', value: 'medium' },
  { label: '40+ Hours Bootcamp', value: 'long' },
];

export default function CoursesPage({ isShopMode = false }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const pageRef = useRef(null);

  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '25000');
  const [hasDiscount, setHasDiscount] = useState(searchParams.get('hasDiscount') === 'true');
  const [level, setLevel] = useState(searchParams.get('level') || '');
  const [durationBucket, setDurationBucket] = useState(searchParams.get('duration') || '');
  const [minRating, setMinRating] = useState(searchParams.get('rating') || '');
  const [availability, setAvailability] = useState(searchParams.get('availability') || 'available');
  const [sort, setSort] = useState(searchParams.get('sort') || 'latest');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));

  const debouncedSearch = useDebounce(search, 320);

  useGsapReveal(pageRef, [loading, page, category, sort]);

  useEffect(() => {
    const urlSearch = searchParams.get('search');
    const urlCat = searchParams.get('category');
    if (urlSearch !== null && urlSearch !== search) setSearch(urlSearch);
    if (urlCat !== null && urlCat !== category) setCategory(urlCat);
  }, [searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get('/categories');
        if (active) setCategories(data?.data || []);
      } catch {
        // ignore
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '9');
      params.set('sort', sort);
      if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
      if (category) params.set('category', category);
      if (minPrice !== '') params.set('minPrice', minPrice);
      if (maxPrice !== '' && Number(maxPrice) < 25000) params.set('maxPrice', maxPrice);
      if (hasDiscount) params.set('hasDiscount', 'true');
      if (level && level !== 'All Levels') params.set('level', level);
      if (durationBucket) params.set('durationBucket', durationBucket);
      if (minRating) params.set('minRating', minRating);
      if (availability) params.set('availability', availability);

      const { data } = await api.get(`/courses?${params.toString()}`);
      setCourses(data?.data?.courses || []);
      setPagination(data?.data?.pagination || { total: 0, page: 1, pages: 1 });
    } catch {
      setCourses([]);
    } finally {
      setLoading(false);
    }
  }, [
    page,
    sort,
    debouncedSearch,
    category,
    minPrice,
    maxPrice,
    hasDiscount,
    level,
    durationBucket,
    minRating,
    availability,
  ]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const handleResetFilters = () => {
    setSearch('');
    setCategory('');
    setMinPrice('');
    setMaxPrice('25000');
    setHasDiscount(false);
    setLevel('');
    setDurationBucket('');
    setMinRating('');
    setAvailability('available');
    setSort('latest');
    setPage(1);
    setSearchParams({});
  };

  const selectedCategoryObj = categories.find((c) => String(c._id) === String(category));

  const renderFilterControls = () => (
    <div className="space-y-6">
      {/* Search input */}
      <div>
        <label className="label-premium">Search Courses</label>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Keyword, skill, mentor..."
            className="input-premium pl-10 py-2.5"
          />
        </div>
      </div>

      {/* Categories */}
      <div>
        <label className="label-premium">Course Categories</label>
        <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => {
              setCategory('');
              setPage(1);
            }}
            className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-medium transition-all flex justify-between items-center ${
              !category
                ? 'bg-gradient-to-r from-primary to-secondary text-white font-semibold shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>All Categories</span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => {
                setCategory(cat._id);
                setPage(1);
              }}
              className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-medium transition-all flex justify-between items-center ${
                String(category) === String(cat._id)
                  ? 'bg-gradient-to-r from-primary to-secondary text-white font-semibold shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span className="truncate">{cat.name}</span>
              {typeof cat.courseCount === 'number' && (
                <span className="text-[11px] opacity-80">{cat.courseCount}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range Slider + Min/Max */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="label-premium mb-0">Price Range (₹)</label>
          <span className="text-xs font-extrabold text-primary">
            Up to ₹{Number(maxPrice || 25000).toLocaleString('en-IN')}
          </span>
        </div>
        <input
          type="range"
          min="0"
          max="25000"
          step="500"
          value={maxPrice || 25000}
          onChange={(e) => {
            setMaxPrice(e.target.value);
            setPage(1);
          }}
          className="w-full accent-primary cursor-pointer"
        />
        <div className="grid grid-cols-2 gap-2 mt-2">
          <input
            type="number"
            min="0"
            placeholder="Min ₹"
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setPage(1);
            }}
            className="input-premium py-2 px-3 text-xs"
          />
          <input
            type="number"
            min="0"
            placeholder="Max ₹"
            value={maxPrice === '25000' ? '' : maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value || '25000');
              setPage(1);
            }}
            className="input-premium py-2 px-3 text-xs"
          />
        </div>
      </div>

      {/* Discount Offers */}
      <label className="flex items-center justify-between p-3.5 rounded-xl bg-gradient-to-r from-primary/6 to-accent/8 border border-primary/20 cursor-pointer hover:border-primary/40 transition-colors">
        <span className="text-xs font-bold text-dark flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-primary" /> Discount Offers Only
        </span>
        <input
          type="checkbox"
          checked={hasDiscount}
          onChange={(e) => {
            setHasDiscount(e.target.checked);
            setPage(1);
          }}
          className="w-4 h-4 accent-primary rounded"
        />
      </label>

      {/* Course Level */}
      <div>
        <label className="label-premium">Course Level</label>
        <div className="grid grid-cols-2 gap-1.5">
          {LEVELS.map((lvl) => {
            const active = (lvl === 'All Levels' && !level) || level === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  setLevel(lvl === 'All Levels' ? '' : lvl);
                  setPage(1);
                }}
                className={`py-2 px-2.5 rounded-xl text-xs font-medium border transition-all ${
                  active
                    ? 'bg-primary/10 border-primary text-primary font-bold shadow-sm'
                    : 'border-slate-200 text-slate-600 hover:border-primary/40'
                }`}
              >
                {lvl}
              </button>
            );
          })}
        </div>
      </div>

      {/* Course Duration */}
      <div>
        <label className="label-premium">Course Duration</label>
        <select
          value={durationBucket}
          onChange={(e) => {
            setDurationBucket(e.target.value);
            setPage(1);
          }}
          className="input-premium py-2.5 text-xs"
        >
          {DURATIONS.map((d) => (
            <option key={d.value} value={d.value}>
              {d.label}
            </option>
          ))}
        </select>
      </div>

      {/* Minimum Rating */}
      <div>
        <label className="label-premium">Minimum Rating</label>
        <div className="flex gap-1.5">
          {['', '4.5', '4.0', '3.5'].map((r) => (
            <button
              key={r || 'any'}
              type="button"
              onClick={() => {
                setMinRating(r);
                setPage(1);
              }}
              className={`flex-1 py-2 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1 transition-all ${
                minRating === r
                  ? 'bg-primary text-white border-primary shadow-sm'
                  : 'border-slate-200 text-slate-600 hover:border-primary/40'
              }`}
            >
              {r ? (
                <>
                  {r}+ <Star className="w-3 h-3 fill-current" />
                </>
              ) : (
                'All'
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Availability */}
      <div>
        <label className="label-premium">Availability</label>
        <select
          value={availability}
          onChange={(e) => {
            setAvailability(e.target.value);
            setPage(1);
          }}
          className="input-premium py-2.5 text-xs"
        >
          <option value="available">Instant Enrollment Open</option>
          <option value="all">All Published Programs</option>
        </select>
      </div>

      <button
        type="button"
        onClick={handleResetFilters}
        className="btn-outline w-full py-2.5 text-xs"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span>Reset All Filters</span>
      </button>
    </div>
  );

  return (
    <div ref={pageRef}>
      <SEOHead
        title={isShopMode ? 'Course Store & Bundles' : 'Explore All Online Courses'}
        description="Browse industry-vetted online courses with instant enrollment, hands-on projects, and special course coupons."
      />

      {/* Editorial Page Hero */}
      <PageHero
        eyebrow={isShopMode ? 'EduPro Course Store' : 'Complete Course Catalog'}
        title={isShopMode ? 'Shop Industry-Ready Programs' : 'All Industry-Ready Courses'}
        subtitle="Filter by skill track, budget, difficulty level, or rating—and unlock extra savings with course-specific coupon codes."
        breadcrumbs={[{ label: isShopMode ? 'Shop' : 'Courses' }]}
        rightSlot={
          <div className="glass-panel rounded-2xl px-5 py-3.5 inline-flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-extrabold text-sm">
              {pagination.total || courses.length}
            </div>
            <div>
              <p className="text-xs font-extrabold text-dark">Active Programs</p>
              <p className="text-[11px] text-slate-500">Instant access + certificates</p>
            </div>
          </div>
        }
      />

      <section className="py-10 sm:py-14">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Desktop Left Filter Sidebar */}
            <aside className="hidden lg:block lg:col-span-3 card-premium p-6 sticky top-24">
              <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-100">
                <h2 className="font-heading font-bold text-base text-dark flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-primary" /> Refine Catalog
                </h2>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs font-bold text-primary hover:underline"
                >
                  Clear
                </button>
              </div>
              {renderFilterControls()}
            </aside>

            {/* Right Content Area */}
            <div className="lg:col-span-9">
              {/* Top Toolbar */}
              <div className="card-premium p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setMobileFilterOpen(true)}
                    className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-dark hover:border-primary"
                  >
                    <SlidersHorizontal className="w-4 h-4 text-primary" /> Filters
                  </button>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Showing{' '}
                    <span className="font-extrabold text-dark">
                      {pagination.total || courses.length}
                    </span>{' '}
                    courses
                  </p>
                  {selectedCategoryObj && (
                    <button
                      type="button"
                      onClick={() => {
                        setCategory('');
                        setPage(1);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold hover:bg-primary/15"
                    >
                      <span>{selectedCategoryObj.name}</span>
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 hidden sm:inline font-medium">
                    Sort by:
                  </span>
                  <select
                    value={sort}
                    onChange={(e) => {
                      setSort(e.target.value);
                      setPage(1);
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-dark focus:border-primary focus:outline-none"
                  >
                    <option value="latest">Latest Releases</option>
                    <option value="popular">Most Popular</option>
                    <option value="rating">Highest Rated</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                  </select>
                </div>
              </div>

              {/* Course Grid */}
              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <CourseCardSkeleton key={i} />
                  ))}
                </div>
              ) : courses.length > 0 ? (
                <>
                  <div
                    data-gsap="stagger-parent"
                    className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
                  >
                    {courses.map((course) => (
                      <CourseCard key={course._id} course={course} />
                    ))}
                  </div>

                  {/* Pagination */}
                  {pagination.pages > 1 && (
                    <div className="mt-12 flex items-center justify-center gap-2">
                      <button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:border-primary hover:text-primary disabled:opacity-40 transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      {Array.from({ length: pagination.pages }).map((_, idx) => {
                        const pageNum = idx + 1;
                        return (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => setPage(pageNum)}
                            className={`w-10 h-10 rounded-xl text-xs font-bold transition-all ${
                              page === pageNum
                                ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-md shadow-primary/25 -translate-y-0.5'
                                : 'bg-white border border-slate-200 text-slate-700 hover:border-primary hover:text-primary'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        disabled={page >= pagination.pages}
                        onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                        className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:border-primary hover:text-primary disabled:opacity-40 transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <EmptyState
                  icon={BookOpen}
                  title="No matching courses found"
                  description="Try adjusting your price range, clearing search keywords, or switching categories."
                  action={
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="btn-primary text-sm"
                    >
                      <span>Reset Filters</span>
                    </button>
                  }
                />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Slide-Out Filter Drawer */}
      <AnimatePresence>
        {mobileFilterOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileFilterOpen(false)}
              className="fixed inset-0 bg-dark/55 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.25 }}
              className="relative w-80 max-w-[85vw] bg-white h-full overflow-y-auto p-6 z-10 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-100">
                <h3 className="font-heading font-bold text-lg text-dark">Filter Courses</h3>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {renderFilterControls()}
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="btn-primary w-full mt-6 text-sm"
              >
                <span>Show Results</span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
