import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    const destination = apiUrl
      ? `${apiUrl}/api/:path*`
      : "http://127.0.0.1:8000/api/:path*";

    return [
      {
        source: "/api/:path*",
        destination: destination,
      },
    ];
  },
};

export default nextConfig;
