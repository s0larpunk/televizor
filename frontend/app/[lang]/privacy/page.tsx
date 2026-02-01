'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import Navigation from '@/components/Navigation';
import { useLocale } from '@/contexts/LocaleContext';
import { api, type SubscriptionStatus } from '@/lib/api';

export default function PrivacyPolicy() {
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
                    <h1 className="text-4xl font-bold mb-8">{t('privacy.title')}</h1>

                    <p className="text-gray-400 mb-8">{t('privacy.lastUpdated')} {new Date().toLocaleDateString()}</p>

                    <section className="mb-12">
                        <h2 className="text-2xl font-bold mb-4">{t('privacy.intro.title')}</h2>
                        <p className="text-gray-300 mb-4">
                            {t('privacy.intro.text')}
                        </p>
                    </section>

                    <section className="mb-12">
                        <h2 className="text-2xl font-bold mb-4">{t('privacy.data.title')}</h2>
                        <p className="text-gray-300 mb-4">
                            {t('privacy.data.text')}
                        </p>
                        <ul className="list-disc pl-6 text-gray-300 space-y-2">
                            <li><strong>{t('privacy.data.identity')}</strong></li>
                            <li><strong>{t('privacy.data.contact')}</strong></li>
                            <li><strong>{t('privacy.data.technical')}</strong></li>
                            <li><strong>{t('privacy.data.usage')}</strong></li>
                        </ul>
                    </section>

                    <section className="mb-12">
                        <h2 className="text-2xl font-bold mb-4">{t('privacy.telethon.title')}</h2>
                        <p className="text-gray-300 mb-4">
                            {t('privacy.telethon.text')}
                        </p>
                    </section>

                    <section className="mb-12">
                        <h2 className="text-2xl font-bold mb-4">{t('privacy.usage.title')}</h2>
                        <p className="text-gray-300 mb-4">
                            {t('privacy.usage.text')}
                        </p>
                        <ul className="list-disc pl-6 text-gray-300 space-y-2">
                            <li>{t('privacy.usage.contract')}</li>
                            <li>{t('privacy.usage.legitimate')}</li>
                            <li>{t('privacy.usage.legal')}</li>
                        </ul>
                    </section>

                    <section className="mb-12 bg-slate-900/50 p-6 rounded-xl border border-white/10">
                        <h2 className="text-2xl font-bold mb-4 text-indigo-400">{t('privacy.consent.title')}</h2>
                        <p className="text-gray-300 mb-4">
                            {t('privacy.consent.text1')}
                        </p>
                        <p className="text-gray-300 mb-4">
                            {t('privacy.consent.text2')}
                        </p>
                    </section>

                    <section className="mb-12">
                        <h2 className="text-2xl font-bold mb-4">{t('privacy.security.title')}</h2>
                        <p className="text-gray-300 mb-4">
                            {t('privacy.security.text')}
                        </p>
                    </section>

                    <section className="mb-12">
                        <h2 className="text-2xl font-bold mb-4">{t('privacy.contact.title')}</h2>
                        <p className="text-gray-300 mb-4">
                            {t('privacy.contact.text')}
                        </p>
                        <div className="bg-slate-900 p-4 rounded-lg text-gray-300">
                            <p>{t('privacy.contact.email')}</p>
                        </div>
                    </section>
                </div>
            </main>

            <Footer />
        </div>
    );
}
