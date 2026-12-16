import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Navigate, Link, useLocation, useNavigate } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import ProtectedRoute from './ProtectedRoute';
import { useTheme } from '../context/ThemeContext';

// Lazy-loaded Route Pages for Code Splitting & Performance
const HomePage = lazy(() => import('../pages/HomePage'));
const CoursesPage = lazy(() => import('../pages/CoursesPage'));
const CourseDetailPage = lazy(() => import('../pages/CourseDetailPage'));
const CategoriesPage = lazy(() => import('../pages/CategoriesPage'));
const OffersPage = lazy(() => import('../pages/OffersPage'));
const CartPage = lazy(() => import('../pages/CartPage'));
const CheckoutPage = lazy(() => import('../pages/CheckoutPage'));
const PaymentSuccessPage = lazy(() => import('../pages/PaymentSuccessPage'));
const PaymentFailedPage = lazy(() => import('../pages/PaymentFailedPage'));
const LoginPage = lazy(() => import('../pages/LoginPage'));
const RegisterPage = lazy(() => import('../pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('../pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('../pages/ResetPasswordPage'));
const EnquiryPage = lazy(() => import('../pages/EnquiryPage'));
const StaticCmsPage = lazy(() => import('../pages/StaticCmsPage'));
const ContactPage = lazy(() => import('../pages/ContactPage'));
const FaqPage = lazy(() => import('../pages/FaqPage'));
const BlogsListPage = lazy(() =>
  import('../pages/BlogsPage').then((m) => ({ default: m.BlogsListPage }))
);
const BlogDetailPage = lazy(() =>
  import('../pages/BlogsPage').then((m) => ({ default: m.BlogDetailPage }))
);

// Protected Student Portal Pages
const StudentDashboardPage = lazy(() => import('../pages/StudentDashboardPage'));
const StudentCoursesPage = lazy(() => import('../pages/StudentCoursesPage'));
const AccessCodesPage = lazy(() => import('../pages/AccessCodesPage'));
const LearningProgressPage = lazy(() => import('../pages/LearningProgressPage'));
const MyOrdersPage = lazy(() => import('../pages/MyOrdersPage'));
const MyProfilePage = lazy(() => import('../pages/MyProfilePage'));
const CourseLearningPage = lazy(() => import('../pages/CourseLearningPage'));

function PageLoader() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <div className="w-9 h-9 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function AdminPortalRedirect() {
  const adminUrl = import.meta.env.VITE_ADMIN_PORTAL_URL || 'http://localhost:5174/admin';
  React.useEffect(() => {
    window.location.href = adminUrl;
  }, [adminUrl]);
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
      <p className="text-sm font-semibold text-slate-600 mb-3">
        Redirecting to EduPro Admin Control Panel...
      </p>
      <a href={adminUrl} className="btn-primary text-xs">
        Open Admin Panel ({adminUrl})
      </a>
    </div>
  );
}

function SeoRedirectHandler() {
  const location = useLocation();
  const navigate = useNavigate();
  const { seoConfig } = useTheme();

  useEffect(() => {
    const redirects = Array.isArray(seoConfig?.redirects) ? seoConfig.redirects : [];
    if (!redirects.length) return;
    const match = redirects.find(
      (r) => r.isActive !== false && r.fromPath && r.fromPath === location.pathname && r.toPath
    );
    if (match && match.toPath !== location.pathname) {
      if (match.toPath.startsWith('http')) {
        window.location.replace(match.toPath);
      } else {
        navigate(match.toPath, { replace: true });
      }
    }
  }, [location.pathname, seoConfig, navigate]);

  return null;
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <SeoRedirectHandler />
      <Routes>
        {/* Public & E-Commerce Pages */}
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/courses" element={<CoursesPage isShopMode={false} />} />
          <Route path="/shop" element={<CoursesPage isShopMode={true} />} />
          <Route path="/course/:slug" element={<CourseDetailPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/offers" element={<OffersPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/payment-success" element={<PaymentSuccessPage />} />
          <Route path="/payment-failed" element={<PaymentFailedPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
          <Route path="/enquiry" element={<EnquiryPage />} />
          <Route path="/about" element={<StaticCmsPage pageSlug="about" />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/blog" element={<BlogsListPage />} />
          <Route path="/blog/:slug" element={<BlogDetailPage />} />
          <Route path="/page/:slug" element={<StaticCmsPage />} />
          <Route path="/privacy-policy" element={<StaticCmsPage pageSlug="privacy-policy" />} />
          <Route
            path="/terms-and-conditions"
            element={<StaticCmsPage pageSlug="terms-and-conditions" />}
          />
          <Route path="/refund-policy" element={<StaticCmsPage pageSlug="refund-policy" />} />
          <Route path="/admin/*" element={<AdminPortalRedirect />} />
          <Route
            path="*"
            element={
              <div className="container-custom py-24 text-center">
                <h1 className="text-4xl font-extrabold text-dark mb-2">404 — Page Not Found</h1>
                <p className="text-slate-500 text-sm mb-6">
                  The page you requested does not exist.
                </p>
                <Link to="/" className="btn-primary text-sm">
                  Back to Home
                </Link>
              </div>
            }
          />
        </Route>

        {/* Protected Student Dashboard Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<StudentDashboardPage />} />
          <Route path="my-courses" element={<StudentCoursesPage filterMode="all" />} />
          <Route path="active-courses" element={<StudentCoursesPage filterMode="active" />} />
          <Route path="expired-courses" element={<StudentCoursesPage filterMode="expired" />} />
          <Route path="expiry-info" element={<StudentCoursesPage filterMode="expiry-info" />} />
          <Route path="access-codes" element={<AccessCodesPage focusRedeem={false} />} />
          <Route path="redeem" element={<AccessCodesPage focusRedeem={true} />} />
          <Route path="progress" element={<LearningProgressPage />} />
          <Route path="orders" element={<MyOrdersPage />} />
          <Route path="profile" element={<MyProfilePage />} />
        </Route>

        {/* Protected Course Learning & Video Player Routes */}
        <Route
          path="/learn/:slug"
          element={
            <ProtectedRoute>
              <CourseLearningPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/learn/:slug/lesson/:lessonId"
          element={
            <ProtectedRoute>
              <CourseLearningPage />
            </ProtectedRoute>
          }
        />
        <Route path="/student" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}
