import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['passkit-generator', 'nodemailer'],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
};

export default nextConfig;
