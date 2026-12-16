import React, { useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  GraduationCap,
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  Award,
  PlayCircle,
  Sparkles,
} from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { SpotlightCard } from '../components/ui/AnimatedPrimitives';
import { useGsapReveal } from '../utils/gsapAnimations';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export default function LoginPage() {
  const { login } = useAuth();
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
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values) => {
    try {
      await login(values.email, values.password);
      toast.success('Signed in successfully!');
      navigate(redirectPath, { replace: true });
    } catch (err) {
      toast.error(err.friendlyMessage || 'Invalid email or password');
    }
  };

  const fillDemoStudent = () => {
    setValue('email', 'student@eduproacademy.com');
    setValue('password', 'Student@123');
  };

  return (
    <div
      ref={pageRef}
      className="hero-mesh-bg bg-editorial-grid py-12 sm:py-16 min-h-[82vh] flex items-center"
    >
      <SEOHead title="Student Sign In" />

      <div className="container-custom max-w-5xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Desktop Brand Showcase Panel */}
          <div
            data-gsap="fade-up"
            className="hidden lg:block lg:col-span-6 bg-dark-editorial rounded-3xl p-10 text-white shadow-elevated border border-white/10 relative overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-accent/25 blur-3xl"
            />
            <div className="relative z-10 space-y-6">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 border border-white/15 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Student Learning Portal
              </span>
              <h2 className="text-3xl font-extrabold leading-tight">
                Resume Your Engineering Mastery Journey
              </h2>
              <p className="text-indigo-100/85 text-sm leading-relaxed">
                Access your HD video curriculum, downloadable project codebases, tax invoices, and unique course access codes from one unified dashboard.
              </p>

              <div className="space-y-3.5 pt-2">
                {[
                  { icon: PlayCircle, text: 'Stream protected HD modules & track lesson progress' },
                  { icon: ShieldCheck, text: 'Manage & redeem unique Course Access Codes' },
                  { icon: Award, text: 'Download resources & earn verified certificates' },
                ].map((f, idx) => {
                  const Icon = f.icon;
                  return (
                    <div
                      key={idx}
                      className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/[0.07] border border-white/10 text-xs font-medium text-indigo-50"
                    >
                      <Icon className="w-4 h-4 text-accent shrink-0" />
                      <span>{f.text}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Login Form Card */}
          <div data-gsap="fade-up" data-gsap-delay="0.1" className="lg:col-span-6">
            <SpotlightCard className="p-7 sm:p-10 max-w-md mx-auto">
              <div className="text-center mb-7">
                <div className="w-13 h-13 p-3.5 rounded-2xl bg-gradient-to-br from-primary via-accent to-secondary text-white flex items-center justify-center mx-auto mb-3.5 shadow-md shadow-primary/25 w-fit">
                  <GraduationCap className="w-7 h-7" />
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-dark">Welcome Back</h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Sign in to {settings?.websiteName || 'EduPro Academy'} to continue learning
                </p>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <label className="label-premium">Email Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      placeholder="you@example.com"
                      {...register('email')}
                      className="input-premium pl-10"
                    />
                  </div>
                  {errors.email && (
                    <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="label-premium mb-0">Password</label>
                    <Link
                      to="/forgot-password"
                      className="text-xs font-bold text-primary hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      placeholder="••••••••"
                      {...register('password')}
                      className="input-premium pl-10"
                    />
                  </div>
                  {errors.password && (
                    <p className="text-xs text-red-500 mt-1">{errors.password.message}</p>
                  )}
                </div>

                <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3.5">
                  <span>{isSubmitting ? 'Signing In...' : 'Sign In to Dashboard'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Quick Demo Student Fill Helper */}
              <div className="mt-5 p-3.5 rounded-2xl bg-primary/5 border border-primary/15 flex items-center justify-between text-xs">
                <span className="text-slate-600 font-medium">Testing the platform?</span>
                <button
                  type="button"
                  onClick={fillDemoStudent}
                  className="font-extrabold text-primary hover:underline"
                >
                  Use Demo Student →
                </button>
              </div>

              <p className="text-center text-xs sm:text-sm text-slate-500 mt-6">
                New to {settings?.websiteName || 'EduPro'}?{' '}
                <Link
                  to={`/register${
                    redirectPath !== '/dashboard'
                      ? `?redirect=${encodeURIComponent(redirectPath)}`
                      : ''
                  }`}
                  className="font-extrabold text-primary hover:underline"
                >
                  Create an account
                </Link>
              </p>
            </SpotlightCard>
          </div>
        </div>
      </div>
    </div>
  );
}
