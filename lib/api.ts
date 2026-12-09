/**
 * Oja Marketplace (buyer app) — API client.
 *
 * Every call carries the short-lived access token; on a 401 the client rotates the refresh token once
 * (single-flight) and replays the request. If that fails the session is cleared and the app returns to sign-in.
 * Tokens live in localStorage; the CSP in next.config.js is part of keeping that safe.
 */

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1').replace(/\/+$/, '');
export const WORKER_PORTAL_URL = process.env.NEXT_PUBLIC_WORKER_PORTAL_URL ?? 'http://localhost:3002';

const ACCESS_KEY = 'oja_buyer_access';
const REFRESH_KEY = 'oja_buyer_refresh';
export const LOGOUT_EVENT = 'oja:buyer-logout';

export class ApiError extends Error {
    constructor(message: string, public status: number, public code?: string) {
        super(message);
    }
}

const isBrowser = () => typeof window !== 'undefined';
const getAccess = () => (isBrowser() ? localStorage.getItem(ACCESS_KEY) : null);
const getRefresh = () => (isBrowser() ? localStorage.getItem(REFRESH_KEY) : null);

export function setTokens(access: string, refresh: string) {
    localStorage.setItem(ACCESS_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
}
export function clearTokens() {
    if (!isBrowser()) return;
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
}
export const hasSession = () => !!getRefresh();

let refreshing: Promise<boolean> | null = null;

async function rotateTokens(): Promise<boolean> {
    const refreshToken = getRefresh();
    if (!refreshToken) return false;
    try {
        const res = await fetch(`${API_URL}/auth/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken }),
        });
        if (!res.ok) return false;
        const data = await res.json();
        setTokens(data.accessToken, data.refreshToken);
        return true;
    } catch {
        return false;
    }
}

function refreshOnce(): Promise<boolean> {
    if (!refreshing) refreshing = rotateTokens().finally(() => { refreshing = null; });
    return refreshing;
}

async function parseError(res: Response): Promise<ApiError> {
    const body = await res.json().catch(() => null);
    const rawMsg = body?.message;
    const message = Array.isArray(rawMsg) ? rawMsg.join(', ') : rawMsg ?? res.statusText ?? 'Request failed';
    return new ApiError(message, res.status, body?.code);
}

type Init = Omit<RequestInit, 'body'> & { json?: unknown };

async function raw(path: string, init: Init = {}, retry = true): Promise<Response> {
    const headers = new Headers(init.headers);
    const token = getAccess();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    let body: string | undefined;
    if (init.json !== undefined) {
        headers.set('Content-Type', 'application/json');
        body = JSON.stringify(init.json);
    }
    const res = await fetch(`${API_URL}${path}`, { ...init, headers, body, cache: 'no-store' });
    if (res.status === 401 && retry && getRefresh() && !path.startsWith('/auth/')) {
        if (await refreshOnce()) return raw(path, init, false);
        clearTokens();
        if (isBrowser()) window.dispatchEvent(new Event(LOGOUT_EVENT));
    }
    return res;
}

async function request<T>(path: string, init: Init = {}): Promise<T> {
    const res = await raw(path, init);
    if (!res.ok) throw await parseError(res);
    if (res.status === 204) return undefined as T;
    const text = await res.text();
    return (text ? JSON.parse(text) : undefined) as T;
}

const qs = (params: Record<string, string | number | undefined | null>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') p.set(k, String(v));
    const s = p.toString();
    return s ? `?${s}` : '';
};

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');

// ─── Types ───────────────────────────────────────────────────────────────────

export interface Me {
    id: string;
    email: string;
    name: string | null;
    phone: string | null;
    role: 'buyer' | 'worker' | 'admin';
    twoFactorEnabled: boolean;
    emailVerifiedAt: string | null;
    createdAt: string;
}

export interface Paged<T> { items: T[]; total: number; page: number; pageSize: number }

export interface Category { id: string; name: string; description: string | null; icon: string | null }

export interface Worker {
    id: string;
    name: string;
    skills: string | null;
    bio: string | null;
    location: string | null;
    pricing: number | null;
    serviceRadius: number | null;
    rating: number | null;
    reviewCount: number;
    completedJobs: number;
    categories: { id: string; name: string }[];
    memberSince: string;
    verified: true;
}

export interface WorkerDetail extends Worker {
    reviews: { rating: number; comment: string | null; createdAt: string; reviewer: string }[];
}

export type BookingStatus = 'pending' | 'accepted' | 'delivered' | 'completed' | 'cancelled' | 'disputed';
export type EscrowStatus = 'unpaid' | 'held' | 'released' | 'refunded';

export interface Booking {
    id: string;
    status: BookingStatus;
    escrowStatus: EscrowStatus;
    price: number;
    commission: number;
    scheduledDate: string;
    notes: string | null;
    address: string | null;
    createdAt: string;
    deliveredAt: string | null;
    service: { id: string; name: string };
    buyer: { id: string; name: string | null };
    worker: { id: string; name: string | null };
    disputes: { id: string; status: string }[];
    reviews: { reviewerRole: string; rating: number }[];
}

export interface JobApplication {
    id: string;
    jobId: string;
    workerId: string;
    workerName: string;
    message: string;
    proposedBudget: number | null;
    status: 'pending' | 'accepted' | 'rejected';
    createdAt: string;
}

export interface PostedJob {
    id: string;
    title: string;
    categoryId: string;
    category: string;
    location: string;
    budget: number | null;
    scheduledDate: string | null;
    description: string | null;
    status: 'open' | 'assigned' | 'closed';
    createdAt: string;
    booking: { id: string; status: BookingStatus; escrowStatus: EscrowStatus } | null;
    applications: JobApplication[];
}

export interface Conversation {
    conversationId: string;
    userId: string;
    name: string;
    role?: string;
    lastMessage: string;
    lastMessageAt: string;
    unread: number;
}

export interface ChatMessage {
    id: string;
    senderId: string;
    receiverId: string;
    content: string;
    timestamp: string;
    readAt: string | null;
}

// ─── Auth ────────────────────────────────────────────────────────────────────

interface LoginResponse { accessToken: string; refreshToken: string; role: Me['role']; user: { id: string; email: string; name?: string; role: Me['role'] } }

async function authPost(path: string, json: unknown): Promise<LoginResponse> {
    const res = await fetch(`${API_URL}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(json) });
    if (!res.ok) throw await parseError(res);
    return res.json();
}

/** Signs in; workers are told to use the worker portal and never get a buyer session. */
export async function login(email: string, password: string, code?: string) {
    const data = await authPost('/auth/login', { email, password, ...(code ? { code } : {}) });
    if (data.role !== 'buyer') {
        await fetch(`${API_URL}/auth/logout`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: data.refreshToken }) }).catch(() => undefined);
        throw new ApiError(data.role === 'worker' ? 'This is a worker account. Please sign in on the Oja worker portal.' : 'This account cannot sign in here.', 403, 'WRONG_PORTAL');
    }
    setTokens(data.accessToken, data.refreshToken);
}

