import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#05070c',
        pearl: '#f5efe8',
        glass: 'rgba(255,255,255,0.12)',
        mist: 'rgba(255,255,255,0.72)',
        ember: '#ffb36b',
        frost: '#d7e7ff'
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'sans-serif'],
        display: ['var(--font-display)', 'serif']
      },
      boxShadow: {
        glass: '0 24px 80px rgba(4, 7, 16, 0.42)'
      },
      borderRadius: {
        card: '2rem'
      },
      backgroundImage: {
        haze: 'radial-gradient(circle at top, rgba(119, 144, 255, 0.22), transparent 32%), radial-gradient(circle at 80% 20%, rgba(255, 180, 102, 0.18), transparent 25%)'
      }
    }
  },
  plugins: []
};

export default config;