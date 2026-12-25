import { AttendanceRecord } from '../types';

const VITE_API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '');
const BASE_URL = `${VITE_API_URL}/time`;

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.message || `HTTP error! status: ${res.status}`);
  }
  const json = await res.json();
  return (json.data !== undefined ? json.data : json) as T;
}

export const timeService = {
  // ================= ATTENDANCE =================
  async getAttendanceRecords(params?: { employeeId?: string; employeeName?: string; date?: string; limit?: number }): Promise<AttendanceRecord[]> {
    const query = new URLSearchParams();
    Object.entries(params || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== '') query.set(k, String(v));
    });
    const qs = query.toString();
    const data = await fetchJson<any[]>(`${BASE_URL}/attendance/records${qs ? `?${qs}` : ''}`);
    if (Array.isArray(data)) {
      return data.map((item: any) => {
        const firstPunch = item.punches?.[0];
        const lastPunch = item.punches?.[item.punches.length - 1];
        const punchOutStr = lastPunch?.punchOutTime
          ? new Date(lastPunch.punchOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : '--:--';
        const punchInStr = firstPunch?.punchInTime
          ? new Date(firstPunch.punchInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : '--:--';
        return {
          id: item.id || item._id,
          employeeName: item.employeeName || item.employeeId?.name || '—',
          date: item.date,
          punchIn: punchInStr,
          punchInNote: firstPunch?.punchInNote || '',
          punchOut: punchOutStr,
          punchOutNote: lastPunch?.punchOutNote || '',
          durationHours: Number(item.totalWorkingHours) || 0,
          status: (lastPunch?.punchOutTime ? 'Completed' : 'Pending') as any,
        };
      });
    }
    return [];
  },

  async getPunchStatus(employeeId: string): Promise<{ punchedIn: boolean; time?: string; record?: any }> {
    const res = await fetchJson<{ punchedIn: boolean; time?: string; record?: any }>(
      `${BASE_URL}/attendance/punch-status?employeeId=${encodeURIComponent(employeeId)}`,
    );
    return res;
  },

  async punchIn(employeeId: string, note?: string, date?: string, time?: string): Promise<any> {
    return await fetchJson(`${BASE_URL}/attendance/punch-in`, {
      method: 'POST',
      body: JSON.stringify({ employeeId, note, date, time }),
    });
  },

  async punchOut(employeeId: string, note?: string, date?: string, time?: string): Promise<any> {
    return await fetchJson(`${BASE_URL}/attendance/punch-out`, {
      method: 'POST',
      body: JSON.stringify({ employeeId, note, date, time }),
    });
  },

  async getAttendanceConfig(): Promise<any> {
    return await fetchJson(`${BASE_URL}/attendance/config`);
  },

  async saveAttendanceConfig(data: any): Promise<any> {
    return fetchJson(`${BASE_URL}/attendance/config`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  // ================= TIMESHEETS =================
  async getTimesheets(params?: any): Promise<any[]> {
    const query = new URLSearchParams(params || {}).toString();
    const res = await fetchJson<any>(`${BASE_URL}/timesheets${query ? `?${query}` : ''}`);
    return Array.isArray(res) ? res : res.items || [];
  },

  async getPendingTimesheets(params?: any): Promise<any[]> {
    const query = new URLSearchParams(params || {}).toString();
    const res = await fetchJson<any>(`${BASE_URL}/timesheets/pending-actions${query ? `?${query}` : ''}`);
    return Array.isArray(res) ? res : res.items || [];
  },

  async getAccessControlStatus(): Promise<{ configured: boolean; hardwareStatus: string; provider: string; message: string }> {
    return await fetchJson(`${BASE_URL}/timesheets/access-control/status`);
  },

  async deleteTimesheet(id: string): Promise<any> {
    return fetchJson(`${BASE_URL}/timesheets/${id}`, {
      method: 'DELETE',
    });
  },

  async getMyTimesheets(employeeId?: string, period?: string): Promise<any[]> {
    const query = new URLSearchParams({ ...(employeeId ? { employeeId } : {}), ...(period ? { period } : {}) }).toString();
    return await fetchJson<any[]>(`${BASE_URL}/timesheets/my${query ? `?${query}` : ''}`);
  },

  async saveTimesheet(data: any): Promise<any> {
    return fetchJson(`${BASE_URL}/timesheets`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateTimesheet(id: string, data: any): Promise<any> {
    return fetchJson(`${BASE_URL}/timesheets/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async submitTimesheet(id: string, comment?: string): Promise<any> {
    return fetchJson(`${BASE_URL}/timesheets/${id}/submit`, {
      method: 'POST',
      body: JSON.stringify({ comment }),
    });
  },

  async approveTimesheet(id: string, approverName = 'Manager', comment?: string): Promise<any> {
    return fetchJson(`${BASE_URL}/timesheets/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify({ approverName, comment }),
    });
  },

  async rejectTimesheet(id: string, approverName = 'Manager', comment?: string): Promise<any> {
    return fetchJson(`${BASE_URL}/timesheets/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ approverName, comment }),
    });
  },

  // ================= OVERTIME =================
  async getOvertimeRecords(params?: any): Promise<any[]> {
    const query = new URLSearchParams(params || {}).toString();
    const res = await fetchJson<any>(`${BASE_URL}/overtime${query ? `?${query}` : ''}`);
    return Array.isArray(res) ? res : res.items || [];
  },

  async getOvertimeMetrics(): Promise<any> {
    return await fetchJson(`${BASE_URL}/overtime/metrics`);
  },

  async calculateOvertime(hours: number, multiplier = 1.5, baseRate = 20): Promise<any> {
    return fetchJson(`${BASE_URL}/overtime/calculate`, {
      method: 'POST',
      body: JSON.stringify({ hours, multiplier, baseRate }),
    });
  },

  async createOvertime(data: any): Promise<any> {
    return fetchJson(`${BASE_URL}/overtime`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateOvertimeStatus(id: string, status: string, approverName = 'Manager', comments?: string): Promise<any> {
    return fetchJson(`${BASE_URL}/overtime/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, approverName, comments }),
    });
  },

  // ================= REPLACEMENT =================
  async getReplacementRecords(params?: any): Promise<any[]> {
    const query = new URLSearchParams(params || {}).toString();
    const res = await fetchJson<any>(`${BASE_URL}/replacement${query ? `?${query}` : ''}`);
    return Array.isArray(res) ? res : res.items || [];
  },

  async getReplacementMetrics(): Promise<any> {
    return await fetchJson(`${BASE_URL}/replacement/metrics`);
  },

  async createReplacement(data: any): Promise<any> {
    return fetchJson(`${BASE_URL}/replacement`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateReplacementStatus(id: string, status: string, approverName = 'Manager', comments?: string): Promise<any> {
    return fetchJson(`${BASE_URL}/replacement/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, approverName, comments }),
    });
  },

  // ================= LEAVE SALARY =================
  async getLeaveSalaryRecords(params?: any): Promise<any[]> {
    const query = new URLSearchParams(params || {}).toString();
    const res = await fetchJson<any>(`${BASE_URL}/leave-salary${query ? `?${query}` : ''}`);
    return Array.isArray(res) ? res : res.items || [];
  },

  async getLeaveSalaryMetrics(): Promise<any> {
    return await fetchJson(`${BASE_URL}/leave-salary/metrics`);
  },

  async calculateLeaveSalary(daysEncashing: number, employeeId?: string, leaveType = 'Annual Leave'): Promise<any> {
    return fetchJson(`${BASE_URL}/leave-salary/calculate`, {
      method: 'POST',
      body: JSON.stringify({ daysEncashing, employeeId, leaveType }),
    });
  },

  async createLeaveSalary(data: any): Promise<any> {
    return fetchJson(`${BASE_URL}/leave-salary`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateLeaveSalaryStatus(id: string, status: string): Promise<any> {
    return fetchJson(`${BASE_URL}/leave-salary/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  // ================= TIME PAYROLL =================
  async getTimePayrollRecords(params?: any): Promise<any[]> {
    const query = new URLSearchParams(params || {}).toString();
    const res = await fetchJson<any>(`${BASE_URL}/payroll${query ? `?${query}` : ''}`);
    return Array.isArray(res) ? res : res.items || [];
  },

  async getTimePayrollSummary(): Promise<any> {
    return await fetchJson(`${BASE_URL}/payroll/summary`);
  },

  async calculateTimePayroll(month?: string): Promise<any> {
    return fetchJson(`${BASE_URL}/payroll/calculate`, {
      method: 'POST',
      body: JSON.stringify({ month }),
    });
  },

  async exportTimePayrollFeed(month?: string): Promise<any[]> {
    const query = month ? `?month=${encodeURIComponent(month)}` : '';
    return fetchJson<any[]>(`${BASE_URL}/payroll/export${query}`);
  },

  // ================= REPORTS =================
  async getProjectReport(params: { projectName?: string; fromDate?: string; toDate?: string; onlyApproved?: boolean }): Promise<any> {
    const query = new URLSearchParams();
    if (params.projectName) query.append('projectName', params.projectName);
    if (params.fromDate) query.append('fromDate', params.fromDate);
    if (params.toDate) query.append('toDate', params.toDate);
    if (params.onlyApproved !== undefined) query.append('onlyApproved', String(params.onlyApproved));
    return fetchJson(`${BASE_URL}/reports/project?${query.toString()}`);
  },

  async getEmployeeReport(params: { employeeName?: string; projectName?: string; activityName?: string; fromDate?: string; toDate?: string; onlyApproved?: boolean }): Promise<any> {
    const query = new URLSearchParams();
    if (params.employeeName) query.append('employeeName', params.employeeName);
    if (params.projectName) query.append('projectName', params.projectName);
    if (params.activityName) query.append('activityName', params.activityName);
    if (params.fromDate) query.append('fromDate', params.fromDate);
    if (params.toDate) query.append('toDate', params.toDate);
    if (params.onlyApproved !== undefined) query.append('onlyApproved', String(params.onlyApproved));
    return fetchJson(`${BASE_URL}/reports/employee?${query.toString()}`);
  },

  async getAttendanceSummaryReport(params: { employeeName?: string; jobTitle?: string; subUnit?: string; employmentStatus?: string; fromDate?: string; toDate?: string }): Promise<any> {
    const query = new URLSearchParams();
    if (params.employeeName) query.append('employeeName', params.employeeName);
    if (params.jobTitle) query.append('jobTitle', params.jobTitle);
    if (params.subUnit) query.append('subUnit', params.subUnit);
    if (params.employmentStatus) query.append('employmentStatus', params.employmentStatus);
    if (params.fromDate) query.append('fromDate', params.fromDate);
    if (params.toDate) query.append('toDate', params.toDate);
    return fetchJson(`${BASE_URL}/reports/attendance-summary?${query.toString()}`);
  },
};

export default timeService;
