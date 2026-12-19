/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"DM Sans Variable"', 'DM Sans', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
      },
      colors: {
        iris: {
          50: '#f3f1ff',
          100: '#eae6ff',
          200: '#d8d0ff',
          300: '#bdb0fb',
          400: '#9d8af3',
          500: '#8268e8',
          600: '#6f55d9',
          700: '#5e45b8',
          800: '#4e3b96',
          900: '#42347a',
        },
      },
      boxShadow: {
        soft: '0 1px 2px rgba(40, 35, 30, 0.03), 0 8px 28px rgba(40, 35, 30, 0.06)',
        float: '0 18px 60px rgba(40, 35, 30, 0.16), 0 2px 8px rgba(40, 35, 30, 0.08)',
      },
      animation: {
        'fade-in': 'fade-in 180ms ease-out both',
        'slide-up': 'slide-up 220ms cubic-bezier(.2,.8,.2,1) both',
        'scale-in': 'scale-in 180ms cubic-bezier(.2,.8,.2,1) both',
        shimmer: 'shimmer 1.8s linear infinite',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'slide-up': { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        'scale-in': { from: { opacity: '0', transform: 'scale(.98) translateY(5px)' }, to: { opacity: '1', transform: 'scale(1) translateY(0)' } },
        shimmer: { from: { backgroundPosition: '200% 0' }, to: { backgroundPosition: '-200% 0' } },
      },
    },
  },
  plugins: [],
};
