import type { ChitSummary, ChitType, DashboardSummary, PaymentMode, ReceiptData } from '@/types';

/**
 * Centralized typed API client matching cracker shop's src/lib/api-client.ts pattern.
 */
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: 'same-origin',
    headers: {
      ...(init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(init?.headers || {}),
    },
    ...init,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (typeof data?.message === 'string') message = data.message;
      else if (typeof data?.error === 'string') message = data.error;
    } catch {
      // keep fallback
    }
    const err = new Error(message) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return (await res.json()) as T;
}

export const apiClient = {
  login: (mobile: string, password: string) =>
    request<{ accessToken: string; user: any }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ mobile, password }),
    }),
  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  me: () => request<any>('/api/auth/me'),
  health: () => request<{ status: string; database: string; latencyMs: number }>('/api/health'),
  getDashboard: () => request<DashboardSummary>('/api/dashboard/summary'),
  listChits: (type?: string) =>
    request<ChitSummary[]>(type && type !== 'All' ? `/api/chits?type=${encodeURIComponent(type)}` : '/api/chits'),
  createChit: (payload: {
    title: string;
    type: ChitType;
    instalmentAmount: number;
    duration: number;
    startDate: string;
    collectByDay?: number;
    inChargeId: string;
  }) => request<ChitSummary>('/api/chits', { method: 'POST', body: JSON.stringify(payload) }),
  collectPayment: (payload: { enrolmentId: string; amount: number; mode: PaymentMode; note?: string }) =>
    request<ReceiptData>('/api/collections/pay', { method: 'POST', body: JSON.stringify(payload) }),
  cancelPayment: (paymentId: string, reason: string) =>
    request(`/api/collections/payments/${paymentId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  getSettlement: () => request<any>('/api/settlement'),
  saveSettlement: (payload: {
    totalCounted: number;
    expectedCash: number;
    denominations: Record<number, string>;
    note?: string;
  }) => request('/api/settlement', { method: 'POST', body: JSON.stringify(payload) }),
};
