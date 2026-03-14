/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        charcoal: '#1C1C1C',
        gold: '#C6A75A',
        ivory: '#F5F5F5',
        'gold-light': '#D4B96A',
        'gold-dark': '#A8893A',
        'charcoal-light': '#2A2A2A',
        'charcoal-mid': '#333333',
      },
      fontFamily: {
        serif: ['Georgia', 'Cambria', 'Times New Roman', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'pulse-gold': 'pulseGold 2s infinite',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: { '0%': { opacity: '0', transform: 'translateY(20px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        pulseGold: { '0%, 100%': { borderColor: '#C6A75A' }, '50%': { borderColor: '#D4B96A', boxShadow: '0 0 12px rgba(198,167,90,0.4)' } },
      },
      backgroundImage: {
        'gold-gradient': 'linear-gradient(135deg, #C6A75A, #D4B96A, #A8893A)',
      },
    },
  },
  plugins: [],
}
