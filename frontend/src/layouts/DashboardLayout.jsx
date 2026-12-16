import React, { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  CheckCircle2,
  Clock,
  KeyRound,
  Sparkles,
  BarChart3,
  Receipt,
  User,
  LogOut,
  Menu,
  X,
  ArrowLeft,
} from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useAuth } from '../context/AuthContext';
import { resolveMediaUrl } from '../utils/formatters';

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/dashboard/my-courses', label: 'My Courses', icon: BookOpen },
    { to: '/dashboard/active-courses', label: 'Active Courses', icon: CheckCircle2 },
    { to: '/dashboard/expired-courses', label: 'Expired Courses', icon: Clock },
    { to: '/dashboard/access-codes', label: 'Access Codes', icon: KeyRound },
    { to: '/dashboard/redeem', label: 'Redeem Access Code', icon: Sparkles },
    { to: '/dashboard/expiry-info', label: 'Expiry Information', icon: Clock },
    { to: '/dashboard/progress', label: 'Learning Progress', icon: BarChart3 },
    { to: '/dashboard/orders', label: 'My Orders', icon: Receipt },
    { to: '/dashboard/profile', label: 'My Profile', icon: User },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-surface text-dark">
      <Header />

      {/* Welcome Header Banner */}
      <div className="bg-dark-editorial relative overflow-hidden text-white py-8 sm:py-10 border-b border-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-10 w-80 h-80 rounded-full bg-accent/20 blur-3xl"
        />
        <div className="container-custom relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {user?.avatar ? (
              <img
                src={resolveMediaUrl(user.avatar)}
                alt={user.name}
                className="w-15 h-15 rounded-2xl object-cover border-2 border-white/30 shadow-md"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-accent border border-white/25 text-white font-extrabold text-xl flex items-center justify-center uppercase shadow-md">
                {user?.name?.charAt(0) || 'S'}
              </div>
            )}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-indigo-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Your Learning Dashboard
              </p>
              <h1 className="text-xl sm:text-3xl font-extrabold leading-tight tracking-tight mt-0.5">
                Welcome back, {user?.name || 'Learner'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSidebarOpen((p) => !p)}
              className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/15 border border-white/20 text-xs font-semibold backdrop-blur-md"
            >
              {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              Menu
            </button>
            <Link
              to="/courses"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/12 border border-white/15 hover:bg-white/20 text-xs font-semibold transition-all backdrop-blur-md"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Browse Courses
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-primary text-xs font-bold hover:bg-indigo-50 hover:-translate-y-0.5 transition-all shadow-sm"
            >
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          </div>
        </div>
      </div>

      {/* Dashboard Body */}
      <div className="container-custom py-8 sm:py-10 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Sidebar Navigation */}
          <aside
            className={`lg:col-span-3 card-premium p-3.5 lg:sticky lg:top-24 ${
              sidebarOpen ? 'block' : 'hidden lg:block'
            }`}
          >
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all duration-200 ${
                        isActive
                          ? 'bg-gradient-to-r from-primary to-secondary text-white font-semibold shadow-sm'
                          : 'text-slate-600 hover:bg-primary/5 hover:text-primary hover:translate-x-0.5'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </aside>

          {/* Main Outlet */}
          <div className="lg:col-span-9 min-w-0">
            <Outlet />
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
