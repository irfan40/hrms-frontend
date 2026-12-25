import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Bot,
  Users,
  UserPlus,
  UserCheck,
  UserMinus,
  Wallet,
  Calendar,
  CalendarDays,
  User,
  BarChart3,
  Bell,
  Mail,
  Link as LinkIcon,
  Settings,
  Clock,
  Wrench,
  HelpCircle,
  Heart,
  FileText,
  NotebookPen,
  CheckSquare,
  Search,
  ChevronRight,
  Briefcase,
  LogOut,
  ChevronsUpDown,
  Smartphone,
  X,
  type LucideIcon,
} from 'lucide-react';
import HuremasoLogo from '../common/HuremasoLogo';
import UserAvatar from '../common/UserAvatar';
import { useSessionUser } from '../../hooks/useSessionUser';

interface SidebarProps {
  isOpen: boolean;
  onToggle?: () => void;
  onClose?: () => void;
  isMobileOpen: boolean;
  onLogout?: () => void;
}

type Loc = { pathname: string; search: string };

interface NavItem {
  name: string;
  path: string;
  isActive?: (l: Loc) => boolean;
}

interface NavEntry {
  key: string;
  label: string;
  icon: LucideIcon;
  /** A single link; groups have `items` instead. */
  path?: string;
  items?: NavItem[];
  /** Path prefixes that belong to this group even when no item matches exactly. */
  prefixes?: string[];
}

const tab = (t: string, alsoDefault = false) => (l: Loc) =>
  l.pathname === '/recruitment' && (l.search === `?tab=${t}` || (alsoDefault && l.search === ''));

