/** @type {import('next').NextConfig} */
const nextConfig = {
    images: {
        unoptimized: true,
    },
    async rewrites() {
        const backendUrl = (process.env.BACKEND_URL || "http://localhost:8080").replace(/\/$/, "");
        return [
            {
                source: "/api/v1/:path*",
                destination: `${backendUrl}/api/v1/:path*`,
            },
        ];
    },
};

module.exports = nextConfig;
