'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import Navigation from '@/components/Navigation';
import { useLocale } from '@/contexts/LocaleContext';
import { api, type SubscriptionStatus } from '@/lib/api';

export default function TermsOfService() {
    const { t } = useLocale();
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

            <main className="container mx-auto px-6 pt-32 pb-20 flex-grow">
                <div className="max-w-3xl mx-auto">
                    <h1 className="font-[family-name:var(--font-display)] text-3xl font-700 mb-8">{t('terms.title')}</h1>

                    <p className="text-text-tertiary mb-8 text-sm">{t('terms.lastUpdated')} {new Date().toLocaleDateString()}</p>

                    <section className="mb-10">
                        <h2 className="font-[family-name:var(--font-display)] text-xl font-600 mb-3">{t('terms.agreement.title')}</h2>
                        <p className="text-text-secondary text-sm leading-relaxed">
                            {t('terms.agreement.text')}
                        </p>
                    </section>

                    <section className="mb-10 bg-surface-1 p-5 rounded-md border border-surface-3">
                        <h2 className="font-[family-name:var(--font-display)] text-xl font-600 mb-4 text-accent">{t('terms.offer.title')}</h2>

                        <h3 className="text-base font-600 mb-2 text-text-primary">{t('terms.offer.general.title')}</h3>
                        <p className="text-text-secondary text-sm leading-relaxed mb-4">
                            {t('terms.offer.general.text')}
                        </p>

                        <h3 className="text-base font-600 mb-2 text-text-primary">{t('terms.offer.order.title')}</h3>
                        <p className="text-text-secondary text-sm leading-relaxed mb-4">
                            {t('terms.offer.order.text')}
                        </p>

                        <h3 className="text-base font-600 mb-2 text-text-primary">{t('terms.offer.refund.title')}</h3>
                        <p className="text-text-secondary text-sm leading-relaxed mb-4">
                            {t('terms.offer.refund.text')}
                        </p>

                        <h3 className="text-base font-600 mb-2 text-text-primary">{t('terms.offer.dispute.title')}</h3>
                        <p className="text-text-secondary text-sm leading-relaxed">
                            {t('terms.offer.dispute.text')}
                        </p>
                    </section>

                    <section className="mb-10">
                        <h2 className="font-[family-name:var(--font-display)] text-xl font-600 mb-3">{t('terms.responsibilities.title')}</h2>
                        <p className="text-text-secondary text-sm leading-relaxed">
                            {t('terms.responsibilities.text')}
                        </p>
                    </section>

                    <section className="mb-10">
                        <h2 className="font-[family-name:var(--font-display)] text-xl font-600 mb-3">{t('terms.ip.title')}</h2>
                        <p className="text-text-secondary text-sm leading-relaxed">
                            {t('terms.ip.text')}
                        </p>
                    </section>

                    <section className="mb-10">
                        <h2 className="font-[family-name:var(--font-display)] text-xl font-600 mb-3">{t('terms.liability.title')}</h2>
                        <p className="text-text-secondary text-sm leading-relaxed">
                            {t('terms.liability.text')}
                        </p>
                    </section>

                    <section className="mb-10">
                        <h2 className="font-[family-name:var(--font-display)] text-xl font-600 mb-3">{t('terms.contact.title')}</h2>
                        <p className="text-text-secondary text-sm leading-relaxed mb-3">
                            {t('terms.contact.text')}
                        </p>
                        <div className="bg-surface-1 p-4 rounded-md border border-surface-3 text-text-secondary text-sm">
                            <p>{t('terms.contact.email')}</p>
                        </div>
                    </section>
                </div>
            </main>

            <Footer />
        </div>
    );
}
