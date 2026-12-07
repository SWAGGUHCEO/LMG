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
        matte: '#0A0A0A',
        carbon: '#141414',
        'carbon-elevated': '#1A1A1A',
        hairline: '#262626',
        silver: '#A1A1AA',
        lemon: '#DFFF00',
        cyan: '#00F0FF',
      },
      fontFamily: {
        sans: ['var(--font-space-grotesk)', 'var(--font-inter)', 'system-ui', 'sans-serif'],
        body: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        'lemon-glow': '0 0 32px rgba(223, 255, 0, 0.18)',
        'cyan-glow': '0 0 32px rgba(0, 240, 255, 0.18)',
        hardware: 'inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 12px 32px rgba(0, 0, 0, 0.45)',
      },
    },
  },
  plugins: [],
};

export default config;
