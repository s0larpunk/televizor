export const i18n = {
    defaultLocale: 'en',
    locales: ['en', 'ru', 'fa', 'pt'],
} as const;

export type Locale = (typeof i18n)['locales'][number];
