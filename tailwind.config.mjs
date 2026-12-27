/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        brand: {
          blue: '#1BA4E3',
          'blue-deep': '#1582B8',
          yellow: '#F6BC01',
          peach: '#FDF5E8',
          'peach-tint': '#F9E6CE',
          white: '#FFFFFF',
          black: '#181A1F',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        body: ['var(--font-body)', 'system-ui', 'sans-serif'],
        heading: ['var(--font-display)', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
