'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import AuthGateway from '@/components/AuthGateway';
import * as api from '@/lib/api';
import type { Me } from '@/lib/api';

interface AuthContextType {
    user: Me | null;
    isAuthenticated: boolean;
    refreshUser: () => Promise<void>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** Pages that must work without a session (the reset link in an e-mail). */
const PUBLIC_PATHS = ['/reset-password', '/verify-email', '/offline'];

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const [user, setUser] = useState<Me | null>(null);
    const [ready, setReady] = useState(false);

    const refreshUser = useCallback(async () => {
        if (!api.hasSession()) {
            setUser(null);
            return;
        }
        try {
            const me = await api.getMe();
            if (me.role !== 'buyer') throw new Error('wrong portal');
            setUser(me);
        } catch {
            api.clearTokens();
            setUser(null);
        }
    }, []);

    useEffect(() => {
        // The session lives in localStorage, which only exists in the browser, so it is restored after mount.
        // eslint-disable-next-line react-hooks/set-state-in-effect -- the session lives in localStorage, so it is restored after mount
        void refreshUser().finally(() => setReady(true));
        const onLogout = () => setUser(null);
        window.addEventListener(api.LOGOUT_EVENT, onLogout);
        return () => window.removeEventListener(api.LOGOUT_EVENT, onLogout);
    }, [refreshUser]);

    const value = useMemo<AuthContextType>(
        () => ({
            user,
            isAuthenticated: !!user,
            refreshUser,
            logout: async () => {
                await api.logout();
                setUser(null);
            },
        }),
        [user, refreshUser],
    );

    if (!ready) {
        return (
            <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex flex-col items-center justify-center gap-3" role="status">
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center animate-bounce shadow-lg">
                    <span className="text-white font-black text-xl leading-none">O</span>
                </div>
                <div className="text-xs font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">Loading Oja…</div>
            </div>
        );
    }

    if (!user && !PUBLIC_PATHS.some((p) => pathname?.startsWith(p))) {
        return <AuthGateway isGatewayMode onAuthSuccess={refreshUser} />;
    }

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within an AuthProvider');
    return context;
}
