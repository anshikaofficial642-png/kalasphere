/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0a0810',
        coal: '#120e1b',
        plum: '#1b1328',
        violet: {
          400: '#a78bfa',
          500: '#8b5cf6',
          600: '#7c3aed',
          700: '#6d28d9',
        },
        rose: '#f472b6',
        gold: '#f0c987',
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', 'sans-serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', '"Times New Roman"', 'serif'],
      },
      boxShadow: {
        glow: '0 0 40px rgba(139, 92, 246, 0.28)',
        card: '0 18px 50px rgba(0, 0, 0, 0.45)',
      },
      backgroundImage: {
        'sphere-glow': 'radial-gradient(circle at 20% 10%, rgba(124,58,237,.38), transparent 45%), radial-gradient(circle at 85% 20%, rgba(244,114,182,.22), transparent 42%), radial-gradient(circle at 50% 90%, rgba(240,201,135,.12), transparent 45%)',
      },
      keyframes: {
        float: { '0%,100%': { transform: 'translateY(0px)' }, '50%': { transform: 'translateY(-10px)' } },
        fadeUp: { from: { opacity: 0, transform: 'translateY(14px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
      },
      animation: {
        float: 'float 7s ease-in-out infinite',
        fadeUp: 'fadeUp .5s ease both',
        shimmer: 'shimmer 2.5s linear infinite',
      },
    },
  },
  plugins: [],
}
