'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// Import translations - forcing update
import en from '@/locales/en.json';
import ru from '@/locales/ru.json';
import fa from '@/locales/fa.json';
import pt from '@/locales/pt.json';

export type Locale = 'en' | 'ru' | 'fa' | 'pt';

type Translations = typeof en;

const translations: Record<Locale, Translations> = {
    en,
    ru,
    fa,
    pt,
};

interface LocaleContextType {
    locale: Locale;
    setLocale: (locale: Locale) => void;
    t: (key: string) => string;
    isRTL: boolean;
}

const LocaleContext = createContext<LocaleContextType | undefined>(undefined);

export function LocaleProvider({ children, initialLocale = 'en' }: { children: ReactNode, initialLocale?: Locale }) {
    const [locale, setLocaleState] = useState<Locale>(initialLocale);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        // Load saved locale from localStorage if available, but only after mount
        const savedLocale = localStorage.getItem('locale') as Locale;
        if (savedLocale && ['en', 'ru', 'fa', 'pt'].includes(savedLocale) && savedLocale !== initialLocale) {
            setLocaleState(savedLocale);
        }
        setMounted(true);
    }, [initialLocale]);

    const setLocale = (newLocale: Locale) => {
        setLocaleState(newLocale);
        localStorage.setItem('locale', newLocale);
        // Update document direction
        document.documentElement.dir = newLocale === 'fa' ? 'rtl' : 'ltr';
        document.documentElement.lang = newLocale;
    };

    const t = (key: string): string => {
        const keys = key.split('.');
        let value: any = translations[locale];

        for (const k of keys) {
            value = value?.[k];
        }

        return value || key;
    };

    const isRTL = locale === 'fa';

    // Update direction on locale change
    useEffect(() => {
        if (mounted) {
            document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
            document.documentElement.lang = locale;
        }
    }, [locale, isRTL, mounted]);

    return (
        <LocaleContext.Provider value={{ locale, setLocale, t, isRTL }}>
            {children}
        </LocaleContext.Provider>
    );
}

export function useLocale() {
    const context = useContext(LocaleContext);
    if (!context) {
        throw new Error('useLocale must be used within LocaleProvider');
    }
    return context;
}
