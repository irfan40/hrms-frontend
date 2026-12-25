import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Menu, LogOut, X, CheckCheck, Info, AlertTriangle, AlertCircle, CheckCircle, User, ChevronDown, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { notificationBellService, BellNotification } from '../../services/notificationBellService';
import UserAvatar from '../common/UserAvatar';
import { useSessionUser } from '../../hooks/useSessionUser';

interface HeaderProps {
  sidebarOpen: boolean;
  setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onToggleMobile: () => void;
  onLogout: () => void;
}

// ── Notification type icon ─────────────────────────────────────────────────
function NotifIcon({ type }: { type: BellNotification['type'] }) {
  const base = 'h-4 w-4 shrink-0';
  switch (type) {
    case 'success': return <CheckCircle className={`${base} text-emerald-500`} />;
    case 'warning': return <AlertTriangle className={`${base} text-amber-500`} />;
    case 'error':   return <AlertCircle  className={`${base} text-rose-500`} />;
    default:        return <Info         className={`${base} text-blue-500`} />;
  }
}

// ── Relative time helper ───────────────────────────────────────────────────
function relativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export const Header: React.FC<HeaderProps> = ({ sidebarOpen, setSidebarOpen, onToggleMobile, onLogout }) => {
  const currentUser = useSessionUser();
  const navigate = useNavigate();

  const [showDropdown, setShowDropdown]         = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications]       = useState<BellNotification[]>([]);
  const [unreadCount, setUnreadCount]           = useState(0);
  const [notifLoading, setNotifLoading]         = useState(false);

  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const notifRef   = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  // ── Fetch notifications when panel opens ────────────────────────────────
  const fetchNotifications = useCallback(async () => {
    setNotifLoading(true);
    try {
      const result = await notificationBellService.getNotifications();
      setNotifications(result.notifications);
      setUnreadCount(result.unreadCount);
    } catch (err) {
      console.error('[Header] Failed to fetch notifications:', err);
    } finally {
      setNotifLoading(false);
    }
  }, []);

  // Fetch unread count on mount (for badge)
  useEffect(() => {
    notificationBellService.getNotifications()
      .then(r => setUnreadCount(r.unreadCount))
      .catch(() => {});
  }, []);

  // Re-fetch when panel opens
  useEffect(() => {
    if (showNotifications) fetchNotifications();
  }, [showNotifications, fetchNotifications]);

  // ── Close panels on outside click ───────────────────────────────────────
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // ── Mark single notification read ────────────────────────────────────────
  const handleMarkRead = async (id: string) => {
    if (notifications.find(n => n.id === id)?.isRead) return;
    try {
      const updated = await notificationBellService.markAsRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: updated.isRead } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('[Header] markAsRead failed:', err);
    }
  };

  // ── Mark all read ────────────────────────────────────────────────────────
  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    try {
      const all = await notificationBellService.markAllAsRead();
      setNotifications(all);
      setUnreadCount(0);
    } catch (err) {
      console.error('[Header] markAllAsRead failed:', err);
    }
  };

  return (
    <header
      className={`fixed top-0 right-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 md:px-6 ${
        sidebarOpen ? 'left-0 md:left-64' : 'left-0 md:left-16'
      }`}
    >
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleMobile}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 md:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-[18px] w-[18px]" strokeWidth={1.5} />
        </button>
        <button
          onClick={() => setSidebarOpen((prev) => !prev)}
          className="hidden h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 md:inline-flex"
          aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
        >
          {sidebarOpen ? <PanelLeftClose className="h-[18px] w-[18px]" strokeWidth={1.5} /> : <PanelLeftOpen className="h-[18px] w-[18px]" strokeWidth={1.5} />}
        </button>
        <span className="hidden text-sm text-slate-500 sm:inline">{today}</span>
      </div>

      <div className="flex items-center gap-2">
        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            id="notification-bell-btn"
            onClick={() => {
              setShowNotifications((prev) => !prev);
              setShowDropdown(false);
            }}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
            aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
          >
            <Bell className="h-[18px] w-[18px]" strokeWidth={1.5} />
            {unreadCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#004848] px-1 font-mono text-[11px] leading-none text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div
              id="notification-panel"
              className="absolute right-0 top-11 z-50 flex max-h-[480px] w-80 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
            >
              <div className="flex h-12 items-center justify-between border-b border-slate-100 px-4">
                <span className="text-sm font-medium text-slate-900">
                  Notifications
                  {unreadCount > 0 && <span className="ml-2 font-mono text-xs font-normal text-slate-500">{unreadCount} unread</span>}
                </span>
                <div className="flex items-center gap-1">
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs text-[#006666] transition-colors hover:bg-teal-50"
                    >
                      <CheckCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                      Mark all read
                    </button>
                  )}
                  <button
                    onClick={() => setShowNotifications(false)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                    aria-label="Close"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto">
                {notifLoading ? (
                  <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-[#006666]" />
                    Loading
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-2 py-10 text-slate-500">
                    <Bell className="h-6 w-6 text-slate-300" strokeWidth={1.5} />
                    <span className="text-sm">No notifications</span>
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <button
                      key={notif.id}
                      id={`notif-${notif.id}`}
                      onClick={() => handleMarkRead(notif.id)}
                      className="flex w-full gap-3 border-b border-slate-100 px-4 py-3 text-left transition-colors last:border-0 hover:bg-slate-50"
                    >
                      <div className="mt-0.5">
                        <NotifIcon type={notif.type} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className={`text-[13px] leading-snug ${notif.isRead ? 'text-slate-600' : 'font-medium text-slate-900'}`}>
                            {notif.title}
                          </p>
                          {!notif.isRead && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#006666]" aria-label="Unread" />}
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-xs leading-snug text-slate-500">{notif.message}</p>
                        <p className="mt-1 font-mono text-[11px] text-slate-400">{relativeTime(notif.createdAt)}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Account */}
        <div className="relative" ref={profileRef}>
          <button
            id="header-profile-dropdown-btn"
            onClick={(e) => {
              e.stopPropagation();
              setShowDropdown((prev) => !prev);
              setShowNotifications(false);
            }}
            className="flex h-9 items-center gap-1.5 rounded-lg pl-1 pr-1.5 transition-colors hover:bg-slate-100"
            aria-label="Account menu"
            aria-expanded={showDropdown}
          >
            <UserAvatar name={currentUser?.name || currentUser?.username} className="h-7 w-7" />
            <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-200 ${showDropdown ? 'rotate-180' : ''}`} />
          </button>

          {showDropdown && (
            <div className="absolute right-0 top-11 z-50 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
              <div className="flex items-center gap-2.5 px-2.5 py-2">
                <UserAvatar name={currentUser?.name || currentUser?.username} className="h-8 w-8" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{currentUser?.name || currentUser?.username || 'Signed in'}</p>
                  <p className="truncate text-xs text-slate-500">{currentUser?.email || currentUser?.role}</p>
                </div>
              </div>
              <div className="my-1 h-px bg-slate-100" />
              <button
                id="header-profile-avatar-btn"
                onClick={() => {
                  setShowDropdown(false);
                  navigate('/profile');
                }}
                className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-slate-700 transition-colors hover:bg-slate-100"
              >
                <User className="h-4 w-4 text-slate-400" strokeWidth={1.5} />
                Profile
              </button>
              <button
                onClick={() => {
                  setShowDropdown(false);
                  onLogout();
                }}
                className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-slate-700 transition-colors hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-4 w-4 text-slate-400" strokeWidth={1.5} />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
export default Header;
