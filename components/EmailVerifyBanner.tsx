'use client';

import { useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import * as api from '@/lib/api';

/** Shown until the account's e-mail is confirmed; paying and payouts are blocked server-side until then. */
export function EmailVerifyBanner() {
    const { user, refreshUser } = useAuth();
    const [busy, setBusy] = useState(false);
    const [note, setNote] = useState<string | null>(null);

    if (!user || user.emailVerifiedAt) return null;

    async function resend() {
        setBusy(true);
        try {
            const r = await api.resendVerification();
            setNote(r.message);
            if (r.verified) await refreshUser();
        } catch (e) {
            setNote(api.errorMessage(e));
        } finally {
            setBusy(false);
        }
    }

    return (
        <div role="status" className="bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-900 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <span className="font-semibold">Confirm your email ({user.email}) to pay for bookings. Check your inbox for the link.</span>
            <button type="button" onClick={resend} disabled={busy} className="font-black underline underline-offset-2 disabled:opacity-50">
                {busy ? 'Sending…' : 'Resend email'}
            </button>
            {note && <span className="font-medium opacity-80">{note}</span>}
        </div>
    );
}