export async function register(input: { email: string; password: string; name: string; phone?: string }) {
    const data = await authPost('/auth/register', { ...input, role: 'buyer' });
    setTokens(data.accessToken, data.refreshToken);
}

export async function logout() {
    const refreshToken = getRefresh();
    try {
        if (refreshToken) await raw('/auth/logout', { method: 'POST', json: { refreshToken } }, false);
    } catch {
        /* local session is cleared regardless */
    } finally {
        clearTokens();
    }
}

export const forgotPassword = (email: string) =>
    request<{ message: string }>('/auth/forgot-password', { method: 'POST', json: { emailOrPhone: email } });
export const resetPassword = (token: string, newPassword: string) =>
    request<{ message: string }>('/auth/reset-password', { method: 'POST', json: { token, newPassword } });
export const verifyEmail = (token: string) =>
    request<{ message: string; verified: true }>('/auth/verify-email', { method: 'POST', json: { token } });
export const resendVerification = () =>
    request<{ message: string; verified: boolean }>('/auth/resend-verification', { method: 'POST' });
export const changePassword = (currentPassword: string, newPassword: string) =>
    request<{ message: string }>('/auth/change-password', { method: 'POST', json: { currentPassword, newPassword } });
export const logoutEverywhere = () => request<{ message: string }>('/auth/logout-all', { method: 'POST' });
export const startTwoFactor = () => request<{ secret: string; qrCodeDataUrl: string }>('/auth/2fa/enable', { method: 'POST' });
export const confirmTwoFactor = (code: string) => request<{ message: string }>('/auth/2fa/verify', { method: 'POST', json: { code } });
export const disableTwoFactor = (code: string) => request<{ message: string }>('/auth/2fa/disable', { method: 'POST', json: { code } });

