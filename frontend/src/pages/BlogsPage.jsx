import React, { useState, useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, User, ArrowRight, ArrowLeft, Newspaper } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import CourseCard from '../components/CourseCard';
import { EmptyState } from '../components/SkeletonCard';
import { PageHero, SpotlightCard, SplitHeading } from '../components/ui/AnimatedPrimitives';
import { useGsapReveal } from '../utils/gsapAnimations';
import { formatDate, resolveMediaUrl } from '../utils/formatters';
import api from '../services/api';

export function BlogsListPage() {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const pageRef = useRef(null);

  useGsapReveal(pageRef, [loading, blogs.length]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get('/public/blogs');
        if (active) setBlogs(data?.data || []);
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
        title="Engineering, AI & Career Blog"
        description="Deep-dive articles, system design blueprints, and career roadmaps authored by EduPro Academy faculty."
      />

      <PageHero
        eyebrow="EduPro Insights & Guides"
        title="Engineering & Career Blog"
        subtitle="Production architecture deep dives, AI engineering tutorials, and career transition playbooks."
        breadcrumbs={[{ label: 'Blog' }]}
      />

      <section className="py-12 sm:py-18">
        <div className="container-custom">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 animate-pulse">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-80 bg-slate-200 rounded-3xl" />
              ))}
            </div>
          ) : blogs.length === 0 ? (
            <EmptyState
              icon={Newspaper}
              title="Articles coming soon"
              description="Our faculty is publishing fresh engineering guides."
            />
          ) : (
            <div
              data-gsap="stagger-parent"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
            >
              {blogs.map((b) => (
                <SpotlightCard
                  key={b._id}
                  as={Link}
                  to={`/blog/${b.slug}`}
                  data-gsap="stagger-item"
                  className="overflow-hidden flex flex-col group"
                >
                  {b.featuredImage && (
                    <div className="h-52 overflow-hidden bg-slate-100 relative">
                      <img
                        src={resolveMediaUrl(b.featuredImage)}
                        alt={b.featuredImageAlt || b.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent" />
                    </div>
                  )}
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold">
                        {b.category || 'Engineering'}
                      </span>
                      <h2 className="text-lg sm:text-xl font-extrabold text-dark group-hover:text-primary transition-colors mt-3 line-clamp-2 leading-snug">
                        {b.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 line-clamp-2 mt-2 leading-relaxed">
                        {b.excerpt}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                      <span className="font-medium">{formatDate(b.publishedAt || b.createdAt)}</span>
                      <span className="font-extrabold text-primary inline-flex items-center gap-1 group-hover:gap-2 transition-all">
                        Read Article <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </SpotlightCard>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export function BlogDetailPage() {
  const { slug } = useParams();
  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const pageRef = useRef(null);

  useGsapReveal(pageRef, [loading, slug]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get(`/public/blogs/${slug}`);
        if (active) setBlog(data?.data || null);
      } catch {
        if (active) setBlog(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="container-custom py-16 h-96 animate-pulse bg-slate-100 rounded-3xl my-8" />
    );
  }

  if (!blog) {
    return (
      <div className="container-custom py-24 text-center">
        <h1 className="text-2xl font-extrabold text-dark mb-3">Article Not Found</h1>
        <Link to="/blog" className="btn-primary text-sm">
          <span>Back to Blog</span>
        </Link>
      </div>
    );
  }

  return (
    <div ref={pageRef}>
      <SEOHead
        title={blog.seo?.metaTitle || blog.title}
        description={blog.seo?.metaDescription || blog.excerpt}
        ogImage={resolveMediaUrl(blog.seo?.ogImage || blog.featuredImage)}
      />

      <section className="hero-mesh-bg bg-editorial-grid border-b border-slate-200/70 py-12 sm:py-16">
        <div className="container-custom max-w-4xl space-y-4">
          <Link
            to="/blog"
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-primary hover:gap-2 transition-all"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Engineering Blog
          </Link>

          <div>
            <span className="section-eyebrow mb-3">{blog.category || 'Engineering'}</span>
            <SplitHeading
              as="h1"
              immediate={true}
              text={blog.title}
              className="text-3xl sm:text-5xl font-extrabold text-dark leading-tight"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1 font-medium">
            <span className="flex items-center gap-1.5">
              <User className="w-4 h-4 text-primary" /> {blog.author}
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-primary" />{' '}
              {formatDate(blog.publishedAt || blog.createdAt)}
            </span>
          </div>
        </div>
      </section>

      <article className="py-12 sm:py-16">
        <div className="container-custom max-w-4xl space-y-8">
          {blog.featuredImage && (
            <div data-gsap="image-reveal" className="overflow-hidden rounded-3xl shadow-elevated">
              <img
                src={resolveMediaUrl(blog.featuredImage)}
                alt={blog.featuredImageAlt || blog.title}
                className="w-full h-72 sm:h-[26rem] object-cover"
              />
            </div>
          )}

          <SpotlightCard
            data-gsap="fade-up"
            className="p-7 sm:p-11 text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line"
          >
            {blog.content}
          </SpotlightCard>

          {blog.relatedCourses?.length > 0 && (
            <div className="pt-6 space-y-5">
              <h3 className="text-xl sm:text-2xl font-extrabold text-dark">Related Courses</h3>
              <div
                data-gsap="stagger-parent"
                className="grid grid-cols-1 md:grid-cols-2 gap-6"
              >
                {blog.relatedCourses.map((c) => (
                  <CourseCard key={c._id} course={c} />
                ))}
              </div>
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
