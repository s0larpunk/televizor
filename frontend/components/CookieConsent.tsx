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
        <div className="fixed bottom-0 left-0 right-0 bg-surface-1 border-t border-surface-3 p-4 z-50 animate-slide-up">
            <div className="container mx-auto max-w-7xl flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="text-text-secondary text-sm text-center md:text-start">
                    {t('cookies.message')}
                    {' '}
                    <Link href="/privacy" className="text-accent hover:text-accent-hover underline">
                        {t('cookies.learnMore')}
                    </Link>
                </div>
                <button
                    onClick={handleAccept}
                    className="bg-accent hover:bg-accent-hover text-surface-0 px-5 py-2 rounded-md font-600 transition-colors whitespace-nowrap text-sm"
                >
                    {t('cookies.accept')}
                </button>
            </div>
        </div>
    );
}
