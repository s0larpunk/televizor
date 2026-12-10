import type { Guide } from './guide-types';

// Comparison guide. Every claim about another product was checked against that product's own
// pages on GUIDE_UPDATED; re-check before changing a cell. Unknowns say "not published", never a guess.

export const GUIDE_UPDATED = '2026-12-02';
export const GUIDE_LOCALES = ['en', 'ru'] as const;
export type GuideLocale = (typeof GUIDE_LOCALES)[number];


const sources = [
    { label: 'Meduza: Telegram launches algorithmic news feed for Premium users (2 Dec 2026)', url: 'https://meduza.io/en/news/2026/12/02/telegram-launches-algorithmic-news-feed-with-channel-recommendations-for-premium-users' },
    { label: 'Meduza: the feed excludes private channels; For You is not chronological', url: 'https://meduza.io/en/cards/unsubscribing-from-a-telegram-channel-now-takes-two-steps-blame-the-new-algorithmic-feed' },
    { label: 'Telegram Desktop releases (7.5, 3 Dec 2026)', url: 'https://github.com/telegramdesktop/tdesktop/releases' },
    { label: 'ppc.world: Telegram Ads launches ads in the news feed', url: 'https://ppc.world/news/telegram-ads-zapustil-reklamu-vnbsplente-novostej/' },
    { label: 'Kod: Premium users will see ads too', url: 'https://kod.ru/kuda-dvizhetsya-telegram-durov' },
    { label: 'Onliner: Telegram will get a news feed with recommendations (2 Dec 2026)', url: 'https://tech.onliner.by/2026/12/02/v-telegram-poyavitsya-novostnaya-lenta-s-rekomendaciyami' },
    { label: 'Clash Report: Durov announces Telegram news feed, Premium first (2 Dec 2026)', url: 'https://clashreport.com/world/articles/durov-telegram-news-feed-premium-ylrzf5ciqpo' },
    { label: 'Telegram bug tracker: “Feed or Stream with posts from Subscribed Channels” (2020)', url: 'https://bugs.telegram.org/c/743' },
    { label: 'Telegram blog: shareable folders (21 Apr 2023)', url: 'https://telegram.org/blog/shareable-folders-custom-wallpapers' },
    { label: 'Telegram blog: jump to next channel (31 Aug 2021)', url: 'https://telegram.org/blog/live-streams-forwarding-next-channel' },
    { label: 'Telegram API: folder limits', url: 'https://core.telegram.org/api/config' },
    { label: 'Junction Bot plans', url: 'https://junctionbot.io/plans' },
    { label: 'Aggregaat', url: 'https://aggregaat.bot' },
    { label: 'RSSHub (Telegram channel route)', url: 'https://github.com/DIYgod/RSSHub' },
    { label: 'RSS-Bridge', url: 'https://github.com/RSS-Bridge/rss-bridge' },
    { label: 'tgfeed', url: 'https://github.com/magnickolas/tgfeed' },
    { label: 'Televizor source code', url: 'https://github.com/s0larpunk/televizor' },
];

