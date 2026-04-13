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
        <div className="min-h-screen flex flex-col bg-surface-0 text-text-primary">
            {isAuthenticated ? (
                <Navigation subscription={subscription} />
            ) : (
                <Navbar />
            )}

            <main className="container mx-auto px-6 pt-32 pb-20 flex-grow">
                <div className="max-w-3xl mx-auto">
                    <h1 className="font-[family-name:var(--font-display)] text-3xl font-700 mb-8">{t('privacy.title')}</h1>

                    <p className="text-text-tertiary mb-8 text-sm">{t('privacy.lastUpdated')} {new Date().toLocaleDateString()}</p>

                    <section className="mb-10">
                        <h2 className="font-[family-name:var(--font-display)] text-xl font-600 mb-3">{t('privacy.intro.title')}</h2>
                        <p className="text-text-secondary text-sm leading-relaxed">
                            {t('privacy.intro.text')}
                        </p>
                    </section>

                    <section className="mb-10">
                        <h2 className="font-[family-name:var(--font-display)] text-xl font-600 mb-3">{t('privacy.data.title')}</h2>
                        <p className="text-text-secondary text-sm leading-relaxed mb-3">
                            {t('privacy.data.text')}
                        </p>
                        <ul className="list-disc ps-6 text-text-secondary text-sm space-y-2">
                            <li><strong className="text-text-primary font-500">{t('privacy.data.identity')}</strong></li>
                            <li><strong className="text-text-primary font-500">{t('privacy.data.contact')}</strong></li>
                            <li><strong className="text-text-primary font-500">{t('privacy.data.technical')}</strong></li>
                            <li><strong className="text-text-primary font-500">{t('privacy.data.usage')}</strong></li>
                        </ul>
                    </section>

                    <section className="mb-10">
                        <h2 className="font-[family-name:var(--font-display)] text-xl font-600 mb-3">{t('privacy.telethon.title')}</h2>
                        <p className="text-text-secondary text-sm leading-relaxed">
                            {t('privacy.telethon.text')}
                        </p>
                    </section>

                    <section className="mb-10">
                        <h2 className="font-[family-name:var(--font-display)] text-xl font-600 mb-3">{t('privacy.usage.title')}</h2>
                        <p className="text-text-secondary text-sm leading-relaxed mb-3">
                            {t('privacy.usage.text')}
                        </p>
                        <ul className="list-disc ps-6 text-text-secondary text-sm space-y-2">
                            <li>{t('privacy.usage.contract')}</li>
                            <li>{t('privacy.usage.legitimate')}</li>
                            <li>{t('privacy.usage.legal')}</li>
                        </ul>
                    </section>

                    <section className="mb-10 bg-surface-1 p-5 rounded-md border border-surface-3">
                        <h2 className="font-[family-name:var(--font-display)] text-xl font-600 mb-3 text-accent">{t('privacy.consent.title')}</h2>
                        <p className="text-text-secondary text-sm leading-relaxed mb-3">
                            {t('privacy.consent.text1')}
                        </p>
                        <p className="text-text-secondary text-sm leading-relaxed">
                            {t('privacy.consent.text2')}
                        </p>
                    </section>

                    <section className="mb-10">
                        <h2 className="font-[family-name:var(--font-display)] text-xl font-600 mb-3">{t('privacy.security.title')}</h2>
                        <p className="text-text-secondary text-sm leading-relaxed">
                            {t('privacy.security.text')}
                        </p>
                    </section>

                    <section className="mb-10">
                        <h2 className="font-[family-name:var(--font-display)] text-xl font-600 mb-3">{t('privacy.contact.title')}</h2>
                        <p className="text-text-secondary text-sm leading-relaxed mb-3">
                            {t('privacy.contact.text')}
                        </p>
                        <div className="bg-surface-1 p-4 rounded-md border border-surface-3 text-text-secondary text-sm">
                            <p>{t('privacy.contact.email')}</p>
                        </div>
                    </section>
                </div>
            </main>

            <Footer />
        </div>
    );
}
