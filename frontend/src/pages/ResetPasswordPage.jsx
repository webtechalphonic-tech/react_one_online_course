import React, { useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Lock, CheckCircle2 } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { SpotlightCard } from '../components/ui/AnimatedPrimitives';
import { useGsapReveal } from '../utils/gsapAnimations';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const pageRef = useRef(null);

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useGsapReveal(pageRef, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (password !== confirm) {
      toast.error('Passwords do not match');
      return;
    }
    setSubmitting(true);
    try {
      await api.post(`/auth/reset-password/${token}`, { password });
      toast.success('Password updated! You can now sign in with your new password.');
      navigate('/login');
    } catch (err) {
      toast.error(err.friendlyMessage || 'Reset link is invalid or expired');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      ref={pageRef}
      className="py-16 hero-mesh-bg bg-editorial-grid min-h-[78vh] flex items-center"
    >
      <SEOHead title="Set New Password" />

      <div className="container-custom max-w-md">
        <SpotlightCard data-gsap="fade-up" className="p-7 sm:p-10">
          <div className="text-center mb-6">
            <div className="w-13 h-13 p-3.5 rounded-2xl bg-gradient-to-br from-primary to-accent text-white flex items-center justify-center mx-auto mb-3.5 shadow-md shadow-primary/20 w-fit">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-extrabold text-dark">Set New Password</h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Choose a strong password for your EduPro student account.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label-premium">New Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="input-premium"
              />
            </div>
            <div>
              <label className="label-premium">Confirm New Password</label>
              <input
                type="password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Re-enter password"
                className="input-premium"
              />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>{submitting ? 'Updating Password...' : 'Update Password'}</span>
            </button>
          </form>

          <div className="text-center mt-5">
            <Link to="/login" className="text-xs font-bold text-primary hover:underline">
              Back to Login
            </Link>
          </div>
        </SpotlightCard>
      </div>
    </div>
  );
}