// ─── Account ─────────────────────────────────────────────────────────────────

export const getMe = () => request<Me>('/users/me');
export const updateMe = (dto: { name?: string; phone?: string }) => request<Me>('/users/me', { method: 'PATCH', json: dto });
export const getNotificationPreferences = () => request<{ channel: string; eventType: string; enabled: boolean }[]>('/users/me/notification-preferences');
export const setNotificationPreference = (eventType: string, enabled: boolean) =>
    request('/users/me/notification-preferences', { method: 'PATCH', json: { channel: 'email', eventType, enabled } });
export const exportMyData = () => request<unknown>('/users/me/export');
export const deactivateAccount = () => request<{ message: string }>('/users/me/deactivate', { method: 'PATCH' });
export const deleteAccount = () => request<{ message?: string }>('/users/me', { method: 'DELETE' });
export const reportUser = (id: string, reason: string, context: 'profile' | 'chat' | 'review') =>
    request(`/users/${id}/report`, { method: 'POST', json: { reason, context } });
export const blockUser = (id: string) => request(`/users/${id}/block`, { method: 'POST' });

// ─── Discovery ───────────────────────────────────────────────────────────────

export const getCategories = () => request<Category[]>('/categories');
export const getWorkers = (p: { q?: string; categoryId?: string; location?: string; sort?: string; page?: number; limit?: number }) =>
    request<Paged<Worker>>(`/workers${qs(p)}`);
export const getWorker = (id: string) => request<WorkerDetail>(`/workers/${id}`);

// ─── Bookings & payments ─────────────────────────────────────────────────────

export const createBooking = (dto: { workerId: string; serviceId: string; scheduledDate: string; price: number; notes?: string; address?: string }) =>
    request<Booking>('/bookings', { method: 'POST', json: dto });
export const getBuyerBookings = () => request<Booking[]>('/bookings/buyer');
export const updateBookingStatus = (id: string, status: BookingStatus, reason?: string) =>
    request<Booking>(`/bookings/${id}/status`, { method: 'PATCH', json: { status, reason } });
export const openDispute = (id: string, reason: string) => request(`/bookings/${id}/dispute`, { method: 'POST', json: { reason } });
export const reviewBooking = (id: string, rating: number, comment?: string) =>
    request(`/bookings/${id}/review`, { method: 'POST', json: { rating, comment } });

export const initializePayment = (bookingId: string) =>
    request<{ authorizationUrl: string; reference: string; amount: number; currency: string }>('/payments/initialize', { method: 'POST', json: { bookingId } });
export const verifyPayment = (reference: string) =>
    request<{ paymentStatus: 'pending' | 'success' | 'failed'; booking: Booking }>(`/payments/verify/${encodeURIComponent(reference)}`);
/** Buyer confirms the work: releases escrow to the worker. The idempotency key makes a double-click harmless. */
export const releaseEscrow = (bookingId: string) =>
    request<unknown>('/payments/release', { method: 'POST', json: { bookingId }, headers: { 'idempotency-key': `release-${bookingId}` } });

// ─── Jobs ────────────────────────────────────────────────────────────────────

export const createPostedJob = (dto: { title: string; categoryId: string; location: string; budget?: number; scheduledDate?: string; description?: string }) =>
    request<PostedJob>('/jobs', { method: 'POST', json: dto });
export const getMyPostedJobs = () => request<PostedJob[]>('/jobs/my');
export const updateJobApplicationStatus = (jobId: string, appId: string, status: 'accepted' | 'rejected') =>
    request<unknown>(`/jobs/${jobId}/applications/${appId}`, { method: 'PATCH', json: { status } });
export const closeJob = (jobId: string) => request<unknown>(`/jobs/${jobId}/close`, { method: 'PATCH' });

// ─── Chat (REST; the UI polls) ───────────────────────────────────────────────

export const getConversations = () => request<Conversation[]>('/chat/conversations');
export const getMessages = (userId: string) => request<ChatMessage[]>(`/chat/conversations/${userId}`);
export const sendMessage = (receiverId: string, content: string) => request<ChatMessage>('/chat/messages', { method: 'POST', json: { receiverId, content } });
export const markConversationRead = (userId: string) => request(`/chat/conversations/${userId}/read`, { method: 'PATCH' });
