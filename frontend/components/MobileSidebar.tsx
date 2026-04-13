'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { useLocale, type Locale } from '@/contexts/LocaleContext';

interface MobileSidebarProps {
    isOpen: boolean;
    onClose: () => void;
}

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

export default function MobileSidebar({ isOpen, onClose }: MobileSidebarProps) {
    const router = useRouter();
    const { locale, setLocale, t } = useLocale();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) return null;

    return createPortal(
        <div className={`fixed inset-0 z-[9999] md:hidden transition-all duration-200 ${isOpen ? 'pointer-events-auto visible' : 'pointer-events-none invisible delay-200'}`}>
            {/* Backdrop */}
            <div
                className={`absolute inset-0 bg-black/50 transition-opacity duration-200 ${isOpen ? 'opacity-100' : 'opacity-0'}`}
                onClick={onClose}
            />

            {/* Sidebar Content */}
            <div className={`absolute top-0 bottom-0 w-[80%] max-w-sm bg-surface-1 p-6 flex flex-col transition-[translate] duration-200 ease-out sidebar-panel ${isOpen ? 'sidebar-visible' : 'sidebar-hidden'}`}>
                <div className="flex items-center justify-between mb-8">
                    <span className="font-[family-name:var(--font-display)] text-lg font-700 text-text-primary">Televizor</span>
                    <button
                        onClick={onClose}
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
                                router.push('/how-to');
                                onClose();
                            }}
                            className="text-start px-4 py-3 rounded-md hover:bg-surface-2 text-text-secondary hover:text-text-primary transition-colors font-500"
                        >
                            {t('nav.howTo')}
                        </button>
                        <button
                            onClick={() => {
                                router.push('/contact');
                                onClose();
                            }}
                            className="text-start px-4 py-3 rounded-md hover:bg-surface-2 text-text-secondary hover:text-text-primary transition-colors font-500"
                        >
                            {t('nav.contact')}
                        </button>
                        <button
                            onClick={() => {
                                router.push('/privacy');
                                onClose();
                            }}
                            className="text-start px-4 py-3 rounded-md hover:bg-surface-2 text-text-secondary hover:text-text-primary transition-colors font-500"
                        >
                            {t('common.privacy')}
                        </button>
                        <button
                            onClick={() => {
                                router.push('/terms');
                                onClose();
                            }}
                            className="text-start px-4 py-3 rounded-md hover:bg-surface-2 text-text-secondary hover:text-text-primary transition-colors font-500"
                        >
                            {t('common.terms')}
                        </button>
                    </nav>

                    <div className="border-t border-surface-3 pt-6 mb-8">
                        <div className="text-xs font-600 text-text-tertiary uppercase tracking-wider mb-4 px-4">{t('nav.language')}</div>
                        <div className="flex flex-col gap-1">
                            {(['en', 'ru', 'fa', 'pt'] as Locale[]).map((lang) => (
                                <button
                                    key={lang}
                                    onClick={() => {
                                        setLocale(lang);
                                        onClose();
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
        </div>,
        document.body
    );
}
