const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000';

export type User = {
  id: string;
  name: string;
  email: string;
  points: number;
  credits: number;
  cloudGb: number;
};

export type Product = {
  id: string;
  name: string;
  description: string;
  type: string;
  credits: number;
  cloudGb: number;
  priceCents: number;
  validityDays: number;
};

export type Reward = {
  id: string;
  title: string;
  description: string;
  pointsCost: number;
  credits: number;
  cloudGb: number;
  scope: string;
};

export type Order = {
  id: string;
  orderNo: string;
  amountCents: number;
  status: string;
  createdAt: string;
  paidAt?: string;
  product: Product;
};

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined)
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await res.json() : await res.text();
  if (!res.ok) throw new Error(typeof payload === 'string' ? payload : payload.error || 'Request failed');
  return payload as T;
}

export const yuan = (cents: number) => `¥${(cents / 100).toFixed(2)}`;
