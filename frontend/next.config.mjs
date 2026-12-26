/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NEXT_BUILD_DIR || (process.env.NODE_ENV === 'development' ? '.next-dev' : '.next'),
  transpilePackages: ['lucide-react'], // Example of other settings
  turbopack: {
    // Your Turbopack options go here (if any)
    // resolveAlias: { ... }
  },
};

export default nextConfig;