const NAV: NavEntry[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  {
    key: 'ai', label: 'HUREMASO+AI', icon: Bot, prefixes: ['/ai'],
    items: [
      { name: 'Predictive workforce analytics', path: '/ai/predictive-analytics' },
      { name: 'Performance and skills', path: '/ai/autonomous-performance' },
      { name: 'Employee experience', path: '/ai/employee-experience' },
      { name: 'Compliance', path: '/ai/automated-compliance' },
    ],
  },
  { key: 'calendar', label: 'Calendar', icon: CalendarDays, path: '/callender' },
  { key: 'notes', label: 'Notes', icon: NotebookPen, path: '/notes' },
  {
    key: 'tasks', label: 'Tasks', icon: CheckSquare, prefixes: ['/tasks'],
    items: [
      { name: 'Task board', path: '/tasks/kanban' },
      { name: 'To-do list', path: '/tasks/todo' },
    ],
  },
  {
    key: 'employee', label: 'Employees', icon: Users,
    prefixes: ['/employees', '/performance', '/self-service/hr-letters', '/self-service/mass-messages', '/self-service/leave', '/time/finance-request', '/admin/nationalities', '/time/project-info'],
    items: [
      { name: 'Employee list', path: '/employees/list' },
      { name: 'Nationalities', path: '/admin/nationalities' },
      { name: 'Departments', path: '/employees/department' },
      { name: 'Locations', path: '/employees/location' },
      { name: 'Projects', path: '/time/project-info' },
      { name: 'Jobs', path: '/admin/job' },
      { name: 'Legal', path: '/employees/legal' },
      { name: 'Employee documents', path: '/employees/documents' },
      { name: 'HR letters', path: '/self-service/hr-letters' },
      { name: 'Mass message', path: '/self-service/mass-messages' },
      { name: 'Leave management', path: '/self-service/leave' },
      { name: 'Employee requests', path: '/time/finance-request' },
      { name: 'Reports and analytics', path: '/employees/report' },
      { name: 'Configuration', path: '/employees/config' },
      { name: 'Performance', path: '/performance' },
    ],
  },
  {
    key: 'recruitment', label: 'Recruitment', icon: UserPlus,
    items: [
      { name: 'Resumes', path: '/recruitment?tab=resume', isActive: (l) => tab('resume', true)(l) || l.pathname === '/recruitment/resume' },
      { name: 'CV parser', path: '/recruitment?tab=cv-parser', isActive: tab('cv-parser') },
      { name: 'Post a job', path: '/recruitment?tab=post-job', isActive: tab('post-job') },
      { name: 'Track applicants', path: '/recruitment?tab=track', isActive: tab('track') },
      { name: 'Talent pool', path: '/recruitment?tab=talent-pool', isActive: tab('talent-pool') },
      { name: 'Feedback and interviews', path: '/recruitment?tab=feedback', isActive: tab('feedback') },
      { name: 'Candidates', path: '/recruitment?tab=candidates', isActive: tab('candidates') },
      { name: 'Vacancy', path: '/recruitment?tab=vacancy', isActive: tab('vacancy') },
    ],
  },
  {
    key: 'pipeline', label: 'Recruitment pipeline', icon: Briefcase,
    items: [
      { name: 'Vacancies', path: '/recruitment?tab=vacancies', isActive: tab('vacancies') },
      { name: 'Talent pool', path: '/recruitment?tab=pipeline-talent-pool', isActive: tab('pipeline-talent-pool') },
      { name: 'Create job', path: '/recruitment?tab=create-job', isActive: tab('create-job') },
      { name: 'Post on LetGetIn', path: '/recruitment?tab=post-letgetin', isActive: tab('post-letgetin') },
    ],
  },
  {
    key: 'onboarding', label: 'Onboarding', icon: UserCheck, prefixes: ['/onboarding'],
    items: [
      { name: 'Final list', path: '/onboarding/final-list' },
      { name: 'Background verification', path: '/onboarding/background-verification' },
      { name: 'Assessments', path: '/onboarding/assessments' },
      { name: 'Offers', path: '/onboarding/offers' },
      { name: 'Documents', path: '/onboarding/documents' },
      { name: 'Provisions', path: '/onboarding/provisions' },
      { name: 'Buddy and manager', path: '/onboarding/buddy-manager' },
      { name: 'Training', path: '/onboarding/training' },
      { name: 'Visa and immigration', path: '/onboarding/visa-immigration' },
      { name: 'Insurance', path: '/onboarding/insurance' },
      { name: 'Other', path: '/onboarding/miscellaneous' },
      { name: 'Reports', path: '/onboarding/reports' },
    ],
  },
  {
    key: 'offboarding', label: 'Offboarding', icon: UserMinus, prefixes: ['/offboarding'],
    items: [
      { name: 'Documents', path: '/offboarding/document' },
      { name: 'Performance', path: '/offboarding/performance' },
      { name: 'Settlement', path: '/offboarding/settlement' },
      { name: 'Legal', path: '/offboarding/legal' },
      { name: 'Assets', path: '/offboarding/assets' },
      { name: 'Travel', path: '/offboarding/travel' },
      { name: 'Report', path: '/offboarding/report' },
    ],
  },
  {
    key: 'payroll', label: 'Payroll', icon: Wallet, prefixes: ['/payroll'],
    items: [
      { name: 'Payroll assistant', path: '/huremaso-ai' },
      { name: 'Payroll in one tap', path: '/payroll/one-tap' },
      { name: 'Finance requests', path: '/payroll/finance-requests' },
      { name: 'Benefit advances', path: '/payroll/benefit-advance' },
      { name: 'Employee benefits', path: '/payroll/employee-benefits' },
      { name: 'Performance benefits', path: '/payroll/performance-benefits' },
      { name: 'Other benefits', path: '/payroll/other-benefits' },
      { name: 'Salary disbursement', path: '/payroll/salary-disbursement' },
      { name: 'Payment application', path: '/payroll/payment-application' },
    ],
  },
  {
    key: 'appraisal', label: 'Performance appraisal', icon: BarChart3, prefixes: ['/performance-appraisal'],
    items: [
      { name: 'Lists and reports', path: '/performance-appraisal/reports-ai' },
      { name: 'Attendance and time', path: '/performance-appraisal/attendance-time' },
      { name: 'Smart work', path: '/performance-appraisal/smart-work' },
      { name: 'Psychometric assessments', path: '/performance-appraisal/psychometric' },
      { name: 'E-SOPs', path: '/performance-appraisal/e-sops' },
      { name: 'Performance review', path: '/performance-appraisal/review' },
      { name: 'References', path: '/performance-appraisal/references' },
      { name: 'Special strategy program', path: '/performance-appraisal/strategy' },
      { name: 'Reports and analytics', path: '/performance-appraisal/analytics-ai' },
    ],
  },
  {
    key: 'letters', label: 'HR letters and memos', icon: FileText, prefixes: ['/hr-letters-memos'],
    items: [{ name: 'Memo', path: '/hr-letters-memos/memo' }],
  },
  {
    key: 'events', label: 'Events', icon: Calendar, prefixes: ['/events'],
    items: [
      { name: 'All events', path: '/events/all' },
      { name: 'Support events', path: '/events/support' },
      { name: 'Newsletter', path: '/events/newsletter' },
      { name: 'Add or manage events', path: '/events/add' },
      { name: 'Events calendar', path: '/events/calendar' },
      { name: 'Budget', path: '/events/budget' },
    ],
  },
  {
    key: 'employeeApp', label: 'Employee app', icon: Smartphone, prefixes: ['/employee-app', '/self-service', '/my-info'],
    items: [
      { name: 'Overview', path: '/employee-app/overview' },
      { name: 'Users and profiles', path: '/employee-app/users' },
      { name: 'Access and activation', path: '/employee-app/access' },
      { name: 'Permissions and roles', path: '/employee-app/permissions' },
      { name: 'Notifications and broadcasts', path: '/employee-app/notifications' },
      { name: 'Employee requests', path: '/employee-app/requests' },
      { name: 'Activity and audit log', path: '/employee-app/activity' },
      { name: 'Settings', path: '/employee-app/settings' },
      { name: 'Employee self service', path: '/self-service' },
    ],
  },
  {
    key: 'wellness', label: 'Wellness and development', icon: Heart, prefixes: ['/wellness'],
    items: [
      { name: 'Financial incentives', path: '/wellness/financial-incentives' },
      { name: 'Employee development', path: '/wellness/employee-development' },
      { name: 'Health and wellness', path: '/wellness/health-wellness' },
      { name: 'Work-life balance', path: '/wellness/workplace-life-balance' },
    ],
  },
  { key: 'documents', label: 'Reporting and analytics', icon: BarChart3, path: '/documents' },
  {
    key: 'notifications', label: 'Notifications', icon: Bell, prefixes: ['/notifications'],
    items: [
      { name: 'Email', path: '/notifications/email' },
      { name: 'SMS', path: '/notifications/sms' },
      { name: 'WhatsApp', path: '/notifications/whatsapp' },
      { name: 'Employee app', path: '/notifications/employee-app' },
      { name: 'HUREMASO', path: '/notifications/huremaso' },
    ],
  },
  { key: 'misc', label: 'Miscellaneous requests', icon: Mail, path: '/miscellaneous-request' },
  {
    key: 'association', label: 'In-house associations', icon: LinkIcon, prefixes: ['/association'],
    items: [
      { name: 'New association request', path: '/association/new' },
      { name: 'Existing associations', path: '/association/existing' },
    ],
  },
  {
    key: 'admin', label: 'Admin', icon: Settings, prefixes: ['/admin/user-management', '/admin/qualification', '/admin/branding', '/admin/configuration', '/admin/organization'],
    items: [
      { name: 'User management', path: '/admin/user-management' },
      { name: 'Jobs', path: '/admin/job' },
      { name: 'Organization', path: '/admin/organization' },
      { name: 'Qualifications', path: '/admin/qualification' },
      { name: 'Nationalities', path: '/admin/nationalities' },
      { name: 'Corporate branding', path: '/admin/branding' },
      { name: 'Configuration', path: '/admin/configuration' },
    ],
  },
  {
    key: 'time', label: 'Time and attendance', icon: Clock, prefixes: ['/time/timesheets', '/time/attendance', '/time/report'],
    items: [
      { name: 'Timesheets', path: '/time/timesheets' },
      { name: 'Attendance', path: '/time/attendance' },
      { name: 'Report', path: '/time/report' },
      { name: 'Project info', path: '/time/project-info' },
      { name: 'Payroll', path: '/time/payroll' },
      { name: 'Overtime', path: '/time/overtime' },
      { name: 'Replacement', path: '/time/replacement' },
      { name: 'Leave salary', path: '/time/leave-salary' },
    ],
  },
  {
    key: 'maintenance', label: 'Maintenance', icon: Wrench, prefixes: ['/maintenance'],
    items: [
      { name: 'Active support tickets', path: '/maintenance/tickets' },
      { name: 'HUREMASO', path: '/maintenance/huremaso' },
    ],
  },
  {
    key: 'support', label: 'Support', icon: HelpCircle, prefixes: ['/support'],
    items: [
      { name: 'Support', path: '/support/general' },
      { name: 'Maintenance', path: '/support/maintenance' },
      { name: 'Help', path: '/support/help' },
      { name: 'Tickets', path: '/support/tickets' },
      { name: 'Contact', path: '/support/contact' },
    ],
  },
];

