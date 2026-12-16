/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: 'rgb(var(--color-primary-rgb) / <alpha-value>)',
          50: '#FFF4EF',
          100: '#FFE6DC',
          200: '#FFCBB5',
          500: 'rgb(var(--color-primary-rgb) / <alpha-value>)',
          600: 'rgb(var(--color-primary-rgb) / <alpha-value>)',
          700: 'rgb(var(--color-secondary-rgb) / <alpha-value>)',
        },
        secondary: {
          DEFAULT: 'rgb(var(--color-secondary-rgb) / <alpha-value>)',
        },
        accent: {
          DEFAULT: 'rgb(var(--color-accent-rgb) / <alpha-value>)',
        },
        dark: {
          DEFAULT: '#111827',
          800: '#1F2937',
          900: '#111827',
        },
        surface: {
          DEFAULT: 'var(--color-bg-light)',
          card: '#FFFFFF',
        },
      },
      fontFamily: {
        heading: ['var(--font-heading)', 'Poppins', 'sans-serif'],
        body: ['var(--font-body)', 'Poppins', 'sans-serif'],
        sans: ['var(--font-body)', 'Poppins', 'sans-serif'],
      },
      borderRadius: {
        card: 'var(--radius-card)',
        btn: 'var(--radius-btn)',
      },
      maxWidth: {
        container: 'var(--container-max-width)',
      },
      boxShadow: {
        soft: '0 4px 24px -4px rgba(17, 24, 39, 0.06), 0 2px 8px -2px rgba(17, 24, 39, 0.04)',
        elevated:
          '0 20px 40px -12px rgb(var(--color-primary-rgb) / 0.16), 0 8px 16px -6px rgba(17, 24, 39, 0.06)',
        glow: '0 0 32px -4px rgb(var(--color-accent-rgb) / 0.38)',
      },
    },
  },
  plugins: [],
};
