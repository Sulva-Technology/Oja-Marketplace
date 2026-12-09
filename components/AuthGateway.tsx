'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as api from '@/lib/api';
import { passwordOk, PASSWORD_HINT } from '@/lib/format';
import { Mail, Lock, Eye, EyeOff, ArrowRight, ShieldCheck, CheckCircle, User, KeyRound, ArrowLeft, Phone } from 'lucide-react';

/** Base URL of the public site that hosts /terms and /privacy. Links are shown only when it is configured. */
const SITE_URL = (process.env.NEXT_PUBLIC_LANDING_URL ?? '').replace(/\/+$/, '');

function LegalNote() {
    const link = 'underline underline-offset-2 font-semibold';
    return (
        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-tight">
            By creating an account you agree to Oja&apos;s{' '}
            {SITE_URL ? <a href={`${SITE_URL}/terms`} target="_blank" rel="noopener noreferrer" className={link}>Terms of Service</a> : 'Terms of Service'} and{' '}
            {SITE_URL ? <a href={`${SITE_URL}/privacy`} target="_blank" rel="noopener noreferrer" className={link}>Privacy Policy</a> : 'Privacy Policy'}.
        </p>
    );
}

interface AuthGatewayProps {
    /** Called after a session has been created, so the provider can load the user. */
    onAuthSuccess?: () => Promise<void> | void;
    isGatewayMode?: boolean;
}

type Mode = 'signin' | 'signup' | 'forgot' | 'sent';

const inputCls =
    'w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl py-3 pl-10 pr-4 text-xs font-medium text-zinc-900 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-primary placeholder-zinc-400';
const labelCls = 'block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5';
const primaryBtn =
    'w-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 font-bold py-3.5 px-4 rounded-xl text-xs hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-all flex items-center justify-center gap-2 shadow-lg active:scale-95 disabled:opacity-50';

