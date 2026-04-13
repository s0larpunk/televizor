'use client';

import { useState, useEffect } from 'react';
import Navigation from '@/components/Navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { api } from '@/lib/api';
import { useLocale } from '@/contexts/LocaleContext';

export default function ContactPage() {
    const { t } = useLocale();
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const checkAuth = async () => {
            try {
                const status = await api.checkAuthStatus();
                setIsLoggedIn(status.authenticated);
            } catch (error) {
                setIsLoggedIn(false);
            } finally {
                setIsLoading(false);
            }
        };
        checkAuth();
    }, []);

    if (isLoading) {
        return <div className="min-h-screen bg-surface-0" />;
    }

    return (
        <div className="min-h-screen flex flex-col bg-surface-0 text-text-primary">
            {isLoggedIn ? <Navigation /> : <Navbar />}

            <main className="container mx-auto px-4 pt-32 pb-20 flex-grow">
                <div className="max-w-2xl mx-auto">
                    <h1 className="font-[family-name:var(--font-display)] text-3xl font-700 text-text-primary mb-10">{t('contact.title')}</h1>

                    <div className="space-y-6 mb-10">
                        <div className="flex items-start gap-4">
                            <svg className="w-5 h-5 text-accent shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                            <div>
                                <h3 className="text-text-primary font-500 mb-1">{t('contact.getInTouch.email.label')}</h3>
                                <p className="text-text-secondary text-sm">televizor.click@proton.me</p>
                            </div>
                        </div>

                        <div className="flex items-start gap-4">
                            <svg className="w-5 h-5 text-accent shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.14.18-.357.295-.6.295-.002 0-.003 0-.005 0l.213-3.054 5.56-5.022c.24-.213-.054-.334-.373-.121l-6.869 4.326-2.96-.924c-.64-.203-.658-.64.135-.954l11.566-4.458c.538-.196 1.006.128.832.941z" />
                            </svg>
                            <div>
                                <h3 className="text-text-primary font-500 mb-1">{t('contact.getInTouch.telegram.label')}</h3>
                                <p className="text-text-secondary text-sm">@kommunizm01</p>
                            </div>
                        </div>

                        <div className="flex items-start gap-4">
                            <svg className="w-5 h-5 text-text-secondary shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <div>
                                <h3 className="text-text-primary font-500 mb-1">{t('contact.getInTouch.support.label')}</h3>
                                <p className="text-text-secondary text-sm">{t('contact.getInTouch.support.text')}</p>
                            </div>
                        </div>

                        <div className="flex items-start gap-4">
                            <svg className="w-5 h-5 text-text-primary shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 24 24">
                                <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
                            </svg>
                            <div>
                                <h3 className="text-text-primary font-500 mb-1">{t('contact.github.title')}</h3>
                                <p className="text-text-secondary text-sm mb-2">{t('contact.github.text')}</p>
                                <a href="https://github.com/s0larpunk/televizor" target="_blank" rel="noopener noreferrer" className="text-accent hover:text-accent-hover transition-colors text-sm font-500">
                                    {t('contact.github.button')} &rarr;
                                </a>
                            </div>
                        </div>
                    </div>

                    <div className="border-t border-surface-3 pt-8">
                        <h2 className="font-[family-name:var(--font-display)] text-lg font-600 text-text-primary mb-3">{t('contact.business.title')}</h2>
                        <p className="text-text-secondary text-sm mb-3">
                            {t('contact.business.text')}
                        </p>
                        <p className="text-accent font-500 text-sm">televizor.click@proton.me</p>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
