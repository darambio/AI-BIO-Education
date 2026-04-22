/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './src/**/*.{ts,tsx,js,jsx,html}',
    './public/**/*.html',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Brand palette - AI-BIO deep blue gradient
        primary: {
          DEFAULT: '#1B3A5C',
          50: '#F0F5FA',
          100: '#D4E3F1',
          200: '#A9C7E3',
          300: '#7EAAD4',
          400: '#538EC6',
          500: '#2E6B9E',
          600: '#1B3A5C',
          700: '#152E49',
          800: '#102236',
          900: '#0A1723',
        },
        secondary: {
          DEFAULT: '#2E6B9E',
          50: '#EDF4FB',
          100: '#D4E6F1',
          200: '#A9CDE3',
          300: '#7EB4D5',
          400: '#539BC7',
          500: '#2E6B9E',
          600: '#25567E',
          700: '#1C405F',
          800: '#132B3F',
          900: '#091520',
        },
        accent: {
          DEFAULT: '#E8F4FD',
          strong: '#D4E6F1',
        },
        'dark-text': '#2C3E50',
        brand: {
          green: '#27AE60',
          orange: '#E67E22',
          red: '#E74C3C',
          purple: '#8E44AD',
          teal: '#16A085',
        },
      },
      fontFamily: {
        sans: ['"Noto Sans KR"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        display: ['"Noto Sans KR"', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'xs': ['0.75rem', { lineHeight: '1rem' }],
        'sm': ['0.875rem', { lineHeight: '1.25rem' }],
        'base': ['1rem', { lineHeight: '1.6rem' }],
        'lg': ['1.125rem', { lineHeight: '1.75rem' }],
        'xl': ['1.25rem', { lineHeight: '1.875rem' }],
        '2xl': ['1.5rem', { lineHeight: '2rem' }],
        '3xl': ['1.875rem', { lineHeight: '2.375rem' }],
        '4xl': ['2.25rem', { lineHeight: '2.75rem' }],
        '5xl': ['3rem', { lineHeight: '1.1' }],
        '6xl': ['3.75rem', { lineHeight: '1.1' }],
        '7xl': ['4.5rem', { lineHeight: '1.05' }],
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '128': '32rem',
      },
      borderRadius: {
        'xl': '0.875rem',
        '2xl': '1.125rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        'soft': '0 2px 8px 0 rgba(27, 58, 92, 0.06)',
        'card': '0 4px 16px -2px rgba(27, 58, 92, 0.08)',
        'card-hover': '0 12px 32px -4px rgba(27, 58, 92, 0.16)',
        'brand': '0 10px 30px -5px rgba(46, 107, 158, 0.3)',
        'brand-lg': '0 20px 50px -10px rgba(46, 107, 158, 0.35)',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'fade-in-up': 'fadeInUp 0.6s ease-out',
        'slide-in-right': 'slideInRight 0.4s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
        'gradient': 'gradient 8s ease infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        gradient: {
          '0%, 100%': { 'background-position': '0% 50%' },
          '50%': { 'background-position': '100% 50%' },
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-brand': 'linear-gradient(135deg, #1B3A5C 0%, #2E6B9E 100%)',
        'gradient-hero': 'linear-gradient(135deg, #0A1723 0%, #1B3A5C 45%, #2E6B9E 100%)',
        'grid-pattern': "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='60' viewBox='0 0 60 60'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
      },
    },
  },
  plugins: [],
}
