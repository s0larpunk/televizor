'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import { ApiClient } from '@/lib/api';
import Navigation from '@/components/Navigation';
import Navbar from '@/components/Navbar';
import LoginRequired from '@/components/LoginRequired';
import Footer from '@/components/Footer';

const api = new ApiClient();

const InfoModal = ({ isOpen, onClose, title, text, linkText }: { isOpen: boolean; onClose: () => void; title: string; text: string; linkText: string }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-surface-1 border border-surface-3 rounded-md p-6 max-w-md w-full relative">
                <button
                    onClick={onClose}
                    className="absolute top-4 end-4 text-text-tertiary hover:text-text-primary transition-colors"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
                <h3 className="font-[family-name:var(--font-display)] text-lg font-600 text-text-primary mb-4">{title}</h3>
                <p className="text-text-secondary text-sm mb-6">{text}</p>
                <a
                    href="https://core.telegram.org/bots/payments-stars"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent hover:text-accent-hover underline block text-center text-sm"
                >
                    {linkText}
                </a>
            </div>
        </div>
    );
};

export default function SubscriptionPage() {
    const { t } = useLocale();
    const [status, setStatus] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [isUnauthorized, setIsUnauthorized] = useState(false);
    const [sessionPaused, setSessionPaused] = useState(false);
    const [showStarsInfo, setShowStarsInfo] = useState(false);
    const yearlyPlansRef = useRef<HTMLDivElement>(null);
    const [selectedMonths, setSelectedMonths] = useState(1);
    const [upgradePreview, setUpgradePreview] = useState<any>(null);

    const scrollToYearly = () => {
        yearlyPlansRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const sessionId = urlParams.get('session_id');
        const success = urlParams.get('success');

        if (success === 'true' && sessionId) {
            verifyStripePayment(sessionId);
        } else {
            loadSubscription();
        }
    }, []);

    useEffect(() => {
        if (status?.tier === 'premium_basic') {
            api.getUpgradePreview('premium_advanced')
                .then(setUpgradePreview)
                .catch(console.error);
        }
    }, [status]);

    const verifyStripePayment = async (sessionId: string) => {
        try {
            setLoading(true);
            await api.verifyStripePayment(sessionId);
            alert(t('subscription.alerts.paymentSuccess') || 'Payment successful! You are now Premium.');
            window.history.replaceState({}, '', window.location.pathname);
            await loadSubscription();
        } catch (err: any) {
            console.error('Payment verification failed:', err);
            alert(err.message || 'Payment verification failed');
            await loadSubscription();
        } finally {
            setLoading(false);
        }
    };

    const loadSubscription = async () => {
        try {
            const sub = await api.getSubscription();
            setStatus(sub);
            setIsUnauthorized(false);
        } catch (err: any) {
            console.error('Failed to load subscription:', err);
            if (err.message === 'Unauthorized' || err.message === 'SessionRevoked') {
                setSessionPaused(err.message === 'SessionRevoked');
                setIsUnauthorized(true);
            }
        }
    };

    const handleActivateTrial = async () => {
        try {
            setLoading(true);
            await api.activateTrial();
            const sub = await api.getSubscription();
            setStatus(sub);
            alert(t('subscription.alerts.trialActivated'));
        } catch (err: any) {
            console.error('Trial activation error:', err);
            alert(err.message || t('subscription.alerts.trialFailed'));
        } finally {
            setLoading(false);
        }
    };

    const handlePayment = async (provider: 'stripe' | 'tbank' | 'stars' | 'coinbase', payload: string) => {
        try {
            setLoading(true);

            const isUpgrade = status?.tier === 'premium_basic' && payload.includes('premium_advanced');

            let result;
            const months = payload.includes('year') ? 1 : selectedMonths;

            const finalPayload = isUpgrade ? 'premium_advanced_upgrade' : payload;

            if (provider === 'stripe') {
                if (isUpgrade) {
                    result = await api.createStripeCheckout(finalPayload, months);
                } else {
                    result = await api.createStripeCheckout(payload, months);
                }
                if (result.url) window.location.href = result.url;
            } else if (provider === 'tbank') {
                result = await api.createTBankPayment(finalPayload, months);
                if (result.payment_url) window.location.href = result.payment_url;
            } else if (provider === 'stars') {
                result = await api.createPaymentInvoice(finalPayload, months);
                if (result.success) alert(t('subscription.alerts.invoiceSent'));
            } else if (provider === 'coinbase') {
                result = await api.createCoinbaseCharge(finalPayload, months);
                if (result.hosted_url) window.location.href = result.hosted_url;
            }

        } catch (err: any) {
            console.error(`${provider} payment error:`, err);
            alert(err.message || 'Payment failed');
        } finally {
            setLoading(false);
        }
    };

    const handleDowngrade = async () => {
        if (!confirm("Are you sure you want to downgrade to Basic? You will remain on Advanced until your current period ends.")) return;
        try {
            setLoading(true);
            await api.downgradeSubscription();
            alert("Downgrade scheduled. You will switch to Basic at the end of your billing cycle.");
            await loadSubscription();
        } catch (err: any) {
            console.error('Downgrade error:', err);
            alert(err.message || "Downgrade failed");
        } finally {
            setLoading(false);
        }
    };

    const calculateNewExpiry = (months: number) => {
        if (!status) return null;
        const currentExpiry = status.expiry_date ? new Date(status.expiry_date) : new Date();
        const now = new Date();
        const startDate = currentExpiry > now ? currentExpiry : now;

        const newDate = new Date(startDate);
        newDate.setMonth(newDate.getMonth() + months);
        return newDate;
    };

    const isPremium = status ? ['premium', 'trial', 'premium_basic', 'premium_advanced'].includes(status.tier) : false;
    const isTrial = status?.tier === 'trial';
    const isBasic = status?.tier === 'premium_basic';
    const isAdvanced = status?.tier === 'premium_advanced';

    const existingMonths = React.useMemo(() => {
        if (!status?.expiry_date) return 0;
        const now = new Date();
        const expiry = new Date(status.expiry_date);
        const diffTime = Math.max(0, expiry.getTime() - now.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return Math.ceil(diffDays / 30);
    }, [status]);

    const upgradeCostBreakdown = React.useMemo(() => {
        if (!isBasic) return null;

        const extensionMonths = Math.max(0, selectedMonths - existingMonths);
        const upgradeCost = existingMonths * 1;
        const extensionCost = extensionMonths * 3;
        const totalCost = upgradeCost + extensionCost;

        return {
            existingMonths,
            extensionMonths,
            upgradeCost,
            extensionCost,
            totalCost
        };
    }, [isBasic, existingMonths, selectedMonths]);

    const newExpiryDate = calculateNewExpiry(selectedMonths);

    // Plans and prices render for everyone (and for search engines); only paying needs a login.
    if (isUnauthorized && sessionPaused) return <LoginRequired paused />;

    const LoginToSubscribe = () => isUnauthorized ? (
        <a href="/#login" className="w-full bg-accent hover:bg-accent-hover text-surface-0 py-2 rounded-md transition-colors flex items-center justify-center font-500">
            {t('subscription.loginToSubscribe')}
        </a>
    ) : (
        <button disabled className="w-full bg-surface-2 text-text-tertiary py-2 rounded-md border border-surface-3">
            {t('common.loading')}
        </button>
    );

    // Reusable payment button component
    const PaymentButtons = ({ planPayload, priceEur, priceRub, priceStars }: { planPayload: string; priceEur: number; priceRub: number; priceStars: number }) => !status ? <LoginToSubscribe /> : (
        <div className="space-y-2">
            <button onClick={() => handlePayment('stripe', planPayload)} disabled={loading} className="w-full bg-accent hover:bg-accent-hover text-surface-0 py-2 rounded-md transition-colors flex items-center justify-center gap-2 font-500 disabled:opacity-50">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3v-8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
                {loading ? t('common.loading') : `${t('subscription.buttons.payStripe')} (€${priceEur})`}
            </button>
            <button onClick={() => handlePayment('tbank', planPayload)} disabled={loading} className="w-full bg-warning text-surface-0 py-2 rounded-md hover:opacity-90 transition-opacity flex items-center justify-center gap-2 font-500 disabled:opacity-50">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="m17.778 7.449c.002-.043.003-.093.003-.143 0-1.028-.425-1.956-1.11-2.618l-.001-.001c-.717-.658-1.678-1.061-2.732-1.061-.064 0-.128.002-.191.004h.009-5.454v7.636h5.454c.054.003.118.004.182.004 1.054 0 2.015-.403 2.735-1.064l-.003.003c.685-.663 1.111-1.591 1.111-2.619 0-.05-.001-.1-.003-.149v.007zm4.04 0c.003.076.005.164.005.253 0 2.006-.829 3.819-2.163 5.115l-.002.002c-1.371 1.292-3.224 2.086-5.262 2.086-.107 0-.213-.002-.319-.006h.015-5.795v2.011h8.608.021c.29 0 .525.235.525.525v.022-.001 2.182.021c0 .29-.235.525-.525.525-.007 0-.015 0-.022 0h.001-8.608v3.273.018c0 .147-.061.28-.16.374-.097.095-.23.154-.377.154-.002 0-.004 0-.007 0h-2.846c-.006 0-.014 0-.021 0-.29 0-.525-.235-.525-.525 0-.007 0-.015 0-.022v.001-3.273h-3.818c-.006 0-.014 0-.021 0-.29 0-.525-.235-.525-.525 0-.007 0-.015 0-.022v.001-2.182c0-.006 0-.014 0-.021 0-.29.235-.525.525-.525h.022-.001 3.818v-2.011h-3.818c-.006 0-.014 0-.021 0-.29 0-.525-.235-.525-.525 0-.007 0-.015 0-.022v.001-2.54c0-.002 0-.004 0-.006 0-.147.059-.28.154-.377.094-.099.227-.16.374-.16h.019-.001 3.818v-10.72c0-.006 0-.014 0-.021 0-.29.235-.525.525-.525h.022-.001 9.187c.091-.004.197-.006.304-.006 2.038 0 3.891.794 5.266 2.09l-.004-.004c1.334 1.297 2.162 3.109 2.162 5.114 0 .088-.002.176-.005.264v-.013z"></path>
                </svg>
                {loading ? t('common.loading') : `${t('subscription.buttons.payTBank')} (₽${priceRub})`}
            </button>
            <div className="flex gap-2">
                <button onClick={() => handlePayment('stars', planPayload)} disabled={loading} className="flex-grow bg-surface-2 hover:bg-surface-3 text-text-primary py-2 rounded-md transition-colors flex items-center justify-center gap-2 border border-surface-3 disabled:opacity-50">
                    <svg className="w-4 h-4 text-accent" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                    <span className="text-sm">
                        {loading ? t('common.loading') : `${t('subscription.buttons.payStars')} (⭐${priceStars})`}
                    </span>
                </button>
                <button
                    onClick={() => setShowStarsInfo(true)}
                    className="bg-surface-2 text-text-tertiary px-3 rounded-md hover:bg-surface-3 transition-colors flex items-center justify-center border border-surface-3"
                    title={t('subscription.starsInfo.title')}
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                </button>
            </div>

            <div className="relative py-2">
                <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-surface-3"></div>
                </div>
                <div className="relative flex justify-center text-xs">
                    <span className="bg-surface-1 px-2 text-text-tertiary">or</span>
                </div>
            </div>

            <button onClick={() => handlePayment('coinbase', planPayload)} disabled={loading} className="w-full bg-surface-2 hover:bg-surface-3 text-text-primary py-2 rounded-md transition-colors flex items-center justify-center gap-2 border border-surface-3 disabled:opacity-50">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <span className="text-sm">
                    {loading ? t('common.loading') : t('subscription.buttons.payCrypto')}
                </span>
                <span className="text-xs text-text-tertiary">(Coinbase)</span>
            </button>
        </div>
    );

    // Reusable payment buttons for yearly plans
    const YearlyPaymentButtons = ({ planPayload, priceEur, priceRub, priceStars }: { planPayload: string; priceEur: number; priceRub: number; priceStars: number }) => !status ? <LoginToSubscribe /> : (
        <div className="space-y-2">
            <button onClick={() => handlePayment('stripe', planPayload)} disabled={loading} className="w-full bg-accent hover:bg-accent-hover text-surface-0 py-2 rounded-md transition-colors flex items-center justify-center gap-2 font-500 disabled:opacity-50">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3v-8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
                {loading ? t('common.loading') : `${t('subscription.buttons.payStripeYear')} (€${priceEur})`}
            </button>
            <button onClick={() => handlePayment('tbank', planPayload)} disabled={loading} className="w-full bg-warning text-surface-0 py-2 rounded-md hover:opacity-90 transition-opacity flex items-center justify-center gap-2 font-500 disabled:opacity-50">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="m17.778 7.449c.002-.043.003-.093.003-.143 0-1.028-.425-1.956-1.11-2.618l-.001-.001c-.717-.658-1.678-1.061-2.732-1.061-.064 0-.128.002-.191.004h.009-5.454v7.636h5.454c.054.003.118.004.182.004 1.054 0 2.015-.403 2.735-1.064l-.003.003c.685-.663 1.111-1.591 1.111-2.619 0-.05-.001-.1-.003-.149v.007zm4.04 0c.003.076.005.164.005.253 0 2.006-.829 3.819-2.163 5.115l-.002.002c-1.371 1.292-3.224 2.086-5.262 2.086-.107 0-.213-.002-.319-.006h.015-5.795v2.011h8.608.021c.29 0 .525.235.525.525v.022-.001 2.182.021c0 .29-.235.525-.525.525-.007 0-.015 0-.022 0h.001-8.608v3.273.018c0 .147-.061.28-.16.374-.097.095-.23.154-.377.154-.002 0-.004 0-.007 0h-2.846c-.006 0-.014 0-.021 0-.29 0-.525-.235-.525-.525 0-.007 0-.015 0-.022v.001-3.273h-3.818c-.006 0-.014 0-.021 0-.29 0-.525-.235-.525-.525 0-.007 0-.015 0-.022v.001-2.182c0-.006 0-.014 0-.021 0-.29.235-.525.525-.525h.022-.001 3.818v-2.011h-3.818c-.006 0-.014 0-.021 0-.29 0-.525-.235-.525-.525 0-.007 0-.015 0-.022v.001-2.54c0-.002 0-.004 0-.006 0-.147.059-.28.154-.377.094-.099.227-.16.374-.16h.019-.001 3.818v-10.72c0-.006 0-.014 0-.021 0-.29.235-.525.525-.525h.022-.001 9.187c.091-.004.197-.006.304-.006 2.038 0 3.891.794 5.266 2.09l-.004-.004c1.334 1.297 2.162 3.109 2.162 5.114 0 .088-.002.176-.005.264v-.013z"></path>
                </svg>
                {loading ? t('common.loading') : `${t('subscription.buttons.payTBankYear')} (₽${priceRub})`}
            </button>
            <div className="flex gap-2">
                <button onClick={() => handlePayment('stars', planPayload)} disabled={loading} className="flex-grow bg-surface-2 hover:bg-surface-3 text-text-primary py-2 rounded-md transition-colors flex items-center justify-center gap-2 border border-surface-3 disabled:opacity-50">
                    <svg className="w-4 h-4 text-accent" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                    <span className="text-sm">
                        {loading ? t('common.loading') : `${t('subscription.buttons.payStarsYear')} (⭐${priceStars})`}
                    </span>
                </button>
                <button
                    onClick={() => setShowStarsInfo(true)}
                    className="bg-surface-2 text-text-tertiary px-3 rounded-md hover:bg-surface-3 transition-colors flex items-center justify-center border border-surface-3"
                    title={t('subscription.starsInfo.title')}
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                </button>
            </div>

            <div className="relative py-2">
                <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-surface-3"></div>
                </div>
                <div className="relative flex justify-center text-xs">
                    <span className="bg-surface-1 px-2 text-text-tertiary">or</span>
                </div>
            </div>

            <button onClick={() => handlePayment('coinbase', planPayload)} disabled={loading} className="w-full bg-surface-2 hover:bg-surface-3 text-text-primary py-2 rounded-md transition-colors flex items-center justify-center gap-2 border border-surface-3 disabled:opacity-50">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <span className="text-sm">
                    {loading ? t('common.loading') : t('subscription.buttons.payCrypto')}
                </span>
                <span className="text-xs text-text-tertiary">(Coinbase)</span>
            </button>
        </div>
    );

    return (
        <div className="min-h-screen flex flex-col bg-surface-0 text-text-primary">
            {status ? <Navigation subscription={status} /> : <Navbar />}

            <main className="container mx-auto px-4 py-12 flex-grow max-w-[1400px]">
                <div className="mb-12 mt-20 md:mt-0">
                    <h1 className="font-[family-name:var(--font-display)] text-3xl font-700 mb-3 text-text-primary text-center">{t('subscription.choosePlan')}</h1>
                    <p className="text-text-secondary text-center">{t('subscription.choosePlanDescription')}</p>
                </div>

                {/* Subscription Status Card */}
                {status && (
                <div className="bg-surface-1 border border-surface-3 rounded-md p-5 mb-12 max-w-3xl mx-auto">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                        <div className="text-center md:text-start">
                            <h2 className="text-xs uppercase tracking-wider text-text-tertiary font-600 mb-1">{t('subscription.currentPlan')}</h2>
                            <div className="font-[family-name:var(--font-display)] text-2xl font-700 text-accent">
                                {status.tier === 'free' ? t('subscription.plans.free.title') :
                                    status.tier === 'premium_basic' ? t('subscription.plans.premiumBasic') :
                                        status.tier === 'premium_advanced' ? t('subscription.plans.premiumAdvanced') :
                                            status.tier === 'trial' ? t('subscription.trial.active') : status.tier}
                            </div>
                        </div>
                        {status.expiry_date && (
                            <div className="text-center md:text-end bg-surface-2 px-5 py-3 rounded-md border border-surface-3">
                                <div className="text-text-tertiary text-xs uppercase tracking-wider mb-1">{t('subscription.expiresOn')}</div>
                                <div className="text-lg font-mono text-text-primary">
                                    {new Date(status.expiry_date).toLocaleDateString()}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
                )}

                {/* Billing Period Selector */}
                <div className="flex flex-col md:flex-row justify-center items-center gap-4 mb-8">
                    <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
                        <span className="text-text-secondary text-sm">{t('subscription.billingPeriod')}</span>
                        <div className="bg-surface-1 border border-surface-3 rounded-md p-1 flex items-center gap-1">
                            <button
                                onClick={() => setSelectedMonths(Math.max(1, selectedMonths - 1))}
                                className="w-8 h-8 flex items-center justify-center rounded-sm bg-surface-2 text-text-primary hover:bg-surface-3 transition-colors disabled:opacity-50"
                                disabled={selectedMonths <= 1}
                            >
                                -
                            </button>
                            <span className="px-4 py-2.5 rounded-sm bg-accent text-surface-0 font-500 text-sm min-w-[100px] text-center">
                                {selectedMonths === 1 ? t('subscription.oneMonth') : `${selectedMonths} Months`}
                            </span>
                            <button
                                onClick={() => setSelectedMonths(Math.min(12, selectedMonths + 1))}
                                className="w-8 h-8 flex items-center justify-center rounded-sm bg-surface-2 text-text-primary hover:bg-surface-3 transition-colors disabled:opacity-50"
                                disabled={selectedMonths >= 12}
                            >
                                +
                            </button>
                        </div>
                    </div>
                    {status && (
                        <div className="text-sm text-text-secondary bg-surface-1 px-3 py-1.5 rounded-md border border-surface-3">
                            {t('subscription.newExpiry')} <span className="text-text-primary font-mono">{calculateNewExpiry(selectedMonths)?.toLocaleDateString()}</span>
                        </div>
                    )}
                </div>

                {/* Yearly Deal Card */}
                <div className="bg-success/10 border border-success/20 rounded-md p-5 mb-12 max-w-3xl mx-auto relative overflow-hidden cursor-pointer hover:border-success/40 transition-colors" onClick={() => {
                    scrollToYearly();
                    // Briefly highlight the yearly plans section
                    yearlyPlansRef.current?.classList.add('yearly-highlight');
                    setTimeout(() => yearlyPlansRef.current?.classList.remove('yearly-highlight'), 2000);
                }}>
                    <div className="absolute top-0 end-0 bg-success text-surface-0 font-600 text-xs px-2 py-1 rounded-bl-md">
                        {t('subscription.plans.save20')}
                    </div>
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="font-[family-name:var(--font-display)] text-lg font-600 text-text-primary mb-1">{t('subscription.yearlyOffer.title')}</h3>
                            <p className="text-success text-sm">{t('subscription.yearlyOffer.description')}</p>
                        </div>
                        <button className="bg-success text-surface-0 px-4 py-2 rounded-md font-600 text-sm hover:opacity-90 transition-opacity">
                            {t('subscription.yearlyOffer.button')}
                        </button>
                    </div>
                </div>

                {/* Plans Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Free Plan */}
                    <div className="border border-surface-3 rounded-md p-6 bg-surface-1 flex flex-col">
                        <h3 className="font-[family-name:var(--font-display)] text-lg font-600 pt-4 mb-4 text-text-primary">{t('subscription.plans.free.title')}</h3>
                        <p className="text-xl font-700 mb-6 text-text-primary">€0<span className="text-sm text-text-tertiary font-normal">{t('subscription.plans.perMonth')}</span></p>
                        <ul className="space-y-3 mb-8 flex-grow text-sm">
                            <li className="flex items-center gap-2 text-text-secondary"><span className="text-success">✓</span> {t('subscription.plans.free.features.oneFeed')}</li>
                            <li className="flex items-center gap-2 text-text-tertiary"><span>×</span> {t('subscription.plans.free.features.noFilters')}</li>
                        </ul>
                        <button disabled className="w-full bg-surface-2 text-text-tertiary py-2 rounded-md cursor-not-allowed border border-surface-3">
                            {status?.tier === 'free' ? 'Current Plan' : 'Free'}
                        </button>
                    </div>

                    {/* Premium Basic Plan */}
                    <div className={`border rounded-md p-6 flex flex-col relative ${isBasic ? 'border-accent bg-accent/5 ring-2 ring-accent' : 'border-accent/30 bg-surface-1'}`}>
                        {isBasic && (
                            <div className="absolute top-0 end-0 bg-accent text-surface-0 px-3 py-1 text-xs rounded-tr-md rounded-bl-md font-600 z-10">
                                {t('subscription.currentPlan')}
                            </div>
                        )}
                        <h3 className="font-[family-name:var(--font-display)] text-lg font-600 pt-4 mb-4 text-text-primary">Premium Basic</h3>
                        <div className="flex items-baseline gap-1 mb-6">
                            <p className="text-xl md:text-2xl font-700 text-text-primary">€{2 * selectedMonths} / ₽{200 * selectedMonths} / ⭐{150 * selectedMonths}</p>
                            <span className="text-sm text-text-tertiary">/ {selectedMonths} mo</span>
                        </div>
                        <ul className="space-y-3 mb-8 flex-grow text-sm">
                            <li className="flex items-center gap-2 text-text-secondary"><span className="text-success">✓</span> {t('subscription.plans.premium.features.unlimitedFeeds')}</li>
                        </ul>

                        {isAdvanced ? (
                            <button onClick={handleDowngrade} disabled={loading} className="w-full bg-surface-2 text-text-primary py-2 rounded-md hover:bg-surface-3 transition-colors border border-surface-3 mb-2">Downgrade to Basic</button>
                        ) : (
                            <PaymentButtons planPayload="premium_basic" priceEur={2 * selectedMonths} priceRub={200 * selectedMonths} priceStars={150 * selectedMonths} />
                        )}
                    </div>

                    {/* Premium Advanced Plan */}
                    <div className={`border-2 rounded-md p-6 flex flex-col relative ${isAdvanced ? 'border-accent bg-accent/5 ring-2 ring-accent' : 'border-accent/30 bg-surface-1'}`}>
                        {isAdvanced && (
                            <div className="absolute top-0 end-0 bg-accent text-surface-0 px-3 py-1 text-xs rounded-tr-md rounded-bl-md font-600 z-10">
                                {t('subscription.currentPlan')}
                            </div>
                        )}
                        <h3 className="font-[family-name:var(--font-display)] text-lg font-600 pt-4 mb-4 text-text-primary">Premium Advanced</h3>
                        <div className="flex items-baseline gap-1 mb-6">
                            <p className="text-xl md:text-2xl font-700 text-text-primary">€{3 * selectedMonths} / ₽{300 * selectedMonths} / ⭐{250 * selectedMonths}</p>
                            <span className="text-sm text-text-tertiary">/ {selectedMonths} mo</span>
                        </div>
                        <ul className="space-y-3 mb-8 flex-grow text-sm">
                            <li className="flex items-center gap-2 text-text-secondary"><span className="text-success">✓</span> {t('subscription.plans.premium.features.unlimitedSources')}</li>
                            <li className="flex items-center gap-2 text-text-secondary"><span className="text-success">✓</span> {t('subscription.plans.premium.features.advancedFilters')}</li>
                        </ul>

                        {isAdvanced ? (
                            <PaymentButtons planPayload="premium_advanced" priceEur={3 * selectedMonths} priceRub={300 * selectedMonths} priceStars={250 * selectedMonths} />
                        ) : isBasic ? (
                            <div className="space-y-3">
                                <div className="bg-accent/10 p-3 rounded-md text-sm text-accent mb-2 border border-accent/20">
                                    <div className="font-600 mb-1">Upgrade for €{upgradeCostBreakdown?.totalCost || 1}</div>
                                    {upgradeCostBreakdown && (
                                        <div className="text-xs opacity-75 space-y-1">
                                            <div>Upgrade {upgradeCostBreakdown.existingMonths} months: €{upgradeCostBreakdown.upgradeCost}</div>
                                            {upgradeCostBreakdown.extensionMonths > 0 && (
                                                <div>+ Extend {upgradeCostBreakdown.extensionMonths} months: €{upgradeCostBreakdown.extensionCost}</div>
                                            )}
                                        </div>
                                    )}
                                </div>
                                <PaymentButtons
                                    planPayload="premium_advanced"
                                    priceEur={upgradeCostBreakdown?.totalCost || 3 * selectedMonths}
                                    priceRub={(upgradeCostBreakdown?.totalCost || 3 * selectedMonths) * 100}
                                    priceStars={Math.ceil((upgradeCostBreakdown?.totalCost || 3 * selectedMonths) * 75)}
                                />
                            </div>
                        ) : (
                            <PaymentButtons planPayload="premium_advanced" priceEur={3 * selectedMonths} priceRub={300 * selectedMonths} priceStars={250 * selectedMonths} />
                        )}
                    </div>
                </div>

                {/* Yearly Plans Grid */}
                <div ref={yearlyPlansRef} className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8 max-w-5xl mx-auto">
                    {/* Yearly Basic Plan */}
                    <div className="border border-accent/20 rounded-md p-6 bg-surface-1 flex flex-col relative overflow-hidden">
                        <div className="absolute top-0 end-0 bg-success text-surface-0 px-3 py-1 text-xs rounded-tr-md rounded-bl-md font-600">
                            {t('subscription.plans.save20')}
                        </div>
                        <h3 className="font-[family-name:var(--font-display)] text-lg font-600 mb-4 text-text-primary">{t('subscription.plans.premiumBasicYearly')}</h3>
                        <div className="flex items-baseline gap-1 mb-6">
                            <p className="text-xl md:text-2xl font-700 text-text-primary">€20 / ₽2000 / ⭐1500</p>
                            <span className="text-sm text-text-tertiary">{t('subscription.plans.perYear')}</span>
                        </div>
                        <ul className="space-y-3 mb-8 flex-grow text-sm">
                            <li className="flex items-center gap-2 text-text-secondary">
                                <span className="text-success">✓</span> {t('subscription.plans.premium.features.unlimitedFeeds')}
                            </li>
                            <li className="flex items-center gap-2 text-text-tertiary">
                                <span>×</span> {t('subscription.plans.free.features.noFilters')}
                            </li>
                            <li className="flex items-center gap-2 text-text-tertiary">
                                <span>×</span> {t('subscription.plans.free.features.noRateLimits')}
                            </li>
                        </ul>

                        <YearlyPaymentButtons planPayload="premium_basic_year" priceEur={20} priceRub={2000} priceStars={1500} />
                    </div>

                    {/* Yearly Advanced Plan */}
                    <div className="border-2 border-accent/30 rounded-md p-6 bg-surface-1 flex flex-col relative overflow-hidden">
                        <div className="absolute top-0 end-0 bg-success text-surface-0 px-3 py-1 text-xs rounded-tr-md rounded-bl-md font-600">
                            {t('subscription.plans.save20')}
                        </div>
                        <h3 className="font-[family-name:var(--font-display)] text-lg font-600 pt-4 mb-4 text-text-primary">{t('subscription.plans.premiumAdvancedYearly')}</h3>
                        <div className="flex items-baseline gap-1 mb-6">
                            <p className="text-xl md:text-2xl font-700 text-text-primary">€30 / ₽3000 / ⭐2500</p>
                            <span className="text-sm text-text-tertiary">{t('subscription.plans.perYear')}</span>
                        </div>
                        <ul className="space-y-3 mb-8 flex-grow text-sm">
                            <li className="flex items-center gap-2 text-text-secondary">
                                <span className="text-success">✓</span> {t('subscription.plans.premium.features.unlimitedFeeds')}
                            </li>
                            <li className="flex items-center gap-2 text-text-secondary">
                                <span className="text-success">✓</span> {t('subscription.plans.premium.features.unlimitedSources')}
                            </li>
                            <li className="flex items-center gap-2 text-text-secondary">
                                <span className="text-success">✓</span> {t('subscription.plans.premium.features.advancedFilters')}
                            </li>
                            <li className="flex items-center gap-2 text-text-secondary">
                                <span className="text-success">✓</span> {t('subscription.plans.premium.features.rateLimiting')}
                            </li>
                        </ul>

                        <YearlyPaymentButtons planPayload="premium_advanced_year" priceEur={30} priceRub={3000} priceStars={2500} />
                    </div>
                </div>

                <p className="text-center mb-4 text-text-tertiary mt-8 text-sm">
                    {t('subscription.securePayment')}
                </p>

                <InfoModal
                    isOpen={showStarsInfo}
                    onClose={() => setShowStarsInfo(false)}
                    title={t('subscription.starsInfo.title')}
                    text={t('subscription.starsInfo.text')}
                    linkText={t('subscription.starsInfo.linkText')}
                />
            </main>

            <Footer />
        </div>
    );
}
