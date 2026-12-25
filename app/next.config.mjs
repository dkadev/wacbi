/** @type {import('next').NextConfig} */
const nextConfig = {
    output: 'standalone',
    agentRules: false,
    experimental: {
        agentUpgrade: false,
    },
};

export default nextConfig;
