/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@xyflow/react"],
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
