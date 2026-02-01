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
        return <div className="min-h-screen bg-slate-950" />;
    }

    return (
        <div className="min-h-screen flex flex-col bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/20 via-slate-900 to-slate-900">
            {isLoggedIn ? <Navigation /> : <Navbar />}

            <main className={`container mx-auto px-4 py-12 flex-grow ${!isLoggedIn ? 'pt-32' : ''}`}>
                <div className="max-w-2xl mx-auto">
                    <h1 className="text-4xl font-bold text-white mb-8 text-center">{t('contact.title')}</h1>

                    <div className="card p-8 mb-8">
                        <h2 className="text-2xl font-bold text-white mb-6">{t('contact.getInTouch.title')}</h2>
                        <div className="space-y-6">
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 rounded-xl bg-indigo-500/20 flex items-center justify-center shrink-0">
                                    <svg className="w-6 h-6 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                    </svg>
                                </div>
                                <div>
                                    <h3 className="text-white font-semibold mb-1">{t('contact.getInTouch.email.label')}</h3>
                                    <p className="text-gray-400">televizor.click@proton.me</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 rounded-xl bg-indigo-500/20 flex items-center justify-center shrink-0">
                                    <svg className="w-6 h-6 text-indigo-400" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.14.18-.357.295-.6.295-.002 0-.003 0-.005 0l.213-3.054 5.56-5.022c.24-.213-.054-.334-.373-.121l-6.869 4.326-2.96-.924c-.64-.203-.658-.64.135-.954l11.566-4.458c.538-.196 1.006.128.832.941z" />
                                    </svg>
                                </div>
                                <div>
                                    <h3 className="text-white font-semibold mb-1">{t('contact.getInTouch.telegram.label')}</h3>
                                    <p className="text-gray-400">@kommunizm01</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 rounded-xl bg-indigo-500/20 flex items-center justify-center shrink-0">
                                    <svg className="w-6 h-6 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </div>
                                <div>
                                    <h3 className="text-white font-semibold mb-1">{t('contact.getInTouch.support.label')}</h3>
                                    <p className="text-gray-400">{t('contact.getInTouch.support.text')}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="card p-8 bg-indigo-500/5 border-indigo-500/20 mb-4">
                        <h2 className="text-xl font-bold text-white mb-4">{t('contact.business.title')}</h2>
                        <p className="text-gray-300 mb-4">
                            {t('contact.business.text')}
                        </p>
                        <p className="text-indigo-400 font-semibold">televizor.click@proton.me</p>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
