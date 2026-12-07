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
        chalk: '#F5F4F0',
        aluminum: '#EAE8E1',
        'aluminum-deep': '#E0DDD5',
        paper: '#FFFFFF',
        groove: '#DCD9D0',
        ink: '#111110',
        stone: '#6B6963',
        signal: '#E8491C',
        cobalt: '#0047FF',
        citrus: '#D4DF00',
      },
      fontFamily: {
        sans: ['var(--font-space-grotesk)', 'var(--font-inter)', 'system-ui', 'sans-serif'],
        body: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        panel: '0 1px 2px rgba(17, 17, 16, 0.04), 0 8px 24px rgba(17, 17, 16, 0.035)',
        keycap:
          '0 1px 0 rgba(255, 255, 255, 0.9) inset, 0 2px 4px rgba(17, 17, 16, 0.08), 0 1px 1px rgba(17, 17, 16, 0.06)',
        'signal-key': '0 4px 16px rgba(232, 73, 28, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.25)',
        'cobalt-key': '0 4px 16px rgba(0, 71, 255, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.25)',
        recessed: 'inset 0 1px 3px rgba(17, 17, 16, 0.08)',
      },
    },
  },
  plugins: [],
};

export default config;
