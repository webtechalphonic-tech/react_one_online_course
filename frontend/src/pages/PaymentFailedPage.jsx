import React, { useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { XCircle, RefreshCw, MessageSquare } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { SpotlightCard } from '../components/ui/AnimatedPrimitives';
import { useGsapReveal } from '../utils/gsapAnimations';

export default function PaymentFailedPage() {
  const location = useLocation();
  const pageRef = useRef(null);
  const reason =
    location.state?.reason ||
    'The payment transaction could not be completed or was interrupted before verification.';

  useGsapReveal(pageRef, []);

  return (
    <div ref={pageRef} className="hero-mesh-bg bg-editorial-grid min-h-[78vh] flex items-center">
      <SEOHead title="Payment Unsuccessful" />

      <section className="py-16 sm:py-24 w-full">
        <div className="container-custom max-w-lg">
          <SpotlightCard data-gsap="fade-up" className="p-8 sm:p-10 text-center">
            <div className="w-16 h-16 rounded-2xl bg-red-500/12 text-red-600 flex items-center justify-center mx-auto mb-5">
              <XCircle className="w-9 h-9" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-dark mb-2">
              Payment Could Not Be Completed
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed mb-5">{reason}</p>
            <p className="text-xs text-slate-400 mb-7 leading-relaxed">
              Don't worry—your cart and applied coupon are saved. If any amount was debited, Razorpay automatically reverses uncaptured charges within 3–5 business days.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/checkout" className="btn-primary">
                <RefreshCw className="w-4 h-4" />
                <span>Retry Checkout</span>
              </Link>
              <Link to="/contact" className="btn-outline">
                <MessageSquare className="w-4 h-4" />
                <span>Contact Support</span>
              </Link>
            </div>
          </SpotlightCard>
        </div>
      </section>
    </div>
  );
}
