// next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone", // Needed for Docker deployment
  experimental: {
    serverComponentsExternalPackages: ["@prisma/client"],
  },
};

module.exports = nextConfig;
