// FAQ content. Rendered as server HTML on /[lang]/faq and as FAQPage structured data,
// so every answer must be true as written: it is what search engines and AI assistants quote.
// Each answer opens with a sentence that stands on its own.

export type FaqItem = { q: string; a: string[] };
export type FaqContent = {
    title: string;
    description: string;
    intro: string;
    updated: string;
    guideLink: string;
    items: FaqItem[];
};

export const FAQ_LOCALES = ['en', 'ru'] as const;
export type FaqLocale = (typeof FAQ_LOCALES)[number];

export const faq: Record<FaqLocale, FaqContent> = {
    en: {
        title: 'Televizor FAQ: merging Telegram channels into one feed',
        description: 'How Televizor merges Telegram channels into one chronological feed, what it stores, how login works, what it costs, and how to host it yourself.',
        intro: 'Televizor forwards new posts from the Telegram channels you pick into one channel you own, in order. These are the questions people ask before trying it.',
        updated: 'Updated',
        guideLink: 'Comparing all the ways to merge Telegram channels? Read the guide',
        items: [
            {
                q: 'How do I combine several Telegram channels into one feed?',
                a: [
                    'Pick the channels you want to read together and a destination channel you own; Televizor then forwards every new post from those channels into the destination, in the order they were published.',
                    'You read the result in Telegram like any other channel, so you get one unread counter instead of dozens. Setup takes about a minute in the dashboard, and Televizor can create the destination channel for you.',
                ],
            },
            {
                q: 'Does Telegram have a built-in combined feed of channels?',
                a: [
                    'Since 2 December 2026 Telegram Premium subscribers have a “News” tab whose “Added” view shows posts from the public channels you follow, next to a “For You” view of recommendations that cannot be switched off. Free accounts do not have it yet, private channels are not included, and there are no keyword filters. Our comparison of the News tab and Televizor has the details.',
                    'Until it reaches you, the built-in options are folders and “jump to next unread channel”, which still show one channel at a time.',
                ],
            },
            {
                q: 'How can I mute Telegram channels but still read them?',
                a: [
                    'Mute and archive the source channels, and let Televizor forward their posts into one feed channel that you keep unmuted. You stop getting a notification per channel but still see every post, in one place and in order.',
                ],
            },
            {
                q: 'Do I need to be an admin of the channels?',
                a: [
                    'No. Televizor reads the channels as you, through your own Telegram session, so it works with any channel you are subscribed to, public or private. Channel owners do not need to add a bot or give permission.',
                ],
            },
            {
                q: 'Are there channels it cannot forward?',
                a: [
                    'Yes: channels that turn on Telegram’s “Restrict saving content” setting block forwarding for everyone, so Televizor cannot forward their posts either. Telegram also limits how many channels one account can join.',
                ],
            },
            {
                q: 'Is it safe to log in with my Telegram account?',
                a: [
                    'Logging in creates a Telegram session, like adding a new device, and Televizor uses it only to read the channels you pick and forward their new posts into your feed channel. The session shows as “Televizor” in Telegram → Settings → Devices.',
                    'You log in with the code Telegram sends to your Telegram app. If you use two-step verification, your password goes straight to Telegram and is never saved. To be cautious, try it with a second Telegram account first, or host it yourself.',
                ],
            },
            {
                q: 'What does Televizor store?',
                a: [
                    'Your Telegram session (encrypted; the key is on the same server), a hash of your phone number instead of the number itself, and your feed settings. Message contents are forwarded in real time and never stored.',
                ],
            },
            {
                q: 'How do I stop it or revoke access?',
                a: [
                    'End the “Televizor” session in Telegram → Settings → Devices, or press “Disconnect Telegram” in the dashboard. Forwarding stops immediately; your feeds and settings are kept in case you log in again.',
                ],
            },
            {
                q: 'What happens if Telegram ends the session?',
                a: [
                    'Your feeds pause instead of failing silently: the dashboard and the login screen tell you, and logging in again resumes forwarding with all feeds and settings intact.',
                ],
            },
            {
                q: 'How is it different from a Telegram bot that merges channels?',
                a: [
                    'A bot on its own only reads channels where it is an admin, so services work around it: Junction Bot has you connect your Telegram account for private channels on its higher plans, and Aggregaat has its own account join private chats through invite links. Televizor always uses your own session, so every channel you follow works the same way, public or private.',
                ],
            },
            {
                q: 'Is there a delay?',
                a: [
                    'By default each post arrives about 15 seconds after it is published, which lets Telegram’s unread counters update properly. You can switch the delay off per feed for instant forwarding.',
                ],
            },
            {
                q: 'Can I filter what gets forwarded?',
                a: [
                    'Yes, on Premium Advanced: include or exclude keywords, choose which media types pass (text, photos, videos, documents), and cap how many posts per hour or day a feed or a single source can send. For forum-style groups you can pick which topics to follow.',
                ],
            },
            {
                q: 'How much does it cost?',
                a: [
                    'Free covers one feed without filters. Premium Basic costs €2 a month (₽200 or 150 Telegram Stars) for unlimited feeds; Premium Advanced costs €3 a month (₽300 or 250 Stars) and adds filters and rate limits. A year costs the price of 10 months (€20 or €30), and you can also pay in crypto.',
                    'Your first feed starts a free 3-day Premium trial, no card needed.',
                ],
            },
            {
                q: 'Is it open source? Can I host it myself?',
                a: [
                    'Yes. The code is on GitHub under the GPL-3.0 license, and it runs on your own server with Docker Compose, so your Telegram session never leaves your machine.',
                ],
            },
        ],
    },
    ru: {
        title: 'Televizor: вопросы и ответы об объединении Telegram-каналов в одну ленту',
        description: 'Как Televizor объединяет Telegram-каналы в одну хронологическую ленту, что он хранит, как устроен вход, сколько стоит и как развернуть его у себя.',
        intro: 'Televizor пересылает новые посты из выбранных вами Telegram-каналов в один ваш канал, по порядку. Вот вопросы, которые задают перед тем, как попробовать.',
        updated: 'Обновлено',
        guideLink: 'Сравниваете все способы объединить Telegram-каналы? Читайте обзор',
        items: [
            {
                q: 'Как объединить несколько Telegram-каналов в одну ленту?',
                a: [
                    'Выберите каналы, которые хотите читать вместе, и канал-назначение, которым вы владеете; дальше Televizor пересылает туда каждый новый пост из этих каналов в порядке публикации.',
                    'Ленту вы читаете в Telegram, как обычный канал, поэтому вместо десятков счётчиков непрочитанного остаётся один. Настройка занимает около минуты, а канал-назначение Televizor может создать за вас.',
                ],
            },
            {
                q: 'Есть ли в Telegram встроенная общая лента каналов?',
                a: [
                    'С 2 декабря 2026 года у подписчиков Telegram Premium есть вкладка «Новости»: в разделе «Добавленные» — посты из публичных каналов, на которые вы подписаны, рядом раздел «Для вас» с рекомендациями, который не выключается. У бесплатных аккаунтов её пока нет, закрытые каналы туда не попадают, фильтров по словам нет. Подробности — в нашем сравнении вкладки «Новости» и Televizor.',
                    'Пока она до вас не дошла, встроенные варианты — папки и переход к следующему непрочитанному каналу, а они по-прежнему показывают каналы по одному.',
                ],
            },
            {
                q: 'Как отключить уведомления каналов, но продолжать их читать?',
                a: [
                    'Отключите звук и отправьте исходные каналы в архив, а Televizor пусть пересылает их посты в один канал-ленту, который вы оставите со звуком. Уведомлений от каждого канала больше нет, а все посты остаются в одном месте и по порядку.',
                ],
            },
            {
                q: 'Нужно ли быть администратором каналов?',
                a: [
                    'Нет. Televizor читает каналы от вашего имени, через ваш сеанс Telegram, поэтому работает с любым каналом, на который вы подписаны, публичным или закрытым. Владельцам каналов не нужно добавлять бота или давать разрешение.',
                ],
            },
            {
                q: 'Есть ли каналы, которые нельзя переслать?',
                a: [
                    'Да: если канал включил в Telegram «Запретить копирование», пересылка из него закрыта для всех, и Televizor тоже не сможет её делать. Кроме того, Telegram ограничивает, на сколько каналов может подписаться один аккаунт.',
                ],
            },
            {
                q: 'Безопасно ли входить через свой аккаунт Telegram?',
                a: [
                    'Вход создаёт сеанс Telegram — как при подключении нового устройства, и Televizor использует его только чтобы читать выбранные каналы и пересылать их новые посты в ваш канал-ленту. Сеанс виден как «Televizor» в Telegram → Настройки → Устройства.',
                    'Вход — по коду, который Telegram присылает в приложение Telegram. Если включена двухэтапная проверка, пароль сразу уходит в Telegram и нигде не сохраняется. Для осторожности попробуйте сначала со вторым аккаунтом или разверните Televizor у себя.',
                ],
            },
            {
                q: 'Что хранит Televizor?',
                a: [
                    'Ваш сеанс Telegram (в зашифрованном виде; ключ — на том же сервере), хеш номера телефона вместо самого номера и настройки лент. Содержимое сообщений пересылается в реальном времени и не сохраняется.',
                ],
            },
            {
                q: 'Как остановить пересылку или отозвать доступ?',
                a: [
                    'Завершите сеанс «Televizor» в Telegram → Настройки → Устройства или нажмите «Отключить Telegram» в панели. Пересылка остановится сразу; ленты и настройки сохранятся на случай, если вы войдёте снова.',
                ],
            },
            {
                q: 'Что будет, если Telegram завершит сеанс?',
                a: [
                    'Ленты встанут на паузу, а не перестанут работать молча: об этом скажут панель и экран входа, а после повторного входа пересылка возобновится со всеми лентами и настройками.',
                ],
            },
            {
                q: 'Чем это отличается от Telegram-бота, который собирает каналы?',
                a: [
                    'Сам по себе бот читает только каналы, где он администратор, поэтому сервисы обходят это: Junction Bot на старших тарифах просит подключить ваш аккаунт Telegram для закрытых каналов, а в закрытые чаты Aggregaat вступает его собственный аккаунт по ссылке-приглашению. Televizor всегда работает через ваш сеанс, поэтому любой канал, на который вы подписаны, публичный или закрытый, работает одинаково.',
                ],
            },
            {
                q: 'Есть ли задержка?',
                a: [
                    'По умолчанию каждый пост приходит примерно через 15 секунд после публикации — так счётчики непрочитанного в Telegram обновляются правильно. Задержку можно выключить для отдельной ленты, и пересылка станет мгновенной.',
                ],
            },
            {
                q: 'Можно ли фильтровать, что пересылается?',
                a: [
                    'Да, на тарифе Premium Advanced: включать или исключать посты по ключевым словам, выбирать типы медиа (текст, фото, видео, документы) и ограничивать число постов в час или в день для ленты или отдельного источника. В группах с темами можно выбрать, какие темы читать.',
                ],
            },
            {
                q: 'Сколько это стоит?',
                a: [
                    'Бесплатно — одна лента без фильтров. Premium Basic — 200 ₽ в месяц (€2 или 150 звёзд Telegram), лент без ограничений; Premium Advanced — 300 ₽ в месяц (€3 или 250 звёзд), добавляет фильтры и лимиты. Год стоит как 10 месяцев (2000 ₽ или 3000 ₽), можно оплатить и криптовалютой.',
                    'Первая лента включает бесплатный Премиум на 3 дня, без карты.',
                ],
            },
            {
                q: 'Это открытый код? Можно развернуть у себя?',
                a: [
                    'Да. Код открыт на GitHub под лицензией GPL-3.0 и запускается на вашем сервере через Docker Compose — тогда ваш сеанс Telegram вообще не покидает вашу машину.',
                ],
            },
        ],
    },
};
