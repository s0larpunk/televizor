'use client';

import { useRouter } from 'next/navigation';

import { useLocale } from '@/contexts/LocaleContext';

export default function LoginRequired() {
    const router = useRouter();
    const { t } = useLocale();

    return (
        <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4">
            <div className="text-center max-w-md">
                <div className="w-20 h-20 bg-indigo-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                    <svg className="w-10 h-10 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                </div>
                <h2 className="text-2xl font-bold text-white mb-4">{t('subscription.loginRequired.title') || 'Login Required'}</h2>
                <p className="text-gray-400 mb-8">
                    {t('subscription.loginRequired.message') || 'This page is only available to logged in users. Please sign in to continue.'}
                </p>
                <button
                    onClick={() => router.push('/#login')}
                    className="btn btn-primary w-full"
                >
                    {t('subscription.loginRequired.button') || 'Go to Login'}
                </button>
            </div>
        </div>
    );
}