export default function AuthGateway({ onAuthSuccess, isGatewayMode = false }: AuthGatewayProps) {
    const router = useRouter();
    const [mode, setMode] = useState<Mode>('signin');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [code, setCode] = useState('');
    const [needsCode, setNeedsCode] = useState(false);
    const [fullName, setFullName] = useState('');
    const [phone, setPhone] = useState('');

    const switchMode = (m: Mode) => {
        setMode(m);
        setError(null);
        setNeedsCode(false);
        setCode('');
    };

    const finish = async () => {
        if (onAuthSuccess) await onAuthSuccess();
        else router.push('/');
    };

    const handleSignIn = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            await api.login(email.trim(), password, needsCode ? code : undefined);
            await finish();
        } catch (err) {
            if (err instanceof api.ApiError && err.code === '2FA_REQUIRED') setNeedsCode(true);
            else if (err instanceof api.ApiError && err.code === '2FA_INVALID') setError('That code is not valid. Check your authenticator app and try again.');
            else if (err instanceof api.ApiError && err.status === 429) setError('Too many attempts. Please wait a minute and try again.');
            else setError(api.errorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    const handleSignUp = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!passwordOk(password)) {
            setError(PASSWORD_HINT + '.');
            return;
        }
        setLoading(true);
        setError(null);
        try {
            await api.register({ email: email.trim(), password, name: fullName.trim(), phone: phone.trim() || undefined });
            await finish();
        } catch (err) {
            setError(api.errorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    const handleForgot = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            await api.forgotPassword(email.trim());
            switchMode('sent');
        } catch (err) {
            setError(api.errorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    const passwordField = (id: string, autoComplete: string) => (
        <div className="relative">
            <input
                id={id}
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete={autoComplete}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                disabled={needsCode}
                className={`${inputCls} pr-10`}
            />
            <Lock className="w-4 h-4 text-zinc-500 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 dark:text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200">
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
        </div>
    );

    return (
        <main className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex flex-col justify-between py-8 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none -translate-y-1/2" />
            <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl pointer-events-none translate-y-1/2" />

            <div className="max-w-md w-full mx-auto flex items-center justify-between z-10">
                <div className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center shadow-md">
                        <span className="text-white font-black text-xl leading-none">O</span>
                    </div>
                    <div className="flex flex-col">
                        <span className="text-2xl font-black tracking-tight text-zinc-900 dark:text-white">Oja</span>
                        <span className="text-[10px] uppercase font-bold text-zinc-500 dark:text-zinc-400 -mt-1 tracking-widest">Marketplace</span>
                    </div>
                </div>
                {!isGatewayMode ? (
                    <Link href="/" className="text-xs font-bold text-zinc-500 dark:text-zinc-400 hover:text-primary transition-colors flex items-center gap-1">
                        <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
                    </Link>
                ) : (
                    <div className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-900 px-3 py-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Escrow-protected payments
                    </div>
                )}
            </div>

            <div className="max-w-md w-full mx-auto my-8 z-10">
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-xl">
                    {error && (
                        <p role="alert" className="mb-4 text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900/40 rounded-xl p-3">
                            {error}
                        </p>
                    )}

                    {mode === 'signin' && (
                        <div className="space-y-6">
                            <div>
                                <h2 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight">Welcome back</h2>
                                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Sign in to manage your bookings and messages.</p>
                            </div>
                            <form onSubmit={handleSignIn} className="space-y-4">
                                <div>
                                    <label htmlFor="si-email" className={labelCls}>Email address</label>
                                    <div className="relative">
                                        <input id="si-email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" disabled={needsCode} className={inputCls} />
                                        <Mail className="w-4 h-4 text-zinc-500 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    </div>
                                </div>
                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <label htmlFor="si-password" className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Password</label>
                                        <button type="button" onClick={() => switchMode('forgot')} className="text-xs font-bold text-primary dark:text-teal-400 hover:underline">Forgot password?</button>
                                    </div>
                                    {passwordField('si-password', 'current-password')}
                                </div>
                                {needsCode && (
                                    <div>
                                        <label htmlFor="si-code" className={labelCls}>Authenticator code</label>
                                        <input id="si-code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="000000" className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl py-3 text-center tracking-[0.4em] text-lg font-bold outline-none focus:ring-2 focus:ring-primary" />
                                    </div>
                                )}
                                <button type="submit" disabled={loading} className={primaryBtn}>
                                    {loading ? 'Signing in…' : (<><span>{needsCode ? 'Verify and sign in' : 'Sign in'}</span><ArrowRight className="w-4 h-4" /></>)}
                                </button>
                            </form>
                            <div className="text-center pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs text-zinc-500 dark:text-zinc-400 space-y-2">
                                <div>
                                    New to Oja?{' '}
                                    <button type="button" onClick={() => switchMode('signup')} className="font-bold text-primary dark:text-teal-400 hover:underline">Create a buyer account</button>
                                </div>
                                <div>
                                    Offer services?{' '}
                                    <a href={api.WORKER_PORTAL_URL} className="font-bold text-primary dark:text-teal-400 hover:underline">Go to the worker portal</a>
                                </div>
                            </div>
                        </div>
                    )}

                    {mode === 'signup' && (
                        <div className="space-y-6">
                            <div>
                                <h2 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight">Create your account</h2>
                                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Book verified local pros, with your money held safely in escrow.</p>
                            </div>
                            <form onSubmit={handleSignUp} className="space-y-4">
                                <div>
                                    <label htmlFor="su-name" className={labelCls}>Full name</label>
                                    <div className="relative">
                                        <input id="su-name" required minLength={2} maxLength={100} autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Amaka Okafor" className={inputCls} />
                                        <User className="w-4 h-4 text-zinc-500 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    </div>
                                </div>
                                <div>
                                    <label htmlFor="su-email" className={labelCls}>Email address</label>
                                    <div className="relative">
                                        <input id="su-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className={inputCls} />
                                        <Mail className="w-4 h-4 text-zinc-500 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    </div>
                                </div>
                                <div>
                                    <label htmlFor="su-phone" className={labelCls}>Phone (optional)</label>
                                    <div className="relative">
                                        <input id="su-phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+234 801 234 5678" className={inputCls} />
                                        <Phone className="w-4 h-4 text-zinc-500 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    </div>
                                </div>
                                <div>
                                    <label htmlFor="su-password" className={labelCls}>Create password</label>
                                    {passwordField('su-password', 'new-password')}
                                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">{PASSWORD_HINT}.</p>
                                </div>
                                <LegalNote />
                                <button type="submit" disabled={loading} className="w-full bg-primary hover:bg-teal-600 text-white font-bold py-3.5 px-4 rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-lg active:scale-95 disabled:opacity-50">
                                    {loading ? 'Creating account…' : (<><span>Create account</span><ArrowRight className="w-4 h-4" /></>)}
                                </button>
                            </form>
                            <div className="text-center pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs text-zinc-500 dark:text-zinc-400">
                                Already have an account?{' '}
                                <button type="button" onClick={() => switchMode('signin')} className="font-bold text-primary dark:text-teal-400 hover:underline">Sign in</button>
                            </div>
                        </div>
                    )}

                    {mode === 'forgot' && (
                        <div className="space-y-6">
                            <button type="button" onClick={() => switchMode('signin')} className="text-xs font-bold text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white flex items-center gap-1">
                                <ArrowLeft className="w-3.5 h-3.5" /> Back to sign in
                            </button>
                            <div>
                                <h2 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight flex items-center gap-2"><KeyRound className="w-6 h-6 text-primary" /> Reset password</h2>
                                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Enter your account email and we will send you a secure, single-use reset link.</p>
                            </div>
                            <form onSubmit={handleForgot} className="space-y-4">
                                <div>
                                    <label htmlFor="fp-email" className={labelCls}>Account email</label>
                                    <div className="relative">
                                        <input id="fp-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className={inputCls} />
                                        <Mail className="w-4 h-4 text-zinc-500 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    </div>
                                </div>
                                <button type="submit" disabled={loading} className={primaryBtn}>{loading ? 'Sending…' : 'Send reset link'}</button>
                            </form>
                        </div>
                    )}

                    {mode === 'sent' && (
                        <div className="text-center py-4 space-y-4">
                            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                                <CheckCircle className="w-8 h-8" />
                            </div>
                            <h2 className="text-2xl font-black text-zinc-900 dark:text-white">Check your email</h2>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                If an account exists for <span className="font-bold text-zinc-900 dark:text-white">{email}</span>, a reset link is on its way. It expires shortly and works once.
                            </p>
                            <button type="button" onClick={() => switchMode('signin')} className={primaryBtn}>Back to sign in</button>
                        </div>
                    )}
                </div>
            </div>

            <footer className="text-center text-xs text-zinc-600 dark:text-zinc-400 z-10 py-4">&copy; {new Date().getFullYear()} Oja. All rights reserved.</footer>
        </main>
    );
}
