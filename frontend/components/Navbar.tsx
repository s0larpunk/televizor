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
            <nav className="fixed top-0 w-full z-50 bg-surface-0/95 border-b border-surface-3">
                <div className="container mx-auto px-6 h-16 flex items-center justify-between">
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

                        <Link href="/" className="flex items-center gap-2">
                            <span className="font-[family-name:var(--font-display)] text-lg font-700 tracking-tight text-text-primary">
                                Televizor
                            </span>
                        </Link>
                    </div>

                    <div className="flex items-center gap-6">
                        <div className="hidden md:flex items-center gap-6 text-sm text-text-secondary">
                            <Link
                                href="/how-to"
                                className={`hover:text-text-primary transition-colors ${pathname === '/how-to' ? 'text-text-primary' : ''}`}
                            >
                                {t('nav.howTo')}
                            </Link>
                            <Link
                                href="/contact"
                                className={`hover:text-text-primary transition-colors ${pathname === '/contact' ? 'text-text-primary' : ''}`}
                            >
                                {t('nav.contact')}
                            </Link>
                            <Link
                                href="/privacy"
                                className={`hover:text-text-primary transition-colors ${pathname === '/privacy' ? 'text-text-primary' : ''}`}
                            >
                                {t('common.privacy')}
                            </Link>
                            <Link
                                href="/terms"
                                className={`hover:text-text-primary transition-colors ${pathname === '/terms' ? 'text-text-primary' : ''}`}
                            >
                                {t('common.terms')}
                            </Link>
                        </div>

                        <div className="flex items-center gap-3">
                            {/* Language Switcher */}
                            <div className="relative group hidden md:block">
                                <button className="p-2 rounded-md bg-surface-1 hover:bg-surface-2 transition-colors border border-surface-3 flex items-center gap-2">
                                    <span className="text-base">{languageFlags[locale]}</span>
                                    <svg className="w-3 h-3 text-text-tertiary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </button>

                                {/* Language Dropdown */}
                                <div className="absolute end-0 w-40 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 transform origin-top-right pt-2">
                                    <div className="bg-surface-1 p-1.5 border border-surface-3 rounded-md">
                                        {(['en', 'ru', 'fa', 'pt'] as Locale[]).map((lang) => (
                                            <button
                                                key={lang}
                                                onClick={() => setLocale(lang)}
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
                            </div>

                            <button
                                onClick={() => {
                                    if (pathname === '/') {
                                        document.getElementById('login-section')?.scrollIntoView({ behavior: 'smooth' });
                                    } else {
                                        window.location.href = '/#login';
                                    }
                                }}
                                className="px-5 py-2 rounded-md bg-accent hover:bg-accent-hover text-surface-0 text-sm font-600 transition-colors"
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
