import { FinancialIncentive, EmployeeDevelopment, HealthWellness, WorkplaceLifeBalance, WellnessStatsSummary, BonusStatus, ClaimStatus, FringeClaimStatus, MentorshipStatus, CertificationStatus } from '../types/wellness.types';

const VITE_API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '');
const BASE_URL = `${VITE_API_URL}/wellness`;

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error((errorBody as any).message || `HTTP error! status: ${res.status}`);
  }
  const json = await res.json();
  return (json.data !== undefined ? json.data : json) as T;
}

// ========================= STATS SUMMARY =========================

export const wellnessStatsService = {
  async getSummaryStats(): Promise<WellnessStatsSummary> {
    return await fetchJson<WellnessStatsSummary>(`${BASE_URL}/stats/summary`);
  },
};

// ========================= FINANCIAL INCENTIVES =========================

export const wellnessFinancialService = {
  async getMyIncentives(employeeId: string): Promise<FinancialIncentive> {
    return await fetchJson<FinancialIncentive>(`${BASE_URL}/financial-incentives/${employeeId}`);
  },

  async createEsopGrant(employeeId: string, data: { shares: number; grantPrice: number; currentFMV?: number; grantDate?: string }): Promise<FinancialIncentive> {
    return fetchJson<FinancialIncentive>(`${BASE_URL}/financial-incentives/${employeeId}/esop-grant`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async exerciseEsop(employeeId: string, trancheNumber: number): Promise<FinancialIncentive> {
    return fetchJson<FinancialIncentive>(`${BASE_URL}/financial-incentives/${employeeId}/exercise-esop`, {
      method: 'POST',
      body: JSON.stringify({ trancheNumber }),
    });
  },

  async updateBonusStatus(employeeId: string, bonusStatus: BonusStatus): Promise<FinancialIncentive> {
    return fetchJson<FinancialIncentive>(`${BASE_URL}/financial-incentives/${employeeId}/bonus-status`, {
      method: 'PATCH',
      body: JSON.stringify({ bonusStatus }),
    });
  },

  async addBonusPlan(employeeId: string, data: object): Promise<FinancialIncentive> {
    return fetchJson<FinancialIncentive>(`${BASE_URL}/financial-incentives/${employeeId}/bonus-plans`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateBonusPlanStatus(employeeId: string, planId: string, status: BonusStatus): Promise<FinancialIncentive> {
    return fetchJson<FinancialIncentive>(`${BASE_URL}/financial-incentives/${employeeId}/bonus-plans/${planId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  async addIncentive(employeeId: string, data: object): Promise<FinancialIncentive> {
    return fetchJson<FinancialIncentive>(`${BASE_URL}/financial-incentives/${employeeId}/incentives`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateIncentiveStatus(employeeId: string, incentiveId: string, status: string): Promise<FinancialIncentive> {
    return fetchJson<FinancialIncentive>(`${BASE_URL}/financial-incentives/${employeeId}/incentives/${incentiveId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  async addLiteracyProgram(employeeId: string, data: object): Promise<FinancialIncentive> {
    return fetchJson<FinancialIncentive>(`${BASE_URL}/financial-incentives/${employeeId}/literacy-programs`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async enrollLiteracyProgram(employeeId: string, programId: string, registered = true): Promise<FinancialIncentive> {
    return fetchJson<FinancialIncentive>(`${BASE_URL}/financial-incentives/${employeeId}/literacy-programs/${programId}/enroll`, {
      method: 'POST',
      body: JSON.stringify({ registered }),
    });
  },

  async update(employeeId: string, data: Partial<FinancialIncentive>): Promise<FinancialIncentive> {
    return fetchJson<FinancialIncentive>(`${BASE_URL}/financial-incentives/${employeeId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
};

// ========================= EMPLOYEE DEVELOPMENT =========================

export const wellnessDevelopmentService = {
  async getMyDevelopment(employeeId: string): Promise<EmployeeDevelopment> {
    return await fetchJson<EmployeeDevelopment>(`${BASE_URL}/employee-development/${employeeId}`);
  },

  async addProgram(employeeId: string, programData: object): Promise<EmployeeDevelopment> {
    return fetchJson<EmployeeDevelopment>(`${BASE_URL}/employee-development/${employeeId}/programs`, {
      method: 'POST',
      body: JSON.stringify(programData),
    });
  },

  async updateProgram(employeeId: string, programId: string, data: object): Promise<EmployeeDevelopment> {
    return fetchJson<EmployeeDevelopment>(`${BASE_URL}/employee-development/${employeeId}/programs/${programId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteProgram(employeeId: string, programId: string): Promise<EmployeeDevelopment> {
    return fetchJson<EmployeeDevelopment>(`${BASE_URL}/employee-development/${employeeId}/programs/${programId}`, {
      method: 'DELETE',
    });
  },

  async addCertification(employeeId: string, certData: object): Promise<EmployeeDevelopment> {
    return fetchJson<EmployeeDevelopment>(`${BASE_URL}/employee-development/${employeeId}/certifications`, {
      method: 'POST',
      body: JSON.stringify(certData),
    });
  },

  async updateCertification(employeeId: string, certId: string, data: { status?: CertificationStatus; verifiedBy?: string; expiryDate?: string }): Promise<EmployeeDevelopment> {
    return fetchJson<EmployeeDevelopment>(`${BASE_URL}/employee-development/${employeeId}/certifications/${certId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  async deleteCertification(employeeId: string, certId: string): Promise<EmployeeDevelopment> {
    return fetchJson<EmployeeDevelopment>(`${BASE_URL}/employee-development/${employeeId}/certifications/${certId}`, {
      method: 'DELETE',
    });
  },

  async requestMentorship(employeeId: string, data: object): Promise<EmployeeDevelopment> {
    return fetchJson<EmployeeDevelopment>(`${BASE_URL}/employee-development/${employeeId}/mentorship/request`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async addMentorshipSession(employeeId: string, data: object): Promise<EmployeeDevelopment> {
    return fetchJson<EmployeeDevelopment>(`${BASE_URL}/employee-development/${employeeId}/mentorship/sessions`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateMentorshipStatus(employeeId: string, status: MentorshipStatus, feedback?: string): Promise<EmployeeDevelopment> {
    return fetchJson<EmployeeDevelopment>(`${BASE_URL}/employee-development/${employeeId}/mentorship/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, mentorFeedback: feedback }),
    });
  },

  async addCareerGoal(employeeId: string, data: object): Promise<EmployeeDevelopment> {
    return fetchJson<EmployeeDevelopment>(`${BASE_URL}/employee-development/${employeeId}/career-goals`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateCareerGoal(employeeId: string, goalId: string, data: object): Promise<EmployeeDevelopment> {
    return fetchJson<EmployeeDevelopment>(`${BASE_URL}/employee-development/${employeeId}/career-goals/${goalId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  async deleteCareerGoal(employeeId: string, goalId: string): Promise<EmployeeDevelopment> {
    return fetchJson<EmployeeDevelopment>(`${BASE_URL}/employee-development/${employeeId}/career-goals/${goalId}`, {
      method: 'DELETE',
    });
  },

  async update(employeeId: string, data: Partial<EmployeeDevelopment>): Promise<EmployeeDevelopment> {
    return fetchJson<EmployeeDevelopment>(`${BASE_URL}/employee-development/${employeeId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
};

// ========================= HEALTH & WELLNESS =========================

export const wellnessHealthService = {
  async getMyHealth(employeeId: string): Promise<HealthWellness> {
    return await fetchJson<HealthWellness>(`${BASE_URL}/health/${employeeId}`);
  },

  async submitClaim(employeeId: string, claimData: object): Promise<HealthWellness> {
    return fetchJson<HealthWellness>(`${BASE_URL}/health/${employeeId}/claims`, {
      method: 'POST',
      body: JSON.stringify(claimData),
    });
  },

  async updateClaimStatus(
    employeeId: string,
    claimId: string,
    status: ClaimStatus,
    rejectionReason?: string
  ): Promise<HealthWellness> {
    return fetchJson<HealthWellness>(`${BASE_URL}/health/${employeeId}/claims/${claimId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, rejectionReason }),
    });
  },

  async addDependent(employeeId: string, dependent: object): Promise<HealthWellness> {
    return fetchJson<HealthWellness>(`${BASE_URL}/health/${employeeId}/dependents`, {
      method: 'POST',
      body: JSON.stringify(dependent),
    });
  },

  async updateDependent(employeeId: string, dependentId: string, data: object): Promise<HealthWellness> {
    return fetchJson<HealthWellness>(`${BASE_URL}/health/${employeeId}/dependents/${dependentId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async removeDependent(employeeId: string, dependentId: string): Promise<HealthWellness> {
    return fetchJson<HealthWellness>(`${BASE_URL}/health/${employeeId}/dependents/${dependentId}`, {
      method: 'DELETE',
    });
  },

  async bookCounselling(employeeId: string, data: object): Promise<HealthWellness> {
    return fetchJson<HealthWellness>(`${BASE_URL}/health/${employeeId}/counselling/book`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async cancelCounselling(employeeId: string, appointmentId: string): Promise<HealthWellness> {
    return fetchJson<HealthWellness>(`${BASE_URL}/health/${employeeId}/counselling/${appointmentId}/cancel`, {
      method: 'PATCH',
    });
  },

  async logFitnessActivity(employeeId: string, data: object): Promise<HealthWellness> {
    return fetchJson<HealthWellness>(`${BASE_URL}/health/${employeeId}/fitness/log`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async enrollFitnessChallenge(employeeId: string, challengeName: string, stepsGoal: number): Promise<HealthWellness> {
    return fetchJson<HealthWellness>(`${BASE_URL}/health/${employeeId}/fitness/enroll`, {
      method: 'POST',
      body: JSON.stringify({ challengeName, stepsGoal }),
    });
  },

  async update(employeeId: string, data: Partial<HealthWellness>): Promise<HealthWellness> {
    return fetchJson<HealthWellness>(`${BASE_URL}/health/${employeeId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
};

// ========================= WORKPLACE LIFE BALANCE =========================

export const wellnessWorkplaceService = {
  async getMyWorkplace(employeeId: string): Promise<WorkplaceLifeBalance> {
    return await fetchJson<WorkplaceLifeBalance>(`${BASE_URL}/workplace-balance/${employeeId}`);
  },

  async requestScheduleChange(employeeId: string, data: object): Promise<WorkplaceLifeBalance> {
    return fetchJson<WorkplaceLifeBalance>(`${BASE_URL}/workplace-balance/${employeeId}/schedule-requests`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async reviewScheduleChange(employeeId: string, requestId: string, status: 'Approved' | 'Rejected'): Promise<WorkplaceLifeBalance> {
    return fetchJson<WorkplaceLifeBalance>(`${BASE_URL}/workplace-balance/${employeeId}/schedule-requests/${requestId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  async requestPaidLeave(employeeId: string, data: object): Promise<WorkplaceLifeBalance> {
    return fetchJson<WorkplaceLifeBalance>(`${BASE_URL}/workplace-balance/${employeeId}/leave-requests`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async reviewPaidLeave(employeeId: string, leaveId: string, status: 'Approved' | 'Rejected', rejectionReason?: string): Promise<WorkplaceLifeBalance> {
    return fetchJson<WorkplaceLifeBalance>(`${BASE_URL}/workplace-balance/${employeeId}/leave-requests/${leaveId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, rejectionReason }),
    });
  },

  async requestAccommodation(employeeId: string, data: object): Promise<WorkplaceLifeBalance> {
    return fetchJson<WorkplaceLifeBalance>(`${BASE_URL}/workplace-balance/${employeeId}/accommodation-requests`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async reviewAccommodation(employeeId: string, requestId: string, status: 'Approved' | 'Rejected' | 'Allocated', allocatedRoomNumber?: string): Promise<WorkplaceLifeBalance> {
    return fetchJson<WorkplaceLifeBalance>(`${BASE_URL}/workplace-balance/${employeeId}/accommodation-requests/${requestId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, allocatedRoomNumber }),
    });
  },

  async requestChildCare(employeeId: string, data: object): Promise<WorkplaceLifeBalance> {
    return fetchJson<WorkplaceLifeBalance>(`${BASE_URL}/workplace-balance/${employeeId}/childcare-requests`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async reviewChildCare(employeeId: string, requestId: string, status: 'Approved' | 'Rejected' | 'Enrolled'): Promise<WorkplaceLifeBalance> {
    return fetchJson<WorkplaceLifeBalance>(`${BASE_URL}/workplace-balance/${employeeId}/childcare-requests/${requestId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  async createFamilyEvent(employeeId: string, data: object): Promise<WorkplaceLifeBalance> {
    return fetchJson<WorkplaceLifeBalance>(`${BASE_URL}/workplace-balance/${employeeId}/family-events`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async registerFamilyEvent(employeeId: string, eventName: string): Promise<WorkplaceLifeBalance> {
    return fetchJson<WorkplaceLifeBalance>(`${BASE_URL}/workplace-balance/${employeeId}/family-events/register`, {
      method: 'POST',
      body: JSON.stringify({ eventName }),
    });
  },

  async requestFamilySupport(employeeId: string, data: object): Promise<WorkplaceLifeBalance> {
    return fetchJson<WorkplaceLifeBalance>(`${BASE_URL}/workplace-balance/${employeeId}/family-support`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async submitFringeClaim(employeeId: string, claimData: object): Promise<WorkplaceLifeBalance> {
    return fetchJson<WorkplaceLifeBalance>(`${BASE_URL}/workplace-balance/${employeeId}/fringe-claims`, {
      method: 'POST',
      body: JSON.stringify(claimData),
    });
  },

  async updateFringeClaimStatus(
    employeeId: string,
    claimId: string,
    status: FringeClaimStatus,
    rejectionReason?: string
  ): Promise<WorkplaceLifeBalance> {
    return fetchJson<WorkplaceLifeBalance>(`${BASE_URL}/workplace-balance/${employeeId}/fringe-claims/${claimId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, rejectionReason }),
    });
  },

  async applyChildCareStipend(employeeId: string): Promise<WorkplaceLifeBalance> {
    return fetchJson<WorkplaceLifeBalance>(`${BASE_URL}/workplace-balance/${employeeId}/childcare-stipend`, {
      method: 'POST',
    });
  },

  async update(employeeId: string, data: Partial<WorkplaceLifeBalance>): Promise<WorkplaceLifeBalance> {
    return fetchJson<WorkplaceLifeBalance>(`${BASE_URL}/workplace-balance/${employeeId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
};
