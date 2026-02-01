'use client';

import { useState, useEffect } from 'react';
import Navigation from '@/components/Navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useRouter } from 'next/navigation';
import { api, type SubscriptionStatus } from '@/lib/api';

import { useLocale } from '@/contexts/LocaleContext';

export default function HowToPage() {
    const { t } = useLocale();
    const router = useRouter();
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [subscription, setSubscription] = useState<SubscriptionStatus | null>(null);

    useEffect(() => {
        checkAuth();
    }, []);

    const checkAuth = async () => {
        try {
            const { authenticated } = await api.checkAuthStatus();
            setIsAuthenticated(authenticated);
            if (authenticated) {
                try {
                    const sub = await api.getSubscription();
                    setSubscription(sub);
                } catch (e) {
                    console.error("Failed to load subscription", e);
                }
            }
        } catch (e) {
            console.error("Auth check failed", e);
        }
    };

    return (
        <div className="min-h-screen flex flex-col bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/20 via-slate-900 to-slate-900">
            {isAuthenticated ? (
                <Navigation subscription={subscription} />
            ) : (
                <Navbar />
            )}

            <main className="container mx-auto px-4 py-12 flex-grow">
                <div className="max-w-4xl mx-auto">
                    <h1 className="text-4xl font-bold text-white mb-8">{t('howto.title')}</h1>

                    <div className="space-y-8">
                        {/* Getting Started */}
                        <section className="card p-8">
                            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                                <span className="w-8 h-8 rounded-full bg-indigo-500 text-white flex items-center justify-center text-sm font-bold">1</span>
                                {t('howto.gettingStarted.title')}
                            </h2>
                            <div className="space-y-4 text-gray-300">
                                <p>
                                    <strong className="text-white">{t('howto.gettingStarted.login.label')}</strong> {t('howto.gettingStarted.login.text')}
                                </p>
                                <p>
                                    <strong className="text-white">{t('howto.gettingStarted.trial.label')}</strong> {t('howto.gettingStarted.trial.text')}
                                </p>
                            </div>
                        </section>

                        {/* Telethon Explanation */}
                        <section className="card p-8">
                            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                                <span className="w-8 h-8 rounded-full bg-indigo-500 text-white flex items-center justify-center text-sm font-bold">2</span>
                                {t('howto.telethon.title')}
                            </h2>
                            <div className="space-y-4 text-gray-300">
                                <p>
                                    {t('howto.telethon.text')}
                                </p>
                            </div>
                        </section>

                        {/* Creating Feeds */}
                        <section className="card p-8">
                            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                                <span className="w-8 h-8 rounded-full bg-indigo-500 text-white flex items-center justify-center text-sm font-bold">3</span>
                                {t('howto.createFeed.title')}
                            </h2>
                            <div className="space-y-4 text-gray-300">
                                <p>
                                    <strong className="text-white">{t('howto.createFeed.step1.label')}</strong> {t('howto.createFeed.step1.text')}
                                </p>
                                <p>
                                    <strong className="text-white">{t('howto.createFeed.step2.label')}</strong> {t('howto.createFeed.step2.text')}
                                </p>
                                <p>
                                    <strong className="text-white">{t('howto.createFeed.step3.label')}</strong> {t('howto.createFeed.step3.text')}
                                </p>
                                <p>
                                    <strong className="text-white">{t('howto.createFeed.step4.label')}</strong> {t('howto.createFeed.step4.text')}
                                </p>
                                <p>
                                    <strong className="text-white">{t('howto.createFeed.step5.label')}</strong> {t('howto.createFeed.step5.text')}
                                </p>
                            </div>
                        </section>

                        {/* Filters */}
                        <section className="card p-8">
                            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                                <span className="w-8 h-8 rounded-full bg-indigo-500 text-white flex items-center justify-center text-sm font-bold">4</span>
                                {t('howto.filters.title')}
                            </h2>
                            <div className="space-y-4 text-gray-300">
                                <p className="text-sm text-indigo-400">{t('howto.filters.premiumFeature')}</p>
                                <ul className="list-disc list-inside space-y-2">
                                    <li><strong className="text-white">{t('howto.filters.include.label')}</strong> {t('howto.filters.include.text')}</li>
                                    <li><strong className="text-white">{t('howto.filters.exclude.label')}</strong> {t('howto.filters.exclude.text')}</li>
                                    <li><strong className="text-white">{t('howto.filters.media.label')}</strong> {t('howto.filters.media.text')}</li>
                                    <li><strong className="text-white">{t('howto.filters.rateLimit.label')}</strong> {t('howto.filters.rateLimit.text')}</li>
                                </ul>
                            </div>
                        </section>

                        {/* Tips */}
                        <section className="card p-8 bg-indigo-500/5 border-indigo-500/20">
                            <h2 className="text-2xl font-bold text-white mb-4">{t('howto.tips.title')}</h2>
                            <ul className="space-y-3 text-gray-300">
                                <li className="flex items-start gap-3">
                                    <span className="text-indigo-400 mt-1">•</span>
                                    <span>{t('howto.tips.tip1')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="text-indigo-400 mt-1">•</span>
                                    <span>{t('howto.tips.tip2')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="text-indigo-400 mt-1">•</span>
                                    <span>{t('howto.tips.tip3')}</span>
                                </li>
                            </ul>
                        </section>

                        <div className="flex justify-center">
                            <button onClick={() => router.push('/dashboard')} className="btn btn-primary">
                                {t('howto.buttons.goToDashboard')}
                            </button>
                        </div>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
