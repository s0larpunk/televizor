'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale, Locale } from '@/contexts/LocaleContext';

import { useState } from 'react';
import MobileSidebar from './MobileSidebar';

export default function Navbar() {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const pathname = usePathname();
    const { locale, setLocale, t } = useLocale();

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

    return (
        <>
            <nav className="fixed top-0 w-full z-50 bg-slate-950/80 backdrop-blur-md border-b border-white/5">
                <div className="container mx-auto px-6 h-20 flex items-center justify-between">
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

                        <Link href="/" className="flex items-center gap-3">
                            <span className="text-4xl">📺</span>
                            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
                                Televizor
                            </span>
                        </Link>
                    </div>

                    <div className="flex items-center gap-6">
                        <div className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-400">
                            <Link
                                href="/how-to"
                                className={`hover:text-white transition-colors ${pathname === '/how-to' ? 'text-white' : ''}`}
                            >
                                {t('nav.howTo')}
                            </Link>
                            <Link
                                href="/contact"
                                className={`hover:text-white transition-colors ${pathname === '/contact' ? 'text-white' : ''}`}
                            >
                                {t('nav.contact')}
                            </Link>
                            <Link
                                href="/privacy"
                                className={`hover:text-white transition-colors ${pathname === '/privacy' ? 'text-white' : ''}`}
                            >
                                {t('common.privacy')}
                            </Link>
                            <Link
                                href="/terms"
                                className={`hover:text-white transition-colors ${pathname === '/terms' ? 'text-white' : ''}`}
                            >
                                {t('common.terms')}
                            </Link>
                        </div>

                        <div className="flex items-center gap-4">
                            {/* Language Switcher */}
                            <div className="relative group hidden md:block">
                                <button className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors border border-white/5 flex items-center gap-2">
                                    <span className="text-xl">{languageFlags[locale]}</span>
                                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </button>

                                {/* Language Dropdown */}
                                <div className="absolute right-0 w-40 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 transform origin-top-right pt-2">
                                    <div className="bg-slate-900 p-2 shadow-xl border border-white/10 rounded-xl">
                                        {(['en', 'ru', 'fa', 'pt'] as Locale[]).map((lang) => (
                                            <button
                                                key={lang}
                                                onClick={() => setLocale(lang)}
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
                            </div>

                            <button
                                onClick={() => {
                                    if (pathname === '/') {
                                        document.getElementById('login-section')?.scrollIntoView({ behavior: 'smooth' });
                                    } else {
                                        window.location.href = '/#login';
                                    }
                                }}
                                className="px-6 py-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors text-sm font-medium text-white"
                            >
                                {t('auth.signIn')}
                            </button>
                        </div>
                    </div>
                </div>
            </nav>
            <MobileSidebar isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
        </>
    );
}
