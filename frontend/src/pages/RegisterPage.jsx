import React, { useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  GraduationCap,
  User,
  Mail,
  Phone,
  Lock,
  ArrowRight,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { SpotlightCard } from '../components/ui/AnimatedPrimitives';
import { useGsapReveal } from '../utils/gsapAnimations';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

const registerSchema = z
  .object({
    name: z.string().min(2, 'Please enter your full name'),
    email: z.string().email('Please enter a valid email address'),
    phone: z.string().min(8, 'Please enter a valid phone number'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const { settings } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const pageRef = useRef(null);
  const redirectPath = searchParams.get('redirect') || '/dashboard';

  useGsapReveal(pageRef, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values) => {
    try {
      await registerUser({
        name: values.name,
        email: values.email,
        phone: values.phone,
        password: values.password,
      });
      toast.success('Account created! Welcome to EduPro Academy.');
      navigate(redirectPath, { replace: true });
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not create account');
    }
  };

  return (
    <div
      ref={pageRef}
      className="hero-mesh-bg bg-editorial-grid py-12 sm:py-16 min-h-[84vh] flex items-center"
    >
      <SEOHead title="Create Student Account" />

      <div className="container-custom max-w-5xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Desktop Brand Highlights */}
          <div
            data-gsap="fade-up"
            className="hidden lg:block lg:col-span-5 bg-dark-editorial rounded-3xl p-9 text-white shadow-elevated border border-white/10 relative overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -right-16 w-64 h-64 rounded-full bg-primary/35 blur-3xl"
            />
            <div className="relative z-10 space-y-5">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 border border-white/15 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Free Student Account
              </span>
              <h2 className="text-2xl xl:text-3xl font-extrabold leading-tight">
                Start Learning With Production-Grade Bootcamps
              </h2>
              <p className="text-indigo-100/85 text-sm leading-relaxed">
                Create your account in under 30 seconds to unlock instant course enrollments, scholarship coupons, and protected learning modules.
              </p>
              <ul className="space-y-3 pt-2 text-xs text-indigo-100">
                {[
                  'Instant dashboard & email Course Access Codes',
                  'Hands-on project blueprints & downloadable PDFs',
                  'Course-wise scholarship coupons at checkout',
                  'Shareable verified completion certificates',
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Registration Card */}
          <div data-gsap="fade-up" data-gsap-delay="0.1" className="lg:col-span-7">
            <SpotlightCard className="p-7 sm:p-10 max-w-lg mx-auto">
              <div className="text-center mb-6">
                <div className="w-13 h-13 p-3.5 rounded-2xl bg-gradient-to-br from-primary via-accent to-secondary text-white flex items-center justify-center mx-auto mb-3 shadow-md shadow-primary/25 w-fit">
                  <GraduationCap className="w-7 h-7" />
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-dark">
                  Create Your Account
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Join {settings?.websiteName || 'EduPro Academy'} and start mastering in-demand skills
                </p>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <label className="label-premium">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Aarav Sharma"
                      {...register('name')}
                      className="input-premium pl-10"
                    />
                  </div>
                  {errors.name && (
                    <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="label-premium">Email Address</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        placeholder="aarav@example.com"
                        {...register('email')}
                        className="input-premium pl-10"
                      />
                    </div>
                    {errors.email && (
                      <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="label-premium">Phone Number</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        placeholder="+91 98765 43210"
                        {...register('phone')}
                        className="input-premium pl-10"
                      />
                    </div>
                    {errors.phone && (
                      <p className="text-xs text-red-500 mt-1">{errors.phone.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="label-premium">Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        placeholder="••••••"
                        {...register('password')}
                        className="input-premium pl-10"
                      />
                    </div>
                    {errors.password && (
                      <p className="text-xs text-red-500 mt-1">{errors.password.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="label-premium">Confirm Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        placeholder="••••••"
                        {...register('confirmPassword')}
                        className="input-premium pl-10"
                      />
                    </div>
                    {errors.confirmPassword && (
                      <p className="text-xs text-red-500 mt-1">{errors.confirmPassword.message}</p>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary w-full py-3.5 mt-1"
                >
                  <span>{isSubmitting ? 'Creating Account...' : 'Create Student Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <p className="text-center text-xs sm:text-sm text-slate-500 mt-6">
                Already have an account?{' '}
                <Link
                  to={`/login${
                    redirectPath !== '/dashboard'
                      ? `?redirect=${encodeURIComponent(redirectPath)}`
                      : ''
                  }`}
                  className="font-extrabold text-primary hover:underline"
                >
                  Sign In
                </Link>
              </p>
            </SpotlightCard>
          </div>
        </div>
      </div>
    </div>
  );
}
