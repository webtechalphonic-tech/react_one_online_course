import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Layers, ArrowRight, BookOpen } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { EmptyState } from '../components/SkeletonCard';
import { PageHero, SpotlightCard } from '../components/ui/AnimatedPrimitives';
import { useGsapReveal } from '../utils/gsapAnimations';
import { resolveMediaUrl } from '../utils/formatters';
import api from '../services/api';

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const pageRef = useRef(null);

  useGsapReveal(pageRef, [loading, categories.length]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get('/categories');
        if (active) setCategories(data?.data || []);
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
    <div ref={pageRef}>
      <SEOHead
        title="Course Categories & Career Tracks"
        description="Explore specialized technology, data, cloud, and product design categories at EduPro Academy."
      />

      <PageHero
        eyebrow="Structured Learning Paths"
        title="Browse Course Categories"
        subtitle="Choose a domain below to view curated beginner-to-architect courses and active scholarship offers."
        breadcrumbs={[{ label: 'Categories' }]}
      />

      <section className="py-12 sm:py-18">
        <div className="container-custom">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="card-premium h-64 animate-pulse bg-slate-100" />
              ))}
            </div>
          ) : categories.length > 0 ? (
            <div
              data-gsap="stagger-parent"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7"
            >
              {categories.map((cat) => (
                <SpotlightCard
                  key={cat._id}
                  as={Link}
                  to={`/courses?category=${cat._id}`}
                  data-gsap="stagger-item"
                  className="group flex flex-col overflow-hidden"
                >
                  <div className="h-44 bg-slate-100 relative overflow-hidden">
                    {cat.image ? (
                      <img
                        src={resolveMediaUrl(cat.image)}
                        alt={cat.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-primary via-accent to-secondary flex items-center justify-center text-white">
                        <Layers className="w-12 h-12 opacity-85 group-hover:scale-110 transition-transform duration-300" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
                    <span className="absolute bottom-3.5 left-4 px-3 py-1 rounded-full bg-white/95 text-primary text-xs font-extrabold shadow-sm">
                      {cat.courseCount || 0} {cat.courseCount === 1 ? 'Course' : 'Courses'}
                    </span>
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-lg sm:text-xl font-extrabold text-dark group-hover:text-primary transition-colors mb-2">
                        {cat.name}
                      </h3>
                      <p className="text-sm text-slate-500 line-clamp-2 leading-relaxed">
                        {cat.description ||
                          'Comprehensive hands-on training programs with real-world projects and expert guidance.'}
                      </p>
                      {cat.subcategories?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-3.5">
                          {cat.subcategories.slice(0, 4).map((sub, i) => (
                            <span
                              key={i}
                              className="px-2.5 py-0.5 rounded-lg bg-primary/6 border border-primary/15 text-primary text-[11px] font-semibold"
                            >
                              {typeof sub === 'string' ? sub : sub.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="pt-4 mt-5 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-primary">
                      <span>Explore Track</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform duration-200" />
                    </div>
                  </div>
                </SpotlightCard>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={BookOpen}
              title="Categories coming soon"
              description="Our academic team is organizing new learning tracks."
            />
          )}
        </div>
      </section>
    </div>
  );
}
