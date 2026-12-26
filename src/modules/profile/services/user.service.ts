import type {
  UserProfile,
  StorageUsage,
  SecurityIssue,
  ActivityControl,
  ContactItem,
  SubscriptionItem,
  HelpArticle,
} from '../types/user.types'

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '')
const PROFILE_URL = `${API_BASE}/profile`

// Helper – normalise a raw backend record to a UserProfile shape
function normaliseProfile(raw: any): UserProfile {
  return {
    id: raw.id || raw._id || '',
    name: raw.name || '',
    nickname: raw.nickname || '',
    email: raw.email || '',
    phone: raw.phone || '',
    avatarText: raw.avatarText || (raw.name ? raw.name.charAt(0).toUpperCase() : '?'),
    birthday: raw.birthday || '',
    gender: raw.gender || '',
    passwordLastChanged: raw.passwordLastChanged || '',
  }
}

class UserService {
  // ─── Profile ─────────────────────────────────────────────────────────────

  async getUserProfile(): Promise<UserProfile> {
    const res = await fetch(`${PROFILE_URL}`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const json = await res.json()
    return normaliseProfile(json.data)
  }

  async updateUserProfile(updates: Partial<UserProfile>): Promise<UserProfile> {
    const res = await fetch(`${PROFILE_URL}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    })
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}))
      throw new Error(errJson?.error?.message || `HTTP ${res.status}: Failed to update profile`)
    }
    const json = await res.json()
    return normaliseProfile(json.data)
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    const res = await fetch(`${PROFILE_URL}/password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    })
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}))
      throw new Error(errJson?.error?.message || `HTTP ${res.status}: Failed to change password`)
    }
  }

  // ─── Storage ─────────────────────────────────────────────────────────────

  async getStorageUsage(): Promise<StorageUsage> {
    const res = await fetch(`${PROFILE_URL}/storage`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const json = await res.json()
    return json.data as StorageUsage
  }

  // ─── Security ─────────────────────────────────────────────────────────────

  async getSecurityIssues(): Promise<SecurityIssue[]> {
    const res = await fetch(`${PROFILE_URL}/security`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const json = await res.json()
    return (json.data?.issues || []) as SecurityIssue[]
  }

  async getSecuritySettings(): Promise<{ twoStepVerification: boolean; lessSecureApps: boolean; phoneSignIn: boolean }> {
    try {
      const res = await fetch(`${PROFILE_URL}/security`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      return {
        twoStepVerification: json.data?.twoStepVerification ?? false,
        lessSecureApps: json.data?.lessSecureApps ?? false,
        phoneSignIn: json.data?.phoneSignIn ?? false,
      }
    } catch {
      return { twoStepVerification: false, lessSecureApps: false, phoneSignIn: false }
    }
  }

  async updateSecuritySettings(updates: { twoStepVerification?: boolean; lessSecureApps?: boolean; phoneSignIn?: boolean }): Promise<void> {
    const res = await fetch(`${PROFILE_URL}/security`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    })
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}))
      throw new Error(errJson?.error?.message || `HTTP ${res.status}: Failed to update security settings`)
    }
  }

  // ─── Activity Controls / Preferences ─────────────────────────────────────

  async getActivityControls(): Promise<ActivityControl[]> {
    const res = await fetch(`${PROFILE_URL}/preferences`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const json = await res.json()
    return (json.data?.activityControls || []) as ActivityControl[]
  }

  async updateActivityControls(activityControls: ActivityControl[]): Promise<void> {
    const res = await fetch(`${PROFILE_URL}/preferences`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activityControls }),
    })
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}))
      throw new Error(errJson?.error?.message || `HTTP ${res.status}: Failed to update activity controls`)
    }
  }

  // ─── Contacts ─────────────────────────────────────────────────────────────

  async getContacts(): Promise<ContactItem[]> {
    const res = await fetch(`${PROFILE_URL}/contacts`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const json = await res.json()
    return (json.data || []) as ContactItem[]
  }

  // ─── Subscriptions ────────────────────────────────────────────────────────

  async getSubscriptions(): Promise<SubscriptionItem[]> {
    const res = await fetch(`${PROFILE_URL}/subscriptions`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const json = await res.json()
    return (json.data || []) as SubscriptionItem[]
  }

  // ─── Help Articles ────────────────────────────────────────────────────────

  async getHelpArticles(): Promise<HelpArticle[]> {
    const res = await fetch(`${PROFILE_URL}/help`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const json = await res.json()
    return (json.data || []) as HelpArticle[]
  }
}

export const userService = new UserService()
