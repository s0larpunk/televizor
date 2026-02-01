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
        <div className={`fixed inset-0 z-[9999] md:hidden transition-all duration-300 ${isOpen ? 'pointer-events-auto visible' : 'pointer-events-none invisible delay-300'}`}>
            {/* Backdrop */}
            <div
                className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'}`}
                onClick={onClose}
            />

            {/* Sidebar Content */}
            <div className={`absolute left-0 top-0 bottom-0 w-[80%] max-w-sm bg-slate-900 border-r border-white/10 shadow-2xl p-6 flex flex-col transition-transform duration-300 ease-out ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-3">
                        <span className="text-3xl">📺</span>
                        <h2 className="text-xl font-bold text-white">Televizor</h2>
                    </div>
                    <button
                        onClick={onClose}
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
                                router.push('/how-to');
                                onClose();
                            }}
                            className="text-left px-4 py-3 rounded-xl hover:bg-slate-800 text-gray-300 hover:text-white transition-colors font-medium"
                        >
                            {t('nav.howTo')}
                        </button>
                        <button
                            onClick={() => {
                                router.push('/contact');
                                onClose();
                            }}
                            className="text-left px-4 py-3 rounded-xl hover:bg-slate-800 text-gray-300 hover:text-white transition-colors font-medium"
                        >
                            {t('nav.contact')}
                        </button>
                        <button
                            onClick={() => {
                                router.push('/privacy');
                                onClose();
                            }}
                            className="text-left px-4 py-3 rounded-xl hover:bg-slate-800 text-gray-300 hover:text-white transition-colors font-medium"
                        >
                            {t('common.privacy')}
                        </button>
                        <button
                            onClick={() => {
                                router.push('/terms');
                                onClose();
                            }}
                            className="text-left px-4 py-3 rounded-xl hover:bg-slate-800 text-gray-300 hover:text-white transition-colors font-medium"
                        >
                            {t('common.terms')}
                        </button>
                    </nav>

                    <div className="border-t border-white/10 pt-6 mb-8">
                        <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4 px-4">{t('nav.language')}</div>
                        <div className="grid grid-cols-1 gap-2">
                            {(['en', 'ru', 'fa', 'pt'] as Locale[]).map((lang) => (
                                <button
                                    key={lang}
                                    onClick={() => {
                                        setLocale(lang);
                                        onClose();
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
        </div>,
        document.body
    );
}
