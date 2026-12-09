'use client';

import { Navigation } from '@/components/Navigation';
import { BottomNav } from '@/components/BottomNav';
import { OnboardingTour } from '@/components/OnboardingTour';
import { PwaInstallPrompt } from '@/components/PwaInstallPrompt';
import { useAuth } from '@/components/AuthProvider';
import { EmailVerifyBanner } from '@/components/EmailVerifyBanner';

/** Signed-in chrome. Public pages (password reset) render bare. */
export function AppShell({ children }: { children: React.ReactNode }) {
    const { isAuthenticated } = useAuth();
    if (!isAuthenticated) return <>{children}</>;
    return (
        <>
            <Navigation />
            <div className="pt-16">
                <EmailVerifyBanner />
                {children}
            </div>
            <BottomNav />
            <OnboardingTour />
            <PwaInstallPrompt />
        </>
    );
}
