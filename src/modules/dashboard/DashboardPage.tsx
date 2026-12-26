import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  UserCheck,
  CalendarDays,
  List,
  CalendarClock,
  ClipboardList,
  FileText,
  Briefcase,
  Search,
  RefreshCw,
  Plus,
  Trash2,
  Edit3,
  ExternalLink,
  ChevronRight,
} from 'lucide-react';
import { dashboardService } from '../../services/dashboardService';
import { employeeService } from '../../services/employeeService';
import { leaveService } from '../../services/leaveService';
import { TimeAtWorkMetric, WorkforceMetrics, AttendanceLeaveMetrics, BuzzPost, RecentActivityItem, DistributionItem } from '../../types/dashboard';
import { Employee } from '../../types';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { useToast } from '../../hooks/useToast';
import { useSessionUser } from '../../hooks/useSessionUser';
import UserAvatar from '../../components/common/UserAvatar';


export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const sessionUser = useSessionUser();
  const myName = (timeAtWorkName?: string): string => timeAtWorkName || sessionUser?.name || sessionUser?.username || '';

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>([]);

  // Overview Data
  const [timeAtWork, setTimeAtWork] = useState<TimeAtWorkMetric | null>(null);
  const [workforce, setWorkforce] = useState<WorkforceMetrics | null>(null);
  const [attendanceLeave, setAttendanceLeave] = useState<AttendanceLeaveMetrics | null>(null);
  const [myActions, setMyActions] = useState<any | null>(null);
  const [buzzPosts, setBuzzPosts] = useState<BuzzPost[]>([]);
  const [recentActivities, setRecentActivities] = useState<RecentActivityItem[]>([]);

  // Clock In / Clock Out State
  const [isClocking, setIsClocking] = useState(false);
  const [showClockModal, setShowClockModal] = useState(false);
  const [clockAction, setClockAction] = useState<'in' | 'out'>('in');
  const [clockNote, setClockNote] = useState('');

  // Live timer for working minutes
  const [liveDurationMinutes, setLiveDurationMinutes] = useState(0);

  // Modals for SubUnit & Location Drilldowns
  const [selectedSubUnit, setSelectedSubUnit] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);

  // Buzz Modals
  const [showCreateBuzzModal, setShowCreateBuzzModal] = useState(false);
  const [editingBuzzPost, setEditingBuzzPost] = useState<BuzzPost | null>(null);
  const [buzzForm, setBuzzForm] = useState({
    author: '',
    title: '',
    content: '',
    type: 'post',
  });
  const [isSubmittingBuzz, setIsSubmittingBuzz] = useState(false);

  // Quick Action: Assign Leave Modal
  const [showAssignLeaveModal, setShowAssignLeaveModal] = useState(false);
  const [assignLeaveForm, setAssignLeaveForm] = useState({
    employeeName: '',
    leaveType: 'Annual Leave',
    fromDate: new Date().toISOString().split('T')[0],
    toDate: new Date().toISOString().split('T')[0],
    comment: '',
  });
  const [isSubmittingAssignLeave, setIsSubmittingAssignLeave] = useState(false);

  // Quick Action: Apply Leave Modal
  const [showApplyLeaveModal, setShowApplyLeaveModal] = useState(false);
  const [applyLeaveForm, setApplyLeaveForm] = useState({
    leaveType: 'Annual Leave',
    fromDate: new Date().toISOString().split('T')[0],
    toDate: new Date().toISOString().split('T')[0],
    reason: '',
  });
  const [isSubmittingApplyLeave, setIsSubmittingApplyLeave] = useState(false);

  // Load Dashboard Data
  const loadDashboardData = useCallback(async (quiet = false) => {
    if (!quiet) setIsLoading(true);
    else setIsRefreshing(true);

    try {
      const [overviewData, emps] = await Promise.all([
        dashboardService.getOverview().catch(() => null),
        employeeService.getEvery().catch(() => []),
      ]);

      if (!overviewData) {
        // Org-wide figures are for HR and managers. Everyone still gets their own time at work and the company feed.
        const [ownTime, feed] = await Promise.all([
          dashboardService.getTimeAtWork().catch(() => null),
          dashboardService.getBuzzPosts().catch(() => []),
        ]);
        if (ownTime) {
          setTimeAtWork(ownTime);
          setLiveDurationMinutes(ownTime.todayDurationMinutes || 0);
        }
        setBuzzPosts(feed);
      }

      if (overviewData) {
        setTimeAtWork(overviewData.timeAtWork);
        setWorkforce(overviewData.workforce);
        setAttendanceLeave(overviewData.attendanceLeave);
        setMyActions(overviewData.myActions);
        setBuzzPosts(overviewData.buzzPosts);
        setRecentActivities(overviewData.recentActivities);
        setLiveDurationMinutes(overviewData.timeAtWork.todayDurationMinutes || 0);
      }

      setEmployees(emps);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      toast.error('Could not refresh dashboard data.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Live timer tick when punched in
  useEffect(() => {
    if (!timeAtWork?.punchedIn) return;
    const interval = setInterval(() => {
      setLiveDurationMinutes((prev) => prev + 1);
    }, 60000);
    return () => clearInterval(interval);
  }, [timeAtWork?.punchedIn]);

  // Format live duration
  const formatLiveDuration = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h}h ${m}m Today`;
  };

  // Clock In / Out Triggers
  const handleOpenClockModal = (action: 'in' | 'out') => {
    setClockAction(action);
    setClockNote('');
    setShowClockModal(true);
  };

  const handleExecuteClock = async () => {
    setIsClocking(true);
    try {
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const dateStr = now.toISOString().split('T')[0];

      if (clockAction === 'in') {
        const updated = await dashboardService.clockIn({
          note: clockNote || undefined,
          time: timeStr,
          date: dateStr,
        });
        setTimeAtWork(updated);
        setLiveDurationMinutes(updated.todayDurationMinutes || 0);
        toast.success('Punched in successfully');
      } else {
        const updated = await dashboardService.clockOut({
          note: clockNote || undefined,
          time: timeStr,
          date: dateStr,
        });
        setTimeAtWork(updated);
        setLiveDurationMinutes(updated.todayDurationMinutes || 0);
        toast.success('Punched out successfully');
      }

      setShowClockModal(false);
      await loadDashboardData(true);
    } catch (err: any) {
      toast.error(err.message || `Failed to clock ${clockAction}.`);
    } finally {
      setIsClocking(false);
    }
  };

  // Quick Action: Submit Assign Leave
  const handleAssignLeaveSubmit = async () => {
    const chosen = employees.find((emp) => String((emp as any)._id || emp.id) === assignLeaveForm.employeeName);
    if (!chosen) {
      toast.error('Please choose an employee');
      return;
    }
    const chosenName = chosen.name || `${chosen.firstName || ''} ${chosen.lastName || ''}`.trim();
    setIsSubmittingAssignLeave(true);
    try {
      await leaveService.assignLeave({
        employeeId: String((chosen as any)._id || chosen.id),
        employeeName: chosenName,
        leaveType: assignLeaveForm.leaveType,
        fromDate: assignLeaveForm.fromDate,
        toDate: assignLeaveForm.toDate,
        comment: assignLeaveForm.comment,
      });
      toast.success(`Leave assigned to ${chosenName}`);
      setShowAssignLeaveModal(false);
      await loadDashboardData(true);
    } catch (err: any) {
      toast.error(err.message || 'Failed to assign leave.');
    } finally {
      setIsSubmittingAssignLeave(false);
    }
  };

  // Quick Action: Submit Apply Leave
  const handleApplyLeaveSubmit = async () => {
    setIsSubmittingApplyLeave(true);
    try {
      const from = new Date(applyLeaveForm.fromDate);
      const to = new Date(applyLeaveForm.toDate);
      const diffDays = Math.max(1, Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24)) + 1);

      await leaveService.createRequest({
        employeeId: sessionUser?.employeeId,
        employeeName: myName(timeAtWork?.employeeName),
        department: '',
        leaveType: applyLeaveForm.leaveType,
        fromDate: applyLeaveForm.fromDate,
        toDate: applyLeaveForm.toDate,
        numberOfDays: diffDays,
        comments: applyLeaveForm.reason,
      } as Parameters<typeof leaveService.createRequest>[0] & { employeeId?: string });
      toast.success('Leave application submitted for approval');
      setShowApplyLeaveModal(false);
      await loadDashboardData(true);
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit leave application.');
    } finally {
      setIsSubmittingApplyLeave(false);
    }
  };

  // Buzz Handlers
  const handleOpenCreateBuzz = () => {
    setEditingBuzzPost(null);
    setBuzzForm({
      author: myName(timeAtWork?.employeeName),
      title: '',
      content: '',
      type: 'post',
    });
    setShowCreateBuzzModal(true);
  };

  const handleOpenEditBuzz = (post: BuzzPost) => {
    setEditingBuzzPost(post);
    setBuzzForm({
      author: post.author,
      title: post.title || '',
      content: post.content,
      type: post.type || 'post',
    });
    setShowCreateBuzzModal(true);
  };

  const handleSaveBuzzPost = async () => {
    if (!buzzForm.content.trim()) {
      toast.error('Post content is required');
      return;
    }
    setIsSubmittingBuzz(true);
    try {
      if (editingBuzzPost) {
        await dashboardService.updateBuzzPost(editingBuzzPost.id, {
          title: buzzForm.title || undefined,
          content: buzzForm.content,
          type: buzzForm.type,
        });
        toast.success('Post updated');
      } else {
        await dashboardService.createBuzzPost({
          author: buzzForm.author,
          title: buzzForm.title || undefined,
          content: buzzForm.content,
          type: buzzForm.type,
          avatar: timeAtWork?.employeeAvatar,
        });
        toast.success('Buzz post published');
      }
      setShowCreateBuzzModal(false);
      const updatedBuzz = await dashboardService.getBuzzPosts();
      setBuzzPosts(updatedBuzz);
    } catch (err: any) {
      toast.error(err.message || 'Failed to save post.');
    } finally {
      setIsSubmittingBuzz(false);
    }
  };

  const handleDeleteBuzzPost = async (id: string) => {
    try {
      await dashboardService.deleteBuzzPost(id);
      toast.success('Post removed.');
      setBuzzPosts((prev) => prev.filter((p) => p.id !== id));
    } catch {
      toast.error('Failed to delete post.');
    }
  };

  // Fallback / Initial Values. No invented figures: an empty response shows as zero or an empty state.
  const totalEmployees = workforce?.totalEmployees ?? employees.length;
  const presentCount = attendanceLeave?.todayPresents ?? (timeAtWork?.punchedIn ? 1 : 0);
  const onLeaveCount = attendanceLeave?.onLeaveToday ?? 0;
  const absenceCount = attendanceLeave?.todayAbsence ?? Math.max(0, totalEmployees - (presentCount + onLeaveCount));

  const subunitDistribution: DistributionItem[] = workforce?.subUnitDistribution ?? [];
  const locationDistribution: DistributionItem[] = workforce?.locationDistribution ?? [];
  const employeesOnLeave = attendanceLeave?.employeesOnLeaveToday || [];

  const weekDays = timeAtWork?.weeklyHours?.length
    ? timeAtWork.weeklyHours
    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => ({ day: d, shortDay: d, date: '', hours: 0 }));
  const todayShort = new Date().toLocaleDateString('en-US', { weekday: 'short' });
  const weekTotal = weekDays.reduce((a, d) => a + (d.hours || 0), 0);
  const chartMax = Math.max(10, ...weekDays.map((d) => d.hours || 0));
  const dur = { h: Math.floor(liveDurationMinutes / 60), m: liveDurationMinutes % 60 };

  const stats = [
    { label: 'Employees', value: totalEmployees, note: 'Active records', to: '/employees' },
    { label: 'Present today', value: presentCount, note: totalEmployees ? `of ${totalEmployees}` : '', to: '/time' },
    { label: 'Absent today', value: absenceCount, note: 'Not punched in, not on leave', to: '/leave' },
    { label: 'On leave', value: onLeaveCount, note: 'Approved for today', to: '/leave' },
  ];

  const actions = [
    { label: 'Pending self reviews', count: myActions?.pendingSelfReviews ?? 0, to: '/performance', icon: CalendarClock },
    { label: 'Candidates to interview', count: myActions?.candidatesToInterview ?? 0, to: '/recruitment', icon: UserCheck },
    { label: 'Timesheets to approve', count: myActions?.timesheetsToApprove ?? 0, to: '/time', icon: ClipboardList },
  ];

  const quickActions = [
    { label: 'Assign leave', icon: CalendarDays, onClick: () => setShowAssignLeaveModal(true) },
    { label: 'Leave list', icon: List, onClick: () => navigate('/leave') },
    { label: 'Timesheets', icon: ClipboardList, onClick: () => navigate('/time') },
    { label: 'Apply for leave', icon: FileText, onClick: () => setShowApplyLeaveModal(true) },
    { label: 'My leave', icon: UserCheck, onClick: () => navigate('/leave') },
    { label: 'My timesheet', icon: Briefcase, onClick: () => navigate('/time') },
  ];

  const Breakdown: React.FC<{ title: string; items: DistributionItem[]; onPick: (name: string) => void; noun: string }> = ({ title, items, onPick, noun }) => {
    const sorted = [...items].sort((a, b) => b.count - a.count);
    const max = Math.max(1, ...sorted.map((i) => i.count));
    return (
      <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-baseline justify-between">
          <h3 className="text-sm font-medium text-slate-900">{title}</h3>
          <span className="font-mono text-xs text-slate-500">{sorted.reduce((a, i) => a + i.count, 0)} people</span>
        </div>
        {sorted.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-slate-500">No {noun} recorded yet</p>
        ) : (
          <ul className="space-y-3">
            {sorted.slice(0, 6).map((it, idx) => (
              <li key={it.name}>
                <button type="button" onClick={() => onPick(it.name)} className="group w-full text-left">
                  <div className="flex items-baseline justify-between gap-3 text-[13px]">
                    <span className="truncate text-slate-700 group-hover:text-slate-900">{it.name}</span>
                    <span className="font-mono text-xs text-slate-500">{it.count}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-slate-100">
                    <div
                      className={`h-1.5 rounded-full ${idx === 0 ? 'bg-[#006666]' : 'bg-slate-300'}`}
                      style={{ width: `${Math.max(4, (it.count / max) * 100)}%` }}
                    />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="m-0 text-2xl font-medium text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">Workforce, attendance and your open actions for today</p>
        </div>
        <button
          onClick={() => loadDashboardData(true)}
          disabled={isRefreshing}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 text-slate-400 ${isRefreshing ? 'animate-spin' : ''}`} strokeWidth={1.5} />
          {isRefreshing ? 'Refreshing' : 'Refresh'}
        </button>
      </div>

      {/* Time at work: the one rich moment on this screen */}
      <section className="grid gap-8 rounded-xl border border-slate-200 bg-white p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <div className="flex flex-col justify-between gap-6">
          <div>
            <h2 className="text-sm font-medium text-slate-900">Time at work</h2>
            <p className="mt-1 flex items-center gap-2 text-[13px] text-slate-600">
              <span className={`h-1.5 w-1.5 rounded-full ${timeAtWork?.punchedIn ? 'bg-emerald-600' : 'bg-slate-300'}`} aria-hidden="true" />
              {timeAtWork?.statusText || (timeAtWork?.punchedIn ? 'Punched in' : 'Punched out')}
              {timeAtWork?.punchedAt && <span className="font-mono text-xs text-slate-500">{timeAtWork.punchedAt}</span>}
            </p>
          </div>
          <div>
            <p className="font-mono text-[40px] font-normal leading-none text-slate-900">
              {dur.h}<span className="text-slate-400">h</span> {String(dur.m).padStart(2, '0')}<span className="text-slate-400">m</span>
            </p>
            <p className="mt-2 text-[13px] text-slate-500">Today</p>
          </div>
          <button
            onClick={() => handleOpenClockModal(timeAtWork?.punchedIn ? 'out' : 'in')}
            className="inline-flex h-10 w-fit items-center gap-2 rounded-lg bg-[#004848] px-4 text-sm font-medium text-white transition-[background-color,transform] hover:bg-[#003a3a] active:scale-[0.98]"
          >
            <Clock className="h-4 w-4" strokeWidth={1.5} />
            {timeAtWork?.punchedIn ? 'Clock out' : 'Clock in'}
          </button>
        </div>

        <div className="flex flex-col">
          <div className="flex items-baseline justify-between">
            <h3 className="text-sm font-medium text-slate-900">This week</h3>
            <span className="font-mono text-xs text-slate-500">
              {timeAtWork?.weekRangeLabel ? `${timeAtWork.weekRangeLabel} · ` : ''}{weekTotal.toFixed(1)}h total
            </span>
          </div>
          <div className="relative mt-4 flex h-44 items-end gap-3 border-b border-slate-200">
            {/* 8 hour reference line */}
            <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-slate-300" style={{ bottom: `${(8 / chartMax) * 100}%` }}>
              <span className="absolute -top-2 right-0 bg-white pl-1 font-mono text-[11px] text-slate-400">8h</span>
            </div>
            {weekDays.map((d, idx) => {
              const isToday = d.shortDay === todayShort;
              const pct = Math.min(100, ((d.hours || 0) / chartMax) * 100);
              return (
                <div key={`wd-${idx}`} className="flex h-full flex-1 flex-col items-center justify-end">
                  {d.hours > 0 && (
                    <span className={`mb-1 font-mono text-[11px] ${isToday ? 'text-[#006666]' : 'text-slate-500'}`}>{d.hours.toFixed(1)}</span>
                  )}
                  <div
                    className={`w-full max-w-10 rounded-t-md ${isToday ? 'bg-[#006666]' : 'bg-slate-200'}`}
                    style={{ height: d.hours > 0 ? `${pct}%` : '2px' }}
                    title={`${d.day || d.shortDay}: ${d.hours}h`}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex gap-3">
            {weekDays.map((d, idx) => (
              <span key={`wl-${idx}`} className={`flex-1 text-center text-xs ${d.shortDay === todayShort ? 'font-medium text-slate-900' : 'text-slate-500'}`}>
                {d.shortDay}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Headcount today */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <button
            key={s.label}
            onClick={() => navigate(s.to)}
            className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-slate-300"
          >
            <span className="text-[13px] text-slate-600">{s.label}</span>
            <p className="mt-3 font-mono text-[28px] leading-none text-slate-900">{s.value}</p>
            <p className="mt-2 text-xs text-slate-500">{s.note || '\u00a0'}</p>
          </button>
        ))}
      </div>

      {/* Distribution and who is away */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Breakdown title="By sub unit" items={subunitDistribution} onPick={setSelectedSubUnit} noun="sub units" />
        <Breakdown title="By location" items={locationDistribution} onPick={setSelectedLocation} noun="locations" />

        <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex items-baseline justify-between px-5 pb-3 pt-5">
            <h3 className="text-sm font-medium text-slate-900">On leave today</h3>
            <button onClick={() => navigate('/leave')} className="text-[13px] text-[#006666] hover:text-[#004848] hover:underline">
              View all
            </button>
          </div>
          <div className="max-h-[220px] flex-1 divide-y divide-slate-100 overflow-y-auto">
            {employeesOnLeave.length === 0 ? (
              <p className="px-5 py-8 text-center text-[13px] text-slate-500">Nobody is on leave today</p>
            ) : (
              employeesOnLeave.map((emp) => (
                <button
                  key={emp.id}
                  onClick={() => navigate('/leave')}
                  className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors hover:bg-slate-50"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {emp.avatar ? (
                      <img src={emp.avatar} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" />
                    ) : (
                      <UserAvatar name={emp.name} className="h-7 w-7" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-[13px] text-slate-900">{emp.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        <span className="font-mono">{emp.employeeId || '—'}</span> · {emp.subUnit || emp.department}
                      </p>
                    </div>
                  </div>
                  <Badge variant="neutral" size="sm">{emp.leaveType || 'On leave'}</Badge>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Buzz and my actions */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white md:col-span-2">
          <div className="flex items-center justify-between px-5 pb-3 pt-5">
            <h3 className="text-sm font-medium text-slate-900">Buzz</h3>
            <button
              onClick={handleOpenCreateBuzz}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-900 transition-colors hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5 text-slate-500" strokeWidth={1.5} />
              New post
            </button>
          </div>

          <div className="max-h-[260px] space-y-2 overflow-y-auto px-5 pb-5">
            {buzzPosts.length === 0 ? (
              <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-[13px] text-slate-500">No posts yet. Share an announcement with New post</p>
            ) : (
              buzzPosts.map((post) => (
                <article key={post.id} className="rounded-lg border border-slate-100 p-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      {post.avatar ? (
                        <img src={post.avatar} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" />
                      ) : (
                        <UserAvatar name={post.author} className="h-7 w-7" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-slate-900">{post.author}</p>
                        {post.title && <p className="truncate text-xs text-slate-600">{post.title}</p>}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <span className="mr-1 font-mono text-[11px] text-slate-400">{post.formattedDate}</span>
                      <button onClick={() => handleOpenEditBuzz(post)} className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700" aria-label="Edit post">
                        <Edit3 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                      <button onClick={() => handleDeleteBuzzPost(post.id)} className="rounded-md p-1 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600" aria-label="Delete post">
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap pl-[38px] text-[13px] leading-relaxed text-slate-700">{post.content}</p>
                </article>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white">
          <h3 className="px-5 pb-3 pt-5 text-sm font-medium text-slate-900">My actions</h3>
          <ul className="px-2 pb-3">
            {actions.map((a) => (
              <li key={a.label}>
                <button
                  onClick={() => navigate(a.to)}
                  className="flex h-11 w-full items-center gap-3 rounded-lg px-3 text-left transition-colors hover:bg-slate-50"
                >
                  <a.icon className="h-4 w-4 shrink-0 text-slate-400" strokeWidth={1.5} />
                  <span className="flex-1 text-[13px] text-slate-700">{a.label}</span>
                  <span className={`font-mono text-sm ${a.count > 0 ? 'text-[#006666]' : 'text-slate-400'}`}>{a.count}</span>
                  <ChevronRight className="h-4 w-4 text-slate-300" strokeWidth={1.5} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Quick actions */}
      <section className="space-y-3">
        <h3 className="text-sm font-medium text-slate-900">Quick actions</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {quickActions.map((q) => (
            <button
              key={q.label}
              onClick={q.onClick}
              className="flex h-20 flex-col items-start justify-between rounded-xl border border-slate-200 bg-white p-3.5 text-left transition-colors hover:border-slate-300 hover:bg-slate-50"
            >
              <q.icon className="h-[18px] w-[18px] text-[#006666]" strokeWidth={1.5} />
              <span className="text-[13px] text-slate-900">{q.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Row 6: Recent Activity */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-xs font-medium text-slate-900">Recent Activity</h3>
          <button
            onClick={() => loadDashboardData(true)}
            className="text-[11px] text-slate-400 hover:text-slate-600 flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Update Feed</span>
          </button>
        </div>
        <div className="space-y-4 text-xs">
          {recentActivities.length === 0 ? (
            <div className="p-4 text-slate-400 text-center">No recent activity logs recorded yet.</div>
          ) : (
            recentActivities.map((act) => {
              const isLeave = act.type === 'leave';
              const isRecruitment = act.type === 'recruitment';
              const isAttendance = act.type === 'attendance';

              return (
                <div key={act.id} className="flex gap-3 items-start group">
                  <div className="h-7 w-7 rounded-lg border border-slate-200 flex items-center justify-center font-medium text-slate-500 bg-slate-50 shrink-0">
                    {isLeave ? (
                      <CalendarDays className="h-4 w-4 text-blue-600" />
                    ) : isRecruitment ? (
                      <Search className="h-4 w-4 text-amber-600" />
                    ) : isAttendance ? (
                      <ClipboardList className="h-4 w-4 text-teal-600" />
                    ) : (
                      <FileText className="h-4 w-4 text-slate-600" />
                    )}
                  </div>
                  <div className="space-y-0.5 flex-1">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium text-slate-800">{act.title}</h4>
                      {act.badge && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                          {act.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-slate-500">{act.description}</p>
                    <span className="text-[11px] text-slate-400 font-semibold block">{act.timeAgo}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Clock In / Out Modal */}
      <Modal
        isOpen={showClockModal}
        onClose={() => setShowClockModal(false)}
        title={clockAction === 'in' ? 'Clock In / Punch In' : 'Clock Out / Punch Out'}
      >
        <div className="space-y-4 text-xs">
          <div className="bg-teal-50 border border-teal-100 p-3 rounded-lg">
            <p className="font-semibold text-teal-900">
              Confirm {clockAction === 'in' ? 'Clock In' : 'Clock Out'} for {myName(timeAtWork?.employeeName)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Time: {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · Date:{' '}
              {new Date().toLocaleDateString()}
            </p>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Optional Note / Location {clockAction === 'in' ? '(e.g. Office, Remote)' : '(e.g. Completed daily tasks)'}
            </label>
            <textarea
              value={clockNote}
              onChange={(e) => setClockNote(e.target.value)}
              rows={2}
              placeholder="Add attendance note..."
              className="w-full border border-slate-200 rounded-lg p-2.5 outline-none focus:border-[#004848] resize-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={() => setShowClockModal(false)}
              className="px-5 py-2 border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleExecuteClock}
              disabled={isClocking}
              className={`px-6 py-2 text-white font-medium rounded-lg cursor-pointer disabled:opacity-60 ${
                clockAction === 'in' ? 'bg-[#004848] hover:bg-[#003333]' : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {isClocking ? 'Processing...' : clockAction === 'in' ? 'Confirm Clock In' : 'Confirm Clock Out'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Sub Unit Team Breakdown Modal */}
      <Modal
        isOpen={!!selectedSubUnit}
        onClose={() => setSelectedSubUnit(null)}
        title={`Sub Unit: ${selectedSubUnit}`}
      >
        <div className="space-y-4 text-xs">
          <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg">
            <span className="font-medium text-slate-700">Team Members</span>
            <span className="text-slate-500 font-semibold">
              Total: {employees.filter((e) => (e.subUnit || 'Unassigned') === selectedSubUnit).length}
            </span>
          </div>

          <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
            {employees
              .filter((e) => (e.subUnit || 'Unassigned') === selectedSubUnit)
              .map((emp) => (
                <div key={emp.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-800">{emp.name || `${emp.firstName || ''} ${emp.lastName || ''}`}</p>
                    <p className="text-[11px] text-slate-400">{emp.jobTitle || emp.department || 'Staff'}</p>
                  </div>
                  <span className="text-[11px] px-2 py-0.5 bg-slate-100 rounded text-slate-600 font-semibold">
                    {emp.attendanceStatus || 'Active'}
                  </span>
                </div>
              ))}
          </div>

          <div className="flex justify-between pt-2 border-t border-slate-100">
            <button
              onClick={() => {
                setSelectedSubUnit(null);
                navigate('/employees');
              }}
              className="text-[#004848] font-medium hover:underline cursor-pointer flex items-center gap-1"
            >
              Open in Employee Directory <ExternalLink className="h-3 w-3" />
            </button>
            <button
              onClick={() => setSelectedSubUnit(null)}
              className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>

      {/* Location Office Breakdown Modal */}
      <Modal
        isOpen={!!selectedLocation}
        onClose={() => setSelectedLocation(null)}
        title={`Location: ${selectedLocation}`}
      >
        <div className="space-y-4 text-xs">
          <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg">
            <span className="font-medium text-slate-700">Employees at Location</span>
            <span className="text-slate-500 font-semibold">
              Total: {employees.filter((e) => (e.location || 'Unassigned') === selectedLocation).length}
            </span>
          </div>

          <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
            {employees
              .filter((e) => (e.location || 'Unassigned') === selectedLocation)
              .map((emp) => (
                <div key={emp.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-800">{emp.name || `${emp.firstName || ''} ${emp.lastName || ''}`}</p>
                    <p className="text-[11px] text-slate-400">{emp.jobTitle || emp.department || 'Staff'}</p>
                  </div>
                  <span className="text-[11px] px-2 py-0.5 bg-slate-100 rounded text-slate-600 font-semibold">
                    {emp.subUnit || emp.department || 'Assigned'}
                  </span>
                </div>
              ))}
          </div>

          <div className="flex justify-between pt-2 border-t border-slate-100">
            <button
              onClick={() => {
                setSelectedLocation(null);
                navigate('/employees');
              }}
              className="text-[#004848] font-medium hover:underline cursor-pointer flex items-center gap-1"
            >
              Open in Employee Directory <ExternalLink className="h-3 w-3" />
            </button>
            <button
              onClick={() => setSelectedLocation(null)}
              className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>

      {/* Create / Edit Buzz Post Modal */}
      <Modal
        isOpen={showCreateBuzzModal}
        onClose={() => setShowCreateBuzzModal(false)}
        title={editingBuzzPost ? 'Edit Buzz Post' : 'Create Buzz Announcement'}
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Author Name *</label>
              <input
                type="text"
                value={buzzForm.author}
                onChange={(e) => setBuzzForm((f) => ({ ...f, author: e.target.value }))}
                placeholder="Your name"
                className="w-full border border-slate-200 rounded-lg p-2.5 outline-none focus:border-[#004848]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Category / Type</label>
              <select
                value={buzzForm.type}
                onChange={(e) => setBuzzForm((f) => ({ ...f, type: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg p-2.5 outline-none focus:border-[#004848] bg-white cursor-pointer"
              >
                <option value="post">General Post</option>
                <option value="announcement">Announcement</option>
                <option value="event">Event</option>
                <option value="newsletter">Newsletter</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Title (Optional)</label>
            <input
              type="text"
              value={buzzForm.title}
              onChange={(e) => setBuzzForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Welcome to Q3 All-Hands"
              className="w-full border border-slate-200 rounded-lg p-2.5 outline-none focus:border-[#004848]"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Message Content *</label>
            <textarea
              value={buzzForm.content}
              onChange={(e) => setBuzzForm((f) => ({ ...f, content: e.target.value }))}
              rows={4}
              placeholder="Write your company announcement or social update..."
              className="w-full border border-slate-200 rounded-lg p-2.5 outline-none focus:border-[#004848] resize-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={() => setShowCreateBuzzModal(false)}
              className="px-5 py-2 border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveBuzzPost}
              disabled={isSubmittingBuzz}
              className="px-6 py-2 bg-[#004848] hover:bg-[#003333] text-white font-medium rounded-lg cursor-pointer disabled:opacity-60"
            >
              {isSubmittingBuzz ? 'Publishing...' : editingBuzzPost ? 'Save Changes' : 'Publish Post'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Quick Action: Assign Leave Modal */}
      <Modal
        isOpen={showAssignLeaveModal}
        onClose={() => setShowAssignLeaveModal(false)}
        title="Assign Leave to Employee"
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Select Employee *</label>
            <select
              value={assignLeaveForm.employeeName}
              onChange={(e) => setAssignLeaveForm((f) => ({ ...f, employeeName: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg p-2.5 outline-none focus:border-[#004848] bg-white cursor-pointer"
            >
              <option value="">-- Choose Employee --</option>
              {employees.map((emp) => (
                <option key={emp.id} value={String((emp as any)._id || emp.id)}>
                  {emp.name || `${emp.firstName || ''} ${emp.lastName || ''}`}{emp.department ? ` (${emp.department})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Leave Type *</label>
            <select
              value={assignLeaveForm.leaveType}
              onChange={(e) => setAssignLeaveForm((f) => ({ ...f, leaveType: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg p-2.5 outline-none focus:border-[#004848] bg-white cursor-pointer"
            >
              <option>Annual Leave</option>
              <option>Medical Leave</option>
              <option>Casual Leave</option>
              <option>Maternity / Paternity Leave</option>
              <option>Unpaid Leave</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">From Date *</label>
              <input
                type="date"
                value={assignLeaveForm.fromDate}
                onChange={(e) => setAssignLeaveForm((f) => ({ ...f, fromDate: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none focus:border-[#004848]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">To Date *</label>
              <input
                type="date"
                value={assignLeaveForm.toDate}
                onChange={(e) => setAssignLeaveForm((f) => ({ ...f, toDate: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none focus:border-[#004848]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Reason / Note</label>
            <textarea
              value={assignLeaveForm.comment}
              onChange={(e) => setAssignLeaveForm((f) => ({ ...f, comment: e.target.value }))}
              rows={2}
              placeholder="HR leave assignment justification..."
              className="w-full border border-slate-200 rounded-lg p-2.5 outline-none focus:border-[#004848] resize-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={() => setShowAssignLeaveModal(false)}
              className="px-5 py-2 border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleAssignLeaveSubmit}
              disabled={isSubmittingAssignLeave}
              className="px-6 py-2 bg-[#004848] hover:bg-[#003333] text-white font-medium rounded-lg cursor-pointer disabled:opacity-60"
            >
              {isSubmittingAssignLeave ? 'Assigning...' : 'Assign Leave'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Quick Action: Apply Leave Modal */}
      <Modal
        isOpen={showApplyLeaveModal}
        onClose={() => setShowApplyLeaveModal(false)}
        title="Apply for Leave"
      >
        <div className="space-y-4 text-xs">
          <div className="bg-teal-50 border border-teal-100 p-3 rounded-lg">
            <p className="font-semibold text-teal-900">
              Applying as: <span className="font-medium">{myName(timeAtWork?.employeeName)}</span>
            </p>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Leave Type *</label>
            <select
              value={applyLeaveForm.leaveType}
              onChange={(e) => setApplyLeaveForm((f) => ({ ...f, leaveType: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg p-2.5 outline-none focus:border-[#004848] bg-white cursor-pointer"
            >
              <option>Annual Leave</option>
              <option>Medical Leave</option>
              <option>Casual Leave</option>
              <option>Personal Leave</option>
              <option>Unpaid Leave</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">From Date *</label>
              <input
                type="date"
                value={applyLeaveForm.fromDate}
                onChange={(e) => setApplyLeaveForm((f) => ({ ...f, fromDate: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none focus:border-[#004848]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">To Date *</label>
              <input
                type="date"
                value={applyLeaveForm.toDate}
                onChange={(e) => setApplyLeaveForm((f) => ({ ...f, toDate: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none focus:border-[#004848]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Reason for Leave *</label>
            <textarea
              value={applyLeaveForm.reason}
              onChange={(e) => setApplyLeaveForm((f) => ({ ...f, reason: e.target.value }))}
              rows={3}
              placeholder="State your reason for leave..."
              className="w-full border border-slate-200 rounded-lg p-2.5 outline-none focus:border-[#004848] resize-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={() => setShowApplyLeaveModal(false)}
              className="px-5 py-2 border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleApplyLeaveSubmit}
              disabled={isSubmittingApplyLeave}
              className="px-6 py-2 bg-[#004848] hover:bg-[#003333] text-white font-medium rounded-lg cursor-pointer disabled:opacity-60"
            >
              {isSubmittingApplyLeave ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default DashboardPage;
