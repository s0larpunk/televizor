'use client';

import { useRouter } from 'next/navigation';

import { useLocale } from '@/contexts/LocaleContext';

export default function LoginRequired({ paused = false }: { paused?: boolean }) {
    const router = useRouter();
    const { t } = useLocale();

    return (
        <div className="min-h-screen bg-surface-0 flex flex-col items-center justify-center p-4">
            <div className="max-w-md">
                <div className="mb-6">
                    <svg className="w-8 h-8 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                </div>
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-700 text-text-primary mb-3">
                    {paused ? t('auth.paused.title') : (t('subscription.loginRequired.title') || 'Login Required')}
                </h2>
                <p className="text-text-secondary mb-8">
                    {paused ? t('auth.paused.body') : (t('subscription.loginRequired.message') || 'This page is only available to logged in users. Please sign in to continue.')}
                </p>
                <button
                    onClick={() => router.push(paused ? '/?paused=1#login' : '/#login')}
                    className="btn btn-primary"
                >
                    {paused ? t('auth.paused.button') : (t('subscription.loginRequired.button') || 'Go to Login')}
                </button>
            </div>
        </div>
    );
}
