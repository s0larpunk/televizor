'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import { ApiClient } from '@/lib/api';
import Navigation from '@/components/Navigation';
import LoginRequired from '@/components/LoginRequired';
import Footer from '@/components/Footer';

const api = new ApiClient();

const InfoModal = ({ isOpen, onClose, title, text, linkText }: { isOpen: boolean; onClose: () => void; title: string; text: string; linkText: string }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-slate-800 border border-slate-700 rounded-lg p-6 max-w-md w-full relative">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-gray-400 hover:text-white"
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
                <h3 className="text-xl font-bold text-white mb-4">{title}</h3>
                <p className="text-gray-300 mb-6">{text}</p>
                <a
                    href="https://core.telegram.org/bots/payments-stars"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:text-blue-300 underline block text-center"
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
            // Fetch upgrade preview for Advanced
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
            if (err.message === 'Unauthorized') {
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

            // Check if it's an upgrade
            const isUpgrade = status?.tier === 'premium_basic' && payload.includes('premium_advanced');

            // If upgrade, we might need special handling or just pass the payload
            // The backend handles upgrade logic based on current user state.
            // But for "Yearly Upgrade", we might want to show a confirmation or use the specific upgrade endpoint?
            // Actually, the backend `create_stripe_checkout` etc. handle standard payments.
            // `upgrade_to_premium` is called on success.
            // If it's a prorated upgrade, we might need to pass a specific amount?
            // The `upgrade-preview` endpoint gives us the cost.
            // But `create_stripe_checkout` calculates price based on payload.
            // We haven't updated `create_stripe_checkout` to accept a custom price for upgrades yet.
            // Wait, `create_stripe_checkout` uses fixed prices.
            // If we want prorated upgrades, we need to tell the backend to use the calculated price.
            // Or we use `create_upgrade_checkout` (which was for €1 fixed).
            // We should update `create_upgrade_checkout` to be generic `create_custom_checkout`?
            // Or just pass `is_upgrade=true` to standard endpoints?

            // For now, let's assume standard flow for new subs/extensions.
            // For Upgrades, we might need a dedicated flow if the price is dynamic.

            let result;
            const months = payload.includes('year') ? 1 : selectedMonths;

            // If upgrading from Basic to Advanced, use the special payload
            const finalPayload = isUpgrade ? 'premium_advanced_upgrade' : payload;

            if (provider === 'stripe') {
                if (isUpgrade) {
                    // Use standard checkout but with upgrade payload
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
        // If we have an expiry date in the future, start from there. Otherwise start from now.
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

    // Calculate upgrade costs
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

        // Logic must match backend:
        // existing_months = ceil(remaining_days / 30)
        // extension_months = max(0, selectedMonths - existing_months)
        // price = (existing_months * 1) + (extension_months * 3)

        const extensionMonths = Math.max(0, selectedMonths - existingMonths);
        const upgradeCost = existingMonths * 1; // €1 per month for upgrading existing Basic to Advanced
        const extensionCost = extensionMonths * 3; // €3 per month for new Advanced months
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

    if (isUnauthorized) return <LoginRequired />;
    if (!status) return <div className="p-8 text-center">{t('common.loading')}</div>;

    return (
        <div className="min-h-screen flex flex-col bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/20 via-slate-900 to-slate-900">
            <Navigation subscription={status} />

            <main className="container mx-auto px-4 py-12 flex-grow max-w-[1400px]">
                <div className="text-center mb-12 mt-20 md:mt-0">
                    <h1 className="text-4xl font-bold mb-4 text-white">{t('subscription.choosePlan')}</h1>
                    <p className="text-gray-400 text-lg">{t('subscription.choosePlanDescription')}</p>
                </div>

                {/* Subscription Status Card */}
                <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 mb-12 max-w-3xl mx-auto backdrop-blur-sm shadow-xl">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                        <div className="text-center md:text-left">
                            <h2 className="text-sm uppercase tracking-wider text-gray-400 font-semibold mb-1">{t('subscription.currentPlan')}</h2>
                            <div className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
                                {status.tier === 'free' ? t('subscription.plans.free.title') :
                                    status.tier === 'premium_basic' ? t('subscription.plans.premiumBasic') :
                                        status.tier === 'premium_advanced' ? t('subscription.plans.premiumAdvanced') :
                                            status.tier === 'trial' ? t('subscription.trial.active') : status.tier}
                            </div>
                        </div>
                        {status.expiry_date && (
                            <div className="text-center md:text-right bg-slate-900/50 px-6 py-3 rounded-lg border border-slate-700/50">
                                <div className="text-gray-400 text-xs uppercase tracking-wider mb-1">{t('subscription.expiresOn')}</div>
                                <div className="text-xl font-mono text-white">
                                    {new Date(status.expiry_date).toLocaleDateString()}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Billing Period Selector */}
                <div className="flex flex-col md:flex-row justify-center items-center gap-4 mb-8">
                    <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
                        <span className="text-gray-400">{t('subscription.billingPeriod')}</span>
                        <div className="bg-slate-800 rounded-lg p-1 flex items-center gap-2">
                            <button
                                onClick={() => setSelectedMonths(Math.max(1, selectedMonths - 1))}
                                className="w-8 h-8 flex items-center justify-center rounded-md bg-slate-700 text-white hover:bg-slate-600 transition disabled:opacity-50"
                                disabled={selectedMonths <= 1}
                            >
                                -
                            </button>
                            <span className="px-4 py-2 rounded-md bg-purple-600 text-white font-medium text-sm min-w-[100px] text-center">
                                {selectedMonths === 1 ? t('subscription.oneMonth') : `${selectedMonths} Months`}
                            </span>
                            <button
                                onClick={() => setSelectedMonths(Math.min(12, selectedMonths + 1))}
                                className="w-8 h-8 flex items-center justify-center rounded-md bg-slate-700 text-white hover:bg-slate-600 transition disabled:opacity-50"
                                disabled={selectedMonths >= 12}
                            >
                                +
                            </button>
                        </div>
                    </div>
                    {status && (
                        <div className="text-sm text-gray-400 bg-slate-800/50 px-3 py-1.5 rounded-lg border border-slate-700/50">
                            {t('subscription.newExpiry')} <span className="text-white font-mono">{calculateNewExpiry(selectedMonths)?.toLocaleDateString()}</span>
                        </div>
                    )}
                </div>

                {/* Yearly Deal Card */}
                <div className="bg-gradient-to-r from-green-900/50 to-emerald-900/50 border border-green-500/30 rounded-xl p-6 mb-12 max-w-3xl mx-auto backdrop-blur-sm relative overflow-hidden group cursor-pointer hover:border-green-500/50 transition" onClick={() => setSelectedMonths(12)}>
                    <div className="absolute top-0 right-0 bg-green-500 text-black font-bold text-xs px-2 py-1 rounded-bl-lg">
                        {t('subscription.plans.save20')}
                    </div>
                    <div className="flex items-center justify-between relative z-10">
                        <div>
                            <h3 className="text-xl font-bold text-white mb-1">{t('subscription.yearlyOffer.title')}</h3>
                            <p className="text-green-200 text-sm">{t('subscription.yearlyOffer.description')}</p>
                        </div>
                        <button className="bg-white text-green-900 px-4 py-2 rounded-lg font-bold text-sm hover:bg-green-50 transition shadow-lg">
                            {t('subscription.yearlyOffer.button')}
                        </button>
                    </div>
                    {/* Decorative glow */}
                    <div className="absolute -right-10 -bottom-10 w-32 h-32 bg-green-500/20 rounded-full blur-3xl group-hover:bg-green-500/30 transition"></div>
                </div>

                {/* Plans Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Free Plan */}
                    < div className="border border-slate-700/50 rounded-lg p-6 bg-slate-800/30 flex flex-col" >
                        <h3 className="text-xl font-bold pt-4 mb-4 text-white">{t('subscription.plans.free.title')}</h3>
                        <p className="text-xl font-bold mb-6 text-white">€0<span className="text-sm text-gray-400 font-normal">{t('subscription.plans.perMonth')}</span></p>
                        <ul className="space-y-3 mb-8 flex-grow">
                            <li className="flex items-center gap-2 text-gray-300"><span className="text-green-500">✓</span> {t('subscription.plans.free.features.oneFeed')}</li>
                            <li className="flex items-center gap-2 text-gray-500"><span>×</span> {t('subscription.plans.free.features.noFilters')}</li>
                        </ul>
                        <button disabled className="w-full bg-slate-700 text-gray-400 py-2 rounded-lg cursor-not-allowed">
                            {status.tier === 'free' ? 'Current Plan' : 'Free'}
                        </button>
                    </div >

                    {/* Premium Basic Plan */}
                    < div className={`border rounded-lg p-6 flex flex-col relative ${isBasic ? 'border-purple-500 bg-purple-900/20 ring-2 ring-purple-500' : 'border-purple-500/30 bg-slate-800/30'}`
                    }>
                        {isBasic && (
                            <div className="absolute top-0 right-0 bg-purple-500 text-white px-3 py-1 text-sm rounded-tr-md rounded-bl-lg font-bold shadow-lg z-10">
                                {t('subscription.currentPlan')}
                            </div>
                        )}
                        <h3 className="text-xl font-bold pt-4 mb-4 text-white">Premium Basic</h3>
                        <div className="flex items-baseline gap-1 mb-6">
                            <p className="text-2xl md:text-3xl font-bold text-white">€{2 * selectedMonths} / ₽{200 * selectedMonths} / ⭐{150 * selectedMonths}</p>
                            <span className="text-sm text-gray-400">/ {selectedMonths} mo</span>
                        </div>
                        <ul className="space-y-3 mb-8 flex-grow">
                            <li className="flex items-center gap-2 text-gray-300"><span className="text-green-500">✓</span> {t('subscription.plans.premium.features.unlimitedFeeds')}</li>
                        </ul>

                        {
                            isAdvanced ? (
                                <button onClick={handleDowngrade} disabled={loading} className="w-full bg-slate-600 text-white py-2 rounded-lg hover:bg-slate-700 transition mb-2">Downgrade to Basic</button>
                            ) : (
                                <div className="space-y-3">
                                    <button onClick={() => handlePayment('stripe', 'premium_basic')} disabled={loading} className="w-full bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 transition flex items-center justify-center gap-2">
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3v-8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                                        </svg>
                                        {loading ? t('common.loading') : `${t('subscription.buttons.payStripe')} (€${2 * selectedMonths})`}
                                    </button>
                                    <button onClick={() => handlePayment('tbank', 'premium_basic')} disabled={loading} className="w-full bg-yellow-400 text-black py-2 rounded-lg hover:bg-yellow-500 transition flex items-center justify-center gap-2">
                                        <svg className="w-4 h-4" fill="#000" viewBox="0 0 24 24">
                                            <path d="m17.778 7.449c.002-.043.003-.093.003-.143 0-1.028-.425-1.956-1.11-2.618l-.001-.001c-.717-.658-1.678-1.061-2.732-1.061-.064 0-.128.002-.191.004h.009-5.454v7.636h5.454c.054.003.118.004.182.004 1.054 0 2.015-.403 2.735-1.064l-.003.003c.685-.663 1.111-1.591 1.111-2.619 0-.05-.001-.1-.003-.149v.007zm4.04 0c.003.076.005.164.005.253 0 2.006-.829 3.819-2.163 5.115l-.002.002c-1.371 1.292-3.224 2.086-5.262 2.086-.107 0-.213-.002-.319-.006h.015-5.795v2.011h8.608.021c.29 0 .525.235.525.525v.022-.001 2.182.021c0 .29-.235.525-.525.525-.007 0-.015 0-.022 0h.001-8.608v3.273.018c0 .147-.061.28-.16.374-.097.095-.23.154-.377.154-.002 0-.004 0-.007 0h-2.846c-.006 0-.014 0-.021 0-.29 0-.525-.235-.525-.525 0-.007 0-.015 0-.022v.001-3.273h-3.818c-.006 0-.014 0-.021 0-.29 0-.525-.235-.525-.525 0-.007 0-.015 0-.022v.001-2.182c0-.006 0-.014 0-.021 0-.29.235-.525.525-.525h.022-.001 3.818v-2.011h-3.818c-.006 0-.014 0-.021 0-.29 0-.525-.235-.525-.525 0-.007 0-.015 0-.022v.001-2.54c0-.002 0-.004 0-.006 0-.147.059-.28.154-.377.094-.099.227-.16.374-.16h.019-.001 3.818v-10.72c0-.006 0-.014 0-.021 0-.29.235-.525.525-.525h.022-.001 9.187c.091-.004.197-.006.304-.006 2.038 0 3.891.794 5.266 2.09l-.004-.004c1.334 1.297 2.162 3.109 2.162 5.114 0 .088-.002.176-.005.264v-.013z"></path>
                                        </svg>
                                        {loading ? t('common.loading') : `${t('subscription.buttons.payTBank')} (₽${200 * selectedMonths})`}
                                    </button>
                                    <div className="flex gap-2">
                                        <button onClick={() => handlePayment('stars', 'premium_basic')} disabled={loading} className="flex-grow bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600 transition flex items-center justify-center gap-2">
                                            <svg className="ml-4 w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                            </svg>
                                            <span className="text-center max-w-7/10">
                                                {loading ? t('common.loading') : `${t('subscription.buttons.payStars')} (⭐${150 * selectedMonths})`}
                                            </span>
                                        </button>
                                        <button
                                            onClick={() => setShowStarsInfo(true)}
                                            className="bg-slate-700 text-gray-300 px-3 rounded-lg hover:bg-slate-600 transition flex items-center justify-center"
                                            title={t('subscription.starsInfo.title')}
                                        >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                        </button>
                                    </div>

                                    {/* Divider */}
                                    <div className="relative py-2">
                                        <div className="absolute inset-0 flex items-center">
                                            <div className="w-full border-t border-slate-600"></div>
                                        </div>
                                        <div className="relative flex justify-center text-xs">
                                            <span className="bg-slate-800/30 px-2 text-gray-400">or</span>
                                        </div>
                                    </div>

                                    <button onClick={() => handlePayment('coinbase', 'premium_basic')} disabled={loading} className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition flex items-center justify-center gap-2">
                                        <svg className="w-5 h-5 ml-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                        </svg>
                                        <span className="text-center max-w-7/10">
                                            {loading ? t('common.loading') : t('subscription.buttons.payCrypto')}
                                        </span>
                                        <span className="text-xs opacity-75">(Coinbase)</span>
                                    </button>
                                </div>
                            )
                        }
                    </div >

                    {/* Premium Advanced Plan */}
                    < div className={`border-2 rounded-lg p-6 flex flex-col relative ${isAdvanced ? 'border-purple-500 bg-purple-900/20 ring-2 ring-purple-500' : 'border-purple-500/50 bg-slate-800/30'}`}>
                        {isAdvanced && (
                            <div className="absolute top-0 right-0 bg-purple-500 text-white px-3 py-1 text-sm rounded-tr-md rounded-bl-lg font-bold shadow-lg z-10">
                                {t('subscription.currentPlan')}
                            </div>
                        )}
                        <h3 className="text-xl font-bold pt-4 mb-4 text-white">Premium Advanced</h3>
                        <div className="flex items-baseline gap-1 mb-6">
                            <p className="text-2xl md:text-3xl font-bold text-white">€{3 * selectedMonths} / ₽{300 * selectedMonths} / ⭐{250 * selectedMonths}</p>
                            <span className="text-sm text-gray-400">/ {selectedMonths} mo</span>
                        </div>
                        <ul className="space-y-3 mb-8 flex-grow">
                            <li className="flex items-center gap-2 text-gray-300"><span className="text-green-500">✓</span> {t('subscription.plans.premium.features.unlimitedSources')}</li>
                            <li className="flex items-center gap-2 text-gray-300"><span className="text-green-500">✓</span> {t('subscription.plans.premium.features.advancedFilters')}</li>
                        </ul>

                        {
                            isAdvanced ? (
                                <div className="space-y-3">
                                    <button onClick={() => handlePayment('stripe', 'premium_advanced')} disabled={loading} className="w-full bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 transition flex items-center justify-center gap-2">
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3v-8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                                        </svg>
                                        {loading ? t('common.loading') : `${t('subscription.buttons.payStripe')} (€${3 * selectedMonths})`}
                                    </button>
                                    <button onClick={() => handlePayment('tbank', 'premium_advanced')} disabled={loading} className="w-full bg-yellow-400 text-black py-2 rounded-lg hover:bg-yellow-500 transition flex items-center justify-center gap-2">
                                        <svg className="w-4 h-4" fill="#000" viewBox="0 0 24 24">
                                            <path d="m17.778 7.449c.002-.043.003-.093.003-.143 0-1.028-.425-1.956-1.11-2.618l-.001-.001c-.717-.658-1.678-1.061-2.732-1.061-.064 0-.128.002-.191.004h.009-5.454v7.636h5.454c.054.003.118.004.182.004 1.054 0 2.015-.403 2.735-1.064l-.003.003c.685-.663 1.111-1.591 1.111-2.619 0-.05-.001-.1-.003-.149v.007zm4.04 0c.003.076.005.164.005.253 0 2.006-.829 3.819-2.163 5.115l-.002.002c-1.371 1.292-3.224 2.086-5.262 2.086-.107 0-.213-.002-.319-.006h.015-5.795v2.011h8.608.021c.29 0 .525.235.525.525v.022-.001 2.182.021c0 .29-.235.525-.525.525-.007 0-.015 0-.022 0h.001-8.608v3.273.018c0 .147-.061.28-.16.374-.097.095-.23.154-.377.154-.002 0-.004 0-.007 0h-2.846c-.006 0-.014 0-.021 0-.29 0-.525-.235-.525-.525 0-.007 0-.015 0-.022v.001-3.273h-3.818c-.006 0-.014 0-.021 0-.29 0-.525-.235-.525-.525 0-.007 0-.015 0-.022v.001-2.182c0-.006 0-.014 0-.021 0-.29.235-.525.525-.525h.022-.001 3.818v-2.011h-3.818c-.006 0-.014 0-.021 0-.29 0-.525-.235-.525-.525 0-.007 0-.015 0-.022v.001-2.54c0-.002 0-.004 0-.006 0-.147.059-.28.154-.377.094-.099.227-.16.374-.16h.019-.001 3.818v-10.72c0-.006 0-.014 0-.021 0-.29.235-.525.525-.525h.022-.001 9.187c.091-.004.197-.006.304-.006 2.038 0 3.891.794 5.266 2.09l-.004-.004c1.334 1.297 2.162 3.109 2.162 5.114 0 .088-.002.176-.005.264v-.013z"></path>
                                        </svg>
                                        {loading ? t('common.loading') : `${t('subscription.buttons.payTBank')} (₽${300 * selectedMonths})`}
                                    </button>
                                    <div className="flex gap-2">
                                        <button onClick={() => handlePayment('stars', 'premium_advanced')} disabled={loading} className="flex-grow bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600 transition flex items-center justify-center gap-2">
                                            <svg className="ml-4 w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                            </svg>
                                            <span className="text-center max-w-7/10">
                                                {loading ? t('common.loading') : `${t('subscription.buttons.payStars')} (⭐${250 * selectedMonths})`}
                                            </span>
                                        </button>
                                        <button
                                            onClick={() => setShowStarsInfo(true)}
                                            className="bg-slate-700 text-gray-300 px-3 rounded-lg hover:bg-slate-600 transition flex items-center justify-center"
                                            title={t('subscription.starsInfo.title')}
                                        >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                        </button>
                                    </div>

                                    {/* Divider */}
                                    <div className="relative py-2">
                                        <div className="absolute inset-0 flex items-center">
                                            <div className="w-full border-t border-slate-600"></div>
                                        </div>
                                        <div className="relative flex justify-center text-xs">
                                            <span className="bg-slate-800/30 px-2 text-gray-400">or</span>
                                        </div>
                                    </div>

                                    <button onClick={() => handlePayment('coinbase', 'premium_advanced')} disabled={loading} className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition flex items-center justify-center gap-2">
                                        <svg className="w-5 h-5 ml-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                        </svg>
                                        <span className="text-center max-w-7/10">
                                            {loading ? t('common.loading') : t('subscription.buttons.payCrypto')}
                                        </span>
                                        <span className="text-xs opacity-75">(Coinbase)</span>
                                    </button>
                                </div>
                            ) : isBasic ? (
                                <div className="space-y-3">
                                    <div className="bg-indigo-900/50 p-3 rounded text-sm text-indigo-200 mb-2">
                                        <div className="font-bold mb-1">Upgrade for €{upgradeCostBreakdown?.totalCost || 1}</div>
                                        {upgradeCostBreakdown && (
                                            <div className="text-xs opacity-75 space-y-1">
                                                <div>Upgrade {upgradeCostBreakdown.existingMonths} months: €{upgradeCostBreakdown.upgradeCost}</div>
                                                {upgradeCostBreakdown.extensionMonths > 0 && (
                                                    <div>+ Extend {upgradeCostBreakdown.extensionMonths} months: €{upgradeCostBreakdown.extensionCost}</div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                    <button onClick={() => handlePayment('stripe', 'premium_advanced')} disabled={loading} className="w-full bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 transition flex items-center justify-center gap-2">
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3v-8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                                        </svg>
                                        {loading ? t('common.loading') : `${t('subscription.buttons.payStripe')} (€${upgradeCostBreakdown?.totalCost || 1})`}
                                    </button>
                                    <button onClick={() => handlePayment('tbank', 'premium_advanced')} disabled={loading} className="w-full bg-yellow-400 text-black py-2 rounded-lg hover:bg-yellow-500 transition flex items-center justify-center gap-2">
                                        <svg className="w-4 h-4" fill="#000" viewBox="0 0 24 24">
                                            <path d="m17.778 7.449c.002-.043.003-.093.003-.143 0-1.028-.425-1.956-1.11-2.618l-.001-.001c-.717-.658-1.678-1.061-2.732-1.061-.064 0-.128.002-.191.004h.009-5.454v7.636h5.454c.054.003.118.004.182.004 1.054 0 2.015-.403 2.735-1.064l-.003.003c.685-.663 1.111-1.591 1.111-2.619 0-.05-.001-.1-.003-.149v.007zm4.04 0c.003.076.005.164.005.253 0 2.006-.829 3.819-2.163 5.115l-.002.002c-1.371 1.292-3.224 2.086-5.262 2.086-.107 0-.213-.002-.319-.006h.015-5.795v2.011h8.608.021c.29 0 .525.235.525.525v.022-.001 2.182.021c0 .29-.235.525-.525.525-.007 0-.015 0-.022 0h.001-8.608v3.273.018c0 .147-.061.28-.16.374-.097.095-.23.154-.377.154-.002 0-.004 0-.007 0h-2.846c-.006 0-.014 0-.021 0-.29 0-.525-.235-.525-.525 0-.007 0-.015 0-.022v.001-3.273h-3.818c-.006 0-.014 0-.021 0-.29 0-.525-.235-.525-.525 0-.007 0-.015 0-.022v.001-2.182c0-.006 0-.014 0-.021 0-.29.235-.525.525-.525h.022-.001 3.818v-2.011h-3.818c-.006 0-.014 0-.021 0-.29 0-.525-.235-.525-.525 0-.007 0-.015 0-.022v.001-2.54c0-.002 0-.004 0-.006 0-.147.059-.28.154-.377.094-.099.227-.16.374-.16h.019-.001 3.818v-10.72c0-.006 0-.014 0-.021 0-.29.235-.525.525-.525h.022-.001 9.187c.091-.004.197-.006.304-.006 2.038 0 3.891.794 5.266 2.09l-.004-.004c1.334 1.297 2.162 3.109 2.162 5.114 0 .088-.002.176-.005.264v-.013z"></path>
                                        </svg>
                                        {loading ? t('common.loading') : `${t('subscription.buttons.payTBank')} (₽${(upgradeCostBreakdown?.totalCost || 1) * 100})`}
                                    </button>
                                    <div className="flex gap-2">
                                        <button onClick={() => handlePayment('stars', 'premium_advanced')} disabled={loading} className="flex-grow bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600 transition flex items-center justify-center gap-2">
                                            <svg className="ml-4 w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                            </svg>
                                            <span className="text-center max-w-7/10">
                                                {loading ? t('common.loading') : `${t('subscription.buttons.payStars')} (⭐${Math.ceil((upgradeCostBreakdown?.totalCost || 1) * 75)})`}
                                            </span>
                                        </button>
                                        <button
                                            onClick={() => setShowStarsInfo(true)}
                                            className="bg-slate-700 text-gray-300 px-3 rounded-lg hover:bg-slate-600 transition flex items-center justify-center"
                                            title={t('subscription.starsInfo.title')}
                                        >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                        </button>
                                    </div>

                                    {/* Divider */}
                                    <div className="relative py-2">
                                        <div className="absolute inset-0 flex items-center">
                                            <div className="w-full border-t border-slate-600"></div>
                                        </div>
                                        <div className="relative flex justify-center text-xs">
                                            <span className="bg-slate-800/30 px-2 text-gray-400">or</span>
                                        </div>
                                    </div>

                                    <button onClick={() => handlePayment('coinbase', 'premium_advanced')} disabled={loading} className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition flex items-center justify-center gap-2">
                                        <svg className="w-5 h-5 ml-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                        </svg>
                                        <span className="text-center max-w-7/10">
                                            {loading ? t('common.loading') : t('subscription.buttons.payCrypto')}
                                        </span>
                                        <span className="text-xs opacity-75">(Coinbase)</span>
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <button onClick={() => handlePayment('stripe', 'premium_advanced')} disabled={loading} className="w-full bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 transition flex items-center justify-center gap-2">
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3v-8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                                        </svg>
                                        {loading ? t('common.loading') : `${t('subscription.buttons.payStripe')} (€${3 * selectedMonths})`}
                                    </button>
                                    <button onClick={() => handlePayment('tbank', 'premium_advanced')} disabled={loading} className="w-full bg-yellow-400 text-black py-2 rounded-lg hover:bg-yellow-500 transition flex items-center justify-center gap-2">
                                        <svg className="w-4 h-4" fill="#000" viewBox="0 0 24 24">
                                            <path d="m17.778 7.449c.002-.043.003-.093.003-.143 0-1.028-.425-1.956-1.11-2.618l-.001-.001c-.717-.658-1.678-1.061-2.732-1.061-.064 0-.128.002-.191.004h.009-5.454v7.636h5.454c.054.003.118.004.182.004 1.054 0 2.015-.403 2.735-1.064l-.003.003c.685-.663 1.111-1.591 1.111-2.619 0-.05-.001-.1-.003-.149v.007zm4.04 0c.003.076.005.164.005.253 0 2.006-.829 3.819-2.163 5.115l-.002.002c-1.371 1.292-3.224 2.086-5.262 2.086-.107 0-.213-.002-.319-.006h.015-5.795v2.011h8.608.021c.29 0 .525.235.525.525v.022-.001 2.182.021c0 .29-.235.525-.525.525-.007 0-.015 0-.022 0h.001-8.608v3.273.018c0 .147-.061.28-.16.374-.16h.019-.001 3.818v-10.72c0-.006 0-.014 0-.021 0-.29.235-.525.525-.525h.022-.001 9.187c.091-.004.197-.006.304-.006 2.038 0 3.891.794 5.266 2.09l-.004-.004c1.334 1.297 2.162 3.109 2.162 5.114 0 .088-.002.176-.005.264v-.013z"></path>
                                        </svg>
                                        {loading ? t('common.loading') : `${t('subscription.buttons.payTBank')} (₽${300 * selectedMonths})`}
                                    </button>
                                    <div className="flex gap-2">
                                        <button onClick={() => handlePayment('stars', 'premium_advanced')} disabled={loading} className="flex-grow bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600 transition flex items-center justify-center gap-2">
                                            <svg className="ml-4 w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                            </svg>
                                            <span className="text-center max-w-7/10">
                                                {loading ? t('common.loading') : `${t('subscription.buttons.payStars')} (⭐${250 * selectedMonths})`}
                                            </span>
                                        </button>
                                        <button
                                            onClick={() => setShowStarsInfo(true)}
                                            className="bg-slate-700 text-gray-300 px-3 rounded-lg hover:bg-slate-600 transition flex items-center justify-center"
                                            title={t('subscription.starsInfo.title')}
                                        >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                        </button>
                                    </div>

                                    {/* Divider */}
                                    <div className="relative py-2">
                                        <div className="absolute inset-0 flex items-center">
                                            <div className="w-full border-t border-slate-600"></div>
                                        </div>
                                        <div className="relative flex justify-center text-xs">
                                            <span className="bg-slate-800/30 px-2 text-gray-400">or</span>
                                        </div>
                                    </div>

                                    <button onClick={() => handlePayment('coinbase', 'premium_advanced')} disabled={loading} className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition flex items-center justify-center gap-2">
                                        <svg className="w-5 h-5 ml-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                        </svg>
                                        <span className="text-center max-w-7/10">
                                            {loading ? t('common.loading') : t('subscription.buttons.payCrypto')}
                                        </span>
                                        <span className="text-xs opacity-75">(Coinbase)</span>
                                    </button>
                                </div>
                            )
                        }
                    </div >
                </div >

                {/* Yearly Plans Grid */}
                < div ref={yearlyPlansRef} className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8 max-w-5xl mx-auto" >
                    {/* Yearly Basic Plan */}
                    < div className="border border-purple-500/30 rounded-lg p-6 bg-slate-800/30 flex flex-col relative overflow-hidden" >
                        <div className="absolute top-0 right-0 bg-green-600 text-white px-3 py-1 text-sm rounded-tr-md rounded-bl-lg font-bold">
                            {t('subscription.plans.save20')}
                        </div>
                        <h3 className="text-xl font-bold mb-4 text-white">{t('subscription.plans.premiumBasicYearly')}</h3>
                        <div className="flex items-baseline gap-1 mb-6">
                            <p className="text-2xl md:text-3xl font-bold text-white">€20 / ₽2000 / ⭐1500</p>
                            <span className="text-sm text-gray-400">{t('subscription.plans.perYear')}</span>
                        </div>
                        <ul className="space-y-3 mb-8 flex-grow">
                            <li className="flex items-center gap-2 text-gray-300">
                                <span className="text-green-500">✓</span> {t('subscription.plans.premium.features.unlimitedFeeds')}
                            </li>
                            <li className="flex items-center gap-2 text-gray-500">
                                <span>×</span> {t('subscription.plans.free.features.noFilters')}
                            </li>
                            <li className="flex items-center gap-2 text-gray-500">
                                <span>×</span> {t('subscription.plans.free.features.noRateLimits')}
                            </li>
                        </ul>

                        <div className="space-y-3">
                            <button
                                onClick={() => handlePayment('stripe', 'premium_basic_year')}
                                disabled={loading}
                                className="w-full bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3v-8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                                </svg>
                                {loading ? t('common.loading') : `${t('subscription.buttons.payStripeYear')} (€20)`}
                            </button>
                            <button
                                onClick={() => handlePayment('tbank', 'premium_basic_year')}
                                disabled={loading}
                                className="w-full bg-yellow-400 text-black py-2 rounded-lg hover:bg-yellow-500 transition disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                <svg className="w-4 h-4" fill="#000" viewBox="0 0 24 24">
                                    <path d="m17.778 7.449c.002-.043.003-.093.003-.143 0-1.028-.425-1.956-1.11-2.618l-.001-.001c-.717-.658-1.678-1.061-2.732-1.061-.064 0-.128.002-.191.004h.009-5.454v7.636h5.454c.054.003.118.004.182.004 1.054 0 2.015-.403 2.735-1.064l-.003.003c.685-.663 1.111-1.591 1.111-2.619 0-.05-.001-.1-.003-.149v.007zm4.04 0c.003.076.005.164.005.253 0 2.006-.829 3.819-2.163 5.115l-.002.002c-1.371 1.292-3.224 2.086-5.262 2.086-.107 0-.213-.002-.319-.006h.015-5.795v2.011h8.608.021c.29 0 .525.235.525.525v.022-.001 2.182.021c0 .29-.235.525-.525.525-.007 0-.015 0-.022 0h.001-8.608v3.273.018c0 .147-.061.28-.16.374-.097.095-.23.154-.377.154-.002 0-.004 0-.007 0h-2.846c-.006 0-.014 0-.021 0-.29 0-.525-.235-.525-.525 0-.007 0-.015 0-.022v.001-3.273h-3.818c-.006 0-.014 0-.021 0-.29 0-.525-.235-.525-.525 0-.007 0-.015 0-.022v.001-2.182c0-.006 0-.014 0-.021 0-.29.235-.525.525-.525h.022-.001 3.818v-2.011h-3.818c-.006 0-.014 0-.021 0-.29 0-.525-.235-.525-.525 0-.007 0-.015 0-.022v.001-2.54c0-.002 0-.004 0-.006 0-.147.059-.28.154-.377.094-.099.227-.16.374-.16h.019-.001 3.818v-10.72c0-.006 0-.014 0-.021 0-.29.235-.525.525-.525h.022-.001 9.187c.091-.004.197-.006.304-.006 2.038 0 3.891.794 5.266 2.09l-.004-.004c1.334 1.297 2.162 3.109 2.162 5.114 0 .088-.002.176-.005.264v-.013z"></path>
                                </svg>
                                {loading ? t('common.loading') : `${t('subscription.buttons.payTBankYear')} (₽2000)`}
                            </button>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => handlePayment('stars', 'premium_basic_year')}
                                    disabled={loading}
                                    className="flex-grow bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600 transition disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    <svg className="ml-4 w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                    </svg>
                                    <span className="text-center max-w-7/10">
                                        {loading ? t('common.loading') : `${t('subscription.buttons.payStarsYear')} (⭐1500)`}
                                    </span>
                                </button>
                                <button
                                    onClick={() => setShowStarsInfo(true)}
                                    className="bg-slate-700 text-gray-300 px-3 rounded-lg hover:bg-slate-600 transition flex items-center justify-center"
                                    title={t('subscription.starsInfo.title')}
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </button>
                            </div>

                            {/* Divider */}
                            <div className="relative py-2">
                                <div className="absolute inset-0 flex items-center">
                                    <div className="w-full border-t border-slate-600"></div>
                                </div>
                                <div className="relative flex justify-center text-xs">
                                    <span className="bg-slate-800/30 px-2 text-gray-400">or</span>
                                </div>
                            </div>

                            <button
                                onClick={() => handlePayment('coinbase', 'premium_basic_year')}
                                disabled={loading}
                                className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                <svg className="w-5 h-5 ml-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                </svg>
                                <span className="text-center max-w-7/10">
                                    {loading ? t('common.loading') : t('subscription.buttons.payCrypto')}
                                </span>
                                <span className="text-xs opacity-75">(Coinbase)</span>
                            </button>
                        </div>
                    </div >

                    {/* Yearly Advanced Plan */}
                    < div className="border-2 border-purple-500/50 rounded-lg p-6 bg-slate-800/30 flex flex-col relative overflow-hidden" >
                        <div className="absolute top-0 right-0 bg-green-600 text-white px-3 py-1 text-sm rounded-tr-md rounded-bl-lg font-bold">
                            {t('subscription.plans.save20')}
                        </div>
                        <h3 className="text-xl font-bold pt-4 mb-4 text-white">{t('subscription.plans.premiumAdvancedYearly')}</h3>
                        <div className="flex items-baseline gap-1 mb-6">
                            <p className="text-2xl md:text-3xl font-bold text-white">€30 / ₽3000 / ⭐2500</p>
                            <span className="text-sm text-gray-400">{t('subscription.plans.perYear')}</span>
                        </div>
                        <ul className="space-y-3 mb-8 flex-grow">
                            <li className="flex items-center gap-2 text-gray-300">
                                <span className="text-green-500">✓</span> {t('subscription.plans.premium.features.unlimitedFeeds')}
                            </li>
                            <li className="flex items-center gap-2 text-gray-300">
                                <span className="text-green-500">✓</span> {t('subscription.plans.premium.features.unlimitedSources')}
                            </li>
                            <li className="flex items-center gap-2 text-gray-300">
                                <span className="text-green-500">✓</span> {t('subscription.plans.premium.features.advancedFilters')}
                            </li>
                            <li className="flex items-center gap-2 text-gray-300">
                                <span className="text-green-500">✓</span> {t('subscription.plans.premium.features.rateLimiting')}
                            </li>
                        </ul>

                        <div className="space-y-3">
                            <button
                                onClick={() => handlePayment('stripe', 'premium_advanced_year')}
                                disabled={loading}
                                className="w-full bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3v-8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                                </svg>
                                {loading ? t('common.loading') : `${t('subscription.buttons.payStripeYear')} (€30)`}
                            </button>
                            <button
                                onClick={() => handlePayment('tbank', 'premium_advanced_year')}
                                disabled={loading}
                                className="w-full bg-yellow-400 text-black py-2 rounded-lg hover:bg-yellow-500 transition disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                <svg className="w-4 h-4" fill="#000" viewBox="0 0 24 24">
                                    <path d="m17.778 7.449c.002-.043.003-.093.003-.143 0-1.028-.425-1.956-1.11-2.618l-.001-.001c-.717-.658-1.678-1.061-2.732-1.061-.064 0-.128.002-.191.004h.009-5.454v7.636h5.454c.054.003.118.004.182.004 1.054 0 2.015-.403 2.735-1.064l-.003.003c.685-.663 1.111-1.591 1.111-2.619 0-.05-.001-.1-.003-.149v.007zm4.04 0c.003.076.005.164.005.253 0 2.006-.829 3.819-2.163 5.115l-.002.002c-1.371 1.292-3.224 2.086-5.262 2.086-.107 0-.213-.002-.319-.006h.015-5.795v2.011h8.608.021c.29 0 .525.235.525.525v.022-.001 2.182.021c0 .29-.235.525-.525.525-.007 0-.015 0-.022 0h.001-8.608v3.273.018c0 .147-.061.28-.16.374-.097.095-.23.154-.377.154-.002 0-.004 0-.007 0h-2.846c-.006 0-.014 0-.021 0-.29 0-.525-.235-.525-.525 0-.007 0-.015 0-.022v.001-3.273h-3.818c-.006 0-.014 0-.021 0-.29 0-.525-.235-.525-.525 0-.007 0-.015 0-.022v.001-2.182c0-.006 0-.014 0-.021 0-.29.235-.525.525-.525h.022-.001 3.818v-2.011h-3.818c-.006 0-.014 0-.021 0-.29 0-.525-.235-.525-.525 0-.007 0-.015 0-.022v.001-2.54c0-.002 0-.004 0-.006 0-.147.059-.28.154-.377.094-.099.227-.16.374-.16h.019-.001 3.818v-10.72c0-.006 0-.014 0-.021 0-.29.235-.525.525-.525h.022-.001 9.187c.091-.004.197-.006.304-.006 2.038 0 3.891.794 5.266 2.09l-.004-.004c1.334 1.297 2.162 3.109 2.162 5.114 0 .088-.002.176-.005.264v-.013z"></path>
                                </svg>
                                {loading ? t('common.loading') : `${t('subscription.buttons.payTBankYear')} (₽3000)`}
                            </button>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => handlePayment('stars', 'premium_advanced_year')}
                                    disabled={loading}
                                    className="flex-grow bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600 transition disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    <svg className="ml-4 w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                    </svg>
                                    <span className="text-center max-w-7/10">
                                        {loading ? t('common.loading') : `${t('subscription.buttons.payStarsYear')} (⭐2500)`}
                                    </span>
                                </button>
                                <button
                                    onClick={() => setShowStarsInfo(true)}
                                    className="bg-slate-700 text-gray-300 px-3 rounded-lg hover:bg-slate-600 transition flex items-center justify-center"
                                    title={t('subscription.starsInfo.title')}
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </button>
                            </div>

                            {/* Divider */}
                            <div className="relative py-2">
                                <div className="absolute inset-0 flex items-center">
                                    <div className="w-full border-t border-slate-600"></div>
                                </div>
                                <div className="relative flex justify-center text-xs">
                                    <span className="bg-slate-800/30 px-2 text-gray-400">or</span>
                                </div>
                            </div>

                            <button
                                onClick={() => handlePayment('coinbase', 'premium_advanced_year')}
                                disabled={loading}
                                className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                <svg className="w-5 h-5 ml-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                </svg>
                                <span className="text-center max-w-7/10">
                                    {loading ? t('common.loading') : t('subscription.buttons.payCrypto')}
                                </span>
                                <span className="text-xs opacity-75">(Coinbase)</span>
                            </button>
                        </div>
                    </div >
                </div >

                <p className="text-center mb-4 text-gray-400 mt-8 text-sm">
                    {t('subscription.securePayment')}
                </p>

                <InfoModal
                    isOpen={showStarsInfo}
                    onClose={() => setShowStarsInfo(false)}
                    title={t('subscription.starsInfo.title')}
                    text={t('subscription.starsInfo.text')}
                    linkText={t('subscription.starsInfo.linkText')}
                />
            </main >

            <Footer />
        </div >
    );
}
