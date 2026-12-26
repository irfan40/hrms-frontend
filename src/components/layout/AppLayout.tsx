import React, { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import Sidebar from './Sidebar';
import ErrorBoundary from '../common/ErrorBoundary';
import Header from './Header';
import adminService from '../../services/adminService';
import { ToastProvider } from '../../context/ToastContext';
import type { Session } from '../../services/apiClient';

// Shown only on payroll pages, so it loads with them rather than with every page.
const PayrollAIFloat = lazy(() => import('../../modules/payroll/PayrollAIFloat'));

const LETGETIN_APP_URL = (import.meta.env.VITE_LETGETIN_APP_URL || '').replace(/\/$/, '');

interface AppLayoutProps {
  isAuthenticated: boolean;
  session: Session | null;
  onLogout: () => void;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ isAuthenticated, session, onLogout }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    // Branding is an authenticated endpoint: load it only once signed in.
    if (!isAuthenticated) return;
    adminService.getBranding().then((b) => adminService.applyBrandingToDOM(b));
  }, [isAuthenticated]);

  // Close the mobile drawer on navigation
  useEffect(() => {
    setIsMobileOpen(false);
  }, [location.pathname]);

  // LetGetIn trial details come from the server-verified sign-in, not from anything the browser stored.
  const trial = useMemo(() => {
    const lg = session?.letgetin;
    if (!lg || lg.status !== 'trial_active' || !lg.trialExpiresAt) return null;
    const diffMs = new Date(lg.trialExpiresAt).getTime() - Date.now();
    if (!(diffMs > 0)) return null;
    return {
      orgName: lg.orgName,
      daysLeft: Math.ceil(diffMs / 86_400_000),
      hoursLeft: Math.ceil(diffMs / 3_600_000),
    };
  }, [session]);

  const closeMobileSidebar = useCallback(() => {
    setIsMobileOpen(false);
  }, []);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <ToastProvider>
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <Header 
          sidebarOpen={sidebarOpen} 
          setSidebarOpen={setSidebarOpen}
          onToggleMobile={() => setIsMobileOpen(prev => !prev)}
          onLogout={onLogout} 
        />
        <Sidebar isOpen={sidebarOpen} isMobileOpen={isMobileOpen} onClose={closeMobileSidebar} onLogout={onLogout} />
        <main className={`pt-16 ${sidebarOpen ? 'md:pl-64' : 'md:pl-16'}`}>
          {trial && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2 text-[13px] text-slate-600 md:px-6">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#006666]" aria-hidden="true" />
                <span className="font-medium text-slate-900">LetGetIn trial</span>
                <span className="font-mono text-xs">
                  {trial.daysLeft && trial.daysLeft > 1 ? `${trial.daysLeft} days left` : `${trial.hoursLeft || 1} hours left`}
                </span>
                {trial.orgName && <span className="hidden text-slate-500 sm:inline">· {trial.orgName}</span>}
              </p>
              {LETGETIN_APP_URL && (
                <a
                  href={`${LETGETIN_APP_URL}/recruiter/huremaso`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#006666] hover:text-[#004848] hover:underline"
                >
                  Manage subscription <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}

          <div className="mx-auto max-w-[1440px] p-4 md:p-8">
            <ErrorBoundary resetKey={location.pathname}>
              <Outlet />
            </ErrorBoundary>
          </div>
        </main>
        {/* Payroll AI Floating Assistant — visible on all payroll pages */}
        {location.pathname.startsWith('/payroll') && (
          <Suspense fallback={null}>
            <PayrollAIFloat />
          </Suspense>
        )}
      </div>
    </ToastProvider>
  );
};
export default AppLayout;
