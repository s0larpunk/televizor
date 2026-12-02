'use client';

import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useLocale, type Locale } from '@/contexts/LocaleContext';
import { useState, useEffect } from 'react';

const languageFlags: Record<Locale, string> = {
    en: '🇬🇧',
    ru: '🇷🇺',
    fa: '🇮🇷',
    pt: '🇧🇷',
};

const languageNames: Record<Locale, string> = {
    en: 'English',
    ru: 'Русский',
    fa: 'فارسی',
    pt: 'Português (BR)',
};

export default function Navigation({ subscription }: { subscription?: { tier: string; expiry_date?: string | null } | null }) {
    const router = useRouter();
    const { locale, setLocale, t } = useLocale();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [langMenuOpen, setLangMenuOpen] = useState(false);
    const [accountMenuOpen, setAccountMenuOpen] = useState(false);

    const handleLogout = async () => {
        await api.logout();
        router.push(`/${locale}#login`);
    };

    const handleDisconnect = async () => {
        if (!window.confirm(t('nav.disconnectConfirm'))) return;
        await api.logout(true);
        router.push(`/${locale}#login`);
    };

    // Close menus when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as HTMLElement;
            if (!target.closest('.lang-menu-container')) {
                setLangMenuOpen(false);
            }
            if (!target.closest('.account-menu-container')) {
                setAccountMenuOpen(false);
            }
        };

        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, []);

    const tierBadge = () => {
        if (!subscription) return null;
        const isPremium = ['premium', 'premium_basic', 'premium_advanced'].includes(subscription.tier);
        const isTrial = subscription.tier === 'trial';

        let label = t('nav.free');
        let badgeClass = 'bg-surface-2 text-text-secondary';

        if (isTrial) {
            label = t('nav.trial');
            badgeClass = 'bg-success/15 text-success';
        } else if (subscription.tier === 'premium_basic') {
            label = t('subscription.plans.premiumBasic');
            badgeClass = 'bg-accent/15 text-accent';
        } else if (subscription.tier === 'premium_advanced') {
            label = t('subscription.plans.premiumAdvanced');
            badgeClass = 'bg-accent/15 text-accent';
        } else if (isPremium) {
            label = t('nav.premium');
            badgeClass = 'bg-accent/15 text-accent';
        }

        return (
            <button
                onClick={() => router.push('/subscription')}
                className={`badge text-xs hidden sm:flex items-center gap-1 ${badgeClass}`}
            >
                {label}
                {isTrial && subscription.expiry_date && (
                    <span className="opacity-75 border-s border-current/30 ps-1 ms-1">
                        {new Date(subscription.expiry_date).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' })}
                    </span>
                )}
            </button>
        );
    };

    return (
        <>
            <header className="fixed md:sticky top-0 left-0 right-0 border-b border-surface-3 bg-surface-1/95 z-50 mb-4">
                <div className="container mx-auto px-4 sm:px-6">
                    <div className="flex items-center justify-between h-14">
                        {/* Logo & Brand */}
                        <div className="flex items-center gap-4">
                            {/* Mobile Hamburger */}
                            <button
                                className="md:hidden p-2 -ms-2 text-text-secondary hover:text-text-primary transition-colors"
                                onClick={() => setMobileMenuOpen(true)}
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                </svg>
                            </button>

                            <div className="flex items-center gap-2 cursor-pointer" onClick={() => router.push('/dashboard')}>
                                <span className="font-[family-name:var(--font-display)] text-lg font-700 tracking-tight text-text-primary">
                                    Televizor
                                </span>
                            </div>

                            {/* Navigation Links */}
                            <nav className="hidden md:flex items-center gap-5 ms-4">
                                <button
                                    onClick={() => router.push('/dashboard')}
                                    className="text-sm text-text-secondary hover:text-text-primary transition-colors"
                                >
                                    {t('nav.feeds')}
                                </button>
                                <button
                                    onClick={() => router.push('/how-to')}
                                    className="text-sm text-text-secondary hover:text-text-primary transition-colors"
                                >
                                    {t('nav.howTo')}
                                </button>
                                <button
                                    onClick={() => router.push('/contact')}
                                    className="text-sm text-text-secondary hover:text-text-primary transition-colors"
                                >
                                    {t('nav.contact')}
                                </button>
                            </nav>
                        </div>

                        {/* Right Side */}
                        <div className="flex items-center gap-2 sm:gap-3">
                            {/* Language Switcher */}
                            <div className="relative lang-menu-container hidden md:block">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setLangMenuOpen(!langMenuOpen);
                                        setAccountMenuOpen(false);
                                    }}
                                    className="p-2 rounded-md bg-surface-2 hover:bg-surface-3 transition-colors border border-surface-3 flex items-center gap-2"
                                >
                                    <span className="text-base">{languageFlags[locale]}</span>
                                    <svg className={`w-3 h-3 text-text-tertiary transition-transform ${langMenuOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </button>

                                {langMenuOpen && (
                                    <div className="absolute end-0 top-full mt-1 w-40 z-50 animate-fade-in">
                                        <div className="bg-surface-1 p-1.5 border border-surface-3 rounded-md">
                                            {(['en', 'ru', 'fa', 'pt'] as Locale[]).map((lang) => (
                                                <button
                                                    key={lang}
                                                    onClick={() => {
                                                        setLocale(lang);
                                                        setLangMenuOpen(false);
                                                    }}
                                                    className={`w-full text-start px-3 py-2 text-sm rounded-sm transition-colors flex items-center gap-3 ${locale === lang
                                                        ? 'bg-accent/15 text-accent'
                                                        : 'text-text-secondary hover:bg-surface-2'
                                                        }`}
                                                >
                                                    <span className="text-base">{languageFlags[lang]}</span>
                                                    <span>{languageNames[lang]}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {tierBadge()}

                            {/* Account Dropdown */}
                            <div className="relative account-menu-container hidden md:block">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setAccountMenuOpen(!accountMenuOpen);
                                        setLangMenuOpen(false);
                                    }}
                                    className="p-2 rounded-md bg-surface-2 hover:bg-surface-3 transition-colors border border-surface-3"
                                >
                                    <svg className="w-4 h-4 text-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                    </svg>
                                </button>

                                {accountMenuOpen && (
                                    <div className="absolute end-0 top-full mt-1 w-48 z-50 animate-fade-in">
                                        <div className="bg-surface-1 p-1.5 border border-surface-3 rounded-md">
                                            <button
                                                onClick={() => {
                                                    router.push('/subscription');
                                                    setAccountMenuOpen(false);
                                                }}
                                                className="w-full text-start px-3 py-2 text-sm text-text-secondary hover:bg-surface-2 rounded-sm transition-colors"
                                            >
                                                {t('nav.manageSubscription')}
                                            </button>
                                            <button
                                                onClick={handleLogout}
                                                className="w-full text-start px-3 py-2 text-sm text-text-secondary hover:bg-surface-2 rounded-sm transition-colors"
                                            >
                                                {t('nav.logout')}
                                            </button>
                                            <button
                                                onClick={handleDisconnect}
                                                className="w-full text-start px-3 py-2 text-sm text-danger hover:bg-surface-2 rounded-sm transition-colors"
                                            >
                                                {t('nav.disconnect')}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            {/* Mobile Sidebar */}
            <div className={`fixed inset-0 z-[100] md:hidden transition-all duration-200 ${mobileMenuOpen ? 'pointer-events-auto visible' : 'pointer-events-none invisible'}`}>
                {/* Backdrop */}
                <div
                    className={`absolute inset-0 bg-black/50 transition-opacity duration-200 ${mobileMenuOpen ? 'opacity-100' : 'opacity-0'}`}
                    onClick={() => setMobileMenuOpen(false)}
                />

                {/* Sidebar Content */}
                <div className={`absolute top-0 bottom-0 w-[80%] max-w-sm bg-surface-1 p-6 flex flex-col transition-[translate] duration-200 ease-out sidebar-panel ${mobileMenuOpen ? 'sidebar-visible' : 'sidebar-hidden'}`}>
                    <div className="flex items-center justify-between mb-8">
                        <span className="font-[family-name:var(--font-display)] text-lg font-700 text-text-primary">Televizor</span>
                        <button
                            onClick={() => setMobileMenuOpen(false)}
                            className="text-text-tertiary hover:text-text-primary transition-colors"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto">
                        <nav className="flex flex-col gap-1 mb-8">
                            <button
                                onClick={() => {
                                    router.push('/dashboard');
                                    setMobileMenuOpen(false);
                                }}
                                className="text-start px-4 py-3 rounded-md hover:bg-surface-2 text-text-secondary hover:text-text-primary transition-colors font-500"
                            >
                                {t('nav.feeds')}
                            </button>
                            <button
                                onClick={() => {
                                    router.push('/how-to');
                                    setMobileMenuOpen(false);
                                }}
                                className="text-start px-4 py-3 rounded-md hover:bg-surface-2 text-text-secondary hover:text-text-primary transition-colors font-500"
                            >
                                {t('nav.howTo')}
                            </button>
                            <button
                                onClick={() => {
                                    router.push('/contact');
                                    setMobileMenuOpen(false);
                                }}
                                className="text-start px-4 py-3 rounded-md hover:bg-surface-2 text-text-secondary hover:text-text-primary transition-colors font-500"
                            >
                                {t('nav.contact')}
                            </button>
                        </nav>

                        <div className="border-t border-surface-3 pt-6">
                            <div className="text-xs font-600 text-text-tertiary uppercase tracking-wider mb-4 px-4">{t('nav.account')}</div>
                            <button
                                onClick={() => {
                                    router.push('/subscription');
                                    setMobileMenuOpen(false);
                                }}
                                className="w-full text-start px-4 py-3 rounded-md hover:bg-surface-2 text-text-secondary hover:text-text-primary transition-colors font-500 flex items-center gap-3"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                                </svg>
                                {t('nav.manageSubscription')}
                            </button>
                            <button
                                onClick={handleLogout}
                                className="w-full text-start px-4 py-3 rounded-md hover:bg-danger/10 text-danger transition-colors font-500 flex items-center gap-3"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                </svg>
                                {t('nav.logout')}
                            </button>
                            <button
                                onClick={handleDisconnect}
                                className="w-full text-start px-4 py-3 rounded-md hover:bg-danger/10 text-danger transition-colors font-500 flex items-center gap-3"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-12.728 12.728M5.636 5.636l12.728 12.728" />
                                </svg>
                                {t('nav.disconnect')}
                            </button>
                        </div>
                        <div className="border-t border-surface-3 pt-6 mt-6 mb-8">
                            <div className="text-xs font-600 text-text-tertiary uppercase tracking-wider mb-4 px-4">{t('nav.language')}</div>
                            <div className="flex flex-col gap-1">
                                {(['en', 'ru', 'fa', 'pt'] as Locale[]).map((lang) => (
                                    <button
                                        key={lang}
                                        onClick={() => {
                                            setLocale(lang);
                                            setMobileMenuOpen(false);
                                        }}
                                        className={`text-start px-4 py-3 rounded-md transition-colors flex items-center gap-3 ${locale === lang
                                            ? 'bg-accent/15 text-accent'
                                            : 'text-text-secondary hover:bg-surface-2'
                                            }`}
                                    >
                                        <span className="text-base">{languageFlags[lang]}</span>
                                        <span className="font-500">{languageNames[lang]}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