export const guide: Record<GuideLocale, Guide> = {
    en: {
        metaTitle: 'How to Merge Telegram Channels into One Feed: 6 Ways Compared (2026)',
        title: 'How to merge Telegram channels into one feed: 6 ways compared (December 2026)',
        description: 'Telegram’s new News tab, folders, bot services like Junction and Aggregaat, RSSHub and RSS-Bridge, self-hosted scripts and Televizor, compared on private channels, where you read, open source and price.',
        updatedLabel: 'Checked',
        disclosure: 'Written by the Televizor team',
        lead: [
            'To read many Telegram channels as one stream you have six options in December 2026: Telegram’s new News tab, folders with “jump to next channel”, a bot service such as Junction Bot or Aggregaat, RSS through RSSHub or RSS-Bridge, a self-hosted script, or Televizor. They differ in whether private channels work, where you read the result, and what they cost.',
            'Telegram launched its own channel feed for Premium subscribers on 2 December 2026, six years after users asked for one; it leaves out private channels and free accounts, so the other options still matter. We make Televizor; the table covers every option, ours included, and the sources are linked at the end.',
        ],
        table: {
            title: 'The six ways at a glance',
            headers: ['Method', 'How you connect', 'Private channels', 'Where you read', 'Open source', 'Price'],
            rows: [
                ['Telegram News tab', 'Built in', 'No', '“News” tab in the app', 'No', 'Premium only (no date for free accounts)'],
                ['Folders + next channel', 'Built in', 'Yes', 'The app, channel by channel', 'No', 'Free'],
                ['Junction Bot', 'Bot; connect your account for private sources', 'Yes, on Direct plan and up', 'Your chat, group or channel', 'No', '€3–18/month'],
                ['Aggregaat', 'Bot and Mini App; its own account joins private chats', 'Via invite link (1 on Premium, 5 on Elite)', 'Your DMs, group or channel', 'No', 'Free for 1 channel; $5.99 or $15.99/month'],
                ['RSSHub / RSS-Bridge', 'Public channel username', 'No, on public instances', 'An RSS reader', 'Yes', 'Free'],
                ['Self-hosted script (e.g. tgfeed)', 'Your own API keys and login', 'Not documented', 'A channel the script creates', 'Yes', 'Free'],
                ['Televizor', 'Log in with your Telegram account', 'Yes, any you follow', 'A channel you own', 'Yes (GPL-3.0)', 'Free for 1 feed; €2–3/month; free self-hosted'],
            ],
            note: 'Checked on 2 December 2026 against each product’s own pages; prices and limits change. “Not published” and “not documented” mean we could not confirm it.',
        },
        prosLabel: 'Good',
        consLabel: 'Watch out',
        sections: [
            {
                title: 'Telegram’s new News tab',
                body: [
                    'Telegram turned on a News tab for Premium subscribers on 2 December 2026, with two views: “Added”, posts from the channels you follow, newest first, and “For You”, ranked recommendations, which opens by default on mobile and cannot be switched off. Private channels are not included, and there is no date for free accounts.',
                    'There are no keyword or media filters; you can pick channels by folder and hide individual channels. Telegram also sells ads in the feed, and Premium users report seeing them there (as of 10 December 2026). We compare it with Televizor in detail in a separate article.',
                ],
                pros: ['Built into the app, nothing to connect', 'Comes from Telegram itself'],
                cons: ['Premium only, no date for free accounts', 'Private channels not included', 'Recommendations cannot be switched off', 'Ads in the feed, reported even for Premium'],
            },
            {
                title: 'Folders and “jump to next channel”',
                body: [
                    'Folders group channels in the chat list: 10 folders of up to 100 chats on a free account, 30 of up to 200 with Premium, and a folder can be shared as a link. At the end of a channel, pulling up jumps to the next unread one in folder order. Muting and archiving the channels keeps them quiet.',
                ],
                pros: ['Free, built in, private channels work', 'Nothing to install or trust'],
                cons: ['Still one channel at a time, no single stream', 'An unread counter per channel'],
            },
            {
                title: 'Bot services: Junction Bot and Aggregaat',
                body: [
                    'Junction Bot, the same bot Lifehacker covered as “Channels” in 2017, forwards posts into your chat, group or channel. Its cheaper plans cover public channels without any login; private sources need you to connect your Telegram account, on plans from Direct up. Plans cost €3–18 a month, and Junction says messages are processed only in memory.',
                    'Aggregaat pairs a bot with a Mini App. For private chats its own account joins through an invite link: one on Premium, five on Elite. There is a free plan for one channel and paid plans at $5.99 and $15.99 a month. Its privacy policy says it stores posts from the chats you pick if you connect your Telegram account.',
                ],
                pros: ['Hosted, nothing to run yourself', 'Public channels work without logging in'],
                cons: ['Private channels need a higher plan or the service’s own account joining', 'Closed source'],
            },
            {
                title: 'RSS: RSSHub and RSS-Bridge',
                body: [
                    'Both turn a public channel into an RSS feed from its username, and your RSS reader merges the feeds into one list. Public instances read Telegram’s web preview, so private channels do not work; RSSHub can log in with a Telegram session if you host it yourself.',
                ],
                pros: ['Free and open source', 'Fits a reader you already use'],
                cons: ['Public channels only on public instances', 'One feed per channel to add', 'You read outside Telegram'],
            },
            {
                title: 'Self-hosted scripts',
                body: [
                    'Small open-source scripts such as tgfeed (MIT license) log in with your own Telegram API keys and forward posts into a private channel they create; with Telethon you can also write one yourself. You control everything, and you maintain it.',
                ],
                pros: ['Runs on your own machine', 'Free'],
                cons: ['Needs a server, API keys and upkeep', 'Small projects: tgfeed has 2 stars and was last changed in August 2026'],
            },
            {
                title: 'Televizor',
                body: [
                    'Televizor logs in with your Telegram account and forwards new posts from the channels you pick into a channel you own, so the feed is an ordinary Telegram channel you read on any device. It reads any channel you follow, public or private, without asking channel owners, and Premium Advanced adds keyword and media filters and per-channel limits.',
                    'It is open source under GPL-3.0 and runs on your own server with Docker Compose, or hosted at televizor.click: free for one feed, then €2–3 a month.',
                ],
                pros: ['Any channel you follow, private ones included', 'The feed is a Telegram channel', 'Filters and rate limits', 'Open source, self-hostable'],
                cons: ['Holds a session for your Telegram account (try a second account if cautious)', 'Channels that restrict saving content cannot be forwarded', 'Hosted version is paid beyond one feed'],
            },
        ],
        pick: {
            title: 'Which should you pick?',
            items: [
                'You have Telegram Premium and only public channels: try the News tab first, on the “Added” view.',
                'You follow a handful of channels: folders and “jump to next channel” cost nothing.',
                'You live in an RSS reader and follow public channels: RSSHub or RSS-Bridge.',
                'You want a hosted bot and no login for public channels: Junction Bot or Aggregaat.',
                'You want private channels, filters and the feed as a channel you own, or you want to host it yourself: Televizor.',
            ],
        },
        cta: 'Try Televizor free',
        faqLink: 'Questions about Televizor',
        sourcesTitle: 'Sources',
        sources,
        related: [{ label: 'Telegram’s News tab compared with Televizor', path: '/guides/telegram-news-feed' }],
    },
    ru: {
        metaTitle: 'Как объединить Telegram-каналы в одну ленту: 6 способов (2026)',
        title: 'Как объединить Telegram-каналы в одну ленту: 6 способов (декабрь 2026)',
        description: 'Новая вкладка «Новости» в Telegram, папки, боты Junction и Aggregaat, RSSHub и RSS-Bridge, свои скрипты и Televizor: что с закрытыми каналами, где читать, открытый ли код и сколько стоит.',
        updatedLabel: 'Проверено',
        disclosure: 'Написано командой Televizor',
        lead: [
            'Чтобы читать много Telegram-каналов одним потоком, в декабре 2026 года есть шесть вариантов: новая вкладка «Новости» в Telegram, папки с переходом к следующему каналу, бот-сервис вроде Junction Bot или Aggregaat, RSS через RSSHub или RSS-Bridge, свой скрипт на сервере или Televizor. Они различаются тем, работают ли закрытые каналы, где читается лента и сколько это стоит.',
            'Telegram запустил собственную ленту каналов для подписчиков Premium 2 декабря 2026 года — через шесть лет после того, как пользователи её попросили; закрытые каналы и бесплатные аккаунты в неё не попадают, поэтому остальные варианты по-прежнему важны. Televizor делаем мы; в таблице есть все варианты, включая наш, а источники — в конце.',
        ],
        table: {
            title: 'Шесть способов коротко',
            headers: ['Способ', 'Как подключить', 'Закрытые каналы', 'Где читать', 'Открытый код', 'Цена'],
            rows: [
                ['Вкладка «Новости» в Telegram', 'Встроено', 'Нет', 'Вкладка «Новости» в приложении', 'Нет', 'Только Premium (срока для бесплатных нет)'],
                ['Папки + следующий канал', 'Встроено', 'Да', 'Приложение, канал за каналом', 'Нет', 'Бесплатно'],
                ['Junction Bot', 'Бот; для закрытых источников — подключить аккаунт', 'Да, с тарифа Direct', 'Ваш чат, группа или канал', 'Нет', '€3–18 в месяц'],
                ['Aggregaat', 'Бот и Mini App; в закрытые чаты вступает его аккаунт', 'По ссылке-приглашению (1 на Premium, 5 на Elite)', 'Личные сообщения, ваша группа или канал', 'Нет', 'Бесплатно для 1 канала; $5,99 или $15,99 в месяц'],
                ['RSSHub / RSS-Bridge', 'Имя публичного канала', 'Нет, на публичных инстансах', 'RSS-ридер', 'Да', 'Бесплатно'],
                ['Свой скрипт (например, tgfeed)', 'Свои API-ключи и вход', 'Не описано', 'Канал, который создаёт скрипт', 'Да', 'Бесплатно'],
                ['Televizor', 'Вход через ваш аккаунт Telegram', 'Да, любые, на которые вы подписаны', 'Ваш канал', 'Да (GPL-3.0)', '1 лента бесплатно; 200–300 ₽ в месяц; бесплатно у себя'],
            ],
            note: 'Проверено 2 декабря 2026 года по страницам самих сервисов; цены и лимиты меняются. «Не опубликовано» и «не описано» значит, что подтвердить нам не удалось.',
        },
        prosLabel: 'Плюсы',
        consLabel: 'Минусы',
        sections: [
            {
                title: 'Новая вкладка «Новости» в Telegram',
                body: [
                    '2 декабря 2026 года Telegram включил вкладку «Новости» для подписчиков Premium. В ней два раздела: «Добавленные» — посты из ваших каналов, от новых к старым, и «Для вас» — рекомендации в алгоритмическом порядке; на телефоне по умолчанию открываются именно они, и выключить их нельзя. Закрытые каналы в ленту не попадают, срока для бесплатных аккаунтов нет.',
                    'Фильтров по словам и медиа нет: можно выбрать каналы по папкам и скрыть отдельные каналы. Telegram также продаёт рекламу в ленте, и пользователи Premium сообщают, что видят её (на 10 декабря 2026 года). Подробное сравнение с Televizor — в отдельной статье.',
                ],
                pros: ['Встроено в приложение, ничего подключать не нужно', 'Делает сам Telegram'],
                cons: ['Только Premium, срока для бесплатных аккаунтов нет', 'Закрытых каналов нет', 'Рекомендации не выключаются', 'Реклама в ленте, по сообщениям — даже с Premium'],
            },
            {
                title: 'Папки и переход к следующему каналу',
                body: [
                    'Папки группируют каналы в списке чатов: на бесплатном аккаунте 10 папок до 100 чатов в каждой, с Premium — 30 папок до 200 чатов, папкой можно поделиться ссылкой. Дочитав канал, потяните вверх — Telegram откроет следующий непрочитанный в порядке папки. Если отключить звук и отправить каналы в архив, они перестанут отвлекать.',
                ],
                pros: ['Бесплатно, встроено, закрытые каналы работают', 'Ничего не нужно устанавливать и никому доверять'],
                cons: ['Всё равно канал за каналом, единого потока нет', 'Свой счётчик непрочитанного у каждого канала'],
            },
            {
                title: 'Боты: Junction Bot и Aggregaat',
                body: [
                    'Junction Bot — тот самый бот, о котором Лайфхакер писал в 2017 году под названием «Channels», — пересылает посты в ваш чат, группу или канал. Дешёвые тарифы работают с публичными каналами без входа; для закрытых источников нужно подключить свой аккаунт Telegram, это тарифы начиная с Direct. Цена — €3–18 в месяц; Junction пишет, что сообщения обрабатываются только в оперативной памяти.',
                    'Aggregaat — это бот и Mini App. В закрытые чаты вступает его собственный аккаунт по ссылке-приглашению: один на тарифе Premium, пять на Elite. Есть бесплатный тариф на один канал и платные за $5,99 и $15,99 в месяц. В политике конфиденциальности сказано, что при подключении вашего аккаунта Telegram он хранит посты из выбранных чатов.',
                ],
                pros: ['Готовый сервис, ничего не нужно запускать', 'Публичные каналы работают без входа'],
                cons: ['Закрытые каналы — на дорогих тарифах или через аккаунт самого сервиса', 'Закрытый код'],
            },
            {
                title: 'RSS: RSSHub и RSS-Bridge',
                body: [
                    'Оба превращают публичный канал в RSS-ленту по его имени, а ваш RSS-ридер собирает ленты в один список. Публичные инстансы читают веб-версию Telegram, поэтому закрытые каналы не работают; RSSHub умеет входить с сеансом Telegram, если развернуть его у себя.',
                ],
                pros: ['Бесплатно и с открытым кодом', 'Подходит к ридеру, которым вы уже пользуетесь'],
                cons: ['На публичных инстансах — только публичные каналы', 'Каждый канал добавлять отдельной лентой', 'Читаете вне Telegram'],
            },
            {
                title: 'Свой скрипт на сервере',
                body: [
                    'Небольшие скрипты с открытым кодом, например tgfeed (лицензия MIT), входят с вашими API-ключами Telegram и пересылают посты в закрытый канал, который сами создают; на Telethon такой можно написать и самому. Всё под вашим контролем — и поддержка тоже на вас.',
                ],
                pros: ['Работает на вашей машине', 'Бесплатно'],
                cons: ['Нужны сервер, API-ключи и поддержка', 'Маленькие проекты: у tgfeed 2 звезды, последнее изменение — август 2026'],
            },
            {
                title: 'Televizor',
                body: [
                    'Televizor входит через ваш аккаунт Telegram и пересылает новые посты из выбранных каналов в ваш канал, поэтому лента — обычный канал Telegram, который читается на любом устройстве. Он читает любой канал, на который вы подписаны, публичный или закрытый, не спрашивая владельцев, а на тарифе Premium Advanced добавляет фильтры по словам и медиа и лимиты по каналам.',
                    'Код открыт под лицензией GPL-3.0, Televizor запускается на вашем сервере через Docker Compose или работает на televizor.click: одна лента бесплатно, дальше 200–300 ₽ в месяц.',
                ],
                pros: ['Любые ваши каналы, включая закрытые', 'Лента — это канал Telegram', 'Фильтры и лимиты', 'Открытый код, можно развернуть у себя'],
                cons: ['Хранит сеанс вашего аккаунта Telegram (для осторожности — второй аккаунт)', 'Каналы с запретом копирования переслать нельзя', 'В облачной версии больше одной ленты — платно'],
            },
        ],
        pick: {
            title: 'Что выбрать?',
            items: [
                'У вас Telegram Premium и только публичные каналы — попробуйте сначала вкладку «Новости», раздел «Добавленные».',
                'Каналов немного — папки и переход к следующему каналу ничего не стоят.',
                'Вы читаете всё в RSS-ридере и подписаны на публичные каналы — RSSHub или RSS-Bridge.',
                'Нужен готовый бот без входа для публичных каналов — Junction Bot или Aggregaat.',
                'Нужны закрытые каналы, фильтры и лента в виде своего канала или хочется развернуть всё у себя — Televizor.',
            ],
        },
        cta: 'Попробовать Televizor бесплатно',
        faqLink: 'Вопросы о Televizor',
        sourcesTitle: 'Источники',
        sources,
        related: [{ label: 'Вкладка «Новости» в Telegram и Televizor: подробное сравнение', path: '/guides/telegram-news-feed' }],
    },
};
