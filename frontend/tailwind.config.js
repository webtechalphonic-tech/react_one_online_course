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
          50: '#F5F2FF',
          100: '#EDE6FE',
          200: '#DCD0FD',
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
          DEFAULT: '#101828',
          800: '#1D2939',
          900: '#101828',
        },
        surface: {
          DEFAULT: 'var(--color-bg-light)',
          card: '#FFFFFF',
        }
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
        soft: '0 4px 24px -4px rgba(16, 24, 40, 0.06), 0 2px 8px -2px rgba(16, 24, 40, 0.04)',
        elevated: '0 20px 40px -12px rgba(99, 54, 199, 0.14), 0 8px 16px -6px rgba(16, 24, 40, 0.06)',
        glow: '0 0 32px -4px rgba(139, 92, 246, 0.35)',
      }
    },
  },
  plugins: [],
};
