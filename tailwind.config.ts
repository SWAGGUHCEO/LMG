import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        pinkbg: '#FF3B9A',
        pinkhover: '#E82D89',
        pinksoft: '#FFE5F2',
        ink: '#111111',
        muted: '#52525B',
        surface: '#FFFFFF',
      },
      fontFamily: {
        sans: ['var(--font-space-grotesk)', 'var(--font-inter)', 'system-ui', 'sans-serif'],
        body: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 8px 28px rgba(17, 17, 17, 0.08)',
        editorial: '4px 4px 0px #111111',
      },
    },
  },
  plugins: [],
};

export default config;
