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
        <div className="min-h-screen flex flex-col bg-slate-950 text-white">
            {isAuthenticated ? (
                <Navigation subscription={subscription} />
            ) : (
                <Navbar />
            )}

            <main className="container mx-auto px-6 pb-20 flex-grow">
                <div className="max-w-4xl mx-auto prose prose-invert">
                    <h1 className="text-4xl font-bold mb-8">{t('terms.title')}</h1>

                    <p className="text-gray-400 mb-8">{t('terms.lastUpdated')} {new Date().toLocaleDateString()}</p>

                    <section className="mb-12">
                        <h2 className="text-2xl font-bold mb-4">{t('terms.agreement.title')}</h2>
                        <p className="text-gray-300 mb-4">
                            {t('terms.agreement.text')}
                        </p>
                    </section>

                    <section className="mb-12 bg-slate-900/50 p-6 rounded-xl border border-white/10">
                        <h2 className="text-2xl font-bold mb-4 text-indigo-400">{t('terms.offer.title')}</h2>

                        <h3 className="text-xl font-bold mb-2 text-white">{t('terms.offer.general.title')}</h3>
                        <p className="text-gray-300 mb-4">
                            {t('terms.offer.general.text')}
                        </p>

                        <h3 className="text-xl font-bold mb-2 text-white">{t('terms.offer.order.title')}</h3>
                        <p className="text-gray-300 mb-4">
                            {t('terms.offer.order.text')}
                        </p>

                        <h3 className="text-xl font-bold mb-2 text-white">{t('terms.offer.refund.title')}</h3>
                        <p className="text-gray-300 mb-4">
                            {t('terms.offer.refund.text')}
                        </p>

                        <h3 className="text-xl font-bold mb-2 text-white">{t('terms.offer.dispute.title')}</h3>
                        <p className="text-gray-300 mb-4">
                            {t('terms.offer.dispute.text')}
                        </p>
                    </section>

                    <section className="mb-12">
                        <h2 className="text-2xl font-bold mb-4">{t('terms.responsibilities.title')}</h2>
                        <p className="text-gray-300 mb-4">
                            {t('terms.responsibilities.text')}
                        </p>
                    </section>

                    <section className="mb-12">
                        <h2 className="text-2xl font-bold mb-4">{t('terms.ip.title')}</h2>
                        <p className="text-gray-300 mb-4">
                            {t('terms.ip.text')}
                        </p>
                    </section>

                    <section className="mb-12">
                        <h2 className="text-2xl font-bold mb-4">{t('terms.liability.title')}</h2>
                        <p className="text-gray-300 mb-4">
                            {t('terms.liability.text')}
                        </p>
                    </section>

                    <section className="mb-12">
                        <h2 className="text-2xl font-bold mb-4">{t('terms.contact.title')}</h2>
                        <p className="text-gray-300 mb-4">
                            {t('terms.contact.text')}
                        </p>
                        <div className="bg-slate-900 p-4 rounded-lg text-gray-300">
                            <p>{t('terms.contact.email')}</p>
                        </div>
                    </section>
                </div>
            </main>

            <Footer />
        </div>
    );
}
