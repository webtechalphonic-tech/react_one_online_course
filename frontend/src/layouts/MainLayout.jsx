import React, { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import PremiumMarquee from '../components/ui/PremiumMarquee';

export default function MainLayout() {
  const { pathname } = useLocation();
  const isHome = pathname === '/';

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-surface text-dark">
      <Header />
      {!isHome && <PremiumMarquee placement="global_top" compact />}
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
