'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import * as api from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';

function VerifyEmail() {
    const token = useSearchParams().get('token') ?? '';
    const { refreshUser } = useAuth();
    const [state, setState] = useState<'working' | 'done' | 'error'>(token ? 'working' : 'error');
    const [message, setMessage] = useState(token ? '' : 'This confirmation link is incomplete. Request a new one from inside the app.');
    const started = useRef(false);

    useEffect(() => {
        if (!token || started.current) return;
        started.current = true; // the link is single-use: never submit it twice (React strict mode, re-renders)
        api
            .verifyEmail(token)
            .then(async () => {
                setState('done');
                await refreshUser();
            })
            .catch((e) => {
                setState('error');
                setMessage(api.errorMessage(e));
            });
    }, [token, refreshUser]);

    return (
        <main className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-8 shadow-xl space-y-5 text-center">
                <h1 className="text-2xl font-black text-zinc-900 dark:text-white">Email confirmation</h1>
                {state === 'working' && <p role="status" className="text-sm text-zinc-500">Confirming your email…</p>}
                {state === 'done' && <p role="status" className="text-sm text-emerald-600 dark:text-emerald-400">Your email is confirmed. You can now pay for bookings.</p>}
                {state === 'error' && <p role="alert" className="text-sm text-red-600">{message}</p>}
                <Link href="/" className="block w-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 font-bold py-3.5 rounded-xl text-sm">Continue to Oja</Link>
            </div>
        </main>
    );
}

export default function VerifyEmailPage() {
    return (
        <Suspense fallback={null}>
            <VerifyEmail />
        </Suspense>
    );
}
