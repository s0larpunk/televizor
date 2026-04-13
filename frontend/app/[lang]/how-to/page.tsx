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
        <div className="min-h-screen flex flex-col bg-surface-0 text-text-primary">
            {isAuthenticated ? (
                <Navigation subscription={subscription} />
            ) : (
                <Navbar />
            )}

            <main className="container mx-auto px-4 pt-32 pb-20 flex-grow">
                <div className="max-w-3xl mx-auto">
                    <h1 className="font-[family-name:var(--font-display)] text-3xl font-700 text-text-primary mb-10">{t('howto.title')}</h1>

                    <div className="space-y-8">
                        {/* Getting Started */}
                        <section>
                            <h2 className="font-[family-name:var(--font-display)] text-xl font-600 text-text-primary mb-4 flex items-center gap-3">
                                <span className="font-[family-name:var(--font-display)] text-3xl font-800 text-accent/30">01</span>
                                {t('howto.gettingStarted.title')}
                            </h2>
                            <div className="space-y-3 text-text-secondary text-sm leading-relaxed ps-12">
                                <p>
                                    <strong className="text-text-primary font-500">{t('howto.gettingStarted.login.label')}</strong> {t('howto.gettingStarted.login.text')}
                                </p>
                                <p>
                                    <strong className="text-text-primary font-500">{t('howto.gettingStarted.trial.label')}</strong> {t('howto.gettingStarted.trial.text')}
                                </p>
                            </div>
                        </section>

                        {/* Telethon Explanation */}
                        <section className="border-t border-surface-3 pt-8">
                            <h2 className="font-[family-name:var(--font-display)] text-xl font-600 text-text-primary mb-4 flex items-center gap-3">
                                <span className="font-[family-name:var(--font-display)] text-3xl font-800 text-accent/30">02</span>
                                {t('howto.telethon.title')}
                            </h2>
                            <div className="space-y-3 text-text-secondary text-sm leading-relaxed ps-12">
                                <p>
                                    {t('howto.telethon.text')}
                                </p>
                                <p className="flex items-center gap-2 text-accent font-500">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    {t('howto.telethon.openSource')}
                                </p>
                            </div>
                        </section>

                        {/* Creating Feeds */}
                        <section className="border-t border-surface-3 pt-8">
                            <h2 className="font-[family-name:var(--font-display)] text-xl font-600 text-text-primary mb-4 flex items-center gap-3">
                                <span className="font-[family-name:var(--font-display)] text-3xl font-800 text-accent/30">03</span>
                                {t('howto.createFeed.title')}
                            </h2>
                            <div className="space-y-3 text-text-secondary text-sm leading-relaxed ps-12">
                                <p>
                                    <strong className="text-text-primary font-500">{t('howto.createFeed.step1.label')}</strong> {t('howto.createFeed.step1.text')}
                                </p>
                                <p>
                                    <strong className="text-text-primary font-500">{t('howto.createFeed.step2.label')}</strong> {t('howto.createFeed.step2.text')}
                                </p>
                                <p>
                                    <strong className="text-text-primary font-500">{t('howto.createFeed.step3.label')}</strong> {t('howto.createFeed.step3.text')}
                                </p>
                                <p>
                                    <strong className="text-text-primary font-500">{t('howto.createFeed.step4.label')}</strong> {t('howto.createFeed.step4.text')}
                                </p>
                                <p>
                                    <strong className="text-text-primary font-500">{t('howto.createFeed.step5.label')}</strong> {t('howto.createFeed.step5.text')}
                                </p>
                            </div>
                        </section>

                        {/* Filters */}
                        <section className="border-t border-surface-3 pt-8">
                            <h2 className="font-[family-name:var(--font-display)] text-xl font-600 text-text-primary mb-4 flex items-center gap-3">
                                <span className="font-[family-name:var(--font-display)] text-3xl font-800 text-accent/30">04</span>
                                {t('howto.filters.title')}
                            </h2>
                            <div className="space-y-3 text-text-secondary text-sm leading-relaxed ps-12">
                                <p className="text-xs text-accent font-500">{t('howto.filters.premiumFeature')}</p>
                                <ul className="list-disc list-inside space-y-2">
                                    <li><strong className="text-text-primary font-500">{t('howto.filters.include.label')}</strong> {t('howto.filters.include.text')}</li>
                                    <li><strong className="text-text-primary font-500">{t('howto.filters.exclude.label')}</strong> {t('howto.filters.exclude.text')}</li>
                                    <li><strong className="text-text-primary font-500">{t('howto.filters.media.label')}</strong> {t('howto.filters.media.text')}</li>
                                    <li><strong className="text-text-primary font-500">{t('howto.filters.rateLimit.label')}</strong> {t('howto.filters.rateLimit.text')}</li>
                                </ul>
                            </div>
                        </section>

                        {/* Tips */}
                        <section className="border-t border-surface-3 pt-8">
                            <h2 className="font-[family-name:var(--font-display)] text-xl font-600 text-text-primary mb-4">{t('howto.tips.title')}</h2>
                            <ul className="space-y-3 text-text-secondary text-sm leading-relaxed">
                                <li className="flex items-start gap-3">
                                    <span className="text-accent mt-0.5">&mdash;</span>
                                    <span>{t('howto.tips.tip1')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="text-accent mt-0.5">&mdash;</span>
                                    <span>{t('howto.tips.tip2')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="text-accent mt-0.5">&mdash;</span>
                                    <span>{t('howto.tips.tip3')}</span>
                                </li>
                            </ul>
                        </section>

                        <div className="pt-4">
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
