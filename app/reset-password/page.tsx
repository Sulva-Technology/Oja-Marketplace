'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import * as api from '@/lib/api';
import { passwordOk, PASSWORD_HINT } from '@/lib/format';

function ResetForm() {
    const token = useSearchParams().get('token') ?? '';
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState(false);

    async function submit(e: React.FormEvent) {
        e.preventDefault();
        if (password !== confirm) return setError('The passwords do not match.');
        if (!passwordOk(password)) return setError(PASSWORD_HINT + '.');
        setBusy(true);
        setError(null);
        try {
            await api.resetPassword(token, password);
            setDone(true);
        } catch (err) {
            setError(api.errorMessage(err));
        } finally {
            setBusy(false);
        }
    }

    const cls = 'w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl py-3 px-4 text-sm outline-none focus:ring-2 focus:ring-primary';

    return (
        <main className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-8 shadow-xl space-y-5">
                <h1 className="text-2xl font-black text-zinc-900 dark:text-white">Choose a new password</h1>
                {!token ? (
                    <p role="alert" className="text-sm text-red-600">This reset link is incomplete. Request a new one from the sign-in page.</p>
                ) : done ? (
                    <>
                        <p role="status" className="text-sm text-emerald-600 dark:text-emerald-400">Your password has been updated and every other device was signed out. You can sign in now.</p>
                        <Link href="/" className="block text-center w-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 font-bold py-3.5 rounded-xl text-sm">Go to sign in</Link>
                    </>
                ) : (
                    <form onSubmit={submit} className="space-y-4">
                        <input type="password" autoComplete="new-password" required placeholder="New password" aria-label="New password" value={password} onChange={(e) => setPassword(e.target.value)} className={cls} />
                        <input type="password" autoComplete="new-password" required placeholder="Confirm new password" aria-label="Confirm new password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={cls} />
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{PASSWORD_HINT}.</p>
                        {error && <p role="alert" className="text-xs font-semibold text-red-600 bg-red-50 dark:bg-red-950/30 rounded-xl p-3">{error}</p>}
                        <button type="submit" disabled={busy} className="w-full bg-primary text-white font-bold py-3.5 rounded-xl text-sm disabled:opacity-50">{busy ? 'Updating…' : 'Update password'}</button>
                    </form>
                )}
            </div>
        </main>
    );
}

export default function ResetPasswordPage() {
    return (
        <Suspense fallback={null}>
            <ResetForm />
        </Suspense>
    );
}
