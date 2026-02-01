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

    return (
        <>
            <header className="fixed md:sticky top-0 left-0 right-0 border-b border-white/5 bg-slate-900/90 md:bg-slate-900/50 backdrop-blur-xl z-50 mb-4">
                <div className="container mx-auto px-4 sm:px-6">
                    <div className="flex items-center justify-between h-16">
                        {/* Logo & Brand */}
                        <div className="flex items-center gap-4">
                            {/* Mobile Hamburger */}
                            <button
                                className="md:hidden p-2 -ml-2 text-gray-300 hover:text-white"
                                onClick={() => setMobileMenuOpen(true)}
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                </svg>
                            </button>

                            <div className="flex items-center gap-3 cursor-pointer" onClick={() => router.push('/dashboard')}>
                                <span className="text-3xl sm:text-4xl">📺</span>
                                <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400 hidden sm:block">
                                    Televizor
                                </h1>
                            </div>

                            {/* Navigation Links - Hidden on mobile */}
                            <nav className="hidden md:flex items-center gap-6 ml-4">
                                <button
                                    onClick={() => router.push('/dashboard')}
                                    className="text-sm text-gray-300 hover:text-white transition-colors"
                                >
                                    {t('nav.feeds')}
                                </button>
                                <button
                                    onClick={() => router.push('/how-to')}
                                    className="text-sm text-gray-300 hover:text-white transition-colors"
                                >
                                    {t('nav.howTo')}
                                </button>
                                <button
                                    onClick={() => router.push('/contact')}
                                    className="text-sm text-gray-300 hover:text-white transition-colors"
                                >
                                    {t('nav.contact')}
                                </button>
                            </nav>
                        </div>

                        {/* Right Side: Language Switcher, Subscription & Account */}
                        <div className="flex items-center gap-2 sm:gap-4">
                            {/* Language Switcher */}
                            <div className="relative lang-menu-container hidden md:block">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setLangMenuOpen(!langMenuOpen);
                                        setAccountMenuOpen(false);
                                    }}
                                    className="p-2 rounded-lg bg-slate-800/50 hover:bg-slate-800 transition-colors border border-white/5 flex items-center gap-2"
                                >
                                    <span className="text-xl">{languageFlags[locale]}</span>
                                    <svg className={`w-4 h-4 text-gray-400 transition-transform ${langMenuOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </button>

                                {/* Language Dropdown */}
                                {langMenuOpen && (
                                    <div className="absolute right-0 top-full mt-2 w-40 z-50 animate-fade-in">
                                        <div className="card p-2 shadow-xl border-white/10 bg-slate-900">
                                            {(['en', 'ru', 'fa', 'pt'] as Locale[]).map((lang) => (
                                                <button
                                                    key={lang}
                                                    onClick={() => {
                                                        setLocale(lang);
                                                        setLangMenuOpen(false);
                                                    }}
                                                    className={`w-full text-left px-4 py-2 text-sm rounded-lg transition-colors flex items-center gap-3 ${locale === lang
                                                        ? 'bg-indigo-500/20 text-indigo-300'
                                                        : 'text-gray-300 hover:bg-slate-800'
                                                        }`}
                                                >
                                                    <span className="text-lg">{languageFlags[lang]}</span>
                                                    <span>{languageNames[lang]}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {subscription && (
                                <button
                                    onClick={() => router.push('/subscription')}
                                    className={`badge text-xs hidden sm:flex items-center gap-1 ${['premium', 'premium_basic', 'premium_advanced'].includes(subscription.tier) ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30' : subscription.tier === 'trial' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-gray-500/20 text-gray-300 border-gray-500/30'}`}
                                >
                                    {subscription.tier === 'trial' ? (
                                        <>
                                            <span>✨ {t('nav.trial')}</span>
                                            {subscription.expiry_date && (
                                                <span className="opacity-75 border-l border-emerald-500/30 pl-1 ml-1">
                                                    Until {new Date(subscription.expiry_date).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' })}
                                                </span>
                                            )}
                                        </>
                                    ) : subscription.tier === 'premium_basic' ? `👑 ${t('subscription.plans.premiumBasic')}` :
                                        subscription.tier === 'premium_advanced' ? `👑 ${t('subscription.plans.premiumAdvanced')}` :
                                            ['premium'].includes(subscription.tier) ? `👑 ${t('nav.premium')}` : t('nav.free')}
                                </button>
                            )}

                            {/* Account Dropdown */}
                            <div className="relative account-menu-container hidden md:block">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setAccountMenuOpen(!accountMenuOpen);
                                        setLangMenuOpen(false);
                                    }}
                                    className="p-2 rounded-lg bg-slate-800/50 hover:bg-slate-800 transition-colors border border-white/5"
                                >
                                    <svg className="w-5 h-5 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                    </svg>
                                </button>

                                {/* Dropdown Menu */}
                                {accountMenuOpen && (
                                    <div className="absolute right-0 top-full mt-2 w-48 z-50 animate-fade-in">
                                        <div className="card p-2 shadow-xl border-white/10 bg-slate-900">
                                            <button
                                                onClick={() => {
                                                    router.push('/subscription');
                                                    setAccountMenuOpen(false);
                                                }}
                                                className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-slate-800 rounded-lg transition-colors"
                                            >
                                                {t('nav.manageSubscription')}
                                            </button>
                                            <button
                                                onClick={handleLogout}
                                                className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
                                            >
                                                {t('nav.logout')}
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
            <div className={`fixed inset-0 z-[100] md:hidden transition-all duration-300 ${mobileMenuOpen ? 'pointer-events-auto visible' : 'pointer-events-none invisible'}`}>
                {/* Backdrop */}
                <div
                    className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${mobileMenuOpen ? 'opacity-100' : 'opacity-0'}`}
                    onClick={() => setMobileMenuOpen(false)}
                />

                {/* Sidebar Content */}
                <div className={`absolute left-0 top-0 bottom-0 w-[80%] max-w-sm bg-slate-900 border-r border-white/10 shadow-2xl p-6 flex flex-col transition-transform duration-300 ease-out ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                    <div className="flex items-center justify-between mb-8">
                        <div className="flex items-center gap-3">
                            <span className="text-3xl">📺</span>
                            <h2 className="text-xl font-bold text-white">Televizor</h2>
                        </div>
                        <button
                            onClick={() => setMobileMenuOpen(false)}
                            className="text-gray-400 hover:text-white"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto">
                        <nav className="flex flex-col gap-2 mb-8">
                            <button
                                onClick={() => {
                                    router.push('/dashboard');
                                    setMobileMenuOpen(false);
                                }}
                                className="text-left px-4 py-3 rounded-xl hover:bg-slate-800 text-gray-300 hover:text-white transition-colors font-medium"
                            >
                                {t('nav.feeds')}
                            </button>
                            <button
                                onClick={() => {
                                    router.push('/how-to');
                                    setMobileMenuOpen(false);
                                }}
                                className="text-left px-4 py-3 rounded-xl hover:bg-slate-800 text-gray-300 hover:text-white transition-colors font-medium"
                            >
                                {t('nav.howTo')}
                            </button>
                            <button
                                onClick={() => {
                                    router.push('/contact');
                                    setMobileMenuOpen(false);
                                }}
                                className="text-left px-4 py-3 rounded-xl hover:bg-slate-800 text-gray-300 hover:text-white transition-colors font-medium"
                            >
                                {t('nav.contact')}
                            </button>
                        </nav>


                        <div className="border-t border-white/10 pt-6">
                            <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4 px-4">{t('nav.account')}</div>
                            <button
                                onClick={() => {
                                    router.push('/subscription');
                                    setMobileMenuOpen(false);
                                }}
                                className="w-full text-left px-4 py-3 rounded-xl hover:bg-slate-800 text-gray-300 hover:text-white transition-colors font-medium flex items-center gap-3"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                                </svg>
                                {t('nav.manageSubscription')}
                            </button>
                            <button
                                onClick={handleLogout}
                                className="w-full text-left px-4 py-3 rounded-xl hover:bg-red-500/10 text-red-400 hover:text-red-300 transition-colors font-medium flex items-center gap-3"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                </svg>
                                {t('nav.logout')}
                            </button>
                        </div>
                        <div className="border-t border-white/10 pt-6 mb-8">
                            <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4 px-4">{t('nav.language')}</div>
                            <div className="grid grid-cols-1 gap-2">
                                {(['en', 'ru', 'fa', 'pt'] as Locale[]).map((lang) => (
                                    <button
                                        key={lang}
                                        onClick={() => {
                                            setLocale(lang);
                                            setMobileMenuOpen(false);
                                        }}
                                        className={`text-left px-4 py-3 rounded-xl transition-colors flex items-center gap-3 ${locale === lang
                                            ? 'bg-indigo-500/20 text-indigo-300'
                                            : 'text-gray-300 hover:bg-slate-800'
                                            }`}
                                    >
                                        <span className="text-xl">{languageFlags[lang]}</span>
                                        <span className="font-medium">{languageNames[lang]}</span>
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
