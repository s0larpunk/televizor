import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: 'Televizor',
        short_name: 'Televizor',
        description: 'Aggregate your favorite Telegram channels into custom feeds',
        start_url: '/',
        display: 'standalone',
        background_color: '#020617',
        theme_color: '#4f46e5',
        icons: [
            {
                src: '/icon.png',
                sizes: 'any',
                type: 'image/png',
            },
        ],
    };
}
