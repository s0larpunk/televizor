import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    const destination = apiUrl
      ? `${apiUrl}/api/:path*` // Production (Railway)
      : "http://127.0.0.1:8000/api/:path*"; // Local fallback

    let vkProxyUrl = process.env.VK_PROXY_URL;
    if (vkProxyUrl && !vkProxyUrl.startsWith('http')) {
      vkProxyUrl = `https://${vkProxyUrl}`;
    }

    const vkDestination = vkProxyUrl
      ? `${vkProxyUrl}/vk-rss/:path*`
      : "http://127.0.0.1:5000/vk-rss/:path*";

    return [
      {
        source: "/api/:path*",
        destination: destination,
      },
      // VK RSS Proxy Rewrites
      {
        source: "/vk-rss",
        destination: vkProxyUrl ? `${vkProxyUrl}/vk-rss` : "http://127.0.0.1:5000/vk-rss",
      },
      {
        source: "/vk-rss/:path*",
        destination: vkDestination,
      },
    ];
  },
};

export default nextConfig;
