import type { Guide } from './guide-types';

// Telegram published no official spec for the News tab; every claim below is from the press or
// Telegram's own release notes as of NEWS_UPDATED, linked in sources. Re-check before editing.

export const NEWS_UPDATED = '2026-12-10';
export const NEWS_LOCALES = ['en', 'ru'] as const;
export type NewsLocale = (typeof NEWS_LOCALES)[number];

const sources = [
    { label: 'Meduza: Telegram launches algorithmic news feed for Premium users (2 Dec 2026)', url: 'https://meduza.io/en/news/2026/12/02/telegram-launches-algorithmic-news-feed-with-channel-recommendations-for-premium-users' },
    { label: 'Meduza: private channels are excluded; For You is not chronological', url: 'https://meduza.io/en/cards/unsubscribing-from-a-telegram-channel-now-takes-two-steps-blame-the-new-algorithmic-feed' },
    { label: 'TestingCatalog: News feed is Premium only', url: 'https://www.testingcatalog.com/telegram-unveils-news-feed-with-for-you-recommendations/' },
    { label: 'Telegram Desktop releases (7.5 and 7.5.2)', url: 'https://github.com/telegramdesktop/tdesktop/releases' },
    { label: 'Multilogin: no switch to turn recommendations off', url: 'https://multilogin.com/blog/telegram-news-feed/' },
    { label: 'Novaya Gazeta Europe: rollout in “most countries”', url: 'https://novayagazeta.eu/articles/2026/12/02/telegram-zapustil-algoritmicheskuiu-lentu-news' },
    { label: 'RBC: opening the feed marks posts as read', url: 'https://www.rbc.ru/life/news/6b110a18720a83a7cd12ddac' },
    { label: 'ppc.world: Telegram Ads launches ads in the news feed', url: 'https://ppc.world/news/telegram-ads-zapustil-reklamu-vnbsplente-novostej/' },
    { label: 'Telegram Info: Premium ad-hiding does not apply to the feed', url: 'https://t.me/tginfo/4466' },
    { label: 'Kod: Premium users will see ads too', url: 'https://kod.ru/kuda-dvizhetsya-telegram-durov' },
    { label: 'Telegram Premium FAQ: admin-posted promos still appear', url: 'https://telegram.org/faq_premium' },
    { label: 'vc.ru: how ad marking (erid) looks in Telegram posts', url: 'https://vc.ru/marketing/2853068-markirovka-reklamy-v-telegram' },
];

