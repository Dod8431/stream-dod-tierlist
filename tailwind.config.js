/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: '#0a0a0f',
          secondary: '#12121a',
          tertiary: '#1a1a2e',
          card: '#16162a',
        },
        accent: {
          gold: '#f0c040',
          purple: '#8b5cf6',
          blue: '#3b82f6',
        },
        tier: {
          soty: '#f0c040',
          'true-soty': '#ff6b35',
          a: '#22c55e',
          b: '#3b82f6',
          c: '#a855f7',
          d: '#ef4444',
        }
      },
      fontFamily: {
        display: ['Outfit', 'sans-serif'],
        body: ['DM Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
}
