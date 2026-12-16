import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2, KeyRound } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { SpotlightCard } from '../components/ui/AnimatedPrimitives';
import { useGsapReveal } from '../utils/gsapAnimations';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function ForgotPasswordPage() {
  const toast = useToast();
  const pageRef = useRef(null);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resetInfo, setResetInfo] = useState(null);

  useGsapReveal(pageRef, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: email.trim() });
      setResetInfo(data?.data || { sent: true });
      toast.success('Password reset instructions dispatched!');
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not process reset request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      ref={pageRef}
      className="py-16 hero-mesh-bg bg-editorial-grid min-h-[78vh] flex items-center"
    >
      <SEOHead title="Forgot Password" />

      <div className="container-custom max-w-md">
        <SpotlightCard data-gsap="fade-up" className="p-7 sm:p-10">
          {resetInfo ? (
            <div className="text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h1 className="text-2xl font-extrabold text-dark">Check Your Email</h1>
              <p className="text-sm text-slate-500 leading-relaxed">
                If an account exists for <span className="font-bold text-dark">{email}</span>, we have sent password reset instructions.
              </p>
              {resetInfo.devResetToken && (
                <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 text-left text-xs space-y-2.5">
                  <p className="font-bold text-primary">Development Mode Direct Reset Link:</p>
                  <Link
                    to={`/reset-password/${resetInfo.devResetToken}`}
                    className="btn-primary w-full py-2.5 text-xs"
                  >
                    <span>Open Reset Password Form</span>
                  </Link>
                </div>
              )}
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline pt-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
              </Link>
            </div>
          ) : (
            <>
              <div className="text-center mb-6">
                <div className="w-13 h-13 p-3.5 rounded-2xl bg-gradient-to-br from-primary to-accent text-white flex items-center justify-center mx-auto mb-3.5 shadow-md shadow-primary/20 w-fit">
                  <KeyRound className="w-6 h-6" />
                </div>
                <h1 className="text-2xl font-extrabold text-dark">Forgot Password?</h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Enter your registered email address and we'll send you a secure reset link.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="label-premium">Email Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="input-premium pl-10"
                    />
                  </div>
                </div>
                <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
                  <span>{submitting ? 'Sending Reset Link...' : 'Send Password Reset Link'}</span>
                </button>
              </form>

              <div className="text-center mt-6">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-primary transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Return to Sign In
                </Link>
              </div>
            </>
          )}
        </SpotlightCard>
      </div>
    </div>
  );
}