export const newsGuide: Record<NewsLocale, Guide> = {
    en: {
        metaTitle: 'Telegram News Feed: How It Works, and a Feed Without Premium, Ads or Recommendations',
        title: 'Telegram’s News feed: how it works, and how to get a channel feed without Premium, ads or recommendations',
        description: 'Telegram’s News tab is Premium only, leaves out private channels, cannot turn recommendations off and shows ads. How to use it, and how to get a chronological feed of your channels without Premium, ads or recommendations.',
        updatedLabel: 'Checked',
        disclosure: 'Written by the Televizor team',
        lead: [
            'Telegram’s News tab, launched on 2 December 2026, is available only to Premium subscribers, leaves out private channels, has no switch to turn recommendations off, and carries ads that Premium users report seeing. If you want a chronological feed of the channels you follow without any of that, Televizor builds one as a private Telegram channel, and it works on a free account.',
            'We make Televizor, so read the comparison with that in mind. Telegram has not published a specification for the feed; the facts below come from its release notes and the press, linked at the end.',
        ],
        table: {
            title: 'Telegram’s News tab and Televizor side by side',
            headers: ['', 'Telegram News tab', 'Televizor'],
            rows: [
                ['Who can use it', 'Telegram Premium subscribers only', 'Any Telegram account; one feed free'],
                ['Private channels', 'Not included', 'Included, any you follow'],
                ['Order', '“Added”: newest first; “For You”: ranked', 'Chronological, as published'],
                ['Recommendations', '“For You” cannot be switched off and opens first on mobile', 'None'],
                ['Ads', 'Telegram sells ads in the feed; Premium users report seeing them', 'No Telegram ads; ads posted by channel admins come through unless filtered'],
                ['Filters', 'Pick channels by folder, hide individual channels', 'Keywords, media types, posts per hour or day (Premium Advanced)'],
                ['Where you read', 'A “News” tab in the Telegram app', 'A channel you own, in any Telegram app'],
                ['Open source', 'No', 'Yes, GPL-3.0; can be self-hosted'],
                ['Price', 'Included in Telegram Premium', 'Free for one feed; €2–3 a month; free self-hosted'],
            ],
            note: 'As of 10 December 2026. Telegram is still changing the feed, so some rows may change.',
        },
        prosLabel: 'Good',
        consLabel: 'Watch out',
        sections: [
            {
                title: 'How to turn on Telegram’s News feed',
                body: [
                    'The News tab is available to Telegram Premium subscribers since 2 December 2026. On mobile it sits in the bottom bar where Contacts used to be; on desktop it arrived with Telegram Desktop 7.5. If you do not see it, update the app and check that Premium is active. Telegram has given no date for free accounts and says the feed is rolling out in most countries.',
                ],
                pros: [],
                cons: [],
            },
            {
                title: '“Added” and “For You”, and turning off recommendations',
                body: [
                    '“Added” shows posts from the channels you follow, newest first. “For You” mixes in recommended posts in ranked order, and on mobile it is the view that opens first.',
                    'There is no setting that turns recommendations off. Stay on “Added”, and long-press a post to stop seeing a channel; Telegram Desktop 7.5.2 also lets you hide channels from “For You”.',
                ],
                pros: [],
                cons: [],
            },
            {
                title: 'What the News tab leaves out',
                body: [
                    'Private channels do not appear in it, there are no keyword or media filters, and free accounts do not have it yet. Users also report that opening the feed marks posts as read in their channels.',
                    'Telegram Ads now sells placements in the feed. Premium normally hides Telegram’s ads, but Premium users report seeing ads in the News tab, and Telegram has not commented. Ads that channel admins post themselves were never hidden by Premium, in channels or in the feed.',
                ],
                pros: [],
                cons: [],
            },
            {
                title: 'A feed without Premium, ads or recommendations: Televizor',
                body: [
                    'Televizor logs in with your Telegram account and forwards new posts from the channels you pick into a private channel you own, in the order they were published. It works on a free Telegram account, includes private channels, and adds nothing you did not choose: no recommendations, and no Telegram ads, because Telegram does not show its ads in private channels.',
                    'Ads that channel admins post themselves are ordinary posts, so they come through like any other post. On Premium Advanced you can exclude them with keywords: in Russia, marked ads must carry an “erid” code and the word “Реклама”, so excluding “erid” removes most marked ads, though unmarked ones still pass.',
                ],
                pros: ['Free Telegram accounts, one feed free', 'Private channels included', 'No recommendations, chronological', 'Open source, self-hostable'],
                cons: ['Holds a session for your Telegram account (try a second account if cautious)', 'Admin-posted ads need a keyword filter', 'Filters need Premium Advanced (€3 a month)'],
            },
        ],
        pick: {
            title: 'Which should you use?',
            items: [
                'You have Telegram Premium, read public channels and do not mind recommendations: the News tab, on “Added”.',
                'You have no Premium, read private channels, or want filters and no recommendations: Televizor.',
                'You want to compare every way to merge channels, including bots and RSS: see our six-way comparison.',
            ],
        },
        cta: 'Try Televizor free',
        faqLink: 'Questions about Televizor',
        sourcesTitle: 'Sources',
        sources,
        related: [{ label: 'All six ways to merge Telegram channels, compared', path: '/guides/merge-telegram-channels' }],
    },
    ru: {
        metaTitle: 'Лента новостей Telegram: как включить, как отключить рекомендации и лента без Premium и рекламы',
        title: 'Лента новостей в Telegram: как она работает и как получить ленту каналов без Premium, рекламы и рекомендаций',
        description: 'Вкладка «Новости» в Telegram: только для Premium, без закрытых каналов, рекомендации не отключаются, есть реклама. Как ей пользоваться и как получить хронологическую ленту своих каналов без Premium, рекламы и рекомендаций.',
        updatedLabel: 'Проверено',
        disclosure: 'Написано командой Televizor',
        lead: [
            'Вкладка «Новости», которую Telegram запустил 2 декабря 2026 года, доступна только подписчикам Premium, не показывает закрытые каналы, не даёт отключить рекомендации и содержит рекламу, которую, по сообщениям пользователей, видят и с Premium. Если нужна хронологическая лента своих каналов без всего этого, Televizor собирает её в закрытый канал Telegram, и работает он на бесплатном аккаунте.',
            'Televizor делаем мы, учитывайте это при чтении сравнения. Официального описания ленты Telegram не публиковал; факты ниже взяты из заметок к релизам и прессы, ссылки — в конце.',
        ],
        table: {
            title: 'Вкладка «Новости» и Televizor рядом',
            headers: ['', 'Вкладка «Новости» в Telegram', 'Televizor'],
            rows: [
                ['Кому доступно', 'Только подписчикам Telegram Premium', 'Любому аккаунту Telegram; одна лента бесплатно'],
                ['Закрытые каналы', 'Не попадают', 'Попадают — любые, на которые вы подписаны'],
                ['Порядок', '«Добавленные»: от новых к старым; «Для вас»: алгоритм', 'Хронологический, по времени публикации'],
                ['Рекомендации', '«Для вас» не отключается и на телефоне открывается первым', 'Нет'],
                ['Реклама', 'Telegram продаёт рекламу в ленте; пользователи Premium сообщают, что видят её', 'Рекламы Telegram нет; посевы от админов каналов приходят, если их не отфильтровать'],
                ['Фильтры', 'Выбор каналов по папкам, скрытие отдельных каналов', 'Слова, типы медиа, лимит постов в час или день (Premium Advanced)'],
                ['Где читать', 'Вкладка «Новости» в приложении Telegram', 'Ваш канал, в любом приложении Telegram'],
                ['Открытый код', 'Нет', 'Да, GPL-3.0; можно развернуть у себя'],
                ['Цена', 'Входит в Telegram Premium', 'Одна лента бесплатно; 200–300 ₽ в месяц; бесплатно у себя'],
            ],
            note: 'На 10 декабря 2026 года. Telegram продолжает менять ленту, поэтому что-то может измениться.',
        },
        prosLabel: 'Плюсы',
        consLabel: 'Минусы',
        sections: [
            {
                title: 'Как включить ленту новостей в Telegram',
                body: [
                    'Вкладка «Новости» доступна подписчикам Telegram Premium с 2 декабря 2026 года. На телефоне она в нижней панели, на месте «Контактов»; на компьютере появилась в Telegram Desktop 7.5. Если вкладки нет, обновите приложение и проверьте, что Premium активен. Срока для бесплатных аккаунтов Telegram не назвал и пишет, что лента запускается в большинстве стран.',
                ],
                pros: [],
                cons: [],
            },
            {
                title: '«Добавленные» и «Для вас»: как отключить рекомендации',
                body: [
                    'В «Добавленных» — посты из каналов, на которые вы подписаны, от новых к старым. «Для вас» подмешивает рекомендованные посты в алгоритмическом порядке, и на телефоне по умолчанию открывается именно этот раздел.',
                    'Настройки, которая выключает рекомендации, нет. Оставайтесь в «Добавленных», а канал, который не хотите видеть, можно скрыть долгим нажатием на пост; в Telegram Desktop 7.5.2 появилась возможность скрывать каналы из «Для вас».',
                ],
                pros: [],
                cons: [],
            },
            {
                title: 'Чего нет во вкладке «Новости»',
                body: [
                    'Закрытые каналы в неё не попадают, фильтров по словам и медиа нет, а у бесплатных аккаунтов её пока нет. Пользователи также пишут, что открытая лента помечает посты в каналах прочитанными.',
                    'В ленте появилась реклама Telegram Ads. Premium обычно скрывает рекламу Telegram, но пользователи Premium сообщают, что видят её во вкладке «Новости», а Telegram это не комментировал. Посевы, которые публикуют сами админы каналов, Premium не скрывал никогда — ни в каналах, ни в ленте.',
                ],
                pros: [],
                cons: [],
            },
            {
                title: 'Лента без Premium, рекламы и рекомендаций: Televizor',
                body: [
                    'Televizor входит через ваш аккаунт Telegram и пересылает новые посты из выбранных каналов в ваш закрытый канал, в порядке публикации. Он работает на бесплатном аккаунте Telegram, берёт и закрытые каналы и не добавляет ничего, что вы не выбирали: ни рекомендаций, ни рекламы Telegram, потому что в закрытых каналах Telegram свою рекламу не показывает.',
                    'Посевы, которые публикуют админы каналов, — обычные посты, поэтому они приходят как все остальные. На тарифе Premium Advanced их можно исключить по словам: маркированная реклама в России обязана содержать код «erid» и слово «Реклама», так что исключение «erid» убирает большую часть маркированных посевов, а немаркированные всё равно проходят.',
                ],
                pros: ['Бесплатный аккаунт Telegram, одна лента бесплатно', 'Закрытые каналы тоже', 'Без рекомендаций, по порядку', 'Открытый код, можно развернуть у себя'],
                cons: ['Хранит сеанс вашего аккаунта Telegram (для осторожности — второй аккаунт)', 'Посевы нужно отсекать фильтром по словам', 'Фильтры — на Premium Advanced (300 ₽ в месяц)'],
            },
        ],
        pick: {
            title: 'Что выбрать?',
            items: [
                'У вас Telegram Premium, вы читаете публичные каналы и рекомендации не мешают — вкладка «Новости», раздел «Добавленные».',
                'Premium нет, нужны закрытые каналы, фильтры или лента без рекомендаций — Televizor.',
                'Хотите сравнить все способы объединить каналы, включая ботов и RSS, — смотрите наш обзор шести способов.',
            ],
        },
        cta: 'Попробовать Televizor бесплатно',
        faqLink: 'Вопросы о Televizor',
        sourcesTitle: 'Источники',
        sources,
        related: [{ label: 'Все шесть способов объединить Telegram-каналы', path: '/guides/merge-telegram-channels' }],
    },
};
