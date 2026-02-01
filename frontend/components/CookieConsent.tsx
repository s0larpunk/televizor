'use client';

import { useState, useEffect } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import Link from 'next/link';

export default function CookieConsent() {
    const { t } = useLocale();
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const consent = localStorage.getItem('cookie_consent');
        if (!consent) {
            setIsVisible(true);
        }
    }, []);

    const handleAccept = () => {
        localStorage.setItem('cookie_consent', 'true');
        setIsVisible(false);
    };

    if (!isVisible) return null;

    return (
        <div className="fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-white/10 p-4 z-50 shadow-lg animate-slide-up">
            <div className="container mx-auto max-w-7xl flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="text-gray-300 text-sm text-center md:text-left">
                    {t('cookies.message')}
                    {' '}
                    <Link href="/privacy" className="text-indigo-400 hover:text-indigo-300 underline">
                        {t('cookies.learnMore')}
                    </Link>
                </div>
                <button
                    onClick={handleAccept}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-medium transition-colors whitespace-nowrap"
                >
                    {t('cookies.accept')}
                </button>
            </div>
        </div>
    );
}