const itemActive = (it: NavItem, l: Loc) =>
  it.isActive ? it.isActive(l) : l.pathname + l.search === it.path || l.pathname === it.path;

const groupHasSelection = (g: NavEntry, l: Loc) =>
  (g.items || []).some((it) => itemActive(it, l)) || (g.prefixes || []).some((p) => l.pathname.startsWith(p));

const ROW = 'flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors select-none';
const ICON = 'h-[18px] w-[18px] shrink-0';

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose, isMobileOpen, onLogout }) => {
  const currentUser = useSessionUser();
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => {
    const open: Record<string, boolean> = {};
    NAV.forEach((g) => { if (g.items && groupHasSelection(g, location)) open[g.key] = true; });
    return open;
  });

  // Keep the group that holds the current page open as the user navigates.
  useEffect(() => {
    const g = NAV.find((x) => x.items && groupHasSelection(x, location));
    if (g) setExpanded((prev) => (prev[g.key] ? prev : { ...prev, [g.key]: true }));
  }, [location]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setShowProfileMenu(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    const out: { name: string; path: string; group?: string; icon: LucideIcon }[] = [];
    NAV.forEach((g) => {
      if (g.path && g.label.toLowerCase().includes(q)) out.push({ name: g.label, path: g.path, icon: g.icon });
      (g.items || []).forEach((it) => {
        if (it.name.toLowerCase().includes(q) || g.label.toLowerCase().includes(q)) out.push({ name: it.name, path: it.path, group: g.label, icon: g.icon });
      });
    });
    return out;
  }, [query]);

  const displayName = currentUser?.name || currentUser?.username || 'Signed in';

  return (
    <>
      {isMobileOpen && (
        <div className="fixed inset-0 z-20 bg-black/30 md:hidden" onClick={onClose} aria-hidden="true" />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex h-full w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-300 ${
          isMobileOpen ? 'translate-x-0 shadow-lg' : '-translate-x-full'
        } md:translate-x-0 ${isOpen ? 'md:w-64' : 'md:w-16'}`}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('a') && onClose) onClose();
        }}
      >
        {/* Brand row, aligned with the 64px header */}
        <div className={`flex h-16 shrink-0 items-center border-b border-slate-200 ${isOpen ? 'px-5' : 'justify-center px-0'}`}>
          {isOpen ? (
            <HuremasoLogo size="md" className="!justify-start" />
          ) : (
            <span className="text-lg font-medium text-[#006666]" aria-label="HUREMASO">H</span>
          )}
        </div>

        {isOpen && (
          <div className="px-3 pt-3">
            <label className="relative block">
              <span className="sr-only">Search menu</span>
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setQuery('');
                  if (e.key === 'Enter' && results?.[0]) { navigate(results[0].path); setQuery(''); }
                }}
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-8 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-[#006666] focus:bg-white"
              />
              {query && (
                <button type="button" onClick={() => setQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700" aria-label="Clear search">
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </label>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto px-3 py-3" aria-label="Main">
          {results ? (
            results.length === 0 ? (
              <p className="px-2.5 py-2 text-sm text-slate-500">No matches</p>
            ) : (
              <ul className="space-y-0.5">
                {results.map((r) => (
                  <li key={r.path + r.name}>
                    <NavLink
                      to={r.path}
                      onClick={() => setQuery('')}
                      className={`${ROW} text-slate-700 hover:bg-slate-100 hover:text-slate-900`}
                    >
                      <r.icon className={`${ICON} text-slate-400`} strokeWidth={1.5} />
                      <span className="min-w-0 flex-1 truncate">{r.name}</span>
                      {r.group && <span className="max-w-[40%] truncate text-xs text-slate-400">{r.group}</span>}
                    </NavLink>
                  </li>
                ))}
              </ul>
            )
          ) : (
            <ul className="space-y-0.5">
              {NAV.map((g) => {
                const Icon = g.icon;
                if (g.path) {
                  return (
                    <li key={g.key}>
                      <NavLink
                        to={g.path}
                        title={!isOpen ? g.label : undefined}
                        className={({ isActive }) =>
                          `${ROW} ${!isOpen ? 'justify-center px-0' : ''} ${
                            isActive ? 'bg-teal-50 font-medium text-[#004848]' : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <Icon className={`${ICON} ${isActive ? 'text-[#006666]' : 'text-slate-400'}`} strokeWidth={1.5} />
                            {isOpen && <span className="truncate">{g.label}</span>}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                }
                const selected = groupHasSelection(g, location);
                const open = !!expanded[g.key];
                return (
                  <li key={g.key}>
                    <button
                      type="button"
                      onClick={() => setExpanded((p) => ({ ...p, [g.key]: !p[g.key] }))}
                      title={!isOpen ? g.label : undefined}
                      aria-expanded={open}
                      className={`${ROW} w-full ${!isOpen ? 'justify-center px-0' : ''} ${
                        selected ? 'font-medium text-slate-900' : 'text-slate-700'
                      } hover:bg-slate-100 hover:text-slate-900`}
                    >
                      <Icon className={`${ICON} ${selected ? 'text-[#006666]' : 'text-slate-400'}`} strokeWidth={1.5} />
                      {isOpen && (
                        <>
                          <span className="min-w-0 flex-1 truncate text-left">{g.label}</span>
                          <ChevronRight className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${open ? 'rotate-90' : ''}`} strokeWidth={1.5} />
                        </>
                      )}
                    </button>
                    {isOpen && open && (
                      <ul className="mb-1 ml-[19px] mt-0.5 space-y-0.5 border-l border-slate-200 pl-2">
                        {(g.items || []).map((it) => {
                          const active = itemActive(it, location);
                          return (
                            <li key={it.path + it.name}>
                              <NavLink
                                to={it.path}
                                className={`flex h-8 items-center rounded-md px-2.5 text-[13px] transition-colors ${
                                  active ? 'bg-teal-50 font-medium text-[#004848]' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                              >
                                <span className="truncate">{it.name}</span>
                              </NavLink>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </nav>

        {/* Signed-in user */}
        <div ref={profileRef} className="relative shrink-0 border-t border-slate-200 p-3">
          {showProfileMenu && (
            <div className="absolute bottom-[68px] left-3 right-3 z-50 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
              <div className="flex items-center gap-2.5 px-2.5 py-2">
                <UserAvatar name={displayName} className="h-8 w-8" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{displayName}</p>
                  <p className="truncate text-xs text-slate-500">{currentUser?.email || currentUser?.role}</p>
                </div>
              </div>
              <div className="my-1 h-px bg-slate-100" />
              <button
                onClick={() => { setShowProfileMenu(false); navigate('/profile'); }}
                className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-slate-700 transition-colors hover:bg-slate-100"
              >
                <User className="h-4 w-4 text-slate-400" strokeWidth={1.5} />
                Profile
              </button>
              <button
                onClick={() => { setShowProfileMenu(false); onLogout?.(); }}
                className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-slate-700 transition-colors hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-4 w-4 text-slate-400" strokeWidth={1.5} />
                Sign out
              </button>
            </div>
          )}

          <button
            onClick={() => setShowProfileMenu((v) => !v)}
            className={`flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-slate-100 ${!isOpen ? 'justify-center' : ''}`}
            aria-expanded={showProfileMenu}
          >
            <UserAvatar name={displayName} className="h-8 w-8 shrink-0" />
            {isOpen && (
              <>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">{displayName}</p>
                  <p className="truncate text-xs text-slate-500">{currentUser?.role || 'Account'}</p>
                </div>
                <ChevronsUpDown className="h-4 w-4 shrink-0 text-slate-400" strokeWidth={1.5} />
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
